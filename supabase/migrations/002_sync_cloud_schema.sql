-- ============================================================
-- CHIK19 - Safe Non-Destructive Sync Migration for Supabase Cloud
-- Project: https://axbapwvfoqjbkrechkfo.supabase.co
-- Run in Supabase Dashboard -> SQL Editor.
-- Preserves ALL existing tables and data (never drops anything).
-- ============================================================

begin;

-- 1. Safely extend existing public.categories (preserves existing 3 rows)
alter table public.categories
  add column if not exists slug text,
  add column if not exists icon text not null default 'Utensils',
  add column if not exists image_url text,
  add column if not exists is_active boolean not null default true,
  add column if not exists created_at timestamptz not null default now();

-- Backfill slug from name for existing rows
update public.categories
set slug = trim(both '-' from regexp_replace(lower(name), '[^a-z0-9]+', '-', 'g'))
where slug is null or slug = '';

-- Enforce uniqueness & not-null once backfilled
alter table public.categories
  alter column slug set not null;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'categories_slug_key'
  ) then
    alter table public.categories add constraint categories_slug_key unique (slug);
  end if;
end $$;

-- 2. Create public.products if missing (and copy existing public.dishes rows safely)
create table if not exists public.products (
  id                uuid primary key default gen_random_uuid(),
  category_id       uuid not null references public.categories (id) on delete restrict,
  name              text not null unique,
  description       text not null default '',
  price             numeric(10, 2) not null check (price >= 0),
  image_url         text,
  is_available      boolean not null default true,
  ingredients       text[] not null default '{}',
  prep_time_minutes int check (prep_time_minutes is null or prep_time_minutes > 0),
  tag               text,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index if not exists idx_products_category_id on public.products (category_id);
create index if not exists idx_products_available on public.products (is_available);

-- Copy any existing dishes into products without overwriting existing rows
do $$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'dishes'
  ) then
    insert into public.products (id, category_id, name, description, price, image_url, is_available)
    select d.id, d.category_id, d.name, coalesce(d.description, ''), d.price, d.image_url, d.is_available
    from public.dishes d
    on conflict (id) do nothing;
  end if;
end $$;

-- 3. Create public.tables if missing
create table if not exists public.tables (
  id           uuid primary key default gen_random_uuid(),
  table_number int not null unique check (table_number between 1 and 200),
  label        text,
  qr_code_path text,
  is_active    boolean not null default true,
  created_at   timestamptz not null default now()
);

insert into public.tables (table_number, label, qr_code_path, is_active)
select n, 'Table ' || n, '/menu?table=' || n, true
from generate_series(1, 12) as n
on conflict (table_number) do nothing;

-- 4. Create public.daily_specials if missing
create table if not exists public.daily_specials (
  id            uuid primary key default gen_random_uuid(),
  product_id    uuid not null references public.products (id) on delete cascade,
  title         text,
  description   text,
  special_price numeric(10, 2) check (special_price is null or special_price >= 0),
  is_active     boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists idx_daily_specials_active on public.daily_specials (is_active);

-- 5. Enable RLS & Grants for new tables
grant select on public.categories, public.products, public.tables, public.daily_specials to anon, authenticated;
grant insert, update, delete on public.categories, public.products, public.tables, public.daily_specials to authenticated;

alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.tables enable row level security;
alter table public.daily_specials enable row level security;

drop policy if exists "public_read_active_categories" on public.categories;
create policy "public_read_active_categories"
  on public.categories for select to anon, authenticated
  using (is_active = true or public.my_role() = 'admin');

drop policy if exists "public_read_available_products" on public.products;
create policy "public_read_available_products"
  on public.products for select to anon, authenticated
  using (is_available = true or public.my_role() = 'admin');

drop policy if exists "public_read_active_tables" on public.tables;
create policy "public_read_active_tables"
  on public.tables for select to anon, authenticated
  using (is_active = true or public.my_role() = 'admin');

drop policy if exists "public_read_active_specials" on public.daily_specials;
create policy "public_read_active_specials"
  on public.daily_specials for select to anon, authenticated
  using (is_active = true or public.my_role() = 'admin');

drop policy if exists "admin_manage_products" on public.products;
create policy "admin_manage_products"
  on public.products for all to authenticated
  using (public.my_role() = 'admin')
  with check (public.my_role() = 'admin');

drop policy if exists "admin_manage_tables" on public.tables;
create policy "admin_manage_tables"
  on public.tables for all to authenticated
  using (public.my_role() = 'admin')
  with check (public.my_role() = 'admin');

drop policy if exists "admin_manage_specials" on public.daily_specials;
create policy "admin_manage_specials"
  on public.daily_specials for all to authenticated
  using (public.my_role() = 'admin')
  with check (public.my_role() = 'admin');

-- 6. Ensure public storage bucket product-images exists
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do update set public = true;

drop policy if exists "public_read_product_images" on storage.objects;
create policy "public_read_product_images"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'product-images');

drop policy if exists "admin_upload_product_images" on storage.objects;
create policy "admin_upload_product_images"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'product-images' and public.my_role() = 'admin');

drop policy if exists "admin_update_product_images" on storage.objects;
create policy "admin_update_product_images"
  on storage.objects for update to authenticated
  using (bucket_id = 'product-images' and public.my_role() = 'admin');

drop policy if exists "admin_delete_product_images" on storage.objects;
create policy "admin_delete_product_images"
  on storage.objects for delete to authenticated
  using (bucket_id = 'product-images' and public.my_role() = 'admin');

commit;
