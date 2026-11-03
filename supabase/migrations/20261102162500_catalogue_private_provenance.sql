-- Supplier provenance is retained for operators, never exposed to customer APIs.
create table private.reference_catalogue_sources (
 product_id text primary key references public.reference_catalogue(id) on delete cascade,
 source_url text not null,
 observed_at date
);
alter table private.reference_catalogue_sources enable row level security;
revoke all on private.reference_catalogue_sources from public, anon, authenticated;
insert into private.reference_catalogue_sources(product_id,source_url,observed_at)
 select id,source_url,observed_at from public.reference_catalogue where source_url is not null;
update public.reference_catalogue set source_url=null where source_url is not null;
alter table public.reference_catalogue add constraint customer_catalogue_has_no_supplier_url check(source_url is null);
