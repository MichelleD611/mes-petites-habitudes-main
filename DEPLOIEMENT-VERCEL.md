# Petit Pas sur Vercel Hobby

Le code est sur la branche `main` de GitHub. Si le dépôt est connecté à Vercel,
chaque nouveau push déclenche un déploiement.

## Ce qui fonctionne sur Hobby

- Les habitudes, tâches et réglages restent dans le `localStorage` du navigateur.
- Les rappels, sons et notifications fonctionnent tant que l’application est ouverte.
- Les notifications programmées lorsque le site est fermé ne sont pas activées.

Aucun Cron n'est configuré : Vercel Hobby ne permet qu'une exécution planifiée par
jour, ce qui ne convient pas à des rappels à l'heure choisie. Le projet se déploie
donc sans plan Pro, mais les rappels ne sonneront pas lorsque le site est fermé.

## Vérifier le déploiement

1. Dans Vercel, ouvrez le projet lié à ce dépôt, puis **Deployments**.
2. Vérifiez que le dernier déploiement de `main` est marqué **Ready**. S'il a
   échoué, ouvrez ses journaux de build.
3. Ouvrez le site sur un téléphone, autorisez les notifications et testez un
   rappel en gardant l’application ouverte.

Les données de l'application ne nécessitent ni compte ni configuration Supabase
pour ce mode. Si vous souhaitez plus tard des notifications quand le site est
fermé, il faudra réactiver un planificateur compatible et configurer son service
de push.
