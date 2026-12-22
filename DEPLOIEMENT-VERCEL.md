# Mettre à jour votre dépôt et votre déploiement Vercel

Ce dossier contient le code de Petit Pas tel qu'il est aujourd'hui dans Lovable,
avec les deux nouveautés : la barre d'écriture qui se vide après chaque ajout,
et les rappels qui sonnent.

## 1. Fichiers à ajouter dans votre dépôt

Ces fichiers n'existaient pas dans votre code d'origine :

```
src/lib/chime.ts
src/lib/push-plan.ts
src/lib/push.server.ts
src/lib/push.functions.ts
src/lib/push-client.ts
src/hooks/use-push-sync.ts
src/lib/workflows/index.ts
src/lib/workflows/device-reminder/index.ts
src/routes/api/workflows/$workflowId/steps.ts
src/test/push-plan.test.ts
public/manifest.webmanifest
public/favicon.svg
public/icon-192.png
public/icon-512.png
public/icon-maskable-512.png
public/apple-touch-icon.png
public/push-sw.js
```

Les migrations de base de données ne sont pas copiées dans ce dépôt : demandez à
Lovable de les appliquer au projet Supabase.

## 2. Fichiers à remplacer dans votre dépôt

Ceux-là existaient déjà et ont été modifiés :

```
src/routes/index.tsx
src/components/ItemDialog.tsx
src/components/AppShell.tsx
src/components/NotificationPermission.tsx
src/hooks/use-reminders.ts
src/lib/notifications.ts
src/lib/storage.ts
src/routes/reglages.tsx
src/types.ts
src/test/item-dialog.test.tsx
src/start.ts
src/routeTree.gen.ts
vite.config.ts
package.json
bun.lock
```

## 3. Variables d'environnement à ajouter sur Vercel

Dans Vercel : **Settings → Environment Variables**, puis redéployer.

| Nom                             | Sert à                              | Où reprendre la valeur                                      |
| ------------------------------- | ----------------------------------- | ----------------------------------------------------------- |
| `VITE_SUPABASE_URL`             | Adresse de la base, côté navigateur | fichier `.env` du projet Lovable                            |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Clé publique, côté navigateur       | fichier `.env` du projet Lovable                            |
| `SUPABASE_URL`                  | Adresse de la base, côté serveur    | fichier `.env` du projet Lovable                            |
| `SUPABASE_PUBLISHABLE_KEY`      | Clé publique, côté serveur          | fichier `.env` du projet Lovable                            |
| `PUSH_VAPID_SEED`               | Secret qui signe les notifications  | à créer : une longue chaîne aléatoire                       |
| `CRON_SECRET`                   | Protège le point d'entrée Cron      | à créer dans Vercel, au moins 16 caractères alphanumériques |

`PUSH_VAPID_SEED` n'est pas dans le dépôt (c'est un secret). Créez-en un nouveau,
par exemple avec `openssl rand -hex 32`. Chaque appareil devra alors autoriser
de nouveau les notifications, car la clé d'envoi change.

Ne mettez jamais de clé secrète dans une variable qui commence par `VITE_` :
elle serait visible dans le code envoyé au navigateur.

## 4. Rappels lorsque le site est fermé

`vercel.json` appelle `/api/cron/reminders` chaque minute. L'endpoint vérifie
`CRON_SECRET`, réserve les appareils arrivés à échéance et appelle
`deliverDueReminders`. Configurez `CRON_SECRET` dans les variables d'environnement
Vercel avant le déploiement.

Vercel Hobby n'autorise qu'une exécution Cron par jour; la cadence à la minute
requiert le plan Pro ou Enterprise. Le projet Supabase doit aussi contenir la
table `push_devices` et sa colonne `next_due`. Demandez à Lovable d'appliquer les
migrations de base de données; ne copiez pas les migrations manuellement.

## 5. Après la mise en ligne

- Autorisez les notifications sur le téléphone.
- Vérifiez que la base contient bien `push_devices` et `next_due`.
- Testez : ajoutez une habitude, la barre doit se vider ; mettez un rappel
  à une minute, quittez le site, et vérifiez qu'il arrive.
