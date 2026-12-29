-- ============================================================
-- CHIK - schéma Supabase (un seul restaurant, clients sans compte)
-- À exécuter dans SQL Editor, sur un projet vierge.
--
-- Ancienne version déjà installée ? Exécutez d'abord ceci.
-- ATTENTION : efface définitivement TOUTES les tables du projet.
--   drop schema if exists private cascade;
--   drop schema public cascade;
--   create schema public;
--   grant usage on schema public to anon, authenticated, service_role;
-- ============================================================
begin;

-- ============================================================
-- 1. TABLES
-- ============================================================

-- Personnel uniquement : les clients n'ont pas de compte.
create table public.staff (
  user_id   uuid primary key references auth.users (id) on delete cascade,
  full_name text not null,
  role      text not null check (role in ('admin', 'waiter', 'kitchen', 'cashier'))
);

create table public.categories (
  id       uuid primary key default gen_random_uuid(),
  name     text not null unique,
  position int not null default 0
);

create table public.dishes (
  id           uuid primary key default gen_random_uuid(),
  category_id  uuid not null references public.categories (id),
  name         text not null unique,
  description  text,
  price        numeric(10,2) not null check (price >= 0),
  image_url    text,
  is_available boolean not null default true          -- false = « épuisé »
);
create index on public.dishes (category_id);

create table public.ingredients (
  id              uuid primary key default gen_random_uuid(),
  name            text not null unique,
  unit            text not null,                      -- pièce, g, ml...
  stock_qty       numeric(12,2) not null default 0 check (stock_qty >= 0),
  alert_threshold numeric(12,2) not null default 0,
  is_low          boolean generated always as (stock_qty <= alert_threshold) stored
);

-- Recette (facultative) : un plat sans recette ne touche pas au stock.
create table public.dish_ingredients (
  dish_id       uuid references public.dishes (id) on delete cascade,
  ingredient_id uuid references public.ingredients (id) on delete cascade,
  quantity      numeric(12,2) not null check (quantity > 0),   -- pour 1 plat
  primary key (dish_id, ingredient_id)
);

-- pending   : envoyée par le client, à confirmer par le serveur
-- confirmed : en attente en cuisine, stock décompté
create table public.orders (
  id             uuid primary key,          -- généré par le front (anti double-clic)
  order_number   int generated always as identity,
  table_number   int not null check (table_number between 1 and 100),  -- saisi par le client
  status         text not null default 'pending' check (status in
                 ('pending', 'confirmed', 'preparing', 'ready', 'served', 'cancelled')),
  note           text,
  total_amount   numeric(10,2) not null default 0,
  payment_method text check (payment_method in ('cash', 'card')),
  paid_at        timestamptz,
  created_at     timestamptz not null default now()
);
create index on public.orders (status);

create table public.order_items (
  id         uuid primary key default gen_random_uuid(),
  order_id   uuid not null references public.orders (id) on delete cascade,
  dish_id    uuid references public.dishes (id) on delete set null,
  dish_name  text not null,                 -- nom et prix figés à la commande
  unit_price numeric(10,2) not null,
  quantity   int not null check (quantity between 1 and 50),
  note       text
);
create index on public.order_items (order_id);

-- Entrées (+) et sorties (-) de stock.
create table public.stock_movements (
  id            uuid primary key default gen_random_uuid(),
  ingredient_id uuid not null references public.ingredients (id) on delete cascade,
  type          text not null check (type in ('restock', 'waste', 'order')),
  quantity      numeric(12,2) not null,
  order_id      uuid references public.orders (id) on delete cascade,
  created_at    timestamptz not null default now(),
  check (type <> 'restock' or quantity > 0),
  check (type <> 'waste'   or quantity < 0)
);
create index on public.stock_movements (order_id);

-- ============================================================
-- 2. FONCTIONS INTERNES
-- ============================================================

-- Rôle de l'utilisateur connecté, NULL si ce n'est pas un employé.
create function public.my_role() returns text
language sql stable security definer set search_path = '' as $$
  select role from public.staff where user_id = auth.uid();
$$;

-- Chaque mouvement met le stock à jour. C'est le seul endroit où il change.
create function public.apply_stock_movement() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.ingredients set stock_qty = stock_qty + new.quantity
   where id = new.ingredient_id;
  return null;
end; $$;

create trigger apply_stock_movement after insert on public.stock_movements
  for each row execute function public.apply_stock_movement();

