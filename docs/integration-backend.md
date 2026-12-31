# Intégration du frontend avec Supabase

## État actuel

Le tableau de bord utilise uniquement des données de démonstration définies dans
`src/data/dashboardDemo.ts`. Aucun client Supabase, appel réseau ni nom de table
n'est supposé à ce stade. Le frontend ne modifie ni le schéma, ni les politiques
RLS, ni les fonctions du backend.

## Contrat à confirmer avec le responsable backend

Avant de remplacer les données de démonstration, confirmer les noms réels des
tables et colonnes, leurs relations et les règles RLS pour :

- le profil de l'utilisateur authentifié, son rôle et son restaurant associé ;
- les commandes, les lignes de commande, les statuts et les horodatages ;
- les paiements, leur moyen, leur montant et la distinction payé/non payé ;
- les plats, catégories, disponibilité et quantités vendues ;
- les ingrédients, unités, seuils d'alerte et mouvements de stock.

Les statistiques de chiffre d'affaires doivent agréger uniquement les paiements
encaissés associés aux commandes payées. Les commandes annulées ou non payées
ne sont pas des ventes. Le frontend ne décrémente jamais les stocks à la création
d'une commande.

## Configuration et sécurité

Pour Vite, la future configuration frontend utilisera uniquement
`VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY`. Ces variables n'accordent aucun
privilège supplémentaire : l'accès doit rester limité par l'authentification
et les politiques RLS du backend. Une clé `service_role` ne doit jamais être
ajoutée au navigateur.
