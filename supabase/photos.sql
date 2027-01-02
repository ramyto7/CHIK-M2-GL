-- ============================================================
-- CHIK - photos des plats (facultatif).
-- Permet d'envoyer des photos depuis /admin. À exécuter après migr_01.sql.
-- ============================================================
begin;

insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do update set public = true;

create policy "chik photos lecture" on storage.objects for select to anon, authenticated
  using (bucket_id = 'product-images');
create policy "chik photos ajout" on storage.objects for insert to authenticated
  with check (bucket_id = 'product-images' and public.my_role() = 'admin');

commit;
