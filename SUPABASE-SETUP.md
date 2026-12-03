# Mise en place Supabase — DJE GROUPE

Le projet Supabase **DJE-GROUPE** est créé dans la région Europe (Paris), sur l'offre Free affichée à 0 €/mois au moment de sa création. Les limites de l'offre peuvent évoluer ; surveiller l'usage et ne pas activer d'option payante sans accord explicite.

## État actuel
- Projet Supabase créé et actif.
- Migrations `001_delivery_portal.sql` et `002_security_hardening.sql` appliquées.
- Tables du portail créées avec RLS activé.
- Bucket privé `project-deliveries` créé, limite de fichier 50 Mo.
- URL du projet et clé publishable configurées dans `assets/js/portal-config.js` (clé publique uniquement).
- Contrôle Supabase Security Advisor : aucune alerte de sécurité détectée après durcissement.
- Aucune fusion vers `main`, aucune publication de la branche de développement.
- Les connexions Magic Link et les parcours réels A/B ne sont pas encore testés : aucun compte A/B, projet client ou fichier de livraison n'existe actuellement dans la base.
- Le formulaire de connexion n'autorise plus l'auto-création publique de comptes (`shouldCreateUser: false`) ; les comptes clients doivent être provisionnés par l'administrateur.
- La politique d'insertion des événements de téléchargement vérifie désormais que le projet indiqué est bien celui auquel appartient le fichier (migration `003_harden_download_event_project_binding.sql`).
- SMTP/Resend, compte administrateur, tests réels et validation mobile restent à terminer.

## Fonctionnalités préparées
- Formulaire public de demande de prestation.
- Tableau administrateur des demandes et de leurs statuts.
- Création de projets rattachés à un compte client.
- Dépôt privé des fichiers de livraison.
- Espace client avec liens de téléchargement temporaires de cinq minutes.
- Historique des événements de téléchargement.
- Avis clients après livraison.
- Connexion client par Magic Link.

## Étapes restantes
1. Dans Supabase > Authentication > URL Configuration, ajouter comme URL de site :
   `https://jeanbrice2k26-rgb.github.io/DJE-GROUPE-`
   et autoriser l'URL de redirection :
   `https://jeanbrice2k26-rgb.github.io/DJE-GROUPE-/espace-client.html`
2. Créer le compte propriétaire dans Authentication > Users (sans partager de mot de passe dans le chat). Une fois le compte créé, relever son UUID et lui attribuer le rôle administrateur avec :
   `update public.profiles set role='admin' where id='UUID_DU_COMPTE';`
3. Créer les comptes clients ; le déclencheur crée automatiquement leur profil avec le rôle client.
4. Tester les Magic Links et les redirections. Le SMTP intégré peut avoir des limites ; configurer un SMTP personnalisé seulement si nécessaire.
5. Les notifications Resend sont reportées : elles nécessitent un compte et une clé API conservée uniquement dans les secrets Supabase. Ne pas coller cette clé dans GitHub ou dans le chat.
6. Ajouter une protection anti-spam et une limite de fréquence au formulaire avant une ouverture publique importante.
7. Tester avec deux comptes clients distincts que chacun ne voit que ses projets et fichiers.
8. Tester les demandes, les dépôts, les liens signés, l'expiration et les avis.
9. Vérifier les coûts et limites d'usage régulièrement. Aucun abonnement ni service payant sans validation explicite.

## Modèle commercial
Aucun paiement en ligne n'est activé. Le client envoie une demande, DJE GROUPE confirme le devis et les conditions, puis le projet est créé et livré depuis l'espace client. Le bénéfice mensuel de 150 € est un objectif à atteindre, pas une garantie.
