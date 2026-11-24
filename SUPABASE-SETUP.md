# Mise en place Supabase — DJE GROUPE

Cette branche contient le parcours commercial et le portail de livraison. Aucun identifiant privé ni secret de service n'est stocké dans Git.

## Fonctionnalités préparées dans le dépôt
- Formulaire public de demande de prestation, avec enregistrement dans `public.order_requests` lorsque Supabase est configuré.
- Tableau administrateur des demandes et de leurs statuts.
- Création de projets rattachés à un compte client.
- Dépôt des fichiers de livraison dans un bucket privé.
- Espace client avec liens de téléchargement temporaires.
- Historique des événements de téléchargement (un clic sur un lien ne prouve pas que le fichier a été téléchargé).
- Avis clients après livraison et tableau de consultation des notes/commentaires.
- Connexion client par Magic Link.

## Configuration du projet
1. Créer le projet Supabase dans une région européenne, après validation explicite du coût affiché.
2. Attendre que le projet soit actif et sain.
3. Exécuter une seule fois `supabase/migrations/001_delivery_portal.sql` dans le SQL Editor.
4. Dans Project Settings > API, récupérer le Project URL et la clé publishable (ou anon pour compatibilité).
5. Renseigner uniquement ces deux valeurs dans `assets/js/portal-config.js`. Ne jamais placer de clé secret/service_role dans le dépôt.
6. Dans Authentication > URL Configuration, autoriser le domaine GitHub Pages et le chemin de retour `/espace-client.html`.
7. Créer le compte administrateur dans Authentication > Users. Récupérer son UUID et exécuter :
   `update public.profiles set role='admin' where id='UUID_DU_COMPTE';`
8. Créer les comptes clients concernés. Le trigger crée leur profil avec le rôle client.
9. Configurer un SMTP fiable pour les Magic Links. Le SMTP par défaut peut être limité et les modèles personnalisés peuvent nécessiter un SMTP personnalisé sur le plan Free.
10. Configurer Resend pour les notifications de commandes et de livraisons. Vérifier le domaine d'envoi et conserver `RESEND_API_KEY` uniquement dans les secrets Supabase.

## Sécurité à vérifier
- RLS est activé sur toutes les tables du schéma public utilisées par le portail.
- Les rôles SQL sont explicitement accordés, et les politiques RLS restreignent les lignes.
- Le bucket `project-deliveries` est privé ; les liens signés expirent après cinq minutes.
- Les fichiers sont limités à 50 Mo et aux types MIME autorisés.
- La clé publishable est la seule clé autorisée dans le navigateur.
- La table de demandes accepte les insertions publiques, mais les lectures et modifications sont réservées à l'administrateur. Une protection anti-spam côté serveur et une limite de fréquence restent à ajouter avant ouverture publique large.
- Aucun paiement en ligne n'est activé. Le prix et les conditions sont confirmés manuellement avant tout démarrage.

## Tests obligatoires avant publication
- Deux comptes clients distincts : vérifier qu'ils ne peuvent jamais voir les projets ou fichiers l'un de l'autre.
- Connexion Magic Link et redirections.
- Création d'une demande depuis le formulaire, puis consultation dans l'administration.
- Création d'un projet, dépôt d'un fichier et accès depuis le bon compte client.
- Vérifier l'expiration des liens signés.
- Vérifier l'enregistrement des avis et l'impossibilité de noter deux fois le même projet.
- Vérifier les notifications Resend et les journaux.
- Exécuter les Supabase Advisors et corriger les alertes de sécurité.

## État de déploiement
- Cette branche de préparation est séparée de `main`.
- Les interfaces sont préparées, mais elles ne peuvent pas encore fonctionner en ligne : l'URL et la clé Supabase ne sont pas configurées et la migration n'est pas appliquée.
- Les notifications Resend et les tests réels ne sont pas terminés.
- Ne pas fusionner vers `main` avant la configuration, les tests d'isolation des clients et l'accord final de mise en production.
