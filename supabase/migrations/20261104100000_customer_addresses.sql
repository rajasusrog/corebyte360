create table public.customer_addresses (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 label text not null check(length(trim(label)) between 1 and 250),
 recipient text not null check(length(trim(recipient)) between 1 and 250),
 phone text not null check(length(trim(phone)) between 1 and 250),
 street text not null check(length(trim(street)) between 1 and 250),
 city text not null check(length(trim(city)) between 1 and 250),
 state text not null check(length(trim(state)) between 1 and 250),
 pin text not null check(pin ~ '^[1-9][0-9]{5}$'),
 created_at timestamptz not null default now()
);
create index customer_addresses_owner on public.customer_addresses(user_id,created_at);
alter table public.customer_addresses enable row level security;
revoke all on public.customer_addresses from public, anon, authenticated;
grant select,insert,update,delete on public.customer_addresses to authenticated;
create policy own_addresses on public.customer_addresses for all to authenticated
 using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
insert into public.customer_addresses(user_id,label,recipient,phone,street,city,state,pin)
select user_id,'Saved address',details->>'recipient',coalesce(nullif(details->>'deliveryPhone',''),details->>'phone'),
 details->>'address',details->>'city',details->>'state',details->>'pin'
from public.customer_checkout_details
where trim(coalesce(details->>'recipient',''))<>'' and trim(coalesce(nullif(details->>'deliveryPhone',''),details->>'phone',''))<>''
 and trim(coalesce(details->>'address',''))<>'' and trim(coalesce(details->>'city',''))<>''
 and trim(coalesce(details->>'state',''))<>'' and details->>'pin' ~ '^[1-9][0-9]{5}$';
