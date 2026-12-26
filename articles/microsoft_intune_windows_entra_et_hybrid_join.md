# Guide consolidé Microsoft Intune pour Windows

## Microsoft Entra Join et Microsoft Entra hybrid join

**Version 1.0**  
**Revue le 26 novembre 2026**  
**Public visé** Administrateurs poste de travail, identité, réseau et sécurité  
**Périmètre** Windows 11, Microsoft Intune, Microsoft Entra ID et Active Directory local lorsque Hybrid Join est nécessaire

---

## 1. Objet du document

Ce guide remplace et consolide les deux documents d’origine. Il fournit un modèle de déploiement et d’exploitation pour un parc Windows mêlant les deux modes d’identité suivants.

| Mode | Usage recommandé | Dépendances principales |
| --- | --- | --- |
| **Microsoft Entra Join** | Nouveaux appareils et postes pouvant fonctionner sans dépendance permanente à Active Directory local | Microsoft Entra ID, Intune, accès Internet et services cloud |
| **Microsoft Entra hybrid join** | Postes existants ou applications qui dépendent encore d’Active Directory, de GPO ou de ressources locales | Active Directory, synchronisation d’identité, contrôleur de domaine joignable et Intune |

Le résultat attendu est un parc où les nouveaux appareils sont déployés en Entra Join et où Hybrid Join est limité aux dépendances restantes, puis réduit progressivement.

> Les portails et libellés Microsoft évoluent régulièrement. Quand un chemin de menu diffère, recherchez le nom exact du paramètre dans le centre d’administration concerné. Les liens Microsoft Learn de la section 18 font foi en cas d’écart.

---

## 2. Principes d’architecture

### 2.1 Décision de référence

| Cas | Mode cible | Méthode d’inscription | Raison d’être |
| --- | --- | --- | --- |
| Nouveau poste utilisateur standard | Entra Join | Windows Autopilot device preparation ou Autopilot classique | Déploiement cloud, sans image personnalisée ni dépendance à un contrôleur de domaine pendant OOBE |
| Poste existant joint au domaine | Hybrid Join | GPO d’inscription automatique MDM | Préserve l’identité et les dépendances AD pendant la transition |
| Poste géré par Configuration Manager | Co-management ou migration planifiée | Selon les charges de travail transférées | Évite de déplacer simultanément toutes les charges de gestion |
| Poste nécessitant encore une jonction AD durant OOBE | Hybrid Join | Autopilot classique avec Intune Connector for Active Directory | Cas exceptionnel qui exige un contrôleur de domaine ou un VPN durant le déploiement |
| Appareil personnel | Entra registered avec règles BYOD dédiées | Ajout d’un compte professionnel ou Portail d’entreprise | Sépare le BYOD du parc d’entreprise et de ses exigences de conformité |

### 2.2 Règles de conception

1. Créer, tester et documenter chaque stratégie sur un groupe pilote avant toute affectation large.
2. Assigner les stratégies de sécurité et de configuration aux appareils lorsque le paramètre concerne la machine.
3. Assigner l’inscription MDM et l’accès conditionnel aux utilisateurs lorsque la décision porte sur l’identité qui accède à la ressource.
4. Prévoir explicitement les groupes d’exclusion temporaires, leur propriétaire, leur motif et leur date d’expiration.
5. Éviter d’administrer le même paramètre avec une GPO et une stratégie MDM sans avoir défini la règle de priorité et le plan de retrait.
6. Publier les prérequis réseau avant le pilote, car un proxy ou une inspection TLS peut empêcher l’enregistrement de l’appareil avant que les équipes ne puissent le diagnostiquer à distance.
7. Conserver une procédure de retour arrière par vague, comprenant le retrait d’affectation, l’arrêt de la vague et la communication aux utilisateurs.

### 2.3 Flux d’un appareil Hybrid Join existant

```text
Active Directory local
        |
        | Synchronisation de l’objet ordinateur et utilisateur
        v
Microsoft Entra ID <--- SCP découvert par le poste --- Poste joint au domaine
        |                                                   |
        | PRT et identité Hybrid Join                         | GPO MDM
        v                                                   v
Microsoft Intune <--- tâche EnterpriseMgmt --- Inscription MDM
        |
        +--> profils, applications, conformité, chiffrement, mises à jour
```

### 2.4 Flux d’un nouveau poste Entra Join

```text
OOBE Windows + accès Internet
        |
        v
Authentification Microsoft Entra de l’utilisateur
        |
        v
Entra Join + inscription automatique Intune
        |
        v
Autopilot device preparation ou Autopilot
        |
        +--> applications indispensables
        +--> scripts indispensables
        +--> profils de configuration et sécurité
        +--> BitLocker, conformité et mises à jour
```

---

## 3. Gouvernance, rôles et conventions

### 3.1 Comptes d’urgence

Créer au minimum deux comptes d’accès d’urgence cloud-only. Ils doivent être exclus de toute stratégie d’accès conditionnel susceptible de bloquer les administrateurs. Conserver leurs mots de passe dans un coffre-fort approuvé, contrôler leur utilisation et tester périodiquement une connexion de récupération.

Les comptes d’urgence sont des comptes d’administration. Ils ne servent ni à l’usage quotidien ni aux scripts d’exploitation.

### 3.2 Délégation minimale

| Activité | Rôle recommandé | Contrôle à appliquer |
| --- | --- | --- |
| Configuration Intune globale | Intune Administrator | Réserver au petit groupe de responsables Endpoint |
| Stratégies de chiffrement, antivirus et pare-feu | Endpoint Security Manager | Utiliser une balise d’étendue si plusieurs entités administrent le parc |
| Assistance sur les appareils et clés BitLocker | Helpdesk Administrator ou rôle Intune sur mesure | Limiter la lecture de clés à l’équipe de support habilitée et consulter les journaux d’audit |
| Lecture de rapports | Read Only Operator ou rôle de lecture dédié | Aucun droit de modification |
| Synchronisation d’identité | Hybrid Identity Administrator | Séparer de l’administration quotidienne des postes |
| Accès conditionnel | Conditional Access Administrator | Traiter les changements selon une procédure avec test en report-only |

### 3.3 Convention de nommage

Utiliser un préfixe fonctionnel, la plateforme, le périmètre et l’anneau. Éviter les noms qui ne décrivent que l’auteur ou la date de création.

| Objet | Exemple |
| --- | --- |
| Groupe appareils Hybrid Join | `GRP-INTUNE-DEV-WIN-HYBRID` |
| Groupe appareils Entra Join | `GRP-INTUNE-DEV-WIN-ENTRA` |
| Groupe utilisateurs pilote | `GRP-INTUNE-USR-PILOT` |
| Groupe d’exclusion matériel | `GRP-INTUNE-EXC-LEGACY-HW` |
| Profil de configuration | `CFG-WIN-BASELINE-SECURITY-PILOT` |
| Stratégie BitLocker | `SEC-WIN-BITLOCKER-ENTRA-RECOVERY` |
| Stratégie de conformité | `COMP-WIN11-BASELINE` |
| Accès conditionnel | `CA-WIN-REQUIRE-COMPLIANT-DEVICE` |
| Anneau de mises à jour | `WUfB-WIN-RING-01-PILOT` |

### 3.4 Groupes de référence

