begin;
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon,authenticated,service_role;
-- Privileged primitives stay outside the exposed API schema. Policies retain their function OIDs.
alter function public.has_staff_role(text[]) set schema private;
alter function public.reserve_warehouse_order(uuid,jsonb,uuid,uuid,jsonb,numeric) set schema private;

alter table public.profiles add constraint profile_name_length check(length(display_name)<=120);
grant update(display_name) on public.profiles to authenticated;
create policy profile_update_self on public.profiles for update to authenticated
 using(id=(select auth.uid())) with check(id=(select auth.uid()));
create function private.create_customer_profile() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.profiles(id,display_name) values(new.id,left(coalesce(new.raw_user_meta_data->>'full_name',new.raw_user_meta_data->>'name',''),120)) on conflict(id) do nothing;
 return new;
end $$;
revoke all on function private.create_customer_profile() from public,anon,authenticated;
create trigger create_customer_profile after insert on auth.users for each row execute function private.create_customer_profile();
insert into public.profiles(id) select id from auth.users on conflict(id) do nothing;

-- Retailer reference data is distinct from verified sellable variants and owned inventory.
create table public.reference_catalogue(
 id text primary key check(length(id) between 1 and 120),name text not null,category text not null,
 brand text not null default '',reference_price numeric(14,2) not null default 0 check(reference_price>=0),
 image text,source_url text,observed_at date
);
alter table public.reference_catalogue enable row level security;
revoke all on public.reference_catalogue from anon,authenticated;
grant select on public.reference_catalogue to anon,authenticated;
grant all on public.reference_catalogue to service_role;
create policy catalogue_references_read on public.reference_catalogue for select to anon,authenticated using(true);

create table public.customer_wishlist(
 user_id uuid not null references auth.users(id) on delete cascade,
 product_id text not null references public.reference_catalogue(id) on delete cascade,
 created_at timestamptz not null default now(),primary key(user_id,product_id)
);
create table public.customer_builds(
 id uuid primary key default gen_random_uuid(),user_id uuid not null references auth.users(id) on delete cascade,
 name text not null check(length(trim(name)) between 1 and 80),selection jsonb not null,
 created_at timestamptz not null default now(),
 check(jsonb_typeof(selection)='object' and octet_length(selection::text)<10000)
);
create function private.validate_customer_build() returns trigger language plpgsql set search_path='' as $$
begin
 if (select count(*) from jsonb_each(new.selection)) not between 1 and 8 then raise exception 'Choose between one and eight components';end if;
 if exists(select 1 from jsonb_each(new.selection) item where item.key<>all(array['cpu','board','gpu','ram','storage','psu','chassis','cooling']) or jsonb_typeof(item.value)<>'string' or not exists(select 1 from public.reference_catalogue c where c.id=item.value#>>'{}')) then raise exception 'Unknown build component';end if;
 return new;
end $$;
revoke all on function private.validate_customer_build() from public,anon,authenticated;
create trigger validate_customer_build before insert or update on public.customer_builds for each row execute function private.validate_customer_build();

create table public.customer_enquiries(
 id uuid primary key default gen_random_uuid(),user_id uuid not null references auth.users(id),
 request_key uuid not null default gen_random_uuid(),
 company text not null check(length(trim(company)) between 1 and 200),
 gstin text not null default '' check(gstin='' or gstin ~ '^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$'),
 notes text not null default '' check(length(notes)<=10000),items jsonb not null,
 status text not null default 'submitted' check(status in ('submitted','reviewing','quoted','closed')),
 created_at timestamptz not null default now(),unique(user_id,request_key),
 check(jsonb_typeof(items)='array' and jsonb_array_length(items) between 1 and 100 and octet_length(items::text)<=100000)
);
create function private.validate_customer_enquiry() returns trigger language plpgsql set search_path='' as $$
declare item jsonb;
begin
 for item in select value from jsonb_array_elements(new.items) loop
  if jsonb_typeof(item)<>'object' or jsonb_typeof(item->'name') is distinct from 'string' or length(trim(item->>'name')) not between 1 and 500 or jsonb_typeof(item->'qty') is distinct from 'number' then raise exception 'Invalid request item';end if;
  if (item->>'qty')::numeric not between 1 and 9999 or trunc((item->>'qty')::numeric)<>(item->>'qty')::numeric then raise exception 'Invalid request quantity';end if;
 end loop;
 return new;
end $$;
revoke all on function private.validate_customer_enquiry() from public,anon,authenticated;
create trigger validate_customer_enquiry before insert or update on public.customer_enquiries for each row execute function private.validate_customer_enquiry();

alter table public.customer_wishlist enable row level security;
alter table public.customer_builds enable row level security;
alter table public.customer_enquiries enable row level security;
revoke all on public.customer_wishlist,public.customer_builds,public.customer_enquiries from anon,authenticated;
grant select,delete on public.customer_wishlist,public.customer_builds to authenticated;
grant insert(user_id,product_id) on public.customer_wishlist to authenticated;
grant insert(user_id,name,selection) on public.customer_builds to authenticated;
grant select on public.customer_enquiries to authenticated;
grant insert(user_id,request_key,company,gstin,notes,items) on public.customer_enquiries to authenticated;
grant all on public.customer_wishlist,public.customer_builds,public.customer_enquiries to service_role;
create policy wishlist_read_self on public.customer_wishlist for select to authenticated using(user_id=(select auth.uid()));
create policy wishlist_insert_self on public.customer_wishlist for insert to authenticated with check(user_id=(select auth.uid()));
create policy wishlist_delete_self on public.customer_wishlist for delete to authenticated using(user_id=(select auth.uid()));
create policy builds_read_self on public.customer_builds for select to authenticated using(user_id=(select auth.uid()));
create policy builds_insert_self on public.customer_builds for insert to authenticated with check(user_id=(select auth.uid()));
create policy builds_delete_self on public.customer_builds for delete to authenticated using(user_id=(select auth.uid()));
create policy enquiries_read_self on public.customer_enquiries for select to authenticated using(user_id=(select auth.uid()) or private.has_staff_role(array['sales']));
create policy enquiries_insert_self on public.customer_enquiries for insert to authenticated with check(user_id=(select auth.uid()));
create index customer_builds_owner_idx on public.customer_builds(user_id,created_at desc);
create index customer_enquiries_owner_idx on public.customer_enquiries(user_id,created_at desc);
commit;
