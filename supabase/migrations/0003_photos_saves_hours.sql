-- ratemycaffeine 0003: photo gallery with likes and reports, saved cafes, cafe suggestions,
-- opening hours, starter drinks, and scores that start neutral instead of jumping to 0 or 100.
-- Run once in the Supabase SQL editor after 0001 and 0002. Safe to run again.

-- ---------------------------------------------------------------- scoring
-- Cafes without a review estimate now start from a neutral 50 worth 3 votes, so one check-in
-- moves the score a little instead of setting it to 0 or 100.
create or replace function blend_score(ai int, yes bigint, n bigint, w int default 3)
returns int language sql immutable as $$
  select case
    when ai is null and coalesce(n,0) = 0 then null
    when ai is null then round((50.0 * w + 100.0 * coalesce(yes,0)) / (w + n))::int
    else round((ai * w + 100.0 * coalesce(yes,0)) / (w + coalesce(n,0)))::int
  end
$$;

-- ---------------------------------------------------------------- cafes
alter table cafes add column if not exists opening_hours text;  -- OpenStreetMap opening_hours syntax

create or replace view cafe_cards with (security_invoker = true) as
with s as (
  select cafe_id,
    count(*) as n,
    avg(rating) as avg_rating,
    count(wifi_ok) as wifi_n,  count(*) filter (where wifi_ok)  as wifi_yes,
    count(plugs_ok) as plugs_n, count(*) filter (where plugs_ok) as plugs_yes,
    count(quiet_ok) as quiet_n, count(*) filter (where quiet_ok) as quiet_yes
  from checkins group by cafe_id
)
select c.id, c.place_id, c.name, c.address, c.area, c.lat, c.lng,
  c.google_rating, c.google_rating_count, c.photo_name,
  c.score_confidence, c.score_summary, c.claimed_by, c.instagram,
  coalesce(s.n, 0)::int as checkin_count,
  blend_score(c.wifi_score,  s.wifi_yes,  s.wifi_n)  as wifi_score,
  blend_score(c.plugs_score, s.plugs_yes, s.plugs_n) as plugs_score,
  blend_score(c.quiet_score, s.quiet_yes, s.quiet_n) as quiet_score,
  case
    when c.wfc_score is null and s.n is null then null
    when s.n is null then c.wfc_score
    when c.wfc_score is null then round((50.0 * 3 + (s.avg_rating - 1) * 25 * s.n) / (3 + s.n))::int
    else round((c.wfc_score * 3 + (s.avg_rating - 1) * 25 * s.n) / (3 + s.n))::int
  end as wfc_score,
  c.opening_hours
from cafes c left join s on s.cafe_id = c.id;

-- ---------------------------------------------------------------- drinks
-- 'seed': starter drinks added by the site owner so battles work from day one.
alter table drinks drop constraint if exists drinks_source_check;
alter table drinks add constraint drinks_source_check check (source in ('reviews','owner','user','seed'));

-- ---------------------------------------------------------------- photos
-- Every photo of a cafe, from check-ins or from the owner. The cover is picked from here.
create table if not exists cafe_photos (
  id uuid primary key default gen_random_uuid(),
  cafe_id uuid not null references cafes(id) on delete cascade,
  checkin_id uuid references checkins(id) on delete cascade,
  path text not null unique,                 -- object path in the checkin-photos bucket
  source text not null check (source in ('checkin','owner')),
  user_email text not null,
  likes int not null default 0,
  reports int not null default 0,
  hidden boolean not null default false,     -- set after 3 reports, or by hand
  created_at timestamptz not null default now()
);
create index if not exists cafe_photos_cafe_idx on cafe_photos (cafe_id, hidden);

create table if not exists photo_likes (
  photo_id uuid not null references cafe_photos(id) on delete cascade,
  user_email text not null,
  created_at timestamptz not null default now(),
  primary key (photo_id, user_email)
);