| Groupe | Type conseillé | Cible |
| --- | --- | --- |
| `GRP-INTUNE-DEV-WIN-HYBRID` | Dynamique | Appareils Windows dont `deviceTrustType` correspond à `ServerAD` |
| `GRP-INTUNE-DEV-WIN-ENTRA` | Dynamique | Appareils Windows dont `deviceTrustType` correspond à `AzureAD` |
| `GRP-INTUNE-USR-PILOT` | Assigné | Utilisateurs représentatifs de l’IT et des métiers |
| `GRP-INTUNE-DEV-PILOT` | Assigné | Appareils de test maîtrisés |
| `GRP-ENTRA-CA-EMERGENCY-EXCLUSIONS` | Assigné | Comptes d’urgence uniquement |
| `GRP-INTUNE-EXC-<motif>` | Assigné | Exclusion documentée, propriétaire nommé, date d’expiration |

Exemple de règle dynamique à valider dans le tenant avant mise en production.

```text
(device.deviceOSType -eq "Windows") and (device.deviceTrustType -eq "ServerAD")
```

Les attributs réellement disponibles doivent être vérifiés sur plusieurs objets de chaque type. Une règle dynamique vide ou trop large donne l’impression que la stratégie a été créée correctement tout en ciblant le mauvais parc.

---

## 4. Préparation du programme

### 4.1 Inventaire initial

Construire un inventaire avec au minimum les champs suivants.

| Domaine | Données à relever | Décision associée |
| --- | --- | --- |
| Système | Édition, version, build, état de support, architecture | Version cible et anneau de mise à jour |
| Identité | DomainJoined, AzureAdJoined, PRT, objet Entra dupliqué | Mode de jonction et remédiation |
| Matériel | TPM, UEFI, Secure Boot, capacité disque, état de batterie | Éligibilité au chiffrement silencieux et à Windows 11 |
| Récupération | WinRE activé, partition de récupération, statut BitLocker | Prérequis de chiffrement et remédiation ciblée |
| Réseau | Proxy machine, VPN, accès aux endpoints Microsoft | Faisabilité de Hybrid Join et de l’inscription MDM |
| Logiciels | Antivirus, chiffrement tiers, agent Configuration Manager, GPO de sécurité | Dépendances et conflits à résoudre |
| Utilisateur | Licence Intune et Entra P1 ou équivalent, appartenance MDM scope | Éligibilité à l’inscription automatique |

### 4.2 Critères de sortie avant le pilote

- Les utilisateurs pilotes ont une licence incluant Intune et l’édition Entra requise pour l’inscription MDM automatique.
- Les objets ordinateur Hybrid Join sont inclus dans le périmètre de synchronisation.
- La découverte DNS, le proxy et la sortie HTTPS permettent la connexion aux endpoints Microsoft nécessaires.
- Les anciennes stratégies GPO de WSUS, BitLocker et de configuration qui entrent en conflit sont recensées.
- Chaque profil Intune a une affectation pilote, une affectation de production prévue et une procédure de retrait.
- Les comptes d’urgence sont créés, testés et exclus des stratégies d’accès conditionnel pertinentes.
- Un support de niveau 1 dispose du mode opératoire de récupération BitLocker et des droits requis pour consulter les clés.

### 4.3 Prérequis réseau

La liste des endpoints est maintenue par Microsoft et doit être gérée comme une dépendance vivante dans l’équipe réseau. Autoriser les catégories Microsoft requises pour Entra, Intune, Windows Update, Autopilot, Microsoft Store si utilisé, Delivery Optimization et OneDrive si KFM est déployé.

Pour Hybrid Join, le poste doit notamment atteindre `login.microsoftonline.com`, `device.login.microsoftonline.com` et `enterpriseregistration.windows.net`. L’inspection TLS doit exclure les flux d’enregistrement d’appareil, sinon l’authentification par certificat de l’appareil et l’accès conditionnel basé sur celui-ci peuvent échouer. Les appareils distants doivent également atteindre un contrôleur de domaine selon les étapes qui l’exigent.

Documenter séparément les exceptions proxy dans le contexte **machine**, car l’enregistrement Hybrid Join s’exécute avant l’ouverture de session utilisateur. WPAD ou une configuration WinHTTP par GPO peuvent être nécessaires selon l’architecture proxy.

### 4.4 DNS de découverte Intune

Les CNAME sont utiles pour simplifier la découverte manuelle de l’inscription et valider des flux qui l’utilisent. L’inscription automatique MDM sur un appareil Entra Join ou Hybrid Join repose sur Microsoft Entra et ne doit pas être considérée comme dépendante de ces CNAME.

| CNAME | Cible | Usage |
| --- | --- | --- |
| `EnterpriseEnrollment.<domaine>` | `EnterpriseEnrollment-s.manage.microsoft.com` | Découverte du service d’inscription Intune |
| `EnterpriseRegistration.<domaine>` | `EnterpriseRegistration.windows.net` | Recommandé lorsque l’accès conditionnel est utilisé avec les domaines de l’organisation |

Après publication, valider le CNAME dans le centre d’administration Intune. Tenir compte de tous les suffixes UPN routables utilisés par les collaborateurs.

---

## 5. Socle du tenant Intune et Microsoft Entra

### 5.1 Autorité MDM et inscription automatique

1. Dans le centre d’administration Intune, vérifier que l’autorité MDM est **Microsoft Intune**.
2. Dans Microsoft Entra, ouvrir la page de mobilité MDM et MAM puis sélectionner **Microsoft Intune**.
3. Régler l’étendue utilisateur MDM sur **Some** et cibler le groupe pilote.
4. Conserver les URL par défaut des conditions d’utilisation, de découverte et de conformité, sauf exigence documentée.
5. Valider l’inscription sur des comptes pilotes avec une licence réelle.
6. Étendre l’étendue à des groupes de vagues. Le passage à **All** intervient seulement lorsque le fonctionnement de l’ensemble du parc et des comptes de service a été validé.

L’étendue MDM est un réglage d’identité. Une stratégie de conformité ou un profil de configuration ne peut pas compenser un utilisateur hors étendue ou non licencié.

### 5.2 Paramètres de jonction et restrictions d’inscription

Dans Microsoft Entra, définir qui peut joindre un appareil à Microsoft Entra. Pour un pilote, cibler les groupes appropriés. Pour une stratégie plus large, surveiller la limite d’appareils par utilisateur et appliquer une procédure de récupération lorsque la limite est atteinte.

Dans Intune, vérifier les restrictions par plateforme et par type d’appareil.

| Contrôle | Paramètre attendu | Point de contrôle |
| --- | --- | --- |
| Windows MDM | Autorisé pour les utilisateurs ciblés | L’inscription Hybrid Join par GPO doit pouvoir atteindre Intune |
| Appareils personnels | Décision explicite par scénario | Une interdiction globale peut bloquer un flux transitoire selon le type d’enregistrement observé |
| Limite d’appareils | Compatible avec les usages réels | Tester un utilisateur proche de la limite |
| Restrictions personnalisées | Affectations revues | Vérifier l’ordre de priorité entre restrictions |

### 5.3 Balises d’étendue et séparation administrative

Utiliser les balises d’étendue pour restreindre la visibilité des appareils lorsqu’une équipe régionale ou une filiale ne doit administrer qu’un sous-ensemble du parc. Une balise ne remplace pas une stratégie d’accès conditionnel ni un groupe de sécurité. Elle organise l’administration Intune.

### 5.4 Stratégie de cycle de vie des appareils

Définir les états suivants dans la procédure d’exploitation.

| État | Action Intune | Action Entra | Action locale ou métier |
| --- | --- | --- | --- |
| Perdu ou volé | Synchroniser, verrouiller ou effacer selon décision sécurité | Révoquer les sessions si nécessaire, désactiver l’objet selon procédure | Ouvrir l’incident et préserver les éléments de preuve |
| Restitué | Retire ou Wipe selon réemploi | Vérifier l’identité et la propriété | Effacer les données, réaffecter via Autopilot si applicable |
| Sorti du parc | Retire l’appareil | Supprimer l’objet après vérification des dépendances | Retirer des groupes, mettre à jour l’inventaire et les licences |

