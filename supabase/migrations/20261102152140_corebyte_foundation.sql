-- Corebyte360 foundation. Apply to a new Supabase project only.
-- This migration is not connected to the browser-local preview.
begin;
create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 display_name text not null default '', created_at timestamptz not null default now()
);
create table public.staff_roles (
 user_id uuid references auth.users(id) on delete cascade,
 role text not null check(role in ('admin','catalogue','inventory','sales','fulfilment','finance')),
 primary key(user_id,role)
);
create function public.has_staff_role(allowed text[]) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.staff_roles where user_id=auth.uid() and (role='admin' or role=any(allowed)))
$$;
create table public.organisations(id uuid primary key default gen_random_uuid(),name text not null,gstin text,created_at timestamptz not null default now());
create table public.organisation_members(organisation_id uuid references public.organisations(id),user_id uuid references auth.users(id),role text not null check(role in ('owner','buyer','viewer')),primary key(organisation_id,user_id));
create table public.categories(id uuid primary key default gen_random_uuid(),parent_id uuid references public.categories(id),name text not null,slug text not null unique);
create table public.brands(id uuid primary key default gen_random_uuid(),name text not null unique);
create table public.tax_categories(id uuid primary key default gen_random_uuid(),name text not null,hsn_code text not null,gst_rate numeric(5,2) not null check(gst_rate>=0 and gst_rate<=100),reviewed_at timestamptz);
create table public.products(id uuid primary key default gen_random_uuid(),category_id uuid not null references public.categories(id),brand_id uuid references public.brands(id),name text not null,slug text not null unique,description text not null default '',status text not null default 'draft' check(status in ('draft','review','published','archived')),created_at timestamptz not null default now());
create table public.product_variants(id uuid primary key default gen_random_uuid(),product_id uuid not null references public.products(id),sku text not null unique,mpn text,gtin text unique,specifications jsonb not null default '{}',price_inclusive numeric(14,2) not null check(price_inclusive>=0),tax_category_id uuid not null references public.tax_categories(id),warranty text not null default '',verified_at timestamptz,active boolean not null default false);
create table public.product_images(id uuid primary key default gen_random_uuid(),product_id uuid not null references public.products(id),variant_id uuid references public.product_variants(id),url text not null,alt text not null,sort_order integer not null default 0);
create table public.suppliers(id uuid primary key default gen_random_uuid(),name text not null,gstin text,contact_email text,terms text,active boolean not null default false);
create table public.supplier_offers(id uuid primary key default gen_random_uuid(),supplier_id uuid not null references public.suppliers(id),variant_id uuid not null references public.product_variants(id),supplier_sku text not null,cost_exclusive numeric(14,2) not null check(cost_exclusive>=0),reported_quantity integer not null check(reported_quantity>=0),confirmed_at timestamptz,valid_until timestamptz not null,lead_days integer check(lead_days>=0),status text not null check(status in ('unconfirmed','confirmed','expired')),unique(supplier_id,variant_id,supplier_sku));
create table public.warehouses(id uuid primary key default gen_random_uuid(),name text not null,state_code text not null,pincode text not null check(pincode ~ '^[1-9][0-9]{5}$'));
create table public.inventory_balances(warehouse_id uuid references public.warehouses(id),variant_id uuid references public.product_variants(id),physical integer not null default 0,reserved integer not null default 0,blocked integer not null default 0,primary key(warehouse_id,variant_id),check(physical>=0 and reserved>=0 and blocked>=0 and physical>=reserved+blocked));
create table public.orders(id uuid primary key default gen_random_uuid(),customer_id uuid not null references auth.users(id),organisation_id uuid references public.organisations(id),idempotency_key uuid not null,status text not null default 'awaiting_payment' check(status in ('awaiting_payment','paid','processing','shipped','delivered','cancelled','refund_pending','refunded')),currency text not null default 'INR' check(currency='INR'),total numeric(14,2) not null default 0 check(total>=0),shipping_total numeric(14,2) not null default 0 check(shipping_total>=0),address_snapshot jsonb not null,created_at timestamptz not null default now(),unique(customer_id,idempotency_key));
create table public.order_items(id uuid primary key default gen_random_uuid(),order_id uuid not null references public.orders(id),variant_id uuid not null references public.product_variants(id),sku_snapshot text not null,name_snapshot text not null,quantity integer not null check(quantity>0),unit_price_inclusive numeric(14,2) not null check(unit_price_inclusive>=0),hsn_snapshot text not null,gst_rate_snapshot numeric(5,2) not null,unique(order_id,variant_id));
create table public.stock_reservations(id uuid primary key default gen_random_uuid(),order_id uuid not null references public.orders(id),warehouse_id uuid not null,variant_id uuid not null,quantity integer not null check(quantity>0),expires_at timestamptz not null,status text not null default 'active' check(status in ('active','released','consumed')),foreign key(warehouse_id,variant_id) references public.inventory_balances(warehouse_id,variant_id),unique(order_id,warehouse_id,variant_id));
create table public.inventory_movements(id uuid primary key default gen_random_uuid(),warehouse_id uuid not null,variant_id uuid not null,physical_delta integer not null default 0,reserved_delta integer not null default 0,blocked_delta integer not null default 0,reason text not null,order_id uuid references public.orders(id),actor_id uuid references auth.users(id),created_at timestamptz not null default now(),foreign key(warehouse_id,variant_id) references public.inventory_balances(warehouse_id,variant_id));
create table public.payments(id uuid primary key default gen_random_uuid(),order_id uuid not null references public.orders(id),provider text not null,provider_order_id text unique,provider_payment_id text unique,amount numeric(14,2) not null check(amount>0),currency text not null check(currency='INR'),status text not null check(status in ('created','authorized','captured','failed','refunded')),created_at timestamptz not null default now());
create table public.webhook_events(id uuid primary key default gen_random_uuid(),provider text not null,event_id text not null,payload_hash text not null,status text not null default 'received' check(status in ('received','processed','failed')),received_at timestamptz not null default now(),processed_at timestamptz,unique(provider,event_id));
create table public.rfqs(id uuid primary key default gen_random_uuid(),customer_id uuid not null references auth.users(id),organisation_id uuid references public.organisations(id),notes text not null default '',status text not null default 'submitted' check(status in ('submitted','reviewing','quoted','accepted','closed')),created_at timestamptz not null default now());
create table public.rfq_items(id uuid primary key default gen_random_uuid(),rfq_id uuid not null references public.rfqs(id),variant_id uuid references public.product_variants(id),description text not null,quantity integer not null check(quantity>0));
create table public.quotations(id uuid primary key default gen_random_uuid(),rfq_id uuid not null references public.rfqs(id),version integer not null check(version>0),status text not null default 'draft' check(status in ('draft','issued','accepted','superseded','expired')),valid_until timestamptz not null,total numeric(14,2) not null check(total>=0),terms text not null default '',order_id uuid unique references public.orders(id),created_at timestamptz not null default now(),unique(rfq_id,version));
create table public.quotation_items(id uuid primary key default gen_random_uuid(),quotation_id uuid not null references public.quotations(id),variant_id uuid references public.product_variants(id),description_snapshot text not null,quantity integer not null check(quantity>0),unit_price_inclusive numeric(14,2) not null check(unit_price_inclusive>=0),tax_rate numeric(5,2) not null check(tax_rate>=0 and tax_rate<=100));
create table public.audit_logs(id uuid primary key default gen_random_uuid(),actor_id uuid references auth.users(id),action text not null,entity_type text not null,entity_id uuid,before_data jsonb,after_data jsonb,created_at timestamptz not null default now());

