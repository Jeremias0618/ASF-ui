<#
.SYNOPSIS
Starts the local development environment: official ArchiSteamFarm + ASFBotSocial (IPC on 127.0.0.1) and the ASF-ui webpack dev server with HMR.

.DESCRIPTION
Idempotent: services that are already running are reused, never duplicated. The frontend only starts after ASF IPC answers on /Api/ASF
and ASFBotSocial is loaded. Ports owned by foreign processes are reported, never stopped.

.PARAMETER Visible
Runs ASF in a visible console window (for console prompts such as Steam Guard codes) instead of the background.

.PARAMETER BackendOnly
Starts only ArchiSteamFarm.

.PARAMETER ReinstallBackend
Re-downloads the official ASF release matching ASFTargetVersion (config/ and plugins/ are kept).

.PARAMETER BuildPlugin
Rebuilds ASFBotSocial from the ASF-Plugin repository and installs it before starting ASF.
#>
[CmdletBinding()]
param(
	[switch] $Visible,
	[switch] $BackendOnly,
	[switch] $ReinstallBackend,
	[switch] $BuildPlugin
)

. (Join-Path $PSScriptRoot "dev-common.ps1")

if ($ReinstallBackend -or $BuildPlugin) {
	if (Get-BackendProcess) { Stop-Backend }
	if ($ReinstallBackend) { Install-Backend -Force }
	if ($BuildPlugin) { Install-PluginDll -Build }
} elseif ((Get-InstalledAsfVersion) -and (Get-InstalledAsfVersion) -ne (Get-AsfTargetVersion)) {
	Write-Warning "Installed ASF $(Get-InstalledAsfVersion) differs from ASFTargetVersion $(Get-AsfTargetVersion). Run: .\scripts\Start-Dev.ps1 -ReinstallBackend"
}

Start-Backend -Visible:$Visible
if (-not $BackendOnly) { Start-Frontend }

Write-Host ""
Write-Host "ASF-ui (HMR):  $UiUrl" -ForegroundColor Green
Write-Host "ASF IPC:       $IpcUrl" -ForegroundColor Green
Write-Host "IPC password:  $PasswordFile" -ForegroundColor Green
Write-Host "Logs:          $(Join-Path $DevAsfDir 'log.txt'), $LogDir" -ForegroundColor Green