Ne supprimer un objet Entra ou Intune qu’après avoir validé le scénario de réemploi et la disponibilité des clés de récupération nécessaires pendant la période de conservation définie.

---

## 6. Parc existant en Microsoft Entra hybrid join

### 6.1 Prérequis Hybrid Join

| Exigence | Contrôle | Responsable |
| --- | --- | --- |
| Poste joint à AD DS | `DomainJoined : YES` dans `dsregcmd /status` | Équipe Active Directory |
| Objet ordinateur synchronisé | OU dans le périmètre Entra Connect ou Cloud Sync selon l’architecture retenue | Équipe identité |
| SCP disponible | SCP configuré via Entra Connect ou ciblé côté client pendant le pilote | Équipe identité |
| Réseau | DNS AD, contrôleur de domaine et endpoints Entra accessibles | Réseau et identité |
| Proxy | Authentification utilisable par le contexte machine | Réseau |
| Utilisateur | UPN routable et synchronisé, licence Intune, présence dans l’étendue MDM | Identité et Endpoint |
| Agent historique | Absence d’ancien agent Intune classique | Endpoint |

### 6.2 Configuration du SCP avec Microsoft Entra Connect

Pour les domaines gérés, ouvrir Microsoft Entra Connect puis utiliser **Configure** et **Configure device options**. Sélectionner **Configure Microsoft Entra hybrid join**, choisir les systèmes d’exploitation concernés, puis configurer le SCP pour chaque forêt.

Le compte Entra utilisé doit avoir le rôle **Hybrid Identity Administrator**. Le compte Active Directory utilisé pour écrire le SCP nécessite les droits nécessaires dans la forêt. Vérifier avant la production que les unités d’organisation contenant les ordinateurs cibles sont effectivement synchronisées.

Les environnements fédérés, les suffixes UPN non routables, les forêts multiples et les systèmes plus anciens nécessitent une étude spécifique. Ne pas déployer une configuration SCP globale sans pilote dans ces cas.

### 6.3 Déploiement Hybrid Join ciblé

Un déploiement ciblé limite l’exposition avant la création ou l’activation à l’échelle de la forêt.

1. Créer une OU ou un groupe pilote comprenant des appareils représentatifs.
2. Appliquer le SCP côté client selon la procédure Microsoft dédiée au déploiement ciblé.
3. Vérifier l’enregistrement de chaque appareil pilote avec `dsregcmd /status`.
4. Corriger les problèmes de proxy, de synchronisation d’objet, d’UPN et de connectivité avant d’élargir.
5. Déployer le SCP global une fois les critères de succès remplis.

### 6.4 Vérification Hybrid Join

Exécuter dans un terminal administrateur ou dans le contexte de support.

```cmd
dsregcmd /status
```

Les valeurs attendues sont les suivantes.

| Section | Valeur attendue | Signification |
| --- | --- | --- |
| Device State | `AzureAdJoined : YES` | L’appareil possède une identité Entra Join ou Hybrid Join |
| Device State | `DomainJoined : YES` | L’appareil est joint à Active Directory local |
| SSO State | `AzureAdPrt : YES` après ouverture de session éligible | Le PRT est disponible pour l’authentification intégrée |
| Device Details | DeviceId et TenantId cohérents | L’objet local et le tenant attendu sont associés |

Un appareil Hybrid Join doit présenter simultanément `AzureAdJoined : YES` et `DomainJoined : YES`. Ne conclure à la réussite qu’après avoir vérifié l’objet dans Microsoft Entra et une synchronisation Intune effective.

### 6.5 Inscription automatique Intune par GPO

Créer une GPO dédiée, liée uniquement à l’OU pilote dans un premier temps.

**Chemin de la stratégie**

```text
Configuration ordinateur
  > Stratégies
    > Modèles d’administration
      > Composants Windows
        > MDM
          > Activer l’inscription automatique MDM à l’aide des informations
            d’identification Microsoft Entra par défaut
```

Configurer la stratégie sur **Activé** avec **Informations d’identification utilisateur**. Ce mode convient à l’inscription standard d’un parc Hybrid Join, sous réserve que l’utilisateur soit sous licence et inclus dans l’étendue MDM.

Après application de la GPO, Windows crée des tâches dans `\Microsoft\Windows\EnterpriseMgmt`. L’inscription peut être observée dans les journaux MDM et dans le centre d’administration Intune.

L’inscription s’exécute en arrière-plan après l’ouverture de session avec un compte Microsoft Entra. Une demande d’authentification multifacteur peut apparaître si elle est requise. Un poste déjà géré par l’ancien agent Intune classique ne peut pas être inscrit par ce mécanisme et peut générer l’erreur `0x80180026`.

### 6.6 Validation de l’inscription par GPO

| Étape | Vérification | Résultat attendu |
| --- | --- | --- |
| 1 | `gpresult /h` ou RSOP | La GPO MDM est appliquée au poste |
| 2 | `dsregcmd /status` | Hybrid Join et PRT valides |
| 3 | Planificateur de tâches | Tâches EnterpriseMgmt présentes |
| 4 | Journal DeviceManagement-Enterprise-Diagnostics-Provider | Aucun échec d’inscription persistant |
| 5 | Intune > Devices | Appareil présent avec date de dernier check-in récente |
| 6 | Profil pilote | État de déploiement reçu ou appliqué |

### 6.7 Problèmes Hybrid Join fréquents

| Symptôme | Causes habituelles | Vérifications et action |
| --- | --- | --- |
| `AzureAdJoined : NO` | SCP absent ou incorrect, objet non synchronisé, proxy machine bloquant | Vérifier SCP, périmètre de synchronisation, DNS, endpoint et proxy machine |
| `AzureAdPrt : NO` | UPN, authentification, heure, connectivité ou session utilisateur | Vérifier l’UPN, l’heure, la connectivité Entra et l’état de session |
| Inscription MDM absente | Utilisateur hors étendue MDM, absence de licence, GPO non appliquée | Vérifier licence, MDM user scope et résultat GPO |
| Appareil en état pending | Synchronisation ou enregistrement incomplet | Consulter le journal d’enregistrement et la documentation de dépannage Hybrid Join |
| Conformité incohérente | GPO locale en conflit, appareil dupliqué ou check-in ancien | Identifier l’objet actif, retirer le conflit et synchroniser |

Éviter `dsregcmd /leave` comme première action de support. Cette commande modifie l’état d’identité de l’appareil. L’utiliser uniquement dans une procédure approuvée, après avoir capturé les diagnostics et vérifié le scénario de réinscription.

---

## 7. Nouveaux appareils en Microsoft Entra Join

### 7.1 Choisir le scénario Autopilot

| Scénario | Quand l’utiliser | Prérequis particuliers |
| --- | --- | --- |
| Windows Autopilot device preparation | Nouveau poste Windows 11 cloud-first | Entra Join seulement, groupe d’appareils associé à la stratégie, applications et scripts sélectionnés |
| Autopilot classique piloté par l’utilisateur | Besoin de fonctionnalités Autopilot classiques, appareil enregistré ou profil plus spécifique | Profil Autopilot et, le plus souvent, hash matériel ou import par le fournisseur |
| Autopilot self-deploying | Kiosque ou appareil partagé sans utilisateur principal | Matériel et scénario compatibles, Entra Join |
| Autopilot Hybrid Join | Dépendance AD réellement impossible à supprimer pendant OOBE | Connecteur Intune pour Active Directory, AD joignable et complexité opérationnelle assumée |

### 7.2 Windows Autopilot device preparation

Windows Autopilot device preparation prend en charge uniquement Microsoft Entra Join. Les prérequis Windows publiés par Microsoft sont Windows 11 24H2 ou version ultérieure, ou Windows 11 22H2 et 23H2 avec KB5035942 ou ultérieur.

#### Préparation

1. Activer l’inscription automatique Intune pour le groupe d’utilisateurs concerné.
2. Autoriser les utilisateurs ciblés à joindre des appareils à Microsoft Entra.
3. Créer un groupe de sécurité d’appareils assigné et contrôler précisément son propriétaire.
4. Créer un groupe d’utilisateurs qui recevra la stratégie de préparation.
5. Préparer les applications et scripts indispensables à la première session.
6. Valider la détection, l’installation silencieuse et la désinstallation de chaque application critique hors OOBE avant de l’ajouter à la stratégie.

#### Création de la stratégie

Dans Intune, ouvrir **Devices > Windows > Windows enrollment > Device preparation policies**, créer une stratégie pilotée par l’utilisateur puis choisir les applications et scripts indispensables. Affecter la stratégie au groupe d’utilisateurs prévu.

La préparation d’appareil est conçue pour une liste réduite de dépendances de démarrage. Conserver les logiciels volumineux, les mises à jour non critiques et les tâches longues pour l’après-provisionnement afin de réduire les blocages de l’OOBE.

#### Test de recette

| Contrôle | Résultat attendu |
| --- | --- |
| Première connexion OOBE | L’utilisateur pilote peut s’authentifier et joindre le tenant |
| Identité | `AzureAdJoined : YES` et `DomainJoined : NO` |
| Inscription | Appareil visible dans Intune avec un propriétaire et un dernier check-in récent |
| Applications bloquantes | Installation réussie et détection valide |
| Compte local | Utilisateur standard selon la stratégie choisie |
| Chiffrement | Clé de récupération sauvegardée avant validation complète du chiffrement silencieux |
| Rapport | Le rapport device preparation montre les phases et l’état attendu |

### 7.3 Autopilot classique avec Entra Join

Utiliser Autopilot classique lorsque le scénario nécessite son modèle de profil, l’enregistrement matériel ou des fonctionnalités non couvertes par device preparation.

1. Importer le hash matériel ou demander son enregistrement au fabricant ou revendeur.
2. Créer un profil Autopilot Entra Join adapté au type d’utilisateur et au mode de déploiement.
3. Affecter le profil au groupe d’appareils Autopilot.
4. Configurer l’Enrollment Status Page avec une liste d’applications critique courte et testée.
5. Tester sur un appareil neuf ou correctement réinitialisé.
6. Vérifier que les applications, le profil de chiffrement et les stratégies de conformité arrivent selon l’ordre prévu.

### 7.4 Autopilot Hybrid Join comme exception

Autopilot Hybrid Join ajoute une dépendance à Active Directory et au réseau local pendant le déploiement. Il est réservé aux cas dont le besoin a été explicitement validé.

| Élément | Exigence |
| --- | --- |
| Intune Connector for Active Directory | Installer la version en support sur un serveur membre adéquat, surveiller son état et documenter son compte de service |
| Unité d’organisation cible | Définie à l’avance, avec permissions minimales pour la création d’objets ordinateur |
| Connectivité | Contrôleur de domaine joignable durant le déploiement, directement ou au travers d’un VPN conçu pour OOBE |
| Profil de jonction de domaine | Nom de domaine, OU cible et convention de nommage vérifiés dans un pilote |
| Profil Autopilot | Configuré pour Microsoft Entra hybrid join |
| Enregistrement Autopilot | Appareil enregistré avant le déploiement |

Ne précréer les objets ordinateur que si un processus AD établi l’exige. Le modèle standard laisse le connecteur gérer l’objet dans l’OU désignée, avec les permissions strictement nécessaires.

Le connecteur actuel s’installe sur Windows Server 2016 ou ultérieur avec .NET Framework 4.7.2 ou ultérieur. Pour assurer continuité et capacité, installer plusieurs connecteurs dans le même domaine sur des serveurs distincts. Un seul connecteur est installé par serveur et chaque connecteur doit pouvoir créer les objets ordinateur dans le domaine qu’il traite.

La version du connecteur doit être au moins `6.2501.2000.5`. Les versions antérieures ne traitent plus les demandes d’inscription. La version `6.2504.2001.8` ou ultérieure utilise WebView2 et évite la dépendance antérieure à la configuration Internet Explorer Enhanced Security. Contrôler dans Intune que chaque connecteur est **Active** et examiner les journaux `Microsoft > Intune > ODJConnectorService` sur le serveur.

Le compte qui installe le connecteur doit être administrateur local du serveur. L’installation configurée avec compte de service géré requiert la permission de créer les objets `msDS-ManagedServiceAccount` dans le conteneur Managed Service Accounts. Le MSA doit ensuite disposer de la capacité de créer les objets ordinateur dans l’OU cible. Tester la limite et les permissions de création avant la première vague.

---

## 8. Configuration Windows par Intune

### 8.1 Outil de configuration à privilégier

Utiliser le **Settings catalog** pour les nouvelles configurations Windows. Il permet de rechercher les paramètres, d’afficher les dépendances et de regrouper les réglages de manière lisible. Utiliser les modèles dédiés lorsque Microsoft propose une surface spécialisée, notamment pour BitLocker, LAPS, Defender, pare-feu et mises à jour.

Un profil ne doit pas devenir un conteneur indifférencié de centaines de paramètres. Organiser les profils par intention technique afin de faciliter la lecture des conflits et le retour arrière.

| Domaine | Profil conseillé |
| --- | --- |
| Durcissement système général | Security baseline ou Settings catalog documenté |
| Pare-feu | Endpoint security > Firewall |
| Antivirus et ASR | Endpoint security > Antivirus et Attack surface reduction |
| Chiffrement | Endpoint security > Disk encryption > BitLocker |
| Administrateur local | Endpoint security > Account protection > Windows LAPS |
| OneDrive KFM | Settings catalog ou modèle administratif OneDrive |
| Mise à jour | Update rings et stratégies Windows Update dédiées |

### 8.2 Migration des GPO

Avant d’affecter `MDMWinsOverGP`, exporter et analyser les GPO. L’outil Group Policy analytics aide à identifier les paramètres MDM disponibles. Il ne prouve pas que la stratégie résultante répond à tous les besoins métiers.

Processus recommandé.

1. Exporter les GPO depuis GPMC et les importer dans Group Policy analytics.
2. Classer chaque paramètre en quatre états, conserver, migrer, remplacer par une autre solution, retirer.
3. Créer un profil Intune de test pour les paramètres à migrer.
4. Vérifier le résultat sur appareils pilotes avec un rapport de stratégie et les journaux MDM.
5. Retirer ou exclure la GPO héritée pour la vague validée.
6. Utiliser `MDMWinsOverGP` uniquement pour les paramètres qui relèvent du Policy CSP et lorsque le conflit a été analysé.

Les préférences de stratégie de groupe, les lecteurs mappés, les imprimantes, les scripts de connexion et des extensions tierces exigent souvent une solution distincte. Ils ne doivent pas être marqués « migrés » uniquement parce que le fichier GPO a été importé dans l’analyseur.

### 8.3 Paramètres de référence Windows

