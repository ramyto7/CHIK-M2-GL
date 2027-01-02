-- ============================================================
-- CHIK19 - QR Code Digital Menu & Food Catalog Management
-- Run in Supabase SQL Editor on your project.
-- ============================================================

begin;

-- ============================================================
-- 1. TABLES
-- ============================================================

create table if not exists public.staff (
  user_id   uuid primary key references auth.users (id) on delete cascade,
  full_name text not null,
  role      text not null check (role in ('admin', 'waiter', 'kitchen', 'cashier')),
  created_at timestamptz not null default now()
);

create table if not exists public.categories (
  id         uuid primary key default gen_random_uuid(),
  name       text not null unique,
  slug       text not null unique,
  icon       text not null default 'Utensils',
  image_url  text,
  position   int not null default 0,
  is_active  boolean not null default true,
  created_at timestamptz not null default now()
);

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

create table if not exists public.tables (
  id           uuid primary key default gen_random_uuid(),
  table_number int not null unique check (table_number between 1 and 200),
  label        text,
  qr_code_path text,
  is_active    boolean not null default true,
  created_at   timestamptz not null default now()
);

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

create table if not exists public.orders (
  id             uuid primary key default gen_random_uuid(),
  order_number   int generated always as identity,
  table_id       uuid references public.tables (id) on delete set null,
  table_number   int not null check (table_number between 1 and 200),
  status         text not null default 'PENDING'
                 check (status in ('PENDING', 'ACCEPTED', 'PREPARING', 'READY', 'SERVED', 'CANCELLED')),
  note           text,
  total_amount   numeric(10, 2) not null default 0,
  tracking_token uuid not null default gen_random_uuid(),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index if not exists idx_orders_status on public.orders (status);
create index if not exists idx_orders_table_number on public.orders (table_number);

create table if not exists public.order_items (
  id           uuid primary key default gen_random_uuid(),
  order_id     uuid not null references public.orders (id) on delete cascade,
  product_id   uuid references public.products (id) on delete set null,
  product_name text not null,
  unit_price   numeric(10, 2) not null check (unit_price >= 0),
  quantity     int not null check (quantity between 1 and 99),
  remark       text not null default ''
);
create index if not exists idx_order_items_order_id on public.order_items (order_id);

-- ============================================================
-- 2. HELPER FUNCTIONS & PUBLIC ORDER RPCs
-- ============================================================

create or replace function public.my_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select role from public.staff where user_id = auth.uid();
$$;

create or replace function public.create_order(
  p_order_id uuid,
  p_table_number int,
  p_items jsonb,
  p_note text default null,
  p_tracking_token uuid default gen_random_uuid()
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_table_id uuid;
  v_total numeric(10, 2) := 0;
  v_item jsonb;
  v_product record;
  v_qty int;
  v_remark text;
  v_order record;
  v_items_out jsonb := '[]'::jsonb;
begin
  if p_items is null or jsonb_array_length(p_items) = 0 then
    raise exception 'EMPTY_ORDER';
  end if;

  select id into v_table_id
  from public.tables
  where table_number = p_table_number and is_active = true;

  if not found then
    raise exception 'INVALID_TABLE';
  end if;

  insert into public.orders (id, table_id, table_number, note, tracking_token)
  values (p_order_id, v_table_id, p_table_number, left(coalesce(p_note, ''), 300), p_tracking_token)
  returning * into v_order;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_qty := (v_item ->> 'quantity')::int;
    if v_qty is null or v_qty < 1 or v_qty > 99 then
      raise exception 'INVALID_QUANTITY';
    end if;

    v_remark := left(coalesce(v_item ->> 'remark', ''), 200);

    select id, name, price, image_url, is_available
    into v_product
    from public.products
    where id = (v_item ->> 'productId')::uuid;

    if not found or not v_product.is_available then
      raise exception 'PRODUCT_UNAVAILABLE';
    end if;

    v_total := v_total + (v_product.price * v_qty);

    insert into public.order_items (order_id, product_id, product_name, unit_price, quantity, remark)
    values (v_order.id, v_product.id, v_product.name, v_product.price, v_qty, v_remark);

    v_items_out := v_items_out || jsonb_build_object(
      'productId', v_product.id,
      'name', v_product.name,
      'price', v_product.price,
      'quantity', v_qty,
      'remark', v_remark,
      'image_url', v_product.image_url
    );
  end loop;

  update public.orders
  set total_amount = v_total, updated_at = now()
  where id = v_order.id
  returning * into v_order;

  return jsonb_build_object(
    'id', v_order.id,
    'order_number', v_order.order_number,
    'table', v_order.table_number,
    'status', v_order.status,
    'total', v_order.total_amount,
    'tracking_token', v_order.tracking_token,
    'created_at', v_order.created_at,
    'updated_at', v_order.updated_at,
    'items', v_items_out
  );
end;
$$;

create or replace function public.get_order(
  p_order_id uuid,
  p_tracking_token uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order record;
  v_items jsonb;
begin
  select * into v_order
  from public.orders
  where id = p_order_id and tracking_token = p_tracking_token;

  if not found then
    return null;
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'productId', oi.product_id,
        'name', oi.product_name,
        'price', oi.unit_price,
        'quantity', oi.quantity,
        'remark', oi.remark,
        'image_url', p.image_url
      )
    ),
    '[]'::jsonb
  )
  into v_items
  from public.order_items oi
  left join public.products p on p.id = oi.product_id
  where oi.order_id = v_order.id;

  return jsonb_build_object(
    'id', v_order.id,
    'order_number', v_order.order_number,
    'table', v_order.table_number,
    'status', v_order.status,
    'total', v_order.total_amount,
    'tracking_token', v_order.tracking_token,
    'created_at', v_order.created_at,
    'updated_at', v_order.updated_at,
    'items', v_items
  );
end;
$$;

-- ============================================================
-- 3. GRANTS & ROW LEVEL SECURITY (RLS)
-- ============================================================

revoke all on all tables in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;

grant select on public.categories, public.products, public.tables, public.daily_specials to anon, authenticated;
grant insert, update, delete on public.categories, public.products, public.tables, public.daily_specials to authenticated;
grant select on public.staff, public.orders, public.order_items to authenticated;
grant execute on function public.create_order(uuid, int, jsonb, text, uuid), public.get_order(uuid, uuid) to anon, authenticated;
grant execute on function public.my_role() to authenticated;

alter table public.staff enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.tables enable row level security;
alter table public.daily_specials enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

-- Public customers: read active categories, available products, active tables, active specials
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

-- Admin management policies
drop policy if exists "admin_manage_categories" on public.categories;
create policy "admin_manage_categories"
  on public.categories for all to authenticated
  using (public.my_role() = 'admin')
  with check (public.my_role() = 'admin');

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

-- Staff read policies
drop policy if exists "staff_read_self" on public.staff;
create policy "staff_read_self"
  on public.staff for select to authenticated
  using (user_id = auth.uid() or public.my_role() = 'admin');

drop policy if exists "staff_read_orders" on public.orders;
create policy "staff_read_orders"
  on public.orders for select to authenticated
  using (public.my_role() is not null);

drop policy if exists "staff_read_order_items" on public.order_items;
create policy "staff_read_order_items"
  on public.order_items for select to authenticated
  using (public.my_role() is not null);

-- ============================================================
-- 4. SUPABASE STORAGE BUCKET & POLICIES (product-images)
-- ============================================================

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
