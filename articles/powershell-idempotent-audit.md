function Invoke-ADSecurityAudit {
    [CmdletBinding(SupportsShouldProcess = $true)]
    param (
        [string]$ConfigPath = '.\config.psd1'
    )

    if (-not (Test-Path -Path $ConfigPath)) {
        throw "Fichier de configuration introuvable : $ConfigPath"
    }

    $Config = Import-PowerShellDataFile -Path $ConfigPath
    $Report = [System.Collections.Generic.List[PSObject]]::new()

    foreach ($OU in $Config.TargetOUs) {
        Write-Verbose "Analyse de l'OU : $OU"
        if ($PSCmdlet.ShouldProcess($OU, 'Vérification des délégations et droits hérités')) {
            $Users = Get-ADUser -SearchBase $OU -Filter * -Properties AdminCount, MemberOf
            foreach ($User in $Users) {
                $Report.Add([PSCustomObject]@{
                    Timestamp  = (Get-Date).ToString('yyyy-MM-ddTHH:mm:ssZ')
                    User       = $User.SamAccountName
                    AdminCount = $User.AdminCount
                    IsRisk     = ($User.AdminCount -ne 1 -and $User.MemberOf -match 'Admin')
                })
            }
        }
    }

    $ReportDir = Split-Path -Path $Config.AuditReportPath -Parent
    if ($ReportDir -and -not (Test-Path -Path $ReportDir)) {
        New-Item -ItemType Directory -Path $ReportDir -Force | Out-Null
    }

    $Report | ForEach-Object { $_ | ConvertTo-Json -Compress } |
        Out-File -FilePath $Config.AuditReportPath -Append -Encoding utf8
}