# CHIK 19 (CHIK-M2-GL)

Application web de gestion de restaurant : React, Vite et Supabase. Projet DevOps.

Le client scanne le QR code et commande sans compte. Le serveur confirme, la cuisine
prépare, la caisse sert et encaisse. Tout se met à jour en direct.

## Lancer le projet

Il faut Node.js 24 (version LTS), la même que dans la CI.

1. `npm install`
2. Copier `.env.example` en `.env.local` et y coller la clé publique Supabase
   (Project Settings > API Keys : `anon` ou `publishable`, jamais `service_role`).
3. `npm run dev`, puis ouvrir http://localhost:5173

Pour ouvrir le site depuis un téléphone sur le même Wi-Fi : `npm run dev -- --host`,
puis l'adresse « Network » affichée.

## Écrans

| Adresse      | Écran                                                  | Accès          |
| ------------ | ------------------------------------------------------ | -------------- |
| `/menu`      | Client : carte, panier, commande, suivi                | sans compte    |
| `/personnel` | Connexion, puis ouverture de l'écran de son rôle       | personnel      |
| `/serveur`   | Confirmer, modifier ou annuler les nouvelles commandes | serveur, admin |
| `/cuisine`   | Préparer les commandes confirmées                      | cuisine, admin |
| `/caisse`    | Servir, encaisser, annuler                             | caisse, admin  |
| `/gestion`   | Chiffres, commandes, carte, stock, équipe, QR code     | admin          |
| `/admin`     | Plats, catégories et envoi de photos                   | admin          |

Une commande suit ce chemin :
`pending` → `confirmed` (le stock baisse) → `preparing` → `ready` → `served`,
ou `cancelled` tant qu'elle n'est ni servie ni payée.

## Base de données

Seulement sur un projet Supabase vide, dans SQL Editor, dans cet ordre :

1. Créer les 4 comptes indiqués en haut de `supabase/seed.sql` (Authentication > Users).
2. `supabase/migrations/migr_01.sql` : tables, fonctions, droits, temps réel
3. `supabase/seed.sql` : carte, stock et rôles de démonstration
4. `supabase/menu_complet.sql` (facultatif) : 72 plats de plus
5. `supabase/photos.sql` (facultatif) : envoi de photos depuis `/admin`

Ne pas exécuter `supabase/non_utilise/` : ces scripts décrivent un autre schéma
(`products` au lieu de `dishes`), incompatible avec le code actuel.

## Vérifier

- `npm test` : tests automatiques
- `npm run lint` : qualité du code
- `npm run build` : version de production, dans `dist/`
