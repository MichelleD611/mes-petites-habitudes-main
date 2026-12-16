# Petit Pas

Application de planning et de suivi d'habitudes, en français. Les données restent dans le navigateur (localStorage), sans compte.

## Lancer en local

Il faut [Node.js](https://nodejs.org) 22 ou plus récent.

```bash
npm install
npm run dev
```

Ouvrez ensuite l'adresse affichée dans le terminal (ligne « Local: »).

Autres commandes :

- `npm test` : vérifie les calculs (séries, progression, badges, rappels)
- `npm run build` : fabrique la version à mettre en ligne dans `dist/`

## Organisation du code

- `src/types.ts` : types `Habit`, `Task`, `Reminder`, `Completion`
- `src/lib/` : logique sans interface (dates, séries, badges, rappels, sauvegarde)
- `src/hooks/` : état de l'application et rappels
- `src/components/` : éléments d'interface
- `src/routes/` : une page par fichier

## À savoir

- Les rappels partent quand l'application est ouverte, même en arrière-plan.
- Le service worker (installation, hors-ligne) ne s'active que sur le site publié, jamais en local.
