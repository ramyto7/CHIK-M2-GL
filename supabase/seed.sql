-- ============================================================
-- CHIK - données de démo. À exécuter une fois, après chik_schema.sql.
--
-- Avant : créez ces comptes dans Authentication > Users
-- (cochez "Auto Confirm User"), ou remplacez les emails plus bas :
--   admin@chik.com, serveur@chik.com, cuisine@chik.com, caisse@chik.com
--
-- Les identifiants sont générés par la base (gen_random_uuid) :
-- on relie les lignes entre elles par leur nom.
-- ============================================================
begin;

insert into public.categories (name, position) values
  ('Burgers', 1), ('Accompagnements', 2), ('Boissons', 3);

insert into public.dishes (category_id, name, description, price, is_available)
select c.id, v.name, v.description, v.price, v.is_available
from (values
  ('Burgers',         'Burger poulet', 'Poulet croustillant, sauce maison', 650, true),
  ('Burgers',         'Double poulet', 'Deux filets, cheddar',              900, true),
  ('Accompagnements', 'Frites',        'Portion individuelle',              200, true),
  ('Boissons',        'Eau 50 cl',     null,                                 50, true),
  ('Boissons',        'Jus d''orange', 'Pressé',                            250, false)
) as v(category, name, description, price, is_available)
join public.categories c on c.name = v.category;

insert into public.ingredients (name, unit, alert_threshold) values
  ('Filet de poulet', 'pièce', 10),
  ('Pain burger',     'pièce', 10),
  ('Pommes de terre', 'g',     2000);

-- Recettes : quantité pour 1 plat.
insert into public.dish_ingredients (dish_id, ingredient_id, quantity)
select d.id, i.id, v.quantity
from (values
  ('Burger poulet', 'Filet de poulet', 1),
  ('Burger poulet', 'Pain burger',     1),
  ('Double poulet', 'Filet de poulet', 2),
  ('Double poulet', 'Pain burger',     1),
  ('Frites',        'Pommes de terre', 250)
) as v(dish, ingredient, quantity)
join public.dishes d      on d.name = v.dish
join public.ingredients i on i.name = v.ingredient;

-- Stock de départ. Les pommes de terre sont sous le seuil, pour montrer l'alerte.
insert into public.stock_movements (ingredient_id, type, quantity)
select i.id, 'restock', v.quantity
from (values
  ('Filet de poulet', 50), ('Pain burger', 50), ('Pommes de terre', 1500)
) as v(ingredient, quantity)
join public.ingredients i on i.name = v.ingredient;

commit;

-- Rôles des comptes de démo. Un compte pas encore créé est ignoré :
-- créez-le, puis relancez seulement cette requête.
insert into public.staff (user_id, full_name, role)
select u.id, v.full_name, v.role
from (values
  ('admin@chik.com',   'Gérant',  'admin'),
  ('serveur@chik.com', 'Serveur', 'waiter'),
  ('cuisine@chik.com', 'Cuisine', 'kitchen'),
  ('caisse@chik.com',  'Caisse',  'cashier')
) as v(email, full_name, role)
join auth.users u on u.email = v.email
on conflict (user_id) do nothing;