# Sécuriser Active Directory : concevoir un modèle Tier 0/1/2 et déployer des PAW

![Infographie : Active Directory : modèle de tiering](../assets/articles/active-directory-tiering-paw-privileged-access.svg)

**Oi Nguetta · 30 décembre 2026 · Niveau avancé**

## Pourquoi le tiering est essentiel

Active Directory Domain Services constitue souvent le plan de contrôle des identités d’un environnement Windows. Lorsqu’un poste utilisateur est compromis, les identifiants privilégiés qui y ont été utilisés peuvent devenir un chemin d’escalade vers les serveurs puis les contrôleurs de domaine.

Le modèle de tiering empêche qu’un environnement de confiance faible administre ou compromette un environnement de confiance supérieur. Il classe les ressources selon leur pouvoir de contrôle, et non simplement selon leur emplacement réseau.

## 1. Classifier les ressources

| Niveau | Périmètre | Exemples |
|---|---|---|
| Tier 0 | Plan de contrôle de l’identité | Contrôleurs de domaine, AD CS, AD FS, Entra Connect et systèmes pouvant contrôler l’identité |
| Tier 1 | Serveurs et applications | Serveurs membres, bases de données, applications métiers |
| Tier 2 | Postes utilisateurs et support | PC, outils de support et comptes d’assistance poste |

Cette classification doit suivre les dépendances réelles. Un outil de sauvegarde capable de restaurer un contrôleur de domaine peut avoir un niveau de privilège Tier 0 même s’il n’héberge pas AD DS.

## 2. Définir les frontières de confiance

- Un compte d’administration appartient à un seul niveau.
- Un compte Tier 0 ne s’authentifie pas sur un poste Tier 2.
- Les comptes privilégiés ne servent pas à la messagerie ou à la navigation.
- Les chemins d’administration sont documentés et approuvés.
- Les privilèges permanents sont réduits au strict nécessaire.
- Les opérations sont journalisées et revues.

La segmentation réseau complète ces règles, mais ne remplace pas la séparation des identités et des postes d’administration.

## 3. Déployer des PAW adaptées

Une Privileged Access Workstation est un poste durci et dédié à l’administration d’un périmètre précis. Une PAW Tier 0 doit être réservée aux tâches du plan de contrôle d’identité.

Mesures de conception : système maintenu et durci, logiciels limités, contrôle des applications, protection des identifiants, authentification forte adaptée au scénario, accès distants contrôlés, supervision et procédure de récupération. Les systèmes intermédiaires doivent respecter le même niveau de confiance que la cible administrée.

## 4. Construire une matrice d’administration

| Source | Cible | Décision |
|---|---|---|
| PAW Tier 0 | Contrôleurs de domaine | Autoriser les outils et protocoles strictement nécessaires |
| PAW Tier 1 | Serveurs membres | Autoriser selon les rôles |
| Poste Tier 2 | Contrôleurs de domaine | Interdire l’administration directe |
| Serveur applicatif Tier 1 | Contrôleur de domaine | Limiter aux dépendances AD documentées |

Ne copiez pas une liste de ports générique sans analyser les outils et protocoles réellement utilisés. Testez les règles sur un périmètre pilote.

## 5. Déployer progressivement

**Découverte :** inventorier comptes privilégiés, groupes imbriqués, serveurs d’administration, PKI, sauvegardes et chemins de connexion.

**Classification :** attribuer un niveau à chaque ressource et documenter les exceptions.

**Identités :** séparer comptes bureautiques et administratifs, supprimer les usages partagés et revoir les comptes de service.

**Postes :** déployer une PAW pilote par périmètre et valider les outils ainsi que la journalisation.

**Contrôles :** appliquer progressivement restrictions de connexion, pare-feu, GPO et contrôles d’accès.

**Amélioration :** mesurer connexions non conformes, appartenances privilégiées, comptes inactifs et exceptions sans propriétaire.

## Conclusion

La priorité n’est pas de créer trois VLAN et de considérer le sujet réglé. Il faut identifier les systèmes qui contrôlent les identités, séparer les comptes et les postes d’administration, puis réduire les chemins de confiance vers le Tier 0.

## Références

- [Microsoft Learn – Tier model for Active Directory Domain Services](https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/tier-model)
- [Microsoft Learn – Privileged access workstations](https://learn.microsoft.com/en-us/security/privileged-access-workstations/privileged-access-access-model)
