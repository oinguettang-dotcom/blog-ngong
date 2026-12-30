# Concevoir une architecture Azure Hybrid Cloud : réseau, identité, gouvernance et exploitation

![Infographie : Azure Hybrid Cloud : architecture cible](../assets/articles/azure-hybrid-cloud-architecture-landing-zone.svg)

**Oi Nguetta · 30 décembre 2026 · Niveau avancé**

## Le Cloud hybride est un modèle d’exploitation

Une architecture Azure hybride ne se limite pas à établir un VPN entre un datacenter et un réseau virtuel. Elle doit définir comment les identités sont gérées, comment les applications communiquent, où résident les journaux, qui applique les politiques et comment les services sont restaurés.

Commencez par préciser ce qui doit rester local, ce qui peut migrer vers Azure et ce qui doit être modernisé. Pour chaque application, documentez propriétaire, criticité, dépendances DNS/AD/certificats, flux réseau, exigences de latence, sauvegarde, RTO et RPO.

## 1. Structurer la landing zone

Une landing zone fournit un cadre commun pour héberger et gouverner les charges de travail.

| Domaine | Décisions |
|---|---|
| Organisation | Management groups, abonnements, séparation production et non-production |
| Identité | Entra ID, rôles, MFA, comptes d’urgence et accès privilégiés |
| Réseau | Hub-spoke ou Virtual WAN, DNS, routage, filtrage et connectivité locale |
| Sécurité | Azure Policy, chiffrement, secrets et posture de sécurité |
| Opérations | Journaux, supervision, inventaire, alertes et changements |
| Gouvernance | Tags, régions autorisées, budgets et propriétaires |

Les abonnements doivent répondre à des besoins de gouvernance, d’isolation, de facturation ou de cycle de vie, et non reproduire mécaniquement l’organigramme.

## 2. Choisir la connectivité

Le VPN site à site fournit un tunnel chiffré sur Internet. Il convient souvent aux pilotes, aux sites de taille modérée ou à une connectivité de secours. ExpressRoute apporte une connectivité privée via un fournisseur et doit être étudié lorsque les exigences de débit, latence, disponibilité ou connectivité le justifient.

Le choix doit tenir compte des coûts, SLA contractuels, redondance, régions, routage et capacité des équipements. Dans une topologie hub-spoke, le hub peut centraliser pare-feu, DNS, passerelles et services partagés. Les spokes isolent les charges applicatives. Une route disponible ne signifie pas qu’un flux doit être autorisé.

## 3. Traiter l’identité comme un service critique

Active Directory local et Microsoft Entra ID peuvent coexister. Il faut choisir le modèle d’authentification et de synchronisation, définir la source d’autorité des attributs et protéger les composants qui relient les environnements.

Principes : MFA selon les scénarios, comptes d’administration distincts, moindre privilège, comptes d’urgence cloud-only contrôlés, supervision de la synchronisation et procédures de récupération documentées. La synchronisation d’identités n’est pas une sauvegarde.

## 4. Étendre la gestion aux serveurs avec Azure Arc

Azure Arc permet de représenter et gérer dans Azure des serveurs Windows et Linux hébergés hors d’Azure. L’agent Connected Machine établit le lien de gestion. Les fonctionnalités disponibles dépendent des extensions, politiques, rôles et services activés.

Déploiement recommandé : inventaire, validation des prérequis réseau, groupes de ressources et tags, enrôlement pilote, politiques adaptées, extensions nécessaires seulement, puis contrôle de l’état des agents et des coûts.

Arc ne remplace pas automatiquement les outils existants d’administration ou de supervision. Il ajoute un plan de gestion Azure pour les ressources compatibles.

## 5. Superviser le service de bout en bout

Couvrez disponibilité, performance, sécurité et expérience utilisateur. Azure Monitor et Log Analytics peuvent collecter métriques et journaux de ressources Azure et de serveurs hybrides intégrés. Network Watcher fournit des outils de diagnostic réseau. Zabbix ou Prometheus peuvent rester pertinents pour les systèmes locaux. Définissez les responsabilités et évitez les doubles collectes non maîtrisées.

## 6. Résilience et coûts

Pour chaque service, documentez RTO, RPO, dépendances, sauvegardes, clés de chiffrement, procédure de restauration et fréquence des tests. Une sauvegarde non restaurée en exercice ne constitue pas une preuve suffisante de reprise.

Surveillez transferts réseau, passerelles, volume de journaux, rétention, extensions et ressources laissées actives. Définissez budgets et responsables dès le pilote.

## 7. Feuille de route

| Phase | Livrable |
|---|---|
| Découverte | Cartographie applications, identités, flux et dépendances |
| Cible | Architecture réseau, identité, sécurité et gouvernance |
| Fondation | Landing zone, politiques, journaux et connectivité |
| Pilote | Application et serveurs représentatifs |
| Industrialisation | Infrastructure as Code, procédures et supervision |
| Migration | Vagues, critères d’arrêt et retour arrière |
| Amélioration | Revue coûts, sécurité et disponibilité |

## Conclusion

Une bonne architecture hybride est d’abord une architecture gouvernée. La connectivité permet aux composants de communiquer ; l’identité, les politiques, la supervision et la reprise rendent le système exploitable et sécurisé. Concevez ces dimensions ensemble, validez-les sur un pilote et industrialisez lorsque les responsabilités sont claires.

## Références

- [Azure Cloud Adoption Framework – Landing zones](https://learn.microsoft.com/en-us/azure/cloud-adoption-framework/ready/landing-zone/)
- [Azure Arc-enabled servers overview](https://learn.microsoft.com/en-us/azure/azure-arc/servers/overview)
- [Azure Monitor enterprise monitoring architecture](https://learn.microsoft.com/en-us/azure/azure-monitor/enterprise-monitoring-architecture)
