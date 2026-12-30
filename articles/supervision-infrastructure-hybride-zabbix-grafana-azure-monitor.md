# Superviser une infrastructure hybride : Zabbix, Grafana et Azure Monitor sans perdre le contexte

![Infographie : Supervision : du signal au service](../assets/articles/supervision-infrastructure-hybride-zabbix-grafana-azure-monitor.svg)

**Oi Nguetta · 30 décembre 2026 · Niveau avancé**

## La supervision doit expliquer l’impact

Une infrastructure hybride combine réseau, hyperviseurs, serveurs locaux, machines virtuelles cloud, applications et services d’identité. Multiplier les outils sans modèle commun produit des alertes redondantes et des tableaux de bord qui n’expliquent pas l’impact métier.

Définissez les services à superviser, leurs dépendances et les indicateurs qui détectent une dégradation avant qu’elle ne devienne un incident majeur.

## 1. Structurer les couches d’observabilité

| Couche | Signaux | Sources possibles |
|---|---|---|
| Infrastructure | CPU, mémoire, disques, disponibilité | Zabbix, agents, SNMP, Azure Monitor |
| Virtualisation | Hôtes, VM, stockage, snapshots | Hyper-V, outils d’hyperviseur |
| Réseau | Latence, perte, erreurs, VPN | SNMP, probes, Network Watcher |
| Système | Services et journaux Windows/Linux | Agents, Azure Monitor Agent |
| Application | Disponibilité HTTP, temps de réponse | Probes, Prometheus, Application Insights |
| Sécurité | Authentifications et changements privilégiés | SIEM et sources de sécurité |

Les métriques décrivent des séries numériques, les logs enregistrent des événements et les traces suivent une requête entre composants. Ils se complètent sans se substituer les uns aux autres.

## 2. Donner un rôle clair aux outils

- **Zabbix :** disponibilité et supervision d’équipements et serveurs.
- **Prometheus :** collecte de métriques via exporters et instrumentation.
- **Grafana :** visualisation et corrélation de sources ; il ne remplace pas les collecteurs.
- **Azure Monitor :** métriques, journaux, alertes et visualisations des ressources Azure et serveurs hybrides intégrés.
- **Azure Arc :** plan de gestion pour intégrer certains serveurs hors Azure ; ce n’est pas à lui seul une plateforme complète de supervision.

La coexistence est pertinente si les responsabilités sont documentées. Évitez les doubles collectes non maîtrisées.

## 3. Architecture logique

~~~text
Serveurs locaux / Hyper-V / Réseau / Applications
        |                    |
   Agents / SNMP       Exporters / Probes
        |                    |
      Zabbix              Prometheus
        |                    |
        +------ Grafana -----+
                  |
       Tableaux de bord et alertes ciblées

Serveurs locaux et VM Azure
        |
 Azure Arc (serveurs hybrides)
        |
 Azure Monitor Agent + Data Collection Rules
        |
 Log Analytics / Azure Monitor / Alertes
~~~

Cette représentation est logique. Les flux réels, agents, ports, régions et destinations doivent être validés dans le design détaillé.

## 4. Définir des alertes actionnables

Une alerte doit avoir un propriétaire, une condition claire, une gravité, une fenêtre d’évaluation, un contexte et une procédure.

Exemples : disponibilité des contrôleurs de domaine, état de réplication AD, espace libre et tendance des volumes, résultat des sauvegardes, disponibilité Hyper-V, connectivité site-Azure, absence de données d’un agent et temps de réponse applicatif.

Évitez une alerte critique sur un seuil isolé sans tenir compte de la durée, de la tendance et de l’impact. Un disque à 80 % n’a pas le même risque selon sa vitesse de croissance.

## 5. Superviser les connexions hybrides

Azure Network Watcher propose des outils de diagnostic et de suivi de connectivité. Connection Monitor mesure la connectivité entre des points de terminaison pris en charge, y compris certains hôtes locaux intégrés via Azure Arc. Vérifiez les prérequis et extensions selon le scénario.

Pour les liens VPN ou ExpressRoute, surveillez état des tunnels et passerelles, latence, perte de paquets, changements de routes, erreurs d’interface et accès DNS/applicatif. Un tunnel « up » ne garantit pas que l’application est disponible : ajoutez des tests de bout en bout.

## 6. Maîtriser les coûts et la qualité

Définissez les données nécessaires, les durées de conservation et les responsabilités. Standardisez les noms, unités, fuseaux horaires et identifiants d’actifs. Évitez les doublons, testez les notifications et révisez les seuils régulièrement.

Chaque alerte doit être associée à une fiche d’exploitation : symptômes, contrôles, actions autorisées, escalade, critères de résolution et éléments à joindre au ticket. Mesurez les faux positifs, délais de prise en charge et incidents détectés avant signalement utilisateur.

## Conclusion

Une supervision hybride efficace repose sur un modèle de données cohérent, des outils complémentaires et des alertes orientées service. Définissez les questions opérationnelles, attribuez un rôle à chaque plateforme et validez les flux et les coûts sur un périmètre pilote.

## Références

- [Microsoft Learn – Cloud-native monitoring and alerts with Azure Arc-enabled servers](https://learn.microsoft.com/en-us/azure/azure-arc/servers/cloud-native/monitor-alerts)
- [Microsoft Learn – Network monitoring and observability](https://learn.microsoft.com/en-us/azure/networking/design-guide/monitor)
- [Microsoft Learn – Best practices for monitoring virtual machines in Azure Monitor](https://learn.microsoft.com/en-us/azure/azure-monitor/best-practices-vm)
- [Zabbix documentation](https://www.zabbix.com/documentation/current/en/manual)
- [Prometheus documentation](https://prometheus.io/docs/introduction/overview/)
