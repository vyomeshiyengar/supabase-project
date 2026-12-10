-- Friends and a "days without food going bad" leaderboard.
-- Friends only ever see a nickname, a streak and how recently something was added.

create table public.profiles (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  nickname   text not null check (char_length(nickname) between 2 and 20),
  code       text not null unique default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6)),
  created_at timestamptz not null default now()
);

create table public.friendships (
  user_id   uuid not null references public.profiles (user_id) on delete cascade,
  friend_id uuid not null references public.profiles (user_id) on delete cascade,
  primary key (user_id, friend_id),
  check (user_id <> friend_id)
);

-- No policies: both tables are only reachable through the functions below.
alter table public.profiles enable row level security;
alter table public.friendships enable row level security;

create function public.set_nickname(p_nickname text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Start your fridge first.'; end if;
  insert into public.profiles (user_id, nickname) values (auth.uid(), trim(p_nickname))
  on conflict (user_id) do update set nickname = excluded.nickname;
end $$;

create function public.add_friend(p_code text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  other uuid;
begin
  if not exists (select 1 from public.profiles where user_id = auth.uid()) then
    raise exception 'Pick a nickname first.';
  end if;
  select user_id into other from public.profiles where code = upper(trim(p_code));
  if other is null then raise exception 'No one has that code.'; end if;
  if other = auth.uid() then raise exception 'That is your own code.'; end if;
  if (select count(*) from public.friendships where user_id = auth.uid()) >= 50 then
    raise exception 'You can have up to 50 friends.';
  end if;
  insert into public.friendships values (auth.uid(), other), (other, auth.uid()) on conflict do nothing;
end $$;

create function public.remove_friend(p_code text) returns void
language sql security definer set search_path = '' as $$
  delete from public.friendships f using public.profiles p
   where p.code = p_code
     and ((f.user_id = auth.uid() and f.friend_id = p.user_id)
       or (f.friend_id = auth.uid() and f.user_id = p.user_id));
$$;

-- A streak starts with your first item and resets when you throw something out, or when
-- something passes its date. Food that was already past its date when added is not counted.
create function public.leaderboard(p_timezone text default 'UTC')
returns table (nickname text, code text, is_me boolean, streak int, added_days_ago int)
language sql stable security definer set search_path = '' as $$
  with today as (select (now() at time zone p_timezone)::date as d),
  people as (
    select auth.uid() as user_id
    union
    select friend_id from public.friendships where user_id = auth.uid()
  ),
  items as (
    select i.user_id, i.status, i.expires_on,
           (i.created_at at time zone p_timezone)::date as added,
           (i.resolved_at at time zone p_timezone)::date as resolved
      from public.fridge_items i
      join people using (user_id)
  ),
  stats as (
    select items.user_id,
           min(added) as first_added,
           max(added) as last_added,
           max(case
                 when status = 'tossed' then resolved
                 when expires_on < added then null
                 when status = 'eaten' and resolved > expires_on then resolved
                 when status = 'active' and expires_on < today.d then today.d
               end) as last_waste
      from items, today
     group by items.user_id
  )
  select p.nickname, p.code, p.user_id = auth.uid(),
         -- null streak: no food added yet
         case when s.first_added is not null
              then greatest(0, today.d - greatest(s.first_added, s.last_waste)) end,
         today.d - s.last_added
    from people
    join public.profiles p using (user_id)
    cross join today
    left join stats s using (user_id)
   order by 4 desc nulls last, 1;
$$;

revoke execute on function public.set_nickname(text), public.add_friend(text),
  public.remove_friend(text), public.leaderboard(text) from public, anon;
grant execute on function public.set_nickname(text), public.add_friend(text),
  public.remove_friend(text), public.leaderboard(text) to authenticated;
