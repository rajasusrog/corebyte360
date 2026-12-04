create table if not exists public.store_chat_quota (bucket text not null, day date not null, requests integer not null, last_request timestamptz not null, primary key(bucket,day));
alter table public.store_chat_quota enable row level security;
revoke all on public.store_chat_quota from public, anon, authenticated;
grant select, insert, update, delete on public.store_chat_quota to service_role;
create or replace function public.store_chat_consume(guest text)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare today date := (now() at time zone 'UTC')::date;
declare allowed boolean;
begin
  if guest !~ '^[0-9a-f]{64}$' then return false; end if;
  perform pg_advisory_xact_lock(36020261204);
  delete from public.store_chat_quota where day < today - 1;
  if exists (select 1 from public.store_chat_quota where bucket = 'global' and day = today and requests >= 200) then return false; end if;
  insert into public.store_chat_quota values (guest,today,1,now())
  on conflict (bucket,day) do update set requests = store_chat_quota.requests+1, last_request=now()
  where store_chat_quota.requests < 10 and store_chat_quota.last_request < now()-interval '3 seconds'
  returning true into allowed;
  if allowed is not true then return false; end if;
  insert into public.store_chat_quota values ('global',today,1,now())
  on conflict (bucket,day) do update set requests=store_chat_quota.requests+1,last_request=now();
  return true;
end $$;
revoke all on function public.store_chat_consume(text) from public, anon, authenticated;
grant execute on function public.store_chat_consume(text) to service_role;
