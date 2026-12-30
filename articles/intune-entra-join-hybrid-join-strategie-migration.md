# Microsoft Intune : choisir entre Entra Join et Hybrid Join pour son parc Windows

![Infographie : Intune : choisir le modèle de jonction](../assets/articles/intune-entra-join-hybrid-join-strategie-migration.svg)

**Oi Nguetta · 30 décembre 2026 · Niveau intermédiaire à avancé**

## Deux modèles, des dépendances différentes

Avec Microsoft Entra Join, l’appareil rejoint directement le tenant Entra ID. Ce modèle convient notamment aux nouveaux postes conçus pour être gérés par Intune et qui n’ont pas besoin d’une jonction permanente à Active Directory local.

Avec Microsoft Entra hybrid join, l’appareil reste joint au domaine Active Directory local et est également enregistré auprès de Microsoft Entra ID. Ce modèle peut être utile pendant une transition ou lorsque des dépendances locales imposent encore la jonction au domaine.

## 1. Comparer les modèles

| Critère | Entra Join | Hybrid Join |
|---|---|---|
| Jonction AD DS locale | Non requise pour la jonction | Appareil joint au domaine |
| Gestion moderne | Intune/MDM | Intune/MDM possible, GPO selon besoin |
| Dépendance à un contrôleur de domaine | Non pour la jonction cloud | Requise pour les opérations dépendant du domaine |
| Nouveaux appareils | Cible souvent pertinente | À réserver aux cas justifiés |
| Applications historiques | Compatibilité à tester | Peut faciliter certaines dépendances |
| Transition depuis le domaine | Projet de migration | Maintien de l’identité AD locale |

Ne choisissez pas le modèle uniquement sur la base de l’existant. Inventoriez applications, scripts, partages, impression, certificats, authentification et GPO qui conditionnent réellement l’expérience utilisateur.

## 2. Évaluer les dépendances

Pour chaque population, vérifiez si des applications exigent Kerberos, LDAP ou des certificats locaux ; si les GPO sont indispensables ou remplaçables par Intune ; si les postes doivent fonctionner hors réseau ; et si le support sait réinitialiser, réinscrire et récupérer un poste cloud-native.

Une dépendance doit être démontrée par un test, pas simplement supposée parce qu’elle figure dans une documentation historique.

## 3. Définir une architecture cible progressive

1. Déployer les nouveaux appareils compatibles en Entra Join.
2. Maintenir temporairement Hybrid Join pour les dépendances documentées.
3. Migrer les applications et services qui imposent encore une jonction locale.
4. Remplacer les GPO par des profils Intune lorsque l’équivalence est validée.
5. Retirer Hybrid Join par vagues, après validation des usages et du support.

Cette approche évite une migration massive qui déplacerait simultanément identité, gestion, applications et support.

## 4. Préparer Intune

Avant le pilote, vérifiez licences, paramètres d’inscription automatique MDM, restrictions de plateforme, groupes d’affectation et d’exclusion, prérequis réseau, stratégies de conformité, sécurité et mises à jour, ainsi que les procédures de récupération.

Pour Hybrid Join, vérifiez aussi synchronisation d’identité, Service Connection Point (SCP), prérequis AD DS et connectivité nécessaire au moment de l’enregistrement.

## 5. Diagnostiquer un poste Windows

La commande suivante affiche l’état de jonction et d’enregistrement :

~~~powershell
dsregcmd /status
~~~

Examinez Device State, User State et SSO State. Les indicateurs doivent être interprétés selon le scénario. Collectez également l’état d’inscription dans Intune, les événements du journal User Device Registration, les événements MDM et les erreurs de synchronisation.

Une seule commande ne prouve pas que toutes les stratégies sont appliquées ni que les applications métiers fonctionnent.

## 6. Migrer par vagues

**Préparation :** critères d’éligibilité, groupes pilotes, applications à tester et retour arrière.

**Pilote technique :** petit groupe représentatif, mesure des incidents et correction des profils.

**Utilisateurs volontaires :** population limitée, communication et support renforcé.

**Déploiement :** extension par site ou métier, suivi des inscriptions, conformité, applications et tickets.

**Retrait des dépendances :** désactivation progressive de Hybrid Join lorsque les dépendances locales ont été éliminées et que les critères de sortie sont atteints.

Le plan de retour arrière doit préciser les conditions d’arrêt et les limites : revenir à Hybrid Join n’est pas toujours une simple bascule de paramètre.

## 7. Indicateurs de réussite

Suivez taux d’appareils gérés, conformité, échecs d’inscription, réussite des applications, volume de tickets par vague, appareils sans synchronisation récente et nombre de GPO restantes.

## Conclusion

Entra Join est une cible pertinente pour les appareils compatibles avec une gestion moderne centrée sur le Cloud. Hybrid Join reste un modèle de transition ou de compatibilité pour les environnements qui ont encore des dépendances AD DS. La bonne stratégie repose sur l’inventaire, les tests applicatifs et une migration progressive.

## Références

- [Microsoft Learn – Plan your Microsoft Entra join deployment](https://learn.microsoft.com/en-us/entra/identity/devices/device-join-plan)
- [Microsoft Learn – Microsoft Entra hybrid join](https://learn.microsoft.com/en-us/entra/identity/devices/how-to-hybrid-join)
- [Microsoft Learn – Troubleshoot devices by using dsregcmd](https://learn.microsoft.com/en-us/entra/identity/devices/troubleshoot-device-dsregcmd)