| Domaine | Intention | Vérification |
| --- | --- | --- |
| Pare-feu | Activer les profils requis et gérer les exceptions documentées | État de profil et journal d’événements |
| Microsoft Defender ou EDR choisi | Définir l’antivirus enregistré, la protection temps réel et les exclusions approuvées | État produit et portail EDR |
| ASR | Introduire les règles en audit puis bloquer par vagues | Rapports ASR et incidents d’application |
| Contrôle de compte utilisateur | Maintenir un niveau cohérent avec les droits utilisateurs | Test d’installation avec compte standard |
| Navigateur | Mettre à jour Edge, extensions et protections selon le standard | Rapport de configuration et test applicatif |
| Stockage | Configurer OneDrive Files On-Demand et KFM si adoptés | Synchronisation utilisateur et espace disque |

### 8.4 OneDrive Known Folder Move

Si KFM est retenu, configurer au minimum l’ouverture de session silencieuse, le déplacement silencieux des dossiers connus, l’identifiant de tenant, Files On-Demand et la politique de retour des dossiers. Tester les volumes de données, les utilisateurs avec profils anciens et les sites à bande passante limitée.

Déployer KFM par vagues avec une communication utilisateur. Ne retirer une redirection de dossiers existante qu’après avoir vérifié que les données sont synchronisées et accessibles.

### 8.5 Déploiement d’applications Win32

Pour un installateur Win32, créer un package `.intunewin` avec le Microsoft Win32 Content Prep Tool puis définir avec précision les éléments suivants.

| Champ | Exigence de qualité |
| --- | --- |
| Commande d’installation | Silencieuse, idempotente et testée sous `SYSTEM` si l’application est installée au niveau appareil |
| Commande de désinstallation | Silencieuse et vérifiée sur une machine déjà installée |
| Comportement d’installation | Système ou utilisateur selon le périmètre réel du logiciel |
| Code de retour | Codes de succès et de redémarrage documentés |
| Règle de détection | Stable, spécifique à la version ou au produit et testée après installation et mise à jour |
| Dépendances | Déclarées seulement lorsqu’elles sont réellement nécessaires |
| Exigences | Architecture, version Windows, espace disque et prérequis cohérents |

Tester quatre cas au minimum, poste vierge, poste avec version antérieure, redémarrage requis et désinstallation. Une règle de détection imprécise est une cause classique de boucle d’installation ou d’échec de l’Enrollment Status Page.

### 8.6 Intune Management Extension

L’Intune Management Extension est installée lorsque l’appareil reçoit un composant qui en dépend, tel qu’une application Win32 ou un script PowerShell. Les scripts doivent être idempotents, journalisés et conçus pour une nouvelle exécution. Ne pas utiliser un script comme substitut permanent à une stratégie native disponible dans Intune.

Le journal principal se trouve dans `C:\ProgramData\Microsoft\IntuneManagementExtension\Logs\IntuneManagementExtension.log`.

---

## 9. Windows LAPS

### 9.1 Objectif

Windows LAPS gère le mot de passe d’un compte administrateur local et le sauvegarde dans le répertoire choisi. Intune déploie la stratégie et apporte des rapports ainsi que des actions de rotation.

### 9.2 Choisir le répertoire de sauvegarde

| Type d’appareil | Répertoire recommandé | Prérequis |
| --- | --- | --- |
| Entra Join | Microsoft Entra ID | Activer LAPS dans Microsoft Entra avant le déploiement |
| Hybrid Join | Microsoft Entra ID ou Active Directory local | Choisir une destination par stratégie et par appareil |
| Joint à AD DS seulement | Active Directory local | Schéma, permissions et stratégie LAPS AD adaptés |

Un même appareil Windows LAPS sauvegarde ses secrets dans un seul répertoire pour une stratégie donnée. Définir le choix d’architecture avant le pilote et publier le parcours de récupération correspondant.

### 9.3 Paramètres à préciser

- Compte local géré, existant ou créé selon le standard d’administration locale
- Longueur et complexité du mot de passe
- Âge du mot de passe, en tenant compte du minimum imposé par le répertoire choisi
- Rotation après utilisation, si ce comportement est adopté
- Actions autorisées aux équipes de support et rôles de lecture associés
- Journalisation et audit de la consultation du mot de passe

### 9.4 Validation

1. Contrôler que le profil est appliqué.
2. Vérifier la création ou la gestion du compte local prévu.
3. Vérifier la présence d’une sauvegarde dans le répertoire choisi.
4. Tester la récupération avec un rôle d’assistance autorisé.
5. Déclencher une rotation contrôlée et vérifier que l’ancien mot de passe ne fonctionne plus après la période de grâce configurée.

---

## 10. Chiffrement BitLocker

### 10.1 Choix de stratégie

Déployer BitLocker au moyen de la stratégie dédiée **Endpoint security > Disk encryption > BitLocker**. Cette surface regroupe les contrôles nécessaires au chiffrement silencieux et à la sauvegarde des clés de récupération.

Avant toute affectation large, recenser les appareils déjà chiffrés, les protecteurs existants, les logiciels de chiffrement tiers, les GPO BitLocker historiques et les appareils dont WinRE ou TPM sont défaillants. Une stratégie silencieuse contourne les avertissements utilisateur liés à un chiffrement existant, ce qui rend cette phase obligatoire.

### 10.2 Préconditions du chiffrement silencieux

| Prérequis | Vérification |
| --- | --- |
| Inscription Intune et identité Entra Join ou Hybrid Join | Fiche Intune récente et `dsregcmd /status` |
| TPM compatible et prêt | `Get-Tpm` avec `TpmPresent` et `TpmReady` à vrai |
| UEFI et Secure Boot si exigés par la baseline | Informations système ou inventaire Endpoint |
| WinRE activé | `reagentc /info` |
| Absence de chiffrement tiers incompatible | Inventaire applicatif et test pilote |
| Connectivité Entra | Nécessaire à la sauvegarde de clé avant chiffrement |
| Paramètres de démarrage cohérents | TPM seul pour le scénario totalement silencieux |

### 10.3 Modèle de paramètres

| Domaine | Valeur de référence | Justification |
| --- | --- | --- |
| Chiffrement de l’appareil | Exiger le chiffrement | Active le scénario BitLocker géré |
| Utilisateur standard | Autoriser pendant la jonction Entra si nécessaire | Évite d’exiger un administrateur local pendant le provisionnement |
| Méthode de chiffrement OS et données fixes | XTS-AES 256 ou 128 selon le standard cryptographique approuvé | Uniformise la protection et la compatibilité |
| Authentification pré-démarrage | TPM seul pour le chiffrement silencieux | Évite PIN ou clé USB pendant OOBE |
| PIN et clé de démarrage TPM | Bloqués pour le scénario silencieux | Les valeurs Autoriser ou Exiger provoquent une interaction ou un conflit avec le chiffrement silencieux |
| Récupération | Sauvegarde dans Microsoft Entra ID ou AD DS selon l’architecture | Assure la disponibilité du secret lors d’une récupération |
| Ordre de sauvegarde | Exiger la sauvegarde de la clé avant activation | Réduit le risque d’appareil chiffré sans clé récupérable |
| Rotation de clé | Activer selon le scénario de gestion pris en charge | Renouvelle la clé après utilisation ou sur demande |

Certains paramètres ne s’appliquent qu’au premier chiffrement. La stratégie doit donc être prête avant Autopilot ou avant la vague d’activation BitLocker.

### 10.4 Hybrid Join et récupération

Un appareil Hybrid Join peut avoir des exigences de sauvegarde AD DS et Entra distinctes. Définir explicitement l’emplacement de la clé, les GPO à retirer et le processus de consultation par le support. Un paramètre AD DS laissé en conflit peut obliger un appareil distant à attendre un contrôleur de domaine, alors que l’objectif est une sauvegarde Entra.

