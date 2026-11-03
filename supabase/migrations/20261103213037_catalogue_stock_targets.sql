create table if not exists private.catalogue_stock_targets (
 product_id text primary key check (product_id ~ '^CB360-[A-Za-z0-9-]+$'),
 tier text not null check (tier in ('specialist','high_value','core','regular','fast_moving')),
 target_quantity integer not null check (target_quantity between 1 and 50),
 override_quantity integer check (override_quantity between 0 and 9999)
);
alter table private.catalogue_stock_targets enable row level security;
revoke all on private.catalogue_stock_targets from public, anon, authenticated;
grant select, insert, update on private.catalogue_stock_targets to service_role;
