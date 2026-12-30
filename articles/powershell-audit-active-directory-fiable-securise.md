# Construire un audit Active Directory fiable avec PowerShell : périmètre, preuves et rapports

![Infographie : Audit Active Directory avec PowerShell](../assets/articles/powershell-audit-active-directory-fiable-securise.svg)

**Oi Nguetta · 30 décembre 2026 · Niveau intermédiaire à avancé**

## Un audit commence par une question précise

Un script qui exporte des milliers d’attributs n’est pas nécessairement un audit de sécurité. Définissez les contrôles, les données nécessaires, le périmètre, les droits de lecture, la conservation des preuves et les limites d’interprétation.

## 1. Préparer l’environnement

Exécutez les commandes depuis un poste d’administration autorisé, avec le module ActiveDirectory installé et un compte disposant des droits de lecture nécessaires.

~~~powershell
Get-Module -ListAvailable ActiveDirectory
Import-Module ActiveDirectory
Get-ADDomain
$server = (Get-ADDomainController -Discover -Service ADWS).HostName
~~~

Pour un audit multi-domaines, exécutez la collecte contre chaque domaine autorisé et conservez le nom du contrôleur interrogé.

## 2. Inventorier les comptes

~~~powershell
$timestamp = (Get-Date).ToUniversalTime().ToString("o")
$users = Get-ADUser -Server $server -Filter * -Properties Enabled,LastLogonDate,PasswordLastSet,PasswordNeverExpires,AdminCount,whenCreated,whenChanged,Department

$report = foreach ($user in $users) {
    [pscustomobject]@{
        CollectedAt = $timestamp
        DomainController = $server
        SamAccountName = $user.SamAccountName
        DistinguishedName = $user.DistinguishedName
        Enabled = $user.Enabled
        LastLogonDate = $user.LastLogonDate
        PasswordLastSet = $user.PasswordLastSet
        PasswordNeverExpires = $user.PasswordNeverExpires
        AdminCount = $user.AdminCount
        Created = $user.whenCreated
        Changed = $user.whenChanged
        Department = $user.Department
    }
}
$report | Export-Csv ".\AD-Users-Audit.csv" -NoTypeInformation -Encoding UTF8
~~~

Attention : LastLogonDate est une valeur répliquée avec un délai ; elle ne remplace pas une collecte précise de lastLogon sur tous les contrôleurs de domaine. Ne désactivez pas un compte uniquement sur cette propriété sans validation métier.

## 3. Identifier les comptes sensibles

~~~powershell
$groupNames = @("Domain Admins","Enterprise Admins","Schema Admins","Administrators","Account Operators","Backup Operators","Server Operators")
$privileged = foreach ($name in $groupNames) {
    $group = Get-ADGroup -Identity $name -ErrorAction SilentlyContinue
    if ($group) {
        Get-ADGroupMember -Identity $group -Recursive |
            Select-Object @{n="PrivilegedGroup";e={$name}},Name,SamAccountName,ObjectClass,DistinguishedName
    }
}
$privileged | Export-Csv ".\AD-Privileged-Members.csv" -NoTypeInformation -Encoding UTF8
~~~

Les noms de groupes peuvent être localisés ou personnalisés. Dans un environnement multi-domaines, vérifiez groupes imbriqués, groupes locaux et délégations. AdminCount peut aider à repérer certains objets historiquement protégés, mais ne prouve pas une appartenance privilégiée actuelle.

## 4. Rechercher les comptes inactifs et mots de passe non expirants

~~~powershell
$inactive = Search-ADAccount -UsersOnly -AccountInactive -TimeSpan 90.00:00:00 -Server $server
$inactive | Select-Object Name,SamAccountName,Enabled,LastLogonDate |
    Export-Csv ".\AD-Inactive-Users.csv" -NoTypeInformation -Encoding UTF8

$neverExpires = Get-ADUser -Server $server -Filter 'Enabled -eq $true' -Properties PasswordNeverExpires |
    Where-Object PasswordNeverExpires
$neverExpires | Select-Object Name,SamAccountName,DistinguishedName |
    Export-Csv ".\AD-PasswordNeverExpires.csv" -NoTypeInformation -Encoding UTF8
~~~

Le seuil de 90 jours est un exemple à adapter. Les comptes de service et comptes techniques exigent une analyse distincte. Rapprochez les résultats des besoins métiers et des journaux d’authentification.

## 5. Préserver les preuves

Horodatez les collectes en UTC, enregistrez le domaine et le contrôleur interrogés, conservez les paramètres du contrôle, séparez données brutes et constats, limitez les informations personnelles et protégez les exports.

~~~powershell
Get-FileHash ".\AD-Users-Audit.csv" -Algorithm SHA256
~~~

Une empreinte détecte une modification ultérieure du fichier ; elle ne garantit pas à elle seule l’authenticité de la source ni l’intégrité de toute la chaîne de collecte.

## 6. Transformer les résultats en constats

Un constat doit contenir identifiant, périmètre, preuve, risque, priorité, propriétaire, recommandation et statut.

| Contrôle | Preuve attendue | Traitement |
|---|---|---|
| Comptes privilégiés | Membres directs et imbriqués | Valider les propriétaires et réduire les droits inutiles |
| Comptes inactifs | Activité et justification métier | Désactivation contrôlée |
| Secrets non conformes | Paramètres et stratégie applicable | Plan de remédiation sans interruption |
| Délégations AD | ACL des OU et objets sensibles | Revue des droits |
| Journalisation | Stratégies d’audit et événements reçus | Vérifier collecte, rétention et alertes |

## Conclusion

Un audit Active Directory fiable doit être lisible, reproductible et prudent. Commencez par une collecte en lecture seule, documentez les limites des attributs et faites valider les constats avant toute remédiation. Les scripts accélèrent l’analyse ; ils ne remplacent ni la qualification du risque ni le processus de changement.

## Références

- [Microsoft Learn – Get-ADUser](https://learn.microsoft.com/en-us/powershell/module/activedirectory/get-aduser)
- [Microsoft Learn – Search-ADAccount](https://learn.microsoft.com/en-us/powershell/module/activedirectory/search-adaccount)
- [Microsoft Learn – Get-ADGroupMember](https://learn.microsoft.com/en-us/powershell/module/activedirectory/get-adgroupmember)