### 10.5 Cas sans TPM ou WinRE défectueux

Les postes sans TPM ne sont pas adaptés au chiffrement silencieux transparent. Les traiter dans une stratégie séparée qui impose une interaction utilisateur, un mot de passe ou une clé USB au démarrage selon la politique de sécurité. Prévoir un parcours de décision pour le remplacement du matériel et l’exclusion temporaire de conformité.

Pour WinRE, diagnostiquer avant de modifier la partition de récupération. Toute réparation de partition exige une sauvegarde, la suspension contrôlée de BitLocker, une validation après redémarrage et une procédure approuvée. Ne pas appliquer une opération `diskpart` de manière industrielle sans qualification par modèle de disque.

### 10.6 Commandes de diagnostic BitLocker

```powershell
Get-Tpm
reagentc /info
manage-bde -status
Get-BitLockerVolume
```

Pour une clé de récupération préexistante, identifier d’abord le protecteur concerné puis utiliser la procédure Microsoft approuvée de sauvegarde vers Entra. Ne pas exécuter une sauvegarde sur un identifiant de protecteur non validé.

### 10.7 Contrôles d’exploitation

- Suivre **Devices > Monitor > Encryption report**.
- Contrôler qu’une clé est disponible avant de déclarer la vague conforme.
- Restreindre l’affichage des clés aux rôles Entra qui détiennent l’autorisation de lecture `microsoft.directory/bitlockerKeys/key/read`.
- Examiner les audits de consultation de clés.
- Gérer les appareils ayant atteint le maximum de clés sauvegardées avant de réessayer un chiffrement silencieux.

---

## 11. Antivirus, EDR, pare-feu et conformité personnalisée

### 11.1 Séparer configuration et conformité

La configuration impose l’état souhaité. La conformité évalue si l’appareil respecte les exigences qui servent à une décision d’accès conditionnel. Ne pas transformer une conformité en mécanisme principal de remédiation.

| Besoin | Surface Intune |
| --- | --- |
| Activer ou configurer Defender, pare-feu, ASR | Endpoint security |
| Exiger BitLocker, Secure Boot, TPM, version minimale, antivirus enregistré | Device compliance |
| Vérifier un état propre à l’éditeur antivirus | Custom compliance, sous réserve d’un signal fiable |
| Réparer une configuration | Profil de configuration, remédiation ou processus opérateur |

### 11.2 Antivirus tiers, dont Kaspersky

Les indicateurs WMI `root\SecurityCenter2` peuvent confirmer qu’un produit antivirus est enregistré dans Windows Security Center. Ils ne démontrent pas à eux seuls que la protection est effectivement opérationnelle, que les signatures sont à jour ou que l’agent communique avec la console de l’éditeur.

Pour une conformité personnalisée Kaspersky ou équivalente, définir avec l’équipe sécurité et l’éditeur les signaux réellement autoritatifs, par exemple version d’agent, protection active, fraîcheur des signatures, dernière communication et état de licence. Le script de découverte doit retourner seulement un JSON stable et documenté. Le fichier JSON de règles de conformité doit comparer ces champs à des seuils validés par la sécurité.

Exemple de contrat de résultat à adapter à l’éditeur.

```json
{
  "agentInstalled": true,
  "realtimeProtection": true,
  "signatureAgeHours": 12,
  "lastManagementServerContactHours": 4
}
```

Ce format est un exemple de schéma, pas un script Kaspersky prêt à exécuter. La méthode de collecte et les valeurs de seuil doivent être validées avec la version de l’agent utilisée dans l’organisation.

### 11.3 Déploiement progressif des règles ASR

1. Déployer les règles en mode audit sur un groupe représentatif.
2. Collecter les événements et les impacts applicatifs.
3. Définir les exceptions les plus étroites possibles lorsqu’elles sont justifiées.
4. Passer une règle en blocage par vague.
5. Mesurer les alertes, tickets et contournements après chaque bascule.

---

## 12. Conformité et accès conditionnel

### 12.1 Paramètre global de conformité

Avant d’activer l’accès conditionnel, fixer le traitement des appareils sans stratégie de conformité attribuée. Dans un environnement où l’accès conditionnel exige la conformité, une configuration inadaptée peut donner accès à des appareils qui ne sont évalués par aucune stratégie ou bloquer des populations non préparées.

### 12.2 Baseline de conformité Windows 11

Créer une stratégie de conformité séparée de la configuration. Les valeurs exactes sont à ajuster selon les matériels, l’EDR adopté et la politique sécurité.

| Catégorie | Exigence de référence | Exception attendue |
| --- | --- | --- |
| Chiffrement | BitLocker requis | Matériel en remédiation temporaire, groupe daté |
| Démarrage sécurisé | Secure Boot requis lorsque tous les appareils compatibles sont recensés | Matériel ancien avec plan de sortie |
| TPM | TPM requis pour le parc Windows 11 standard | Exception transitoire contrôlée |
| Version OS | Version minimale correspondant à la version Windows en support | Vague de migration planifiée |
| Antivirus | Produit antivirus enregistré et actif | Scénario de coexistence documenté |
| Intégrité de code | Exiger seulement après validation des pilotes et applications métier | Exception tracée et revue |

Mettre une action de non-conformité immédiate ou différée selon le contrôle. Un court délai peut être justifié pendant l’inscription ou le premier chiffrement. Le délai ne doit pas devenir un moyen durable de contourner la sécurité.

### 12.3 Accès conditionnel exigeant un appareil conforme

Créer la stratégie une fois qu’une politique de conformité est affectée et qu’au moins un appareil pilote est conforme.

1. Dans Microsoft Entra, créer la stratégie `CA-WIN-REQUIRE-COMPLIANT-DEVICE`.
2. Cibler le groupe d’utilisateurs pilote.
3. Exclure les comptes d’urgence. Examiner aussi les comptes de synchronisation d’annuaire lorsqu’ils sont ciblés par le périmètre utilisateur.
4. Cibler une application pilote ou un ensemble de ressources limité durant la recette.
5. Ajouter une condition de plateforme Windows si la stratégie est propre au parc Windows.
6. Dans Grant, sélectionner **Require device to be marked as compliant**.
7. Activer **Report-only** et analyser les journaux de connexion.
8. Passer à **On** par vague après validation des impacts.

| Test avant activation | Résultat attendu |
| --- | --- |
| Utilisateur pilote sur appareil conforme | Accès autorisé |
| Utilisateur pilote sur appareil non conforme | Blocage et message compréhensible |
| Compte d’urgence | Accès possible selon procédure d’urgence |
| Compte exclu temporairement | Trace et date de revue de l’exclusion |
| Utilisateur hors vague | Aucun impact tant qu’il n’est pas ciblé |

Ne pas activer une stratégie globale « toutes les ressources » directement sur tout le tenant sans analyse de report-only et plan de prise en charge. Les comptes de service interactifs et les outils d’administration peuvent nécessiter un traitement explicite.

---

## 13. Gestion des mises à jour Windows

### 13.1 Modèle de service actuel

Intune envoie les configurations de stratégie. Les appareils téléchargent les contenus approuvés depuis Windows Update. Les stratégies de mises à jour de fonctionnalités, qualité et pilotes utilisent les capacités d’orchestration Windows Autopatch lorsqu’elles sont disponibles dans la licence du tenant.

Les appareils Microsoft Entra registered ne sont pas pris en charge par les politiques qui utilisent ce backend pour les mises à jour de fonctionnalités, qualité et pilotes. Ils restent gérables avec les stratégies de comportement client et les anneaux de mises à jour.

### 13.2 Répartition en anneaux

