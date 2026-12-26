<#
.SYNOPSIS
Restarts only the development ArchiSteamFarm instance. The webpack dev server keeps running and reconnects through its proxy.
#>
[CmdletBinding()]
param(
	[switch] $Visible
)

. (Join-Path $PSScriptRoot "dev-common.ps1")

Stop-Backend
Start-Backend -Visible:$Visible
