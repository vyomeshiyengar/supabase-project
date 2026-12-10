-- Photo estimates cost money, so cap them: 10 per person and 200 in total per day.
create table public.photo_checks (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- No policies: only the function below can read or write this table.
alter table public.photo_checks enable row level security;

create function public.take_photo_credit() returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  since timestamptz := now() - interval '1 day';
begin
  if auth.uid() is null then return false; end if;
  perform pg_advisory_xact_lock(hashtext('photo_checks'));
  if (select count(*) from public.photo_checks where user_id = auth.uid() and created_at > since) >= 10
     or (select count(*) from public.photo_checks where created_at > since) >= 200 then
    return false;
  end if;
  insert into public.photo_checks (user_id) values (auth.uid());
  return true;
end $$;

revoke execute on function public.take_photo_credit() from public, anon;
grant execute on function public.take_photo_credit() to authenticated;
