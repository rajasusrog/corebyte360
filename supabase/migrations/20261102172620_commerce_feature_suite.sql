begin;
create or replace function private.validate_customer_build() returns trigger language plpgsql set search_path='' as $$
begin
 if jsonb_typeof(new.selection) is distinct from 'object' or octet_length(new.selection::text)>=10000 or (select count(*) from jsonb_each(new.selection)) not between 1 and 8 then raise exception 'Choose between one and eight components';end if;
 if exists(select 1 from jsonb_each(new.selection) item where jsonb_typeof(item.value)<>'string' or not exists(select 1 from public.reference_catalogue c where c.id=item.value#>>'{}' and c.category=case item.key when 'cpu' then 'Processors' when 'board' then 'Motherboards' when 'gpu' then 'Graphics Cards' when 'ram' then 'Memory' when 'storage' then 'Storage' when 'psu' then 'Power Supplies' when 'chassis' then 'PC Cases' when 'cooling' then 'Cooling' end)) then raise exception 'Unknown or mismatched build component';end if;
 return new;
end $$;
-- One-time, verified Google-account invitation. No role comes from user metadata.
create table private.staff_invitations(email text primary key check(email=lower(email)),role text not null check(role='admin'),claimed_by uuid references auth.users(id),claimed_at timestamptz);
alter table private.staff_invitations enable row level security;
revoke all on private.staff_invitations from public,anon,authenticated;
create function private.claim_store_invitation() returns boolean language plpgsql security definer set search_path='' as $$
declare who uuid:=auth.uid(); verified_email text; invitation private.staff_invitations;
begin
 if who is null then return false;end if;
 select lower(email) into verified_email from auth.users where id=who and email_confirmed_at is not null
 and exists(select 1 from auth.identities i where i.user_id=who and i.provider='google');
 if verified_email is null then return false;end if;
 select * into invitation from private.staff_invitations where email=verified_email and claimed_at is null for update;
 if not found then return false;end if;
 insert into public.staff_roles(user_id,role) values(who,invitation.role) on conflict do nothing;
 update private.staff_invitations set claimed_at=now(),claimed_by=who where email=verified_email;
 return true;
end $$;
revoke all on function private.claim_store_invitation() from public,anon;
grant execute on function private.claim_store_invitation() to authenticated;
create function public.claim_store_invitation() returns boolean language sql security invoker set search_path='' as $$select private.claim_store_invitation()$$;
revoke all on function public.claim_store_invitation() from public,anon;
grant execute on function public.claim_store_invitation() to authenticated;

create table public.catalogue_overrides(
 product_id text primary key references public.reference_catalogue(id),
 name text not null check(length(trim(name)) between 1 and 500),description text not null default '' check(length(description)<=5000),
 specifications jsonb not null default '{}' check(jsonb_typeof(specifications)='object' and octet_length(specifications::text)<50000),
 image text check(image is null or image ~ '^/images/' or image ~ '^https://[a-z0-9]+\.supabase\.co/storage/v1/object/public/product-media/'),
 selling_price numeric(14,2) check(selling_price>0),quantity integer not null default 0 check(quantity between 0 and 1000000),
 price_confirmed boolean not null default false,stock_confirmed boolean not null default false,published boolean not null default false,
 warranty text not null default '' check(length(warranty)<=2000),change_reason text not null check(length(trim(change_reason)) between 3 and 300),
 updated_at timestamptz not null default now(),check(not price_confirmed or selling_price is not null)
);
create table public.store_activity(id uuid primary key default gen_random_uuid(),actor_id uuid references auth.users(id),entity text not null,entity_id text not null,action text not null,before_data jsonb,after_data jsonb,created_at timestamptz not null default now());
create function private.audit_store_change() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.store_activity(actor_id,entity,entity_id,action,before_data,after_data)
 values(auth.uid(),tg_table_name,coalesce(to_jsonb(new)->>'product_id',to_jsonb(new)->>'id',to_jsonb(new)->>'key','record'),tg_op,case when tg_op='INSERT' then null else to_jsonb(old) end,to_jsonb(new));
 return new;
end $$;
revoke all on function private.audit_store_change() from public,anon,authenticated;
create function private.touch_store_row() returns trigger language plpgsql set search_path='' as $$begin new.updated_at=clock_timestamp();return new;end$$;
revoke all on function private.touch_store_row() from public,anon,authenticated;
create trigger touch_catalogue before update on public.catalogue_overrides for each row execute function private.touch_store_row();
create function private.validate_catalogue_specs() returns trigger language plpgsql set search_path='' as $$
begin
 if exists(select 1 from jsonb_each(new.specifications) item where jsonb_typeof(item.value)<>'string' or length(item.value#>>'{}')>2000 or item.key ~* '(source|retailer|supplier|url|price checked)' or (item.value#>>'{}') ~* '(https?://|www\.)') then raise exception 'Customer specifications must not contain supplier references or links';end if;
 return new;
end$$;
revoke all on function private.validate_catalogue_specs() from public,anon,authenticated;
create trigger validate_catalogue_specs before insert or update on public.catalogue_overrides for each row execute function private.validate_catalogue_specs();
create trigger audit_catalogue after insert or update on public.catalogue_overrides for each row execute function private.audit_store_change();
create trigger immutable_store_activity before update or delete on public.store_activity for each row execute function public.reject_history_change();

create table public.benchmark_results(
 id uuid primary key default gen_random_uuid(),cpu_id text not null references public.reference_catalogue(id),gpu_id text not null references public.reference_catalogue(id),
 game text not null check(length(trim(game)) between 2 and 120),resolution text not null check(resolution in ('1920x1080','2560x1440','3840x2160')),preset text not null check(length(trim(preset)) between 2 and 80),
 ram_gb integer not null check(ram_gb between 4 and 1024),average_fps numeric(9,2) not null check(average_fps>0),low_fps numeric(9,2) not null check(low_fps>0 and low_fps<=average_fps),
 cpu_frame_ms numeric(9,3) check(cpu_frame_ms>0),gpu_frame_ms numeric(9,3) check(gpu_frame_ms>0),
 settings jsonb not null check(jsonb_typeof(settings)='object' and octet_length(settings::text)<10000),
 methodology text not null check(length(trim(methodology)) between 24 and 3000),test_system text not null check(length(trim(test_system)) between 12 and 1000),
 evidence_kind text not null check(evidence_kind in ('measured','estimate')),rights_basis text not null check(length(trim(rights_basis)) between 12 and 1000),
 tested_on date not null check(tested_on<=current_date),published boolean not null default false,created_at timestamptz not null default now()
);
create function private.validate_benchmark_parts() returns trigger language plpgsql set search_path='' as $$
begin
 if not exists(select 1 from public.reference_catalogue where id=new.cpu_id and category='Processors') or not exists(select 1 from public.reference_catalogue where id=new.gpu_id and category='Graphics Cards') then raise exception 'Benchmark CPU/GPU categories do not match';end if;
 return new;
end$$;
revoke all on function private.validate_benchmark_parts() from public,anon,authenticated;
create trigger validate_benchmark_parts before insert or update on public.benchmark_results for each row execute function private.validate_benchmark_parts();
create trigger audit_benchmarks after insert or update on public.benchmark_results for each row execute function private.audit_store_change();

create table public.shared_builds(
 id uuid primary key default gen_random_uuid(),user_id uuid not null default auth.uid() references auth.users(id),share_token uuid not null default gen_random_uuid() unique,
 name text not null check(length(trim(name)) between 1 and 80),selection jsonb not null check(jsonb_typeof(selection)='object'),
 expires_at timestamptz not null default now()+interval '30 days',revoked boolean not null default false,created_at timestamptz not null default now()
);
create trigger validate_shared_build before insert or update on public.shared_builds for each row execute function private.validate_customer_build();
create function private.read_shared_build(token uuid) returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('name',name,'selection',selection,'expires_at',expires_at) from public.shared_builds where share_token=token and expires_at>now() and not revoked
$$;
revoke all on function private.read_shared_build(uuid) from public;
grant execute on function private.read_shared_build(uuid) to anon,authenticated;
create function public.read_shared_build(token uuid) returns jsonb language sql stable security invoker set search_path='' as $$select private.read_shared_build(token)$$;
revoke all on function public.read_shared_build(uuid) from public;
grant execute on function public.read_shared_build(uuid) to anon,authenticated;

create table public.product_alerts(
 id uuid primary key default gen_random_uuid(),user_id uuid not null default auth.uid() references auth.users(id),product_id text not null references public.reference_catalogue(id),
 kind text not null check(kind in ('stock','price')),target_price numeric(14,2),consent boolean not null check(consent),created_at timestamptz not null default now(),
 unique(user_id,product_id,kind),check((kind='price' and target_price>0) or (kind='stock' and target_price is null))
);
create table public.customer_notifications(
 id uuid primary key default gen_random_uuid(),user_id uuid not null references auth.users(id),product_id text references public.reference_catalogue(id),
 title text not null,message text not null,seen boolean not null default false,event_key text not null,created_at timestamptz not null default now(),unique(user_id,event_key)
);
create function private.catalogue_alert_notifications() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if not new.published then return new;end if;
 insert into public.customer_notifications(user_id,product_id,title,message,event_key)
 select a.user_id,new.product_id,case a.kind when 'stock' then 'Product is back in stock' else 'Your price target was reached' end,
 new.name||case a.kind when 'stock' then ' is available. Confirm delivery and final pricing before purchase.' else ' has reached your selected price. Check the current quotation before purchase.' end,
 new.product_id||':'||a.kind||':'||new.updated_at::text
 from public.product_alerts a where a.product_id=new.product_id and a.consent and
 ((a.kind='stock' and new.stock_confirmed and new.quantity>0 and (tg_op='INSERT' or not old.published or not old.stock_confirmed or old.quantity=0)) or
 (a.kind='price' and new.price_confirmed and new.selling_price<=a.target_price and (tg_op='INSERT' or not old.published or not old.price_confirmed or old.selling_price>a.target_price)))
 on conflict do nothing;
 return new;
end$$;
revoke all on function private.catalogue_alert_notifications() from public,anon,authenticated;
create trigger catalogue_alerts after insert or update on public.catalogue_overrides for each row execute function private.catalogue_alert_notifications();

create table public.support_tickets(
 id uuid primary key default gen_random_uuid(),user_id uuid not null default auth.uid() references auth.users(id),
 type text not null check(type in ('General support','Warranty','Repair')),product_id text references public.reference_catalogue(id),order_id uuid references public.orders(id),
 subject text not null check(length(trim(subject)) between 3 and 160),details text not null check(length(trim(details)) between 15 and 5000),
 status text not null default 'open' check(status in ('open','reviewing','awaiting_customer','resolved','closed')),staff_response text not null default '' check(length(staff_response)<=5000),
 created_at timestamptz not null default now(),updated_at timestamptz not null default now()
);
create trigger touch_ticket before update on public.support_tickets for each row execute function private.touch_store_row();
create table public.product_questions(
 id uuid primary key default gen_random_uuid(),user_id uuid not null default auth.uid() references auth.users(id),product_id text not null references public.reference_catalogue(id),
 question text not null check(length(trim(question)) between 10 and 1000),answer text not null default '' check(length(answer)<=3000),
 status text not null default 'pending' check(status in ('pending','approved','rejected')),created_at timestamptz not null default now()
);
create table public.product_reviews(
 id uuid primary key default gen_random_uuid(),user_id uuid not null default auth.uid() references auth.users(id),product_id text not null references public.reference_catalogue(id),
 order_item_id uuid not null references public.order_items(id),rating integer not null check(rating between 1 and 5),title text not null check(length(trim(title)) between 3 and 120),
 body text not null check(length(trim(body)) between 15 and 3000),status text not null default 'pending' check(status in ('pending','approved','rejected')),created_at timestamptz not null default now(),unique(user_id,order_item_id)
);
create function private.validate_verified_review() returns trigger language plpgsql set search_path='' as $$
begin
 if tg_op='UPDATE' and (new.user_id is distinct from old.user_id or new.product_id is distinct from old.product_id or new.order_item_id is distinct from old.order_item_id) then raise exception 'Review identity is immutable';end if;
 if not exists(select 1 from public.order_items i join public.orders o on o.id=i.order_id where i.id=new.order_item_id and o.customer_id=new.user_id and o.status='delivered' and i.sku_snapshot=new.product_id) then raise exception 'A delivered purchase of this exact product is required';end if;
 return new;
end$$;
revoke all on function private.validate_verified_review() from public,anon,authenticated;
create trigger verified_review before insert or update on public.product_reviews for each row execute function private.validate_verified_review();

create table public.sales_quotes(
 id uuid primary key default gen_random_uuid(),enquiry_id uuid not null references public.customer_enquiries(id),version integer not null check(version>0),
 lines jsonb not null check(jsonb_typeof(lines)='array' and jsonb_array_length(lines) between 1 and 100 and octet_length(lines::text)<100000),
 shipping numeric(14,2) not null default 0 check(shipping>=0),total numeric(14,2) not null default 0,
 valid_until date not null,terms text not null default '' check(length(terms)<=5000),
 status text not null default 'draft' check(status in ('draft','issued','accepted','declined','superseded')),
 created_at timestamptz not null default now(),unique(enquiry_id,version)
);
create function private.validate_sales_quote() returns trigger language plpgsql set search_path='' as $$
declare item jsonb; subtotal numeric:=0;
begin
 if tg_op='UPDATE' and old.status<>'draft' and (new.lines is distinct from old.lines or new.shipping is distinct from old.shipping or new.valid_until is distinct from old.valid_until or new.terms is distinct from old.terms or new.enquiry_id<>old.enquiry_id or new.version<>old.version) then raise exception 'Issued quotation is immutable; create a new version';end if;
 for item in select value from jsonb_array_elements(new.lines) loop
  if jsonb_typeof(item->'name') is distinct from 'string' or length(trim(item->>'name')) not between 1 and 500 or jsonb_typeof(item->'qty') is distinct from 'number' or jsonb_typeof(item->'price') is distinct from 'number' or (item->>'qty')::numeric not between 1 and 9999 or trunc((item->>'qty')::numeric)<>(item->>'qty')::numeric or (item->>'price')::numeric not between 0 and 100000000 then raise exception 'Invalid quotation line';end if;
  subtotal:=subtotal+(item->>'qty')::numeric*(item->>'price')::numeric;
 end loop;
 new.total:=round(subtotal+new.shipping,2);
 if new.status='issued' and (new.total<=0 or new.valid_until<(now() at time zone 'Asia/Kolkata')::date or exists(select 1 from jsonb_array_elements(new.lines) x where (x->>'price')::numeric<=0)) then raise exception 'Issuing requires confirmed positive line prices and a current validity date';end if;
 return new;
end$$;
revoke all on function private.validate_sales_quote() from public,anon,authenticated;
create trigger validate_sales_quote before insert or update on public.sales_quotes for each row execute function private.validate_sales_quote();
create trigger audit_sales_quote after insert or update on public.sales_quotes for each row execute function private.audit_store_change();
create function private.respond_sales_quote(quote_id uuid,decision text) returns text language plpgsql security definer set search_path='' as $$
declare quote public.sales_quotes;
begin
 if auth.uid() is null or decision not in ('accepted','declined') then raise exception 'Invalid response';end if;
 select q.* into quote from public.sales_quotes q join public.customer_enquiries e on e.id=q.enquiry_id where q.id=quote_id and e.user_id=auth.uid() for update of q;
 if not found or quote.status<>'issued' or quote.valid_until<(now() at time zone 'Asia/Kolkata')::date then raise exception 'Quotation is unavailable, expired or already answered';end if;
 update public.sales_quotes set status=decision where id=quote_id;return decision;
end$$;
revoke all on function private.respond_sales_quote(uuid,text) from public,anon;
grant execute on function private.respond_sales_quote(uuid,text) to authenticated;
create function public.respond_sales_quote(quote_id uuid,decision text) returns text language sql security invoker set search_path='' as $$select private.respond_sales_quote(quote_id,decision)$$;
revoke all on function public.respond_sales_quote(uuid,text) from public,anon;
grant execute on function public.respond_sales_quote(uuid,text) to authenticated;

create table public.order_shipments(
 id uuid primary key default gen_random_uuid(),order_id uuid not null references public.orders(id),carrier text not null check(length(trim(carrier)) between 2 and 100),
 tracking_number text not null check(length(trim(tracking_number)) between 2 and 150),tracking_url text check(tracking_url ~ '^https://[^[:space:]]+$'),
 status text not null check(status in ('packed','shipped','out_for_delivery','delivered','exception')),events jsonb not null default '[]' check(jsonb_typeof(events)='array' and octet_length(events::text)<20000),
 updated_at timestamptz not null default now()
);
create trigger touch_shipment before update on public.order_shipments for each row execute function private.touch_store_row();
create trigger audit_shipment after insert or update on public.order_shipments for each row execute function private.audit_store_change();
create table public.order_documents(
 id uuid primary key default gen_random_uuid(),order_id uuid not null references public.orders(id),kind text not null check(kind in ('invoice','warranty','order_summary')),
 document_number text not null check(length(trim(document_number)) between 1 and 100),payload jsonb not null check(jsonb_typeof(payload)='object' and octet_length(payload::text)<100000),issued_at timestamptz not null default now()
);
create trigger immutable_order_document before update or delete on public.order_documents for each row execute function public.reject_history_change();
create table public.store_settings(key text primary key check(key in ('business','payments','shipping','notifications')),value jsonb not null default '{}' check(jsonb_typeof(value)='object' and octet_length(value::text)<10000),updated_at timestamptz not null default now());
insert into public.store_settings(key,value) values('business','{"status":"required"}'),('payments','{"provider":"not_selected","status":"not_configured"}'),('shipping','{"provider":"not_selected","status":"not_configured"}'),('notifications','{"in_app":true,"email":"not_configured"}');
create trigger audit_settings after insert or update on public.store_settings for each row execute function private.audit_store_change();

-- Explicit grants and RLS on every new public table.
do $$declare t text;begin
 foreach t in array array['catalogue_overrides','store_activity','benchmark_results','shared_builds','product_alerts','customer_notifications','support_tickets','product_questions','product_reviews','sales_quotes','order_shipments','order_documents','store_settings'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from public,anon,authenticated',t);
  execute format('grant all on public.%I to service_role',t);
 end loop;
end$$;
grant select(product_id,name,description,specifications,image,selling_price,quantity,price_confirmed,stock_confirmed,published,warranty,updated_at) on public.catalogue_overrides to anon,authenticated;
grant select on public.benchmark_results,public.product_questions,public.product_reviews to anon,authenticated;
grant insert,update on public.catalogue_overrides,public.benchmark_results to authenticated;
create policy catalogue_overlay_read on public.catalogue_overrides for select to anon,authenticated using(published or (select private.has_staff_role(array[]::text[])));
create policy catalogue_overlay_insert on public.catalogue_overrides for insert to authenticated with check((select private.has_staff_role(array[]::text[])));
create policy catalogue_overlay_update on public.catalogue_overrides for update to authenticated using((select private.has_staff_role(array[]::text[]))) with check((select private.has_staff_role(array[]::text[])));
create policy benchmark_read on public.benchmark_results for select to anon,authenticated using(published or (select private.has_staff_role(array[]::text[])));
create policy benchmark_insert on public.benchmark_results for insert to authenticated with check((select private.has_staff_role(array[]::text[])));
create policy benchmark_update on public.benchmark_results for update to authenticated using((select private.has_staff_role(array[]::text[]))) with check((select private.has_staff_role(array[]::text[])));
grant select on public.store_activity,public.store_settings to authenticated;
grant update on public.store_settings to authenticated;
create policy activity_staff on public.store_activity for select to authenticated using((select private.has_staff_role(array[]::text[])));
create policy settings_staff on public.store_settings for all to authenticated using((select private.has_staff_role(array[]::text[]))) with check((select private.has_staff_role(array[]::text[])));

grant select,insert,delete on public.shared_builds,public.product_alerts to authenticated;
revoke insert on public.shared_builds from authenticated;
grant insert(user_id,name,selection) on public.shared_builds to authenticated;
grant update(revoked) on public.shared_builds to authenticated;
create policy shared_owner on public.shared_builds for all to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create policy alerts_owner on public.product_alerts for all to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
grant select on public.customer_notifications to authenticated;
grant update(seen) on public.customer_notifications to authenticated;
create policy notifications_owner on public.customer_notifications for all to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));

grant select on public.support_tickets to authenticated;
grant insert(user_id,type,product_id,order_id,subject,details) on public.support_tickets to authenticated;
grant update(status,staff_response) on public.support_tickets to authenticated;
create policy tickets_read on public.support_tickets for select to authenticated using(user_id=(select auth.uid()) or (select private.has_staff_role(array[]::text[])));
create policy tickets_insert on public.support_tickets for insert to authenticated with check(user_id=(select auth.uid()) and (order_id is null or exists(select 1 from public.orders o where o.id=order_id and o.customer_id=(select auth.uid()))));
create policy tickets_staff_update on public.support_tickets for update to authenticated using((select private.has_staff_role(array[]::text[]))) with check((select private.has_staff_role(array[]::text[])));
grant insert(user_id,product_id,question) on public.product_questions to authenticated;
grant insert(user_id,product_id,order_item_id,rating,title,body) on public.product_reviews to authenticated;
grant update(status,answer) on public.product_questions to authenticated;
grant update(status) on public.product_reviews to authenticated;
create policy questions_read on public.product_questions for select to anon,authenticated using(status='approved' or user_id=(select auth.uid()) or (select private.has_staff_role(array[]::text[])));
create policy questions_insert on public.product_questions for insert to authenticated with check(user_id=(select auth.uid()) and status='pending' and answer='');
create policy questions_moderate on public.product_questions for update to authenticated using((select private.has_staff_role(array[]::text[]))) with check((select private.has_staff_role(array[]::text[])));
create policy reviews_read on public.product_reviews for select to anon,authenticated using(status='approved' or user_id=(select auth.uid()) or (select private.has_staff_role(array[]::text[])));
create policy reviews_insert on public.product_reviews for insert to authenticated with check(user_id=(select auth.uid()) and status='pending');
create policy reviews_moderate on public.product_reviews for update to authenticated using((select private.has_staff_role(array[]::text[]))) with check((select private.has_staff_role(array[]::text[])));

grant select,insert,update on public.sales_quotes,public.order_shipments to authenticated;
create policy sales_quotes_read on public.sales_quotes for select to authenticated using((select private.has_staff_role(array[]::text[])) or (status<>'draft' and exists(select 1 from public.customer_enquiries e where e.id=enquiry_id and e.user_id=(select auth.uid()))));
create policy sales_quotes_insert on public.sales_quotes for insert to authenticated with check((select private.has_staff_role(array[]::text[])) and status in ('draft','issued'));
create policy sales_quotes_update on public.sales_quotes for update to authenticated using((select private.has_staff_role(array[]::text[]))) with check((select private.has_staff_role(array[]::text[])));
create policy shipment_read on public.order_shipments for select to authenticated using((select private.has_staff_role(array[]::text[])) or exists(select 1 from public.orders o where o.id=order_id and o.customer_id=(select auth.uid())));
create policy shipment_staff_insert on public.order_shipments for insert to authenticated with check((select private.has_staff_role(array[]::text[])));
create policy shipment_staff_update on public.order_shipments for update to authenticated using((select private.has_staff_role(array[]::text[]))) with check((select private.has_staff_role(array[]::text[])));
grant select on public.order_documents to authenticated;
create policy documents_read on public.order_documents for select to authenticated using((select private.has_staff_role(array[]::text[])) or exists(select 1 from public.orders o where o.id=order_id and o.customer_id=(select auth.uid())));
grant update(status) on public.customer_enquiries to authenticated;
create policy enquiries_admin_update on public.customer_enquiries for update to authenticated using((select private.has_staff_role(array[]::text[]))) with check((select private.has_staff_role(array[]::text[])));
create index shared_builds_owner_idx on public.shared_builds(user_id);
create index alerts_product_idx on public.product_alerts(product_id);
create index notifications_owner_idx on public.customer_notifications(user_id,created_at desc);
create index tickets_owner_idx on public.support_tickets(user_id,created_at desc);
create index questions_product_idx on public.product_questions(product_id,status);
create index reviews_product_idx on public.product_reviews(product_id,status);
create index quotes_enquiry_idx on public.sales_quotes(enquiry_id);
create index shipments_order_idx on public.order_shipments(order_id);
create index documents_order_idx on public.order_documents(order_id);
create index benchmarks_match_idx on public.benchmark_results(cpu_id,gpu_id,resolution) where published;
commit;
