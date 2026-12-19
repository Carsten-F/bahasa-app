-- Belajar: profiles, card progress and daily log; every row belongs to one user (RLS).

create table public.profiles (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  display_name text not null default '',
  intro jsonb,
  settings jsonb not null default '{"newPerDay":5,"slowSpeech":false}',
  updated_at timestamptz not null default now()
);

create table public.card_progress (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  card_id text not null,
  ease real not null,
  interval_days int not null,
  due_on date not null,
  reps int not null,
  lapses int not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, card_id)
);

create table public.daily_log (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  day date not null,
  new_count int not null default 0,
  review_count int not null default 0,
  seconds int not null default 0,
  primary key (user_id, day)
);

alter table public.profiles enable row level security;
alter table public.card_progress enable row level security;
alter table public.daily_log enable row level security;

do $$
declare t text;
begin
  foreach t in array array['profiles', 'card_progress', 'daily_log'] loop
    execute format('create policy "own rows select" on public.%I for select to authenticated using (user_id = (select auth.uid()))', t);
    execute format('create policy "own rows insert" on public.%I for insert to authenticated with check (user_id = (select auth.uid()))', t);
    execute format('create policy "own rows update" on public.%I for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
    execute format('create policy "own rows delete" on public.%I for delete to authenticated using (user_id = (select auth.uid()))', t);
  end loop;
end $$;

create function public.log_day(p_day date, p_new int, p_reviews int, p_seconds int)
returns void
language sql
security invoker
set search_path = ''
as $$
  insert into public.daily_log (user_id, day, new_count, review_count, seconds)
  values ((select auth.uid()), p_day, p_new, p_reviews, p_seconds)
  on conflict (user_id, day) do update set
    new_count = public.daily_log.new_count + excluded.new_count,
    review_count = public.daily_log.review_count + excluded.review_count,
    seconds = public.daily_log.seconds + excluded.seconds;
$$;

revoke execute on function public.log_day(date, int, int, int) from public, anon;
grant execute on function public.log_day(date, int, int, int) to authenticated;
