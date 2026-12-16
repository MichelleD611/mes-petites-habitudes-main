# 🌱 Petit Pas

Une application en français pour planifier ses journées et suivre ses habitudes, un petit pas à la fois. Sans compte : les données restent dans votre navigateur.

**👉 [Essayer l’application](https://mes-petites-habitudes.vercel.app)**

## ✨ Fonctionnalités

- **Aujourd’hui** : les tâches et habitudes du jour, à cocher d’un clic, avec la progression
- **Mes habitudes** : ajouter, modifier et supprimer
- **Progrès** : séries, statistiques de la semaine et du mois, calendrier des jours réussis
- **Badges** : des récompenses qui restent acquises une fois débloquées
- **Rappels** : notifications, rappel du soir, report ou désactivation
- **Réglages** : gestion des rappels et mode sombre

## 🛠️ Technologies

React 19 · TypeScript · TanStack Start et Router · Tailwind CSS 4 · Radix UI · Vite · Vitest

## 🚀 Lancer en local

Il faut [Node.js](https://nodejs.org) 22 ou plus récent.

```bash
git clone https://github.com/MichelleD611/mes-petites-habitudes-main.git
cd mes-petites-habitudes-main
npm install
npm run dev
```

Ouvrez ensuite l’adresse affichée dans le terminal (ligne « Local: »).

| Commande        | Rôle                                                          |
| --------------- | ------------------------------------------------------------- |
| `npm test`      | Lance les tests                                               |
| `npm run build` | Génère la version de production                               |
| `npm run lint`  | Vérifie la qualité du code                                    |

## 📁 Organisation du code

```
src/
├── components/   éléments d’interface
├── hooks/        état de l’application et rappels
├── lib/          logique sans interface (dates, séries, badges, sauvegarde)
├── routes/       une page par fichier
├── test/         tests
└── types.ts      types Habit, Task, Reminder, Completion
```

## ℹ️ À savoir

- Les données sont enregistrées dans le `localStorage` : effacer les données du navigateur les supprime.
- Les rappels partent quand l’application est ouverte, même en arrière-plan.
- Le mode hors-ligne et l’installation ne s’activent que sur le site publié.

## 👩🏾‍💻 Autrice

**Dulcina** ([@MichelleD611](https://github.com/MichelleD611)), étudiante en informatique de gestion à Cotonou, Bénin.

Projet créé avec l’aide de [Lovable](https://lovable.dev).