-- Ajoute les plats, vérifie le stock (sans y toucher), calcule le total.
-- p_items : [{"dish_id": "...", "quantity": 2, "note": "sans oignon"}]
create function public.fill_order(p_order_id uuid, p_items jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_count int;
begin
  insert into public.order_items (order_id, dish_id, dish_name, unit_price, quantity, note)
  select p_order_id, d.id, d.name, d.price, i.quantity, i.note
  from jsonb_to_recordset(p_items) as i(dish_id uuid, quantity int, note text)
  join public.dishes d on d.id = i.dish_id and d.is_available;
  get diagnostics v_count = row_count;
  if v_count = 0 or v_count <> jsonb_array_length(p_items) then
    raise exception 'DISH_UNAVAILABLE';
  end if;

  if exists (
    select 1
    from public.order_items oi
    join public.dish_ingredients di on di.dish_id = oi.dish_id
    join public.ingredients g       on g.id = di.ingredient_id
    where oi.order_id = p_order_id
    group by g.id
    having sum(di.quantity * oi.quantity) > g.stock_qty
  ) then
    raise exception 'INSUFFICIENT_STOCK';
  end if;

  update public.orders
     set total_amount = (select sum(unit_price * quantity)
                         from public.order_items where order_id = p_order_id)
   where id = p_order_id;
end; $$;

-- ============================================================
-- 3. FONCTIONS APPELÉES PAR LE FRONT : supabase.rpc('nom', {...})
-- ============================================================

-- F3. Le client envoie sa commande, sans compte.
create function public.create_order(
  p_order_id uuid, p_table_number int, p_items jsonb, p_note text default null)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.orders (id, table_number, note)
  values (p_order_id, p_table_number, p_note)
  on conflict (id) do nothing;
  if not found then return; end if;         -- double-clic : déjà enregistrée
  perform public.fill_order(p_order_id, p_items);
end; $$;

-- F4. Le client suit sa commande. L'identifiant, impossible à deviner, sert de clé.
create function public.get_order(p_order_id uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'order_number', o.order_number, 'table_number', o.table_number,
    'status', o.status, 'total_amount', o.total_amount, 'paid', o.paid_at is not null,
    'items', (select jsonb_agg(jsonb_build_object(
                'dish_name', i.dish_name, 'quantity', i.quantity,
                'unit_price', i.unit_price, 'note', i.note))
              from public.order_items i where i.order_id = o.id))
  from public.orders o where o.id = p_order_id;
$$;

-- F15. Le serveur modifie une commande pas encore confirmée.
-- p_items : la nouvelle liste COMPLÈTE des plats. p_table_number : si le client
-- s'est trompé de table.
create function public.update_order(p_order_id uuid, p_items jsonb, p_table_number int default null)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if public.my_role() is null or public.my_role() not in ('waiter', 'admin') then
    raise exception 'FORBIDDEN';
  end if;
  update public.orders set table_number = coalesce(p_table_number, table_number)
   where id = p_order_id and status = 'pending';
  if not found then raise exception 'ORDER_NOT_EDITABLE'; end if;

  delete from public.order_items where order_id = p_order_id;
  perform public.fill_order(p_order_id, p_items);
end; $$;

-- F6, F7, F9, F15. Change le statut. L'admin peut tout faire.
create function public.set_order_status(p_order_id uuid, p_status text)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_order public.orders;
  v_role  text := public.my_role();
  v_ok    boolean;
begin
  if v_role is null then raise exception 'FORBIDDEN'; end if;
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then raise exception 'ORDER_NOT_FOUND'; end if;

  v_ok := case v_order.status || ' > ' || p_status
    when 'pending > confirmed'   then v_role in ('waiter', 'admin')
    when 'confirmed > preparing' then v_role in ('kitchen', 'admin')
    when 'preparing > ready'     then v_role in ('kitchen', 'admin')
    when 'ready > served'        then v_role in ('cashier', 'admin')
    when 'pending > cancelled'   then v_role in ('waiter', 'cashier', 'admin')
    when 'confirmed > cancelled' then v_role in ('cashier', 'admin')
    when 'preparing > cancelled' then v_role in ('cashier', 'admin')
    when 'ready > cancelled'     then v_role in ('cashier', 'admin')
    else false
  end;
  if p_status = 'cancelled' and v_order.paid_at is not null then v_ok := false; end if;
  if v_ok is not true then raise exception 'NOT_ALLOWED'; end if;

  -- Confirmée : le stock baisse. Refusé s'il n'en reste plus assez.
  if p_status = 'confirmed' then
    begin
      insert into public.stock_movements (ingredient_id, type, quantity, order_id)
      select di.ingredient_id, 'order', -sum(di.quantity * oi.quantity), p_order_id
      from public.order_items oi
      join public.dish_ingredients di on di.dish_id = oi.dish_id
      where oi.order_id = p_order_id
      group by di.ingredient_id
      order by di.ingredient_id;
    exception when check_violation then     -- stock_qty serait négatif
      raise exception 'INSUFFICIENT_STOCK';
    end;
  end if;

  -- Confirmée puis annulée avant préparation : le stock est rendu.
  if p_status = 'cancelled' and v_order.status = 'confirmed' then
    insert into public.stock_movements (ingredient_id, type, quantity, order_id)
    select ingredient_id, 'order', -quantity, order_id
    from public.stock_movements
    where order_id = p_order_id
    order by ingredient_id;
  end if;

  update public.orders set status = p_status where id = p_order_id;
end; $$;

-- F8. Encaisse une commande confirmée, une seule fois.
create function public.pay_order(p_order_id uuid, p_method text)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if public.my_role() is null or public.my_role() not in ('cashier', 'admin') then
    raise exception 'FORBIDDEN';
  end if;
  if p_method is null then raise exception 'PAYMENT_METHOD_REQUIRED'; end if;

  update public.orders set payment_method = p_method, paid_at = now()
   where id = p_order_id and paid_at is null and status not in ('pending', 'cancelled');
  if not found then raise exception 'ORDER_NOT_PAYABLE'; end if;
end; $$;

-- F14. L'employé a déjà créé son compte ; l'admin l'ajoute par email.
create function public.add_staff(p_email text, p_full_name text, p_role text)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_user_id uuid;
begin
  if public.my_role() is distinct from 'admin' then raise exception 'FORBIDDEN'; end if;
  select id into v_user_id from auth.users where lower(email) = lower(trim(p_email));
  if not found then raise exception 'USER_NOT_FOUND'; end if;
  insert into public.staff (user_id, full_name, role) values (v_user_id, p_full_name, p_role);
end; $$;

-- F13. Chiffre d'affaires par jour (admin seulement).
create view public.daily_sales with (security_invoker = true) as
select (paid_at at time zone 'Africa/Algiers')::date as day,
       count(*)          as paid_orders,
       sum(total_amount) as revenue
from public.orders
where paid_at is not null and public.my_role() = 'admin'
group by 1;

-- ============================================================
-- 4. DROITS : anon = client, authenticated = personnel connecté
-- ============================================================
revoke all on all tables in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;

grant select on public.categories, public.dishes to anon, authenticated;
grant execute on function
  public.create_order(uuid, int, jsonb, text), public.get_order(uuid)
  to anon, authenticated;

grant select on public.staff, public.ingredients, public.dish_ingredients, public.orders,
  public.order_items, public.stock_movements, public.daily_sales to authenticated;
grant insert, update, delete on public.categories, public.dishes, public.dish_ingredients
  to authenticated;
grant delete on public.staff to authenticated;
-- stock_qty n'est pas modifiable directement : passer par stock_movements.
grant insert (name, unit, alert_threshold), update (name, unit, alert_threshold), delete
  on public.ingredients to authenticated;
grant insert (ingredient_id, type, quantity) on public.stock_movements to authenticated;
grant execute on function
  public.my_role(), public.update_order(uuid, jsonb, int),
  public.set_order_status(uuid, text), public.pay_order(uuid, text),
  public.add_staff(text, text, text)
  to authenticated;

-- ============================================================
-- 5. RLS : qui voit quelles lignes
-- ============================================================
alter table public.staff            enable row level security;
alter table public.categories       enable row level security;
alter table public.dishes           enable row level security;
alter table public.ingredients      enable row level security;
alter table public.dish_ingredients enable row level security;
alter table public.orders           enable row level security;
alter table public.order_items      enable row level security;
alter table public.stock_movements  enable row level security;

-- La carte est publique.
create policy "public" on public.categories for select to anon, authenticated using (true);
create policy "public" on public.dishes     for select to anon, authenticated using (true);

-- Le personnel lit les commandes et le stock.
create policy "staff" on public.orders           for select to authenticated using (public.my_role() is not null);
create policy "staff" on public.order_items      for select to authenticated using (public.my_role() is not null);
create policy "staff" on public.ingredients      for select to authenticated using (public.my_role() is not null);
create policy "staff" on public.dish_ingredients for select to authenticated using (public.my_role() is not null);
create policy "staff" on public.stock_movements  for select to authenticated using (public.my_role() is not null);
create policy "staff" on public.staff            for select to authenticated
  using (user_id = auth.uid() or public.my_role() = 'admin');

-- L'admin gère la carte, le stock et l'équipe.
create policy "admin" on public.categories       for all to authenticated using (public.my_role() = 'admin');
create policy "admin" on public.dishes           for all to authenticated using (public.my_role() = 'admin');
create policy "admin" on public.ingredients      for all to authenticated using (public.my_role() = 'admin');
create policy "admin" on public.dish_ingredients for all to authenticated using (public.my_role() = 'admin');
create policy "admin" on public.stock_movements  for insert to authenticated
  with check (public.my_role() = 'admin' and type in ('restock', 'waste'));
create policy "admin" on public.staff            for delete to authenticated
  using (public.my_role() = 'admin' and user_id <> auth.uid());

-- ============================================================
-- 6. TEMPS RÉEL (écrans du personnel)
-- ============================================================
alter publication supabase_realtime add table public.orders;

commit;