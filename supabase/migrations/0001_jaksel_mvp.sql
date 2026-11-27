-- ratemycaffeine: Jaksel MVP schema
-- Apply in the Supabase SQL editor (or `supabase db push`).
-- All tables have RLS on with no public policies: only the server (service role) reads and writes.

-- Existing table used by the Google sign-in callback.
create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  name text,
  avatar_url text,
  google_id text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- cafes
create table if not exists cafes (
  id uuid primary key default gen_random_uuid(),
  place_id text unique not null,            -- Google place id (allowed to store indefinitely)
  name text not null,
  address text,
  area text not null,                       -- lib/areas.ts id, e.g. 'senopati'
  lat double precision not null,
  lng double precision not null,
  google_rating numeric(2,1),
  google_rating_count int not null default 0,
  photo_name text,                          -- Places API (New) photo resource name
  -- AI estimates from public reviews (0..100), blended with check-ins in cafe_cards
  wfc_score int,
  wifi_score int,
  plugs_score int,
  quiet_score int,
  score_confidence text check (score_confidence in ('low','medium','high')),
  score_summary text,
  scored_at timestamptz,
  -- owner
  claimed_by text,
  instagram text,
  refreshed_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index if not exists cafes_area_idx on cafes (area);

-- ---------------------------------------------------------------- drinks
create table if not exists drinks (
  id uuid primary key default gen_random_uuid(),
  cafe_id uuid not null references cafes(id) on delete cascade,
  name text not null,
  category text not null default 'other'
    check (category in ('es-kopi-susu','latte','americano','manual-brew','matcha','non-coffee','other')),
  price_idr int,
  elo numeric(7,2) not null default 1500,
  battles int not null default 0,
  wins int not null default 0,
  source text not null default 'reviews' check (source in ('reviews','owner','user')),
  created_at timestamptz not null default now()
);
create unique index if not exists drinks_cafe_name_uidx on drinks (cafe_id, lower(name));
create index if not exists drinks_category_elo_idx on drinks (category, elo desc);

-- ---------------------------------------------------------------- battles
create table if not exists battles (
  id uuid primary key default gen_random_uuid(),
  drink_a uuid not null references drinks(id) on delete cascade,
  drink_b uuid not null references drinks(id) on delete cascade,
  winner uuid not null references drinks(id) on delete cascade,
  voter text,                               -- email when signed in, else null
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- check-ins
create table if not exists checkins (
  id uuid primary key default gen_random_uuid(),
  user_email text not null,
  cafe_id uuid not null references cafes(id) on delete cascade,
  drink_id uuid references drinks(id) on delete set null,
  rating int not null check (rating between 1 and 5),
  wifi_ok boolean,
  plugs_ok boolean,
  quiet_ok boolean,
  created_at timestamptz not null default now()
);
create index if not exists checkins_user_idx on checkins (user_email, created_at desc);
create index if not exists checkins_cafe_idx on checkins (cafe_id);

-- ---------------------------------------------------------------- owner claims
create table if not exists cafe_claims (
  id uuid primary key default gen_random_uuid(),
  cafe_id uuid not null references cafes(id) on delete cascade,
  user_email text not null,
  owner_name text not null,
  instagram text,
  menu jsonb not null default '[]'::jsonb,  -- [{name, category, price_idr}]
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);

alter table users enable row level security;
alter table cafes enable row level security;
alter table drinks enable row level security;
alter table battles enable row level security;
alter table checkins enable row level security;
alter table cafe_claims enable row level security;

-- ---------------------------------------------------------------- scoring
-- AI estimate counts as `w` virtual votes; every check-in is one real vote.
create or replace function blend_score(ai int, yes bigint, n bigint, w int default 3)
returns int language sql immutable as $$
  select case
    when ai is null and coalesce(n,0) = 0 then null
    when ai is null then round(100.0 * yes / n)::int
    else round((ai * w + 100.0 * coalesce(yes,0)) / (w + coalesce(n,0)))::int
  end
$$;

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
    when c.wfc_score is null then round((s.avg_rating - 1) * 25)::int
    else round((c.wfc_score * 3 + (s.avg_rating - 1) * 25 * s.n) / (3 + s.n))::int
  end as wfc_score
from cafes c left join s on s.cafe_id = c.id;

create or replace view drink_cards with (security_invoker = true) as
select d.id, d.cafe_id, d.name, d.category, d.price_idr, d.elo::float8 as elo,
  d.battles, d.wins, d.source, c.name as cafe_name, c.area, c.photo_name
from drinks d join cafes c on c.id = d.cafe_id;

-- Es Kopi Susu Index: price vs. taste per area.
create or replace view kopi_susu_index with (security_invoker = true) as
select area,
  count(*)::int as drinks,
  round(avg(price_idr))::int as avg_price_idr,
  round(avg(elo))::int as avg_elo,
  max(elo)::int as best_elo
from drinks d join cafes c on c.id = d.cafe_id
where d.category = 'es-kopi-susu'
group by area;

-- ---------------------------------------------------------------- battles
-- Pick two drinks of similar strength from different cafes.
create or replace function battle_pair(p_category text default null)
returns setof drink_cards language sql volatile as $$
  with a as (
    select * from drink_cards
    where p_category is null or category = p_category
    order by random() * (1 + battles) limit 1
  ), b as (
    select d.* from drink_cards d, a
    where d.id <> a.id and d.cafe_id <> a.cafe_id
      and (p_category is null or d.category = p_category)
    order by abs(d.elo - a.elo) + random() * 150 limit 1
  )
  select * from a union all select * from b
$$;

-- Atomic Elo update (K = 32).
create or replace function record_battle(p_a uuid, p_b uuid, p_winner uuid, p_voter text default null)
returns void language plpgsql as $$
declare
  ea numeric; eb numeric; sa numeric; expected numeric;
begin
  if p_winner not in (p_a, p_b) or p_a = p_b then
    raise exception 'invalid battle';
  end if;
  select elo into ea from drinks where id = p_a for update;
  select elo into eb from drinks where id = p_b for update;
  if ea is null or eb is null then raise exception 'drink not found'; end if;
  sa := case when p_winner = p_a then 1 else 0 end;
  expected := 1 / (1 + power(10, (eb - ea) / 400));
  update drinks set elo = ea + 32 * (sa - expected), battles = battles + 1, wins = wins + sa::int where id = p_a;
  update drinks set elo = eb + 32 * ((1 - sa) - (1 - expected)), battles = battles + 1, wins = wins + (1 - sa)::int where id = p_b;
  insert into battles (drink_a, drink_b, winner, voter) values (p_a, p_b, p_winner, p_voter);
end
$$;

-- ---------------------------------------------------------------- claims
-- Run manually after checking the owner: select approve_claim('<claim id>');
create or replace function approve_claim(p_id uuid)
returns void language plpgsql as $$
declare cl cafe_claims;
begin
  select * into cl from cafe_claims where id = p_id and status = 'pending' for update;
  if cl.id is null then raise exception 'claim not found or not pending'; end if;
  update cafes set claimed_by = cl.user_email, instagram = coalesce(cl.instagram, instagram) where id = cl.cafe_id;
  insert into drinks (cafe_id, name, category, price_idr, source)
  select cl.cafe_id, m->>'name', coalesce(m->>'category','other'), nullif(m->>'price_idr','')::int, 'owner'
  from jsonb_array_elements(cl.menu) m
  where coalesce(m->>'name','') <> ''
  on conflict (cafe_id, lower(name)) do update set price_idr = excluded.price_idr, category = excluded.category, source = 'owner';
  update cafe_claims set status = 'approved' where id = p_id;
end
$$;