create table if not exists photo_reports (
  photo_id uuid not null references cafe_photos(id) on delete cascade,
  user_email text not null,
  reason text,
  created_at timestamptz not null default now(),
  primary key (photo_id, user_email)
);

-- Cover rule: the owner's newest photo, otherwise the most liked visible photo (oldest wins a tie,
-- so a good first photo stays). Only covers that came from our own storage are touched.
create or replace function refresh_cafe_cover(p_cafe uuid)
returns void language sql as $$
  update cafes c set photo_name = (
    select 'sb:' || p.path from cafe_photos p
    where p.cafe_id = p_cafe and not p.hidden
    order by (p.source = 'owner') desc,
      case when p.source = 'owner' then p.created_at end desc nulls last,
      p.likes desc,
      p.created_at asc
    limit 1)
  where c.id = p_cafe and (c.photo_name is null or c.photo_name like 'sb:%');
$$;

-- Like or unlike in one call. Returns the new like count.
create or replace function toggle_photo_like(p_photo uuid, p_email text)
returns int language plpgsql as $$
declare n int; cafe uuid;
begin
  if exists (select 1 from photo_likes where photo_id = p_photo and user_email = p_email) then
    delete from photo_likes where photo_id = p_photo and user_email = p_email;
    update cafe_photos set likes = greatest(likes - 1, 0) where id = p_photo returning likes, cafe_id into n, cafe;
  else
    insert into photo_likes (photo_id, user_email) values (p_photo, p_email);
    update cafe_photos set likes = likes + 1 where id = p_photo returning likes, cafe_id into n, cafe;
  end if;
  if cafe is null then raise exception 'photo not found'; end if;
  perform refresh_cafe_cover(cafe);
  return n;
end
$$;

-- One report per person per photo. Three reports hide the photo until reviewed.
create or replace function report_photo(p_photo uuid, p_email text, p_reason text default null)
returns boolean language plpgsql as $$
declare r int; cafe uuid;
begin
  insert into photo_reports (photo_id, user_email, reason) values (p_photo, p_email, p_reason)
  on conflict do nothing;
  if not found then return false; end if;
  update cafe_photos set reports = reports + 1, hidden = hidden or reports + 1 >= 3
  where id = p_photo returning reports, cafe_id into r, cafe;
  if cafe is null then raise exception 'photo not found'; end if;
  perform refresh_cafe_cover(cafe);
  return true;
end
$$;

-- Copy photos already attached to check-ins, then pick covers with the new rule.
insert into cafe_photos (cafe_id, checkin_id, path, source, user_email, created_at)
select cafe_id, id, photo_path, 'checkin', user_email, created_at
from checkins where photo_path is not null
on conflict (path) do nothing;

select refresh_cafe_cover(cafe_id) from (select distinct cafe_id from cafe_photos) x;

-- ---------------------------------------------------------------- saved cafes
create table if not exists saved_cafes (
  user_email text not null,
  cafe_id uuid not null references cafes(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_email, cafe_id)
);

-- ---------------------------------------------------------------- cafe suggestions
-- "Can't find your cafe?" notes, reviewed by hand. Nothing is added to the list automatically.
create table if not exists cafe_suggestions (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  area text,
  note text,
  user_email text,
  status text not null default 'new' check (status in ('new','added','rejected')),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- security
-- Same model as 0001: RLS on, no policies, only the server (service role) reads and writes.
alter table cafe_photos enable row level security;
alter table photo_likes enable row level security;
alter table photo_reports enable row level security;
alter table saved_cafes enable row level security;
alter table cafe_suggestions enable row level security;

-- Review queue:
--   select * from cafe_photos where hidden or reports > 0 order by reports desc;
--   select * from cafe_suggestions where status = 'new' order by created_at;
-- Restore a photo:  update cafe_photos set hidden = false, reports = 0 where id = '<id>'; select refresh_cafe_cover('<cafe id>');
