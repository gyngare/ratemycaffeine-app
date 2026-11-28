-- ratemycaffeine 0004: push notifications and weekly streaks.
-- Run once in the Supabase SQL editor after 0003. Safe to run again. Free tier friendly.

-- ---------------------------------------------------------------- streaks
-- Battle votes stay anonymous, but each browser now sends a random device id (stored only in that
-- browser), so a streak can count votes without an account. It is never linked to a name.
alter table battles add column if not exists device_id text;
create index if not exists battles_device_idx on battles (device_id, created_at desc) where device_id is not null;
create index if not exists checkins_user_created_idx on checkins (user_email, created_at desc);

-- ---------------------------------------------------------------- push
create table if not exists push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  device_id text,
  user_email text,
  -- Which messages this browser wants. Muting a topic removes it from the array.
  topics text[] not null default array['streak','weekly','photo'],
  created_at timestamptz not null default now(),
  last_sent_at timestamptz,
  sent_this_week int not null default 0,
  week_start date
);
create index if not exists push_subscriptions_user_idx on push_subscriptions (user_email);
create index if not exists push_subscriptions_device_idx on push_subscriptions (device_id);
alter table push_subscriptions enable row level security;

-- ---------------------------------------------------------------- record_battle with device id
-- Same Elo update as 0001, plus the anonymous device id. The old 4 argument version is dropped so
-- the API has exactly one function to call.
drop function if exists record_battle(uuid, uuid, uuid, text);
create or replace function record_battle(p_a uuid, p_b uuid, p_winner uuid, p_voter text default null, p_device text default null)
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
  insert into battles (drink_a, drink_b, winner, voter, device_id) values (p_a, p_b, p_winner, p_voter, p_device);
end
$$;