| Anneau | Population indicative | Rôle | Décision de passage |
| --- | --- | --- | --- |
| Ring 00 | IT et appareils de test | Détecter les incompatibilités initiales | Plusieurs jours sans incident bloquant |
| Ring 01 | Utilisateurs pilotes représentatifs | Valider les applications métier et les sites distants | Taux d’installation et tickets dans les seuils définis |
| Ring 02 | Première vague métier | Confirmer la capacité de support | Aucun impact transverse non maîtrisé |
| Ring 03 | Parc large | Déploiement généralisé | Tous les jalons précédents atteints |

Définir le pourcentage réel, les propriétaires, les critères de pause et le canal d’escalade. Une taille d’anneau n’est utile que si elle reflète les applications, les matériels et les emplacements du parc.

### 13.3 Update rings

Les anneaux gèrent le comportement du client Windows Update, les reports, les échéances, les redémarrages, les notifications et les heures d’activité. Utiliser une configuration cohérente avec la politique de support.

| Paramètre | Ring 00 | Ring 01 | Ring 03 |
| --- | --- | --- | --- |
| Report qualité | 0 jour | 2 à 3 jours | 5 à 7 jours |
| Échéance qualité | Courte et compatible avec le test | Conforme au SLA sécurité | Conforme au SLA sécurité |
| Délai de grâce | Limité | Limité | Limité |
| Heures d’activité | Adaptées aux profils IT | Adaptées aux utilisateurs | Adaptées aux utilisateurs |
| Mise à jour de produit Microsoft | Selon le standard M365 et Edge | Même règle | Même règle |

Les valeurs sont des paramètres de départ. Les faire valider avec les équipes métier, sécurité et support en tenant compte des fenêtres de maintenance, des fuseaux horaires et de la continuité d’activité.

Lorsqu’un appareil est géré par un groupe Windows Autopatch, laisser le service créer et maintenir les anneaux utilisés pour la cadence et les redémarrages. Ne pas affecter simultanément un anneau personnalisé contradictoire aux mêmes appareils.

### 13.4 Stratégies de fonctionnalités, qualité et pilotes

| Type | But | Usage recommandé |
| --- | --- | --- |
| Feature update | Bloquer une version cible ou planifier le passage à une version Windows donnée | Utiliser pour la version cible du parc et les montées de version par vague |
| Quality update | Gérer des scénarios avancés de correctifs, mises à jour accélérées ou hotpatch | Utiliser lorsqu’un besoin de contrôle plus fin est identifié |
| Driver update | Examiner, approuver et déployer les pilotes par vagues | Éviter les mises à jour massives de pilotes sans anneau pilote |
| Update ring | Définir le comportement Windows Update du client | Maintenir sur tous les appareils Windows gérés |

Avant de basculer vers Windows Update cloud, retirer de façon contrôlée les GPO WSUS qui imposent une source de scan incompatible. Confirmer l’origine des mises à jour dans les logs Windows Update et suivre les premiers déploiements sur les réseaux distants.

### 13.5 Mise à jour accélérée et incident de sécurité

Préparer une procédure d’urgence avant la première vulnérabilité critique.

1. Identifier le correctif concerné et la population exposée.
2. Déployer à Ring 00 avec une fenêtre de surveillance courte si la situation le permet.
3. Étendre par vagues en suivant installation, redémarrage, erreurs et incidents applicatifs.
4. Communiquer les échéances de redémarrage aux utilisateurs.
5. Documenter le résultat et les exceptions accordées.

---

## 14. Exploitation, supervision et support

### 14.1 Tableaux de bord opérationnels

| Indicateur | Objectif initial | Action en cas d’écart |
| --- | --- | --- |
| Appareils Hybrid Join enregistrés | Pourcentage attendu de la vague | Revoir SCP, synchronisation et proxy |
| Appareils inscrits Intune | Pourcentage attendu après le délai de propagation | Contrôler licence, MDM scope et GPO |
| Conformité | Seuil par vague validé avant l’accès conditionnel | Ventiler par règle échouée |
| BitLocker avec clé récupérable | 100 % des appareils chiffrés de la vague | Suspendre l’élargissement et traiter les clés manquantes |
| Réussite applications critiques | Seuil de succès défini | Corriger commandes, détection ou dépendances |
| Installation de mises à jour | Seuil par anneau | Analyser erreurs, redémarrages et source de scan |
| Exclusions | Tendance décroissante avec propriétaire | Expirer ou convertir en décision d’architecture |

### 14.2 Revue mensuelle

- Examiner les appareils sans check-in récent et les doublons Entra ou Intune.
- Examiner les appareils non chiffrés, les clés de récupération manquantes et les erreurs BitLocker.
- Examiner les stratégies en erreur ou en conflit et les changements de paramètres Microsoft.
- Examiner les membres des groupes d’exclusion et retirer les exceptions expirées.
- Examiner les résultats d’accès conditionnel en report-only ou les refus inattendus.
- Examiner les anneaux de mises à jour, les appareils hors version de support et les reports trop élevés.
- Examiner les rôles Intune et Entra attribués.

### 14.3 Journaux utiles sur un poste Windows

| Sujet | Emplacement ou commande |
| --- | --- |
| État de jonction Entra | `dsregcmd /status` |
| Application GPO | `gpresult /h C:\Temp\gpresult.html` |
| Inscription et stratégies MDM | Observateur d’événements > Microsoft > Windows > DeviceManagement-Enterprise-Diagnostics-Provider > Admin |
| Intune Management Extension | `C:\ProgramData\Microsoft\IntuneManagementExtension\Logs\IntuneManagementExtension.log` |
| Chiffrement BitLocker | `manage-bde -status`, `Get-BitLockerVolume` et journaux BitLocker |
| WinRE | `reagentc /info` |
| TPM | `Get-Tpm` |
| Mises à jour Windows | Windows Update et rapports Intune associés |

### 14.4 Séquence de dépannage

1. Identifier la vague, le type de jonction, l’utilisateur connecté et l’heure exacte du problème.
2. Vérifier la connectivité et le proxy dans le contexte qui exécute l’action, utilisateur ou machine.
3. Vérifier l’état Entra avec `dsregcmd /status`.
4. Vérifier la licence, l’étendue MDM et l’affectation du groupe.
5. Vérifier la stratégie effective, les conflits GPO et le journal MDM.
6. Vérifier l’objet Intune, son dernier check-in et les états par paramètre ou application.
7. Capturer les éléments avant tout changement destructif d’identité, de chiffrement ou de partition.
8. Appliquer une remédiation documentée puis confirmer le résultat à la prochaine synchronisation.

---

## 15. Procédures de réponse aux incidents appareil

### 15.1 Perte ou vol

| Étape | Action | Responsable |
| --- | --- | --- |
| 1 | Enregistrer l’incident, l’utilisateur, l’appareil et l’heure de découverte | Support ou sécurité |
| 2 | Évaluer le risque selon les données, l’état de conformité, BitLocker et la dernière connexion | Sécurité |
| 3 | Révoquer les sessions ou désactiver l’appareil si la procédure le prévoit | Identité |
| 4 | Déclencher Lock, Locate ou Wipe selon le niveau de risque et l’autorisation | Endpoint |
| 5 | Informer l’utilisateur et préserver les éléments de preuve | Sécurité et support |
| 6 | Suivre le résultat de l’action, le remplacement et la fermeture de l’incident | Support |

Une action Wipe efface des données et doit être exécutée selon l’autorisation interne applicable. Vérifier la dernière date de communication, le type d’appareil et la disponibilité d’une sauvegarde utilisateur avant décision lorsque le temps le permet.