-- Deny anonymous/authenticated access by default, then explicitly grant read policies.
do $$ declare t text; begin
 foreach t in array array['profiles','staff_roles','organisations','organisation_members','categories','brands','tax_categories','products','product_variants','product_images','suppliers','supplier_offers','warehouses','inventory_balances','orders','order_items','stock_reservations','inventory_movements','payments','webhook_events','rfqs','rfq_items','quotations','quotation_items','audit_logs'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from anon, authenticated',t);
 execute format('grant select on public.%I to authenticated',t);
 execute format('grant all on public.%I to service_role',t);
 end loop;
end $$;
grant select on public.categories,public.brands,public.products,public.product_variants,public.product_images to anon;
create policy categories_read on public.categories for select to anon,authenticated using(true);
create policy brands_read on public.brands for select to anon,authenticated using(true);
create policy products_read on public.products for select to anon,authenticated using(status='published' or public.has_staff_role(array['catalogue']));
create policy variants_read on public.product_variants for select to anon,authenticated using((active and verified_at is not null and exists(select 1 from public.products p where p.id=product_id and p.status='published')) or public.has_staff_role(array['catalogue']));
create policy images_read on public.product_images for select to anon,authenticated using(exists(select 1 from public.products p where p.id=product_id and p.status='published') or public.has_staff_role(array['catalogue']));
create policy profiles_read on public.profiles for select to authenticated using(id=auth.uid() or public.has_staff_role(array['sales']));
create policy roles_read on public.staff_roles for select to authenticated using(user_id=auth.uid() or public.has_staff_role(array[]::text[]));
create policy membership_read on public.organisation_members for select to authenticated using(user_id=auth.uid() or public.has_staff_role(array['sales']));
create policy organisations_read on public.organisations for select to authenticated using(exists(select 1 from public.organisation_members m where m.organisation_id=id and m.user_id=auth.uid()) or public.has_staff_role(array['sales']));
create policy orders_read on public.orders for select to authenticated using(customer_id=auth.uid() or public.has_staff_role(array['sales','fulfilment','finance']));
create policy order_items_read on public.order_items for select to authenticated using(exists(select 1 from public.orders o where o.id=order_id));
create policy payments_read on public.payments for select to authenticated using(exists(select 1 from public.orders o where o.id=order_id));
create policy rfqs_read on public.rfqs for select to authenticated using(customer_id=auth.uid() or public.has_staff_role(array['sales']));
create policy rfq_items_read on public.rfq_items for select to authenticated using(exists(select 1 from public.rfqs r where r.id=rfq_id));
create policy quotes_read on public.quotations for select to authenticated using(exists(select 1 from public.rfqs r where r.id=rfq_id) and (status<>'draft' or public.has_staff_role(array['sales'])));
create policy quote_items_read on public.quotation_items for select to authenticated using(exists(select 1 from public.quotations q where q.id=quotation_id));
do $$ declare t text; begin
 foreach t in array array['suppliers','supplier_offers','warehouses','inventory_balances','stock_reservations','inventory_movements'] loop
 execute format('create policy operations_read on public.%I for select to authenticated using(public.has_staff_role(array[''inventory'',''fulfilment'']))',t);
 end loop;
end $$;
create policy tax_read on public.tax_categories for select to authenticated using(public.has_staff_role(array['finance','catalogue']));
create policy audit_read on public.audit_logs for select to authenticated using(public.has_staff_role(array[]::text[]));
create policy webhook_read on public.webhook_events for select to authenticated using(public.has_staff_role(array['finance']));

-- Append-only records even for trusted write paths; correction is a compensating movement.
create function public.reject_history_change() returns trigger language plpgsql set search_path='' as $$begin raise exception 'Append-only history: add a compensating entry';end$$;
create trigger inventory_history_immutable before update or delete on public.inventory_movements for each row execute function public.reject_history_change();
create trigger audit_history_immutable before update or delete on public.audit_logs for each row execute function public.reject_history_change();
create index variants_product_idx on public.product_variants(product_id);
create index orders_customer_idx on public.orders(customer_id,created_at desc);
create index rfqs_customer_idx on public.rfqs(customer_id,created_at desc);
create index reservations_expiry_idx on public.stock_reservations(expires_at) where status='active';
create index offers_variant_idx on public.supplier_offers(variant_id,valid_until);
create index movements_variant_idx on public.inventory_movements(variant_id,created_at);

-- Restricted backend primitive: caller MUST supply a verified authenticated customer,
-- validated address, and a server-computed shipping rate. Never expose service_role to a browser.
create function public.reserve_warehouse_order(p_customer uuid,p_items jsonb,p_warehouse uuid,p_key uuid,p_address jsonb,p_shipping numeric)
returns uuid language plpgsql security definer set search_path='' as $$
declare order_uuid uuid; line record; item record; requested integer; current_balance record; line_count integer:=0;
begin
 if p_customer is null or p_key is null or p_warehouse is null then raise exception 'Missing identity or idempotency key';end if;
 if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items)<1 or jsonb_array_length(p_items)>100 then raise exception 'Invalid item list';end if;
 if jsonb_typeof(p_address) is distinct from 'object' or coalesce(p_address->>'pincode','') !~ '^[1-9][0-9]{5}$' then raise exception 'Invalid address';end if;
 if p_shipping is null or p_shipping<0 then raise exception 'Shipping must be server validated';end if;
 perform pg_advisory_xact_lock(hashtextextended(p_customer::text||p_key::text,0));
 select id into order_uuid from public.orders where customer_id=p_customer and idempotency_key=p_key;
 if order_uuid is not null then return order_uuid;end if;
 if exists(select 1 from jsonb_array_elements(p_items) x where jsonb_typeof(x->'quantity') is distinct from 'number' or (x->>'quantity')::numeric<>trunc((x->>'quantity')::numeric) or (x->>'quantity')::numeric<1 or (x->>'quantity')::numeric>999) then raise exception 'Invalid quantity';end if;
 insert into public.orders(customer_id,idempotency_key,address_snapshot,total,shipping_total) values(p_customer,p_key,p_address,p_shipping,p_shipping) returning id into order_uuid;
 -- Group duplicate variants; deterministic lock order prevents reversed-cart deadlocks.
 for line in select (x->>'variant_id')::uuid variant_id,sum((x->>'quantity')::integer)::integer quantity from jsonb_array_elements(p_items) x group by (x->>'variant_id')::uuid order by (x->>'variant_id')::uuid loop
 requested:=line.quantity;
 select v.*,p.name,t.hsn_code,t.gst_rate into item from public.product_variants v join public.products p on p.id=v.product_id join public.tax_categories t on t.id=v.tax_category_id where v.id=line.variant_id and v.active and v.verified_at is not null and p.status='published' and t.reviewed_at is not null for share of v,p,t;
 if not found then raise exception 'Unverified or unavailable product';end if;
 select * into current_balance from public.inventory_balances where warehouse_id=p_warehouse and variant_id=line.variant_id for update;
 if not found or current_balance.physical-current_balance.reserved-current_balance.blocked<requested then raise exception 'Insufficient owned stock';end if;
 update public.inventory_balances set reserved=reserved+requested where warehouse_id=p_warehouse and variant_id=line.variant_id;
 insert into public.order_items(order_id,variant_id,sku_snapshot,name_snapshot,quantity,unit_price_inclusive,hsn_snapshot,gst_rate_snapshot) values(order_uuid,line.variant_id,item.sku,item.name,requested,item.price_inclusive,item.hsn_code,item.gst_rate);
 insert into public.stock_reservations(order_id,warehouse_id,variant_id,quantity,expires_at) values(order_uuid,p_warehouse,line.variant_id,requested,now()+interval '15 minutes');
 insert into public.inventory_movements(warehouse_id,variant_id,reserved_delta,reason,order_id,actor_id) values(p_warehouse,line.variant_id,requested,'Checkout reservation',order_uuid,p_customer);
 update public.orders set total=total+requested*item.price_inclusive where id=order_uuid;
 line_count:=line_count+1;
 end loop;
 if line_count=0 then raise exception 'No valid items';end if;
 return order_uuid;
end $$;
revoke all on function public.reserve_warehouse_order(uuid,jsonb,uuid,uuid,jsonb,numeric) from public,anon,authenticated;
grant execute on function public.reserve_warehouse_order(uuid,jsonb,uuid,uuid,jsonb,numeric) to service_role;
revoke all on function public.has_staff_role(text[]) from public;
grant execute on function public.has_staff_role(text[]) to anon,authenticated,service_role;
commit;
