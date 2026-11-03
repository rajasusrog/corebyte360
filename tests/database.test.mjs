import{test}from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{PGlite}from'@electric-sql/pglite';
test('PostgreSQL foundation: migration, stock transactions, idempotency and RLS',async()=>{
 const db=new PGlite();try{
 await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;grant usage on schema auth,public to anon,authenticated,service_role;grant execute on function auth.uid() to anon,authenticated,service_role;`);
 await db.exec(await readFile(new URL('../supabase/migrations/20261102152140_corebyte_foundation.sql',import.meta.url),'utf8'));
 const customer='10000000-0000-0000-0000-000000000001',other='10000000-0000-0000-0000-000000000002',category='20000000-0000-0000-0000-000000000001',tax='30000000-0000-0000-0000-000000000001',product='40000000-0000-0000-0000-000000000001',variant='50000000-0000-0000-0000-000000000001',warehouse='60000000-0000-0000-0000-000000000001',key='70000000-0000-0000-0000-000000000001';
 await db.exec(`insert into auth.users values('${customer}'),('${other}');insert into public.categories(id,name,slug) values('${category}','Test','test');insert into public.tax_categories(id,name,hsn_code,gst_rate,reviewed_at) values('${tax}','TEST ONLY','TEST',18,now());insert into public.products(id,category_id,name,slug,status) values('${product}','${category}','Verified test PC','test-pc','published');insert into public.product_variants(id,product_id,sku,price_inclusive,tax_category_id,verified_at,active) values('${variant}','${product}','TEST-001',1180,'${tax}',now(),true);insert into public.warehouses(id,name,state_code,pincode) values('${warehouse}','Test','33','600001');insert into public.inventory_balances(warehouse_id,variant_id,physical) values('${warehouse}','${variant}',2);`);
 const reserve=async(k,qty)=>{await db.exec('set role service_role');return (await db.query(`select public.reserve_warehouse_order($1,$2::jsonb,$3,$4,$5::jsonb,$6) id`,[customer,JSON.stringify([{variant_id:variant,quantity:qty}]),warehouse,k,JSON.stringify({pincode:'600001'}),50])).rows[0].id;};
 const order=await reserve(key,1);assert.equal(await reserve(key,1),order,'Retry returns same order');
 await assert.rejects(()=>reserve('70000000-0000-0000-0000-000000000002',2),/Insufficient owned stock/);
 await assert.rejects(()=>reserve('70000000-0000-0000-0000-000000000003',1.5),/Invalid quantity/);
 await db.exec('reset role');
 assert.equal((await db.query('select count(*)::int n from public.orders')).rows[0].n,1,'Failed checkout rolls back order');
 assert.equal((await db.query('select reserved from public.inventory_balances')).rows[0].reserved,1,'Retry and failed checkouts do not double reserve');
 assert.equal(Number((await db.query('select total from public.orders')).rows[0].total),1230,'Server price plus validated shipping');
 await assert.rejects(()=>db.exec(`update public.inventory_movements set reason='tampered'`),/Append-only/);
 await db.exec(`set role authenticated;select set_config('request.jwt.claim.sub','${customer}',false);`);
 assert.equal((await db.query('select count(*)::int n from public.orders')).rows[0].n,1);
 await assert.rejects(()=>db.exec(`update public.orders set total=1`),/permission denied/);
 await assert.rejects(()=>db.exec(`insert into public.staff_roles values('${customer}','admin')`),/permission denied/);
 await assert.rejects(()=>db.query(`select public.reserve_warehouse_order($1,$2::jsonb,$3,$4,$5::jsonb,0)`,[customer,'[]',warehouse,key,'{}']),/permission denied/);
 await db.exec(`select set_config('request.jwt.claim.sub','${other}',false);`);
 assert.equal((await db.query('select count(*)::int n from public.orders')).rows[0].n,0,'Other customer cannot read order');
 assert.equal((await db.query('select count(*)::int n from public.order_items')).rows[0].n,0,'Other customer cannot read line snapshots');
 assert.equal((await db.query('select count(*)::int n from public.inventory_balances')).rows[0].n,0,'Customer cannot read internal stock');
 await db.exec('reset role;set role anon;');assert.equal((await db.query('select count(*)::int n from public.product_variants')).rows[0].n,1,'Published verified catalogue is readable');
 await assert.rejects(()=>db.query('select * from public.orders'),/permission denied/);
 }finally{await db.close();}
});
