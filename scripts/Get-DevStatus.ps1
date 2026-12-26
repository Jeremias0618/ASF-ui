<#
.SYNOPSIS
Shows the state of the local development environment: managed processes, ports, ASF/plugin versions and proxy health.
#>
[CmdletBinding()]
param()

. (Join-Path $PSScriptRoot "dev-common.ps1")

function Format-Processes($processes) {
	$list = @($processes | Where-Object { $_ })
	if ($list.Count -eq 0) { return "stopped" }
	return "running (PID " + (($list | ForEach-Object { $_.ProcessId }) -join ", ") + ")"
}

Write-Host "Environment:   $DevAsfDir"
Write-Host "ASF target:    $(Get-AsfTargetVersion) (installed: $(if (Get-InstalledAsfVersion) { Get-InstalledAsfVersion } else { 'none' }))"
Write-Host "Backend:       $(Format-Processes (Get-BackendProcess))"
Write-Host "Frontend:      $(Format-Processes (Get-FrontendProcess))"

foreach ($port in @($IpcPort, $UiPort)) {
	$owner = Get-PortOwner $port
	$text = if ($owner) { "$($owner.Name) (PID $($owner.ProcessId))" } else { "free" }
	Write-Host ("Port {0,-5}:    {1}" -f $port, $text)
}

if (Test-IpcReady) {
	$asf = (Invoke-Ipc "Api/ASF").Result
	$plugin = (Invoke-Ipc "Api/Plugins").Result | Where-Object { $_.Name -eq "ASFBotSocial" }
	$bots = @((Invoke-Ipc "Api/Bot/ASF").Result.PSObject.Properties).Count
	Write-Host "IPC:           OK $IpcUrl (ASF $($asf.Version), ASFBotSocial $(if ($plugin) { $plugin.Version } else { 'NOT LOADED' }), bots: $bots)"
} else {
	Write-Host "IPC:           not responding at $IpcUrl"
}

if (Get-FrontendProcess) {
	try {
		$null = Invoke-RestMethod -Uri "$UiUrl/api/ASF" -Headers @{ Authentication = (Get-IpcPassword) } -TimeoutSec 5
		Write-Host "Proxy:         OK $UiUrl/api -> $IpcUrl"
	} catch {
		Write-Host "Proxy:         FAILED ($($_.Exception.Message))"
	}
}