### 15.2 Réemploi et sortie de parc

Pour un appareil destiné à une nouvelle personne, suivre le scénario de réinitialisation compatible avec Autopilot et vérifier l’enregistrement, le propriétaire, l’appartenance aux groupes et l’absence de données. Pour une sortie définitive, tenir compte de la conservation des clés, du ticket d’actif, des licences et des obligations de destruction matérielle.

---

## 16. Plan de déploiement par vagues

### 16.1 Découpage conseillé

| Phase | Durée indicative | Livrables et critères |
| --- | --- | --- |
| 0. Cadrage | 1 à 2 semaines | Inventaire, RACI, architecture Entra Join et Hybrid Join, plan réseau |
| 1. Fondations | 1 semaine | MDM scope pilote, rôles, groupes, CNAME si retenus, comptes d’urgence |
| 2. Pilote Hybrid Join | 1 à 2 semaines | SCP ciblé, GPO MDM, validation d’inscription et de conformité |
| 3. Pilote Entra Join | 1 à 2 semaines | Autopilot ou device preparation, applications critiques et BitLocker |
| 4. Sécurité et mises à jour | 1 à 2 semaines | LAPS, chiffrement, conformité, anneaux et accès conditionnel report-only |
| 5. Vagues métier | Selon taille du parc | Extension progressive et tableau de bord quotidien |
| 6. Stabilisation | 2 semaines | Traitement des exceptions, retrait des anciennes GPO et retour d’expérience |

La durée dépend des applications, du réseau, de la diversité matérielle et de la disponibilité des équipes. Le passage de phase dépend de critères mesurés, pas uniquement du calendrier.

### 16.2 Check-list Go ou No-Go de vague

- [ ] Utilisateurs et appareils de la vague approuvés et inventoriés.
- [ ] Licences, MDM scope et groupes vérifiés.
- [ ] Pilotage de la GPO, du profil Autopilot ou de la stratégie device preparation confirmé.
- [ ] Connectivité réseau et proxy testés depuis les sites et le télétravail.
- [ ] Applications critiques installées et détectées avec succès sur le pilote.
- [ ] BitLocker validé avec une clé de récupération disponible.
- [ ] Baseline de conformité évaluée et exceptions documentées.
- [ ] Accès conditionnel en report-only analysé avant activation.
- [ ] Équipe de support informée, rôles de récupération vérifiés, communication utilisateur prête.
- [ ] Critères de pause et procédure de retour arrière validés.

### 16.3 Critères de pause

Suspendre l’élargissement d’une vague lorsque l’un des cas suivants est observé.

- Échec d’inscription, de chiffrement ou de connexion qui touche un seuil défini par l’équipe projet.
- Incident métier ou applicatif sans solution de contournement acceptable.
- Perte de disponibilité d’un service d’identité, de réseau ou de récupération de clés.
- Politique d’accès conditionnel qui bloque une population non prévue.
- Hausse significative des tickets ou impossibilité du support à respecter le délai de traitement convenu.

---

## 17. Matrice de configuration initiale

| Objet | Cible initiale | Cible de production | Validation clé |
| --- | --- | --- | --- |
| MDM user scope | `GRP-INTUNE-USR-PILOT` | Groupes de vagues ou All après validation | Inscription automatique fonctionnelle |
| GPO auto-enrollment | OU pilote Hybrid Join | OUs par vague | Tâche EnterpriseMgmt et appareil Intune |
| Profil device preparation | Groupe utilisateurs pilote | Groupe de nouveaux utilisateurs autorisés | OOBE et applications critiques réussies |
| Baseline sécurité | `GRP-INTUNE-DEV-PILOT` | Groupes de type de jonction | Absence d’impact métier majeur |
| BitLocker | Pilote matériel représentatif | Appareils éligibles | Chiffrement et clé récupérable |
| LAPS | Pilote | Appareils éligibles selon répertoire choisi | Récupération et rotation testées |
| Compliance | Pilote | Tous les appareils gérés éligibles | Règles et exceptions validées |
| Conditional Access | Report-only sur pilote | Activation progressive par population | Journaux de connexion attendus |
| Update ring | Ring 00 | Rings 01 à 03 | Taux d’installation et incidents acceptables |

---

## 18. Sources officielles et suivi des mises à jour

Les sources ci-dessous ont été consultées lors de la mise à jour du 26 novembre 2026. Elles doivent être revues avant une modification majeure de l’architecture ou une vague de déploiement.

- [Guide d’inscription Windows dans Intune](https://learn.microsoft.com/en-us/intune/device-enrollment/windows/guide)
- [Inscription automatique MDM Windows](https://learn.microsoft.com/en-us/intune/device-enrollment/windows/enable-automatic-mdm)
- [Inscription automatique par GPO](https://learn.microsoft.com/en-us/windows/client-management/enroll-a-windows-10-device-automatically-using-group-policy)
- [Planifier Microsoft Entra hybrid join](https://learn.microsoft.com/en-us/entra/identity/devices/hybrid-join-plan)
- [Configurer Microsoft Entra hybrid join](https://learn.microsoft.com/en-us/entra/identity/devices/how-to-hybrid-join)
- [Déploiement Hybrid Join ciblé](https://learn.microsoft.com/en-us/entra/identity/devices/hybrid-join-control)
- [Vue d’ensemble Windows Autopilot device preparation](https://learn.microsoft.com/en-us/autopilot/device-preparation/overview)
- [Présentation de Windows Autopilot](https://learn.microsoft.com/en-us/windows/deployment/windows-autopilot/windows-10-autopilot)
- [Autopilot Hybrid Join](https://learn.microsoft.com/en-us/autopilot/windows-autopilot-hybrid)
- [Endpoints réseau Intune](https://learn.microsoft.com/en-us/intune/fundamentals/endpoints)
- [Découverte Intune par CNAME](https://learn.microsoft.com/en-us/intune/device-enrollment/windows/create-cname-autodiscovery)
- [Configurer BitLocker avec Intune](https://learn.microsoft.com/en-us/intune/device-configuration/endpoint-security/encrypt-bitlocker-windows)
- [Windows LAPS avec Intune](https://learn.microsoft.com/en-us/intune/device-security/laps/overview)
- [Paramètres de conformité Windows](https://learn.microsoft.com/en-us/intune/device-security/compliance/ref-windows-settings)
- [Exiger un appareil conforme avec l’accès conditionnel](https://learn.microsoft.com/en-us/entra/identity/conditional-access/policy-all-users-device-compliance)
- [Vue d’ensemble des mises à jour Windows dans Intune](https://learn.microsoft.com/en-us/intune/device-updates/windows/)
- [Gérer les anneaux de mises à jour Windows](https://learn.microsoft.com/en-us/intune/device-updates/windows/manage-update-rings)
- [Stratégies de mises à jour de fonctionnalités Windows](https://learn.microsoft.com/en-us/intune/device-updates/windows/configure-feature-update-policy)
- [Gérer les mises à jour qualité Windows](https://learn.microsoft.com/en-us/intune/device-updates/windows/manage-quality-updates)
- [Gérer les mises à jour de pilotes Windows](https://learn.microsoft.com/en-us/intune/device-updates/windows/manage-driver-updates)
- [Dépanner les stratégies BitLocker côté client](https://learn.microsoft.com/en-us/troubleshoot/mem/intune/device-protection/troubleshoot-bitlocker-policies)

### Journal de révision

| Version | Date | Évolution |
| --- | --- | --- |
| 1.0 | 26 novembre 2026 | Consolidation des deux documents fournis, mise à jour sur Microsoft Learn et ajout des procédures de décision, validation, exploitation et dépannage |

