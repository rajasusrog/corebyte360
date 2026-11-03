-- Product photographs only. Private service documents use separate protected storage.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values('product-media','product-media',true,5242880,array['image/jpeg','image/png','image/webp']);
create policy corebyte_product_media_insert on storage.objects for insert to authenticated with check(
 bucket_id='product-media' and (select private.has_staff_role(array[]::text[])) and split_part(name,'/',1)=(select auth.uid())::text
);
create policy corebyte_product_media_staff_read on storage.objects for select to authenticated using(
 bucket_id='product-media' and (select private.has_staff_role(array[]::text[]))
);
