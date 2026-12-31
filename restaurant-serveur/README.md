# Espace Serveur - Application de restaurant

Interface React destinée au rôle **Serveur**.

## Fonctionnalités
- Afficher les commandes reçues.
- Consulter la table, les plats, les quantités et les remarques.
- Confirmer une commande en attente.
- Filtrer les commandes par statut.
- Rechercher par numéro de commande ou numéro de table.

## Démarrage
Prérequis : Node.js 20 ou plus récent.

```bash
npm install
npm run dev
```

Ouvrir l'adresse affichée dans le terminal (souvent http://localhost:5173).

## Tests et compilation
```bash
npm test
npm run build
```

## CI
GitHub Actions exécute les tests et la compilation à chaque push sur `main` ou `develop`, ainsi qu'à chaque Pull Request vers ces branches.

## Important
Les commandes de démonstration sont actuellement stockées dans le frontend. Pour le projet final, remplacer cette source temporaire par les appels à l'API backend de l'équipe. Le backend doit vérifier les droits du serveur, le restaurant associé et le statut de la commande avant d'enregistrer la confirmation.