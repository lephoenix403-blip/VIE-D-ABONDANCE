# Vie d’Abondance

Site indépendant, hébergé sur GitHub Pages, avec Supabase comme backend.

## Architecture
- Frontend : HTML, CSS et JavaScript natifs, sans Lovable ni framework propriétaire.
- Hébergement : GitHub Pages.
- Authentification et données : Supabase Auth + PostgreSQL.
- Clé publique Supabase uniquement dans le navigateur. Ne jamais exposer une clé `service_role`.

## Espace membre
La page `membre.html` fournit l'inscription, la connexion, le tableau de bord, le profil et l'affichage des filleuls directs. Les profils sont créés automatiquement par un trigger Supabase lors de l'inscription.

## Configuration Supabase requise
Dans Supabase → Authentication → URL Configuration :
- Site URL : `https://lephoenix403-blip.github.io`
- Redirect URLs : `https://lephoenix403-blip.github.io/VIE-D-ABONDANCE/membre.html`

Dans Authentication → Providers → Email :
- Activer Email.
- Conserver la confirmation par e-mail activée en production.
- Configurer SMTP personnalisé avant un lancement public pour une meilleure délivrabilité.

## Parrainage
Le code unique est généré à la création du profil. L'attribution du parrain par code doit être réalisée via une fonction serveur sécurisée avant d'activer les invitations publiques. Ne jamais permettre au navigateur de modifier directement `sponsor_id`.

## Sécurité
- RLS activée sur `public.member_profiles`.
- La clé publishable est publique et limitée par les politiques RLS.
- Aucun mot de passe n'est stocké dans les tables applicatives.
- Les rôles administrateur et la vue complète de l'arbre doivent être ajoutés via une table de rôles protégée et des fonctions serveur, jamais par un simple contrôle d'interface.

## Déploiement
GitHub Pages publie depuis la branche `main`, dossier `/(root)`. Après chaque commit, attendre le déploiement puis ouvrir :
`https://lephoenix403-blip.github.io/VIE-D-ABONDANCE/`

Espace membre :
`https://lephoenix403-blip.github.io/VIE-D-ABONDANCE/membre.html`
