begin;
alter policy profiles_read on public.profiles using(id=(select auth.uid()) or (select private.has_staff_role(array['sales'])));
alter policy roles_read on public.staff_roles using(user_id=(select auth.uid()) or (select private.has_staff_role(array[]::text[])));
alter policy membership_read on public.organisation_members using(user_id=(select auth.uid()) or (select private.has_staff_role(array['sales'])));
alter policy organisations_read on public.organisations using(exists(select 1 from public.organisation_members m where m.organisation_id=organisations.id and m.user_id=(select auth.uid())) or (select private.has_staff_role(array['sales'])));
alter policy orders_read on public.orders using(customer_id=(select auth.uid()) or (select private.has_staff_role(array['sales','fulfilment','finance'])));
alter policy rfqs_read on public.rfqs using(customer_id=(select auth.uid()) or (select private.has_staff_role(array['sales'])));
commit;
