<#
.SYNOPSIS
Builds ASFBotSocial (Release) from the ASF-Plugin repository, installs the DLL into the development ASF and restarts it if it was running.
#>
[CmdletBinding()]
param(
	[switch] $NoRestart
)

. (Join-Path $PSScriptRoot "dev-common.ps1")

$wasRunning = [bool] (Get-BackendProcess)
if ($wasRunning) { Stop-Backend }

Install-PluginDll -Build
Write-Step "Installed $(Join-Path $PluginInstallDir 'ASFBotSocial.dll')"

if ($wasRunning -and -not $NoRestart) { Start-Backend }
