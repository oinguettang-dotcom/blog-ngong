En infrastructure hybride, la sécurité d'un domaine Active Directory repose avant tout sur la **séparation des privilèges**.

## 1. Pourquoi isoler le Tier 0 ?
Les contrôleurs de domaine, serveurs AD CS et comptes `Domain Admins` ne doivent jamais s'authentifier depuis un poste utilisateur standard.

## 2. Bonnes pratiques clés
- Mettre en place des **PAW (Privileged Access Workstations)** dédiées au Tier 0.
- Utiliser des **gMSA** pour les services et éliminer les mots de passe statiques.
- Auditer régulièrement la posture avec **PingCastle** et corréler les événements dans **Wazuh**.

> La sécurité reproductible commence par un modèle simple et documenté.
