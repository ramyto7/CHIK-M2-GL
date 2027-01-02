# Contrat frontend / Supabase

Le panneau d’administration utilise le schéma de `supabase-schema.sql`.
La clé navigateur doit rester la clé publique Supabase (`VITE_SUPABASE_ANON_KEY`);
la clé `service_role` ne doit jamais être exposée dans le frontend.

## Tables et vues utilisées

- `staff(user_id, full_name, role)` : profil et rôle du compte Auth.
- `categories(id, name, position)` et
  `dishes(id, category_id, name, description, price, image_url, is_available)` :
  carte gérée par l’administration.
- `ingredients(id, name, unit, stock_qty, alert_threshold, is_low)` et
  `stock_movements(...)` : inventaire et mouvements. Le trigger Supabase applique
  les mouvements au stock; le frontend ne met jamais `stock_qty` à jour.
- `orders(...)` et `order_items(...)` : commandes et lignes consultées par le
  personnel.
- `daily_sales(day, paid_orders, revenue)` : agrégats de ventes payées pour le
  tableau de bord et les rapports. Les données détaillées d’une commande sont
  limitées aux 200 commandes les plus récentes.

## Fonctions utilisées

- `add_staff(p_email, p_full_name, p_role)` rattache un utilisateur Auth existant.
- `set_order_status(p_order_id, p_status)` applique les transitions et droits
  définis côté base.
- `pay_order(p_order_id, p_method)` enregistre un paiement `cash` ou `card`.
- `create_order(...)`, `get_order(...)` et `update_order(...)` existent pour
  le parcours client, mais ne sont pas appelées par le panneau d’administration.

L’accès reste soumis aux politiques RLS et aux rôles de la base. Les erreurs des
fonctions RPC sont affichées dans l’interface; le frontend ne contourne pas les
règles métier Supabase.

## Fonctionnalités non configurées dans le schéma

Le schéma ne définit ni entité de restaurant/configuration, ni abonnement,
notifications persistées, ni table physique ou QR code. Ces entrées ne sont pas
présentées comme des fonctions actives dans le panneau.
