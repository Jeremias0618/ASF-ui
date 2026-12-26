<#
.SYNOPSIS
Stops the processes managed by the local development environment (ASF from ASF_DEV_DIR and the ASF-ui webpack dev server). Nothing else is touched.
#>
[CmdletBinding()]
param(
	[switch] $FrontendOnly,
	[switch] $BackendOnly
)

. (Join-Path $PSScriptRoot "dev-common.ps1")

if (-not $BackendOnly) { Stop-Frontend }
if (-not $FrontendOnly) { Stop-Backend }
Write-Step "Done"
