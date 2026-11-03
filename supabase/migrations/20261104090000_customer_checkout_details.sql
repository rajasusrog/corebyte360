create table public.customer_checkout_details (
 user_id uuid primary key references auth.users(id) on delete cascade,
 details jsonb not null default '{}' check (jsonb_typeof(details)='object' and octet_length(details::text)<=12000)
);
alter table public.customer_checkout_details enable row level security;
revoke all on public.customer_checkout_details from public, anon, authenticated;
grant select, insert, update, delete on public.customer_checkout_details to authenticated;
create policy own_checkout_details on public.customer_checkout_details for all to authenticated
 using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
