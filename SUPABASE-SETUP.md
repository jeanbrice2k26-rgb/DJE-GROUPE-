# Mise en place Supabase — DJE GROUPE

Cette branche prépare l'espace client et l'espace administrateur. Aucun identifiant ni secret de service n'est inclus dans Git.

## Actions à effectuer par le propriétaire
1. Créer un projet Supabase dans une région européenne.
2. Dans SQL Editor, exécuter supabase/migrations/001_delivery_portal.sql.
3. Dans Project Settings > API, copier Project URL et la clé publishable/anon.
4. Reporter ces deux valeurs dans assets/js/portal-config.js. Ne jamais y placer de clé service_role.
5. Dans Authentication > URL Configuration, définir le Site URL et ajouter l'URL de redirection vers /espace-client.html.
6. Créer ton utilisateur dans Authentication > Users. Récupérer son UUID puis exécuter dans SQL Editor : update public.profiles set role='admin' where id='UUID_DU_COMPTE';
7. Créer les utilisateurs clients dans Authentication > Users. Le trigger leur attribue automatiquement le rôle client.
8. Configurer un SMTP personnalisé Resend dans Authentication > SMTP Settings.
9. Configurer Resend et stocker RESEND_API_KEY dans les secrets Supabase, jamais dans Git.
10. Vérifier le domaine d'envoi chez Resend et publier les enregistrements SPF/DKIM fournis par le service.

## Tests avant mise en production
- Deux clients fictifs et un administrateur.
- Un projet par client ; vérifier l'isolation client A / client B.
- Tester Magic Link, expiration et redirection.
- Tester les fichiers privés et les URL signées à durée courte.
- Tester les statuts et l'historique.
- Vérifier qu'une deuxième évaluation du même projet est rejetée.
- Vérifier qu'un projet en préparation ne peut pas être évalué.
- Tester l'envoi et les journaux d'e-mails.

## Sécurité et limites
- Le dépôt GitHub est public : aucun fichier client, export, secret ou donnée réelle ne doit y être ajouté.
- Ne jamais utiliser la clé service_role dans le navigateur.
- Les politiques RLS et Storage sont indispensables.
- La limite initiale des fichiers est de 50 Mo et les types autorisés sont volontairement restreints.
- Le bucket de livraison est privé.
- La page administrateur actuelle permet de créer des projets et de modifier les statuts. L'interface d'envoi des fichiers et les notifications automatiques Resend restent à finaliser et tester après configuration du projet Supabase.
- Cette branche n'est pas publiée sur GitHub Pages. Fusionner dans main uniquement après configuration et tests.
