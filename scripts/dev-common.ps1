# Shared settings and helpers for the local ASF-ui + ASFBotSocial development environment.
# Dot-sourced by Start-Dev.ps1, Stop-Dev.ps1, Restart-Backend.ps1, Build-Plugin.ps1 and Get-DevStatus.ps1.
# Every runtime artifact (IPC password, PIDs, logs, download cache) lives under $DevAsfDir, never in a repository.
# Compatible with Windows PowerShell 5.1 and PowerShell 7 on Windows. These helpers are Windows-only.

$ErrorActionPreference = "Stop"
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

function Get-EnvOrDefault([string] $Name, [string] $Default) {
	$value = [Environment]::GetEnvironmentVariable($Name)
	if ([string]::IsNullOrWhiteSpace($value)) { return $Default }
	return $value
}

function ConvertTo-FullPath([string] $Path) {
	if ([string]::IsNullOrWhiteSpace($Path)) { throw "A required path is empty." }
	return [IO.Path]::GetFullPath($Path)
}

function Test-PathEquals([string] $Left, [string] $Right) {
	return [string]::Equals($Left.TrimEnd('\', '/'), $Right.TrimEnd('\', '/'), [StringComparison]::OrdinalIgnoreCase)
}

function Test-PathInside([string] $Child, [string] $Parent) {
	$childFull = (ConvertTo-FullPath $Child).TrimEnd('\', '/')
	$parentFull = (ConvertTo-FullPath $Parent).TrimEnd('\', '/')
	if (Test-PathEquals $childFull $parentFull) { return $true }
	return $childFull.StartsWith($parentFull + [IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase)
}

function Get-ReservedPorts {
	$raw = [Environment]::GetEnvironmentVariable("ASF_DEV_RESERVED_PORTS")
	if ([string]::IsNullOrWhiteSpace($raw)) { return @() }
	$ports = @()
	foreach ($part in $raw.Split(@(',', ';', ' '), [StringSplitOptions]::RemoveEmptyEntries)) {
		$parsed = 0
		if (-not [int]::TryParse($part, [ref] $parsed) -or $parsed -lt 1 -or $parsed -gt 65535) {
			throw "ASF_DEV_RESERVED_PORTS contains an invalid port value."
		}
		$ports += $parsed
	}
	return $ports
}

function Assert-ValidPort([int] $Port, [string] $Name) {
	if ($Port -lt 1 -or $Port -gt 65535) { throw "$Name must be between 1 and 65535." }
}

$UiRepo = ConvertTo-FullPath (Join-Path $PSScriptRoot "..")
$PluginRepo = ConvertTo-FullPath (Get-EnvOrDefault "ASF_PLUGIN_REPO" (Join-Path (Split-Path $UiRepo -Parent) "ASF-Plugin"))
$DevAsfDir = ConvertTo-FullPath (Get-EnvOrDefault "ASF_DEV_DIR" (Join-Path (Split-Path $UiRepo -Parent) "ASF-Dev"))
$IpcPort = [int] (Get-EnvOrDefault "ASF_DEV_IPC_PORT" "1242")
$UiPort = [int] (Get-EnvOrDefault "ASF_DEV_UI_PORT" "5173")
$ReservedPorts = @(Get-ReservedPorts)
$DevMarkerName = ".asf-ui-dev"
$DevMarkerPath = Join-Path $DevAsfDir $DevMarkerName

$StateDir = Join-Path $DevAsfDir ".dev"
$LogDir = Join-Path $StateDir "logs"
$CacheDir = Join-Path $StateDir "cache"
$BackupDir = Join-Path $StateDir "reinstall-backup"
$PasswordFile = Join-Path $StateDir "ipc-password.txt"
$VersionFile = Join-Path $StateDir "asf-version.txt"
$BackendPidFile = Join-Path $StateDir "backend.pid"
$FrontendPidFile = Join-Path $StateDir "frontend.pid"
$AsfExe = Join-Path $DevAsfDir "ArchiSteamFarm.exe"
$PluginProject = Join-Path $PluginRepo "ASFBotSocial\ASFBotSocial.csproj"
$PluginInstallDir = Join-Path $DevAsfDir "plugins\ASFBotSocial"
$WebpackJs = Join-Path $UiRepo "node_modules\webpack\bin\webpack.js"
$IpcUrl = "http://127.0.0.1:$IpcPort"
$UiUrl = "http://127.0.0.1:$UiPort"

Assert-ValidPort $IpcPort "ASF_DEV_IPC_PORT"
Assert-ValidPort $UiPort "ASF_DEV_UI_PORT"
foreach ($port in @($IpcPort, $UiPort)) {
	if ($ReservedPorts -contains $port) { throw "Port $port is listed in ASF_DEV_RESERVED_PORTS. Choose another one." }
}

function Write-Step([string] $Message) { Write-Host "==> $Message" -ForegroundColor Cyan }

function Assert-PathInsideDevDir([string] $Path) {
	$full = ConvertTo-FullPath $Path
	if (-not (Test-PathInside $full $DevAsfDir)) {
		throw "Refusing to operate outside the managed development directory."
	}
	return $full
}

function Remove-ManagedItem([string] $Path, [switch] $Recurse) {
	$full = Assert-PathInsideDevDir $Path
	if (Test-Path -LiteralPath $full) {
		Remove-Item -LiteralPath $full -Recurse:$Recurse -Force
	}
}

function Protect-SecretFile([string] $Path) {
	$full = Assert-PathInsideDevDir $Path
	if (-not (Test-Path -LiteralPath $full)) { return }
	$identity = [Security.Principal.WindowsIdentity]::GetCurrent().Name
	& icacls.exe "`"$full`"" /inheritance:r /grant:r "`"${identity}:(R,W)`"" | Out-Null
	if ($LASTEXITCODE -ne 0) { throw "Could not restrict permissions on a local secret file." }
}

function Test-LooksLikeUnmanagedAsfInstall([string] $Path) {
	if (-not (Test-Path -LiteralPath $Path)) { return $false }
	$hasExe = Test-Path -LiteralPath (Join-Path $Path "ArchiSteamFarm.exe")
	$hasConfig = Test-Path -LiteralPath (Join-Path $Path "config\ASF.json")
	$hasBots = @(Get-ChildItem -LiteralPath (Join-Path $Path "config") -Filter "*.json" -ErrorAction SilentlyContinue |
		Where-Object { $_.Name -ne "ASF.json" }).Count -gt 0
	$hasLegacyState = Test-Path -LiteralPath (Join-Path $Path ".dev")
	return ($hasExe -or $hasConfig -or $hasBots) -and -not $hasLegacyState
}

function Assert-DevDirectoryIsolation {
	$driveRoot = [IO.Path]::GetPathRoot($DevAsfDir)
	if (Test-PathEquals $DevAsfDir $driveRoot) { throw "ASF_DEV_DIR cannot be a drive root." }
	if (Test-PathInside $DevAsfDir $UiRepo) { throw "ASF_DEV_DIR cannot point inside the ASF-ui repository." }
	if (Test-PathInside $UiRepo $DevAsfDir) { throw "ASF_DEV_DIR cannot contain the ASF-ui repository." }
	if (Test-PathInside $DevAsfDir $PluginRepo) { throw "ASF_DEV_DIR cannot point inside the ASF-Plugin repository." }
	if ((Test-Path -LiteralPath $PluginRepo) -and (Test-PathInside $PluginRepo $DevAsfDir)) {
		throw "ASF_DEV_DIR cannot contain the ASF-Plugin repository."
	}

	$markerExists = Test-Path -LiteralPath $DevMarkerPath
	if ($markerExists) { return }

	if (Test-LooksLikeUnmanagedAsfInstall $DevAsfDir) {
		throw "ASF_DEV_DIR points to an existing ASF installation that is not marked as a managed development environment."
	}
}

function Initialize-DevEnvironment {
	Assert-DevDirectoryIsolation
	New-Item -ItemType Directory -Force -Path $DevAsfDir, $StateDir, $LogDir, $CacheDir | Out-Null
	if (-not (Test-Path -LiteralPath $DevMarkerPath)) {
		[IO.File]::WriteAllText($DevMarkerPath, "ASF-ui managed development environment`r`n")
	}
}

function Get-AsfTargetVersion {
	$props = Join-Path $PluginRepo "Directory.Build.props"
	if (-not (Test-Path -LiteralPath $props)) { throw "ASF-Plugin repository not found (set ASF_PLUGIN_REPO)." }
	$match = Select-String -Path $props -Pattern "<ASFTargetVersion>([^<]+)</ASFTargetVersion>" | Select-Object -First 1
	if (-not $match) { throw "ASFTargetVersion not found in the plugin repository." }
	return $match.Matches[0].Groups[1].Value.Trim()
}

function Get-InstalledAsfVersion {
	if (Test-Path -LiteralPath $VersionFile) { return (Get-Content -LiteralPath $VersionFile -Raw).Trim() }
	return $null
}

function Get-IpcPassword {
	Initialize-DevEnvironment
	if (-not (Test-Path -LiteralPath $PasswordFile)) {
		$bytes = New-Object byte[] 18
		[Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
		$password = "dev-" + ([Convert]::ToBase64String($bytes) -replace '[^A-Za-z0-9]', '')
		[IO.File]::WriteAllText($PasswordFile, $password)
	}
	Protect-SecretFile $PasswordFile
	return (Get-Content -LiteralPath $PasswordFile -Raw).Trim()
}

function Test-CurrentUserOwnsProcess($Process) {
	try {
		$owner = Invoke-CimMethod -InputObject $Process -MethodName GetOwner
		if ($owner.ReturnValue -ne 0 -or [string]::IsNullOrWhiteSpace($owner.User)) { return $false }
		$current = [Security.Principal.WindowsIdentity]::GetCurrent().Name
		$processUser = if ($owner.Domain) { "$($owner.Domain)\$($owner.User)" } else { $owner.User }
		return [string]::Equals($processUser, $current, [StringComparison]::OrdinalIgnoreCase)
	} catch {
		return $false
	}
}

function Test-ManagedBackendProcess($Process) {
	if (-not $Process -or -not $Process.ExecutablePath) { return $false }
	if (-not (Test-CurrentUserOwnsProcess $Process)) { return $false }
	$exe = ConvertTo-FullPath $Process.ExecutablePath
	return (Test-PathEquals $exe $AsfExe) -and (Test-PathInside $exe $DevAsfDir)
}

function Test-ManagedFrontendProcess($Process) {
	if (-not $Process -or -not $Process.CommandLine) { return $false }
	if (-not (Test-CurrentUserOwnsProcess $Process)) { return $false }
	if ($Process.Name -ne "node.exe") { return $false }
	$command = $Process.CommandLine
	$repoMatch = $command.IndexOf($UiRepo, [StringComparison]::OrdinalIgnoreCase) -ge 0
	$webpackMatch = ($command.IndexOf($WebpackJs, [StringComparison]::OrdinalIgnoreCase) -ge 0) -or ($command.IndexOf("webpack.js", [StringComparison]::OrdinalIgnoreCase) -ge 0)
	$serveMatch = $command -match '(^|[\s"])serve([\s"]|$)'
	return $repoMatch -and $webpackMatch -and $serveMatch
}

# Managed processes are identified by executable path, command line, owner and repository location.
# Restarts done by ASF itself are still recognized, and foreign processes are never touched.
function Get-BackendProcess {
	Initialize-DevEnvironment
	Get-CimInstance Win32_Process -Filter "Name='ArchiSteamFarm.exe'" | Where-Object { Test-ManagedBackendProcess $_ }
}

function Get-FrontendProcess {
	Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object { Test-ManagedFrontendProcess $_ }
}

function Get-PortOwner([int] $Port) {
	$conn = Get-NetTCPConnection -State Listen -LocalPort $Port -ErrorAction SilentlyContinue | Select-Object -First 1
	if (-not $conn) { return $null }
	return Get-CimInstance Win32_Process -Filter "ProcessId=$($conn.OwningProcess)"
}

function Assert-PortFree([int] $Port, [object[]] $AllowedProcesses) {
	$owner = Get-PortOwner $Port
	if (-not $owner) { return }
	if ($AllowedProcesses | Where-Object { $_.ProcessId -eq $owner.ProcessId }) { return }
	throw "Port $Port is already used by $($owner.Name) (PID $($owner.ProcessId)). It is not managed by this environment and will not be stopped."
}

function Start-Detached([string] $CommandLine, [string] $WorkingDirectory, [switch] $Visible) {
	$showWindow = if ($Visible) { [uint16] 1 } else { [uint16] 0 }
	$startup = New-CimInstance -ClassName Win32_ProcessStartup -ClientOnly -Property @{ ShowWindow = $showWindow }
	$result = Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{
		CommandLine = $CommandLine; CurrentDirectory = $WorkingDirectory; ProcessStartupInformation = $startup
	}
	if ($result.ReturnValue -ne 0) { throw "Could not start a managed development process (Win32_Process.Create returned $($result.ReturnValue))." }
	return [int] $result.ProcessId
}

function Invoke-Ipc([string] $Path, [int] $TimeoutSec = 10, [string] $Method = "GET") {
	$headers = @{ Authentication = (Get-IpcPassword) }
	return Invoke-RestMethod -Method $Method -Uri "$IpcUrl/$Path" -Headers $headers -TimeoutSec $TimeoutSec
}

function Test-IpcReady {
	try { $null = Invoke-Ipc "Api/ASF" 5; return $true } catch { return $false }
}

function Backup-ManagedBinaries {
	Initialize-DevEnvironment
	if (Test-Path -LiteralPath $BackupDir) { Remove-ManagedItem $BackupDir -Recurse }
	New-Item -ItemType Directory -Force -Path $BackupDir | Out-Null
	Get-ChildItem -LiteralPath $DevAsfDir | Where-Object {
		$_.Name -ne "config" -and $_.Name -ne "plugins" -and $_.Name -ne ".dev" -and $_.Name -ne $DevMarkerName
	} | ForEach-Object {
		Copy-Item -LiteralPath $_.FullName -Destination $BackupDir -Recurse -Force
	}
}

function Restore-ManagedBinaries {
	if (-not (Test-Path -LiteralPath $BackupDir)) { return }
	Get-ChildItem -LiteralPath $BackupDir | ForEach-Object {
		Copy-Item -LiteralPath $_.FullName -Destination $DevAsfDir -Recurse -Force
	}
}

function Install-Backend([switch] $Force) {
	Initialize-DevEnvironment
	$version = Get-AsfTargetVersion
	$installed = Get-InstalledAsfVersion

	if ((Test-Path -LiteralPath $AsfExe) -and ($installed -eq $version) -and -not $Force) { return }
	if (Get-BackendProcess) { throw "Stop the development backend before (re)installing ASF." }

	Write-Step "Installing official ArchiSteamFarm $version (win-x64) into the managed development directory"
	$zip = Join-Path $CacheDir "ASF-win-x64-$version.zip"
	$sums = Join-Path $CacheDir "SHA512SUMS-$version"
	$base = "https://github.com/JustArchiNET/ArchiSteamFarm/releases/download/$version"

	if (-not (Test-Path -LiteralPath $zip)) { Invoke-WebRequest -UseBasicParsing -Uri "$base/ASF-win-x64.zip" -OutFile $zip }
	Invoke-WebRequest -UseBasicParsing -Uri "$base/SHA512SUMS" -OutFile $sums

	$expected = (Select-String -Path $sums -Pattern "ASF-win-x64\.zip" | Select-Object -First 1).Line.Split(" ", [StringSplitOptions]::RemoveEmptyEntries)[0]
	$actual = (Get-FileHash -Algorithm SHA512 -LiteralPath $zip).Hash
	if ($expected -ine $actual) {
		Remove-ManagedItem $zip
		throw "SHA512 mismatch for ASF-win-x64.zip $version; download removed."
	}

	$staging = Join-Path $CacheDir "extract"
	if (Test-Path -LiteralPath $staging) { Remove-ManagedItem $staging -Recurse }
	Expand-Archive -LiteralPath $zip -DestinationPath $staging
	Backup-ManagedBinaries
	try {
		# Existing config/ and plugins/ are kept; ASF binaries and www/ are replaced.
		Get-ChildItem -LiteralPath $staging | Where-Object { $_.Name -ne "config" -and $_.Name -ne "plugins" } |
			ForEach-Object { Copy-Item -LiteralPath $_.FullName -Destination $DevAsfDir -Recurse -Force }
		foreach ($dir in @("config", "plugins")) {
			$source = Join-Path $staging $dir
			$destination = Join-Path $DevAsfDir $dir
			if ((Test-Path -LiteralPath $source) -and -not (Test-Path -LiteralPath $destination)) {
				Copy-Item -LiteralPath $source -Destination $DevAsfDir -Recurse
			}
		}
		[IO.File]::WriteAllText($VersionFile, $version)
	} catch {
		Restore-ManagedBinaries
		throw "ASF reinstall failed; previous managed binaries were restored."
	} finally {
		if (Test-Path -LiteralPath $staging) { Remove-ManagedItem $staging -Recurse }
	}
}

function Write-BackendConfig {
	Initialize-DevEnvironment
	$configDir = Join-Path $DevAsfDir "config"
	New-Item -ItemType Directory -Force -Path $configDir | Out-Null
	$asfJson = Join-Path $configDir "ASF.json"
	Assert-PathInsideDevDir $asfJson | Out-Null

	$config = @{}
	if (Test-Path -LiteralPath $asfJson) {
		$existing = Get-Content -LiteralPath $asfJson -Raw | ConvertFrom-Json
		foreach ($property in $existing.PSObject.Properties) { $config[$property.Name] = $property.Value }
	} else {
		$config["Headless"] = $false
	}

	# Enforced on every start; other keys (Headless, culture, …) can be edited freely.
	$config["IPC"] = $true
	$config["IPCPassword"] = Get-IpcPassword
	$config["UpdatePeriod"] = 0
	# UpdateChannel None also blocks manual updates, keeping ASF pinned to ASFTargetVersion.
	$config["UpdateChannel"] = 0

	[IO.File]::WriteAllText($asfJson, ($config | ConvertTo-Json -Depth 10))
	Protect-SecretFile $asfJson
	$ipcConfig = @{ Kestrel = @{ Endpoints = @{ HTTP = @{ Url = $IpcUrl } } } }
	$ipcConfigPath = Join-Path $configDir "IPC.config"
	[IO.File]::WriteAllText($ipcConfigPath, ($ipcConfig | ConvertTo-Json -Depth 10))
}

function Resolve-PluginBuildDll {
	$releaseRoot = Join-Path $PluginRepo "ASFBotSocial\bin\Release"
	if (-not (Test-Path -LiteralPath $releaseRoot)) { throw "ASFBotSocial Release output was not found. Build the plugin first." }
	$dll = Get-ChildItem -LiteralPath $releaseRoot -Recurse -Filter "ASFBotSocial.dll" |
		Where-Object { $_.FullName -notmatch '\\ref\\' } |
		Sort-Object LastWriteTime -Descending |
		Select-Object -First 1
	if (-not $dll) { throw "ASFBotSocial.dll was not found under the Release output." }
	return $dll.FullName
}

function Install-PluginDll([switch] $Build) {
	Initialize-DevEnvironment
	$releaseRoot = Join-Path $PluginRepo "ASFBotSocial\bin\Release"
	if ($Build -or -not (Test-Path -LiteralPath $releaseRoot)) {
		Write-Step "Building ASFBotSocial (Release)"
		& dotnet build $PluginProject -c Release --nologo -v q
		if ($LASTEXITCODE -ne 0) { throw "ASFBotSocial build failed." }
	}
	$pluginBuildDll = $null
	try { $pluginBuildDll = Resolve-PluginBuildDll } catch {
		Write-Step "Building ASFBotSocial (Release)"
		& dotnet build $PluginProject -c Release --nologo -v q
		if ($LASTEXITCODE -ne 0) { throw "ASFBotSocial build failed." }
		$pluginBuildDll = Resolve-PluginBuildDll
	}
	if (Get-BackendProcess) { throw "Stop the development backend before replacing ASFBotSocial.dll (the file is locked while ASF runs)." }
	New-Item -ItemType Directory -Force -Path $PluginInstallDir | Out-Null
	$destination = Join-Path $PluginInstallDir "ASFBotSocial.dll"
	Assert-PathInsideDevDir $destination | Out-Null
	Copy-Item -LiteralPath $pluginBuildDll -Destination $destination -Force
}

function Start-Backend([switch] $Visible, [int] $TimeoutSec = 120) {
	Initialize-DevEnvironment
	if (Get-BackendProcess) {
		if (Test-IpcReady) { Write-Step "Backend already running at $IpcUrl"; return }
		throw "A development ASF process is running but IPC does not answer at $IpcUrl. Check the managed ASF log or run Stop-Dev.ps1."
	}

	Assert-PortFree $IpcPort @()
	Install-Backend
	Write-BackendConfig
	if (-not (Test-Path -LiteralPath (Join-Path $PluginInstallDir "ASFBotSocial.dll"))) { Install-PluginDll }

	Write-Step "Starting ArchiSteamFarm ($(if ($Visible) { 'visible console' } else { 'background' }))"
	if ($Visible) {
		$processId = Start-Detached "`"$AsfExe`"" $DevAsfDir -Visible
	} else {
		$processId = Start-Detached "cmd.exe /d /s /c `"`"$AsfExe`" 1>`"$LogDir\backend.stdout.log`" 2>`"$LogDir\backend.stderr.log`"`"" $DevAsfDir
	}
	[IO.File]::WriteAllText($BackendPidFile, "$processId")

	$deadline = (Get-Date).AddSeconds($TimeoutSec)
	while ((Get-Date) -lt $deadline) {
		if (Test-IpcReady) { break }
		if (-not (Get-BackendProcess)) { throw "ArchiSteamFarm exited during startup. See the managed ASF log directory." }
		Start-Sleep -Seconds 2
	}
	if (-not (Test-IpcReady)) { throw "IPC did not become ready at $IpcUrl within $TimeoutSec s. See the managed ASF log directory." }

	Assert-BackendHealthy
}

function Assert-BackendHealthy {
	$asf = (Invoke-Ipc "Api/ASF").Result
	$target = Get-AsfTargetVersion
	if ("$($asf.Version)" -ne $target) { Write-Warning "ASF reports $($asf.Version) but ASFTargetVersion is $target." }

	$plugin = (Invoke-Ipc "Api/Plugins").Result | Where-Object { $_.Name -eq "ASFBotSocial" }
	if (-not $plugin) { throw "ASFBotSocial is not loaded. See the managed ASF log." }
	Write-Step "Backend ready: ASF $($asf.Version), ASFBotSocial $($plugin.Version), IPC $IpcUrl"
}

function Stop-ManagedProcesses([object[]] $Processes, [string] $Label) {
	$list = @($Processes | Where-Object { $_ })
	foreach ($process in $list) {
		Stop-Process -Id $process.ProcessId -Force -ErrorAction SilentlyContinue
	}
	if ($list.Count -gt 0) {
		Write-Step "$Label stopped ($($list.Count) process(es))"
	}
}

function Stop-Backend {
	$processes = @(Get-BackendProcess)
	if ($processes.Count -eq 0) {
		Remove-ManagedItem $BackendPidFile
		return
	}

	if (Test-IpcReady) {
		try { $null = Invoke-Ipc "Api/ASF/Exit" 10 "POST" } catch { }
		$deadline = (Get-Date).AddSeconds(20)
		while ((Get-BackendProcess) -and (Get-Date) -lt $deadline) { Start-Sleep -Milliseconds 300 }
	}

	$remaining = @(Get-BackendProcess)
	if ($remaining.Count -gt 0) { Stop-ManagedProcesses $remaining "Backend" }
	elseif ($processes.Count -gt 0) { Write-Step "Backend stopped ($($processes.Count) process(es))" }

	$stillRunning = @(Get-BackendProcess)
	if ($stillRunning.Count -gt 0) { throw "The managed development backend is still running after a stop request." }
	Remove-ManagedItem $BackendPidFile
}

function Install-FrontendDependencies {
	Push-Location $UiRepo
	try {
		$wanted = ((Get-Content (Join-Path $UiRepo "package.json") -Raw | ConvertFrom-Json).packageManager -replace '^pnpm@', '')
		$current = (& cmd /c "pnpm -v 2>nul" | Select-Object -Last 1)
		if ("$current".Trim() -ne $wanted) { Write-Warning "pnpm $current is active but the project pins pnpm@$wanted (run: corepack enable; corepack prepare pnpm@$wanted --activate)." }

		$installedHashFile = Join-Path $StateDir "pnpm-lock.sha256"
		$lockHash = (Get-FileHash -Algorithm SHA256 -LiteralPath (Join-Path $UiRepo "pnpm-lock.yaml")).Hash
		$installedHash = if (Test-Path -LiteralPath $installedHashFile) { (Get-Content -LiteralPath $installedHashFile -Raw).Trim() } else { "" }
		if ((-not (Test-Path (Join-Path $UiRepo "node_modules\.modules.yaml"))) -or ($installedHash -ne $lockHash)) {
			Write-Step "Installing frontend dependencies (pnpm install --frozen-lockfile)"
			& pnpm install --frozen-lockfile
			if ($LASTEXITCODE -ne 0) { throw "pnpm install --frozen-lockfile failed." }
			[IO.File]::WriteAllText($installedHashFile, $lockHash)
		}
	} finally {
		Pop-Location
	}
}

function Start-Frontend([int] $TimeoutSec = 180) {
	Initialize-DevEnvironment
	if (Get-FrontendProcess) { Write-Step "Frontend already running at $UiUrl"; return }
	Assert-PortFree $UiPort @()
	Install-FrontendDependencies

	Write-Step "Starting webpack dev server on $UiUrl (proxy /api, /swagger -> $IpcUrl)"
	$node = (Get-Command node -ErrorAction Stop).Source
	$serve = "`"$node`" `"$WebpackJs`" serve --config webpack/config.js --host 127.0.0.1 --port $UiPort --no-open"
	$processId = Start-Detached "cmd.exe /d /s /c `"set `"ASF_IPC_URL=$IpcUrl`" && $serve 1>`"$LogDir\frontend.stdout.log`" 2>`"$LogDir\frontend.stderr.log`"`"" $UiRepo
	[IO.File]::WriteAllText($FrontendPidFile, "$processId")

	$deadline = (Get-Date).AddSeconds($TimeoutSec)
	while ((Get-Date) -lt $deadline) {
		if (-not (Get-Process -Id $processId -ErrorAction SilentlyContinue)) { throw "Webpack dev server exited. See the managed frontend logs." }
		try {
			$r = Invoke-WebRequest -UseBasicParsing -Uri "$UiUrl/" -TimeoutSec 5
			if ($r.StatusCode -eq 200 -and $r.Content -match 'scripts/main\.') { break }
		} catch { }
		Start-Sleep -Seconds 2
	}

	try {
		$headers = @{ Authentication = (Get-IpcPassword) }
		$null = Invoke-RestMethod -Uri "$UiUrl/api/ASF" -Headers $headers -TimeoutSec 10
	} catch {
		throw "Frontend is up but the proxy to $IpcUrl failed."
	}
	Write-Step "Frontend ready: $UiUrl (proxy to backend OK)"
}

function Stop-Frontend {
	$processes = @(Get-FrontendProcess)
	foreach ($process in $processes) {
		try { Stop-Process -Id $process.ProcessId -ErrorAction SilentlyContinue } catch { }
	}
	if ($processes.Count -gt 0) {
		$deadline = (Get-Date).AddSeconds(10)
		while ((Get-FrontendProcess) -and (Get-Date) -lt $deadline) { Start-Sleep -Milliseconds 300 }
		$remaining = @(Get-FrontendProcess)
		if ($remaining.Count -gt 0) { Stop-ManagedProcesses $remaining "Frontend" }
		else { Write-Step "Frontend stopped ($($processes.Count) process(es))" }
	}
	Remove-ManagedItem $FrontendPidFile
}

Initialize-DevEnvironment
