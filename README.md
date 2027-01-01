<p align="center">
  <img src=".github/previews/steam-logo-transparent.png" alt="ASF-ui" width="96" height="96" /><br/>
  <strong>ASF-ui</strong>
</p>

<p align="center">
  Custom <strong>ArchiSteamFarm</strong> web UI for bot management, Bot Social, and multi-action.<br/>
  Fork of the official interface — not a fork of the ASF core.
</p>

<p align="center"><strong>English</strong> · <a href="README-ESP.md">Español</a></p>

<p align="center">
  <a href="https://github.com/Jeremias0618/ASF-ui"><img src="https://img.shields.io/badge/repo-Jeremias0618%2FASF--ui-181717?style=flat&logo=github&logoColor=white" alt="Repository" /></a>
  <a href="https://github.com/JustArchiNET/ASF-ui"><img src="https://img.shields.io/badge/upstream-JustArchiNET%2FASF--ui-2ea44f?style=flat&logo=github&logoColor=white" alt="Upstream" /></a>
  <img src="https://img.shields.io/badge/Vue-2.7-4FC08D?style=flat&logo=vuedotjs&logoColor=white" alt="Vue" />
  <img src="https://img.shields.io/badge/license-Apache--2.0-blue?style=flat" alt="License" />
  <a href="https://github.com/Jeremias0618/ASF-ui/releases"><img src="https://img.shields.io/github/downloads/Jeremias0618/ASF-ui/total?style=flat&label=downloads" alt="GitHub Releases downloads" /></a>
</p>

<p align="center">
  <a href="https://hits.sh/github.com/Jeremias0618/ASF-ui/">
    <img src="https://hits.sh/github.com/Jeremias0618/ASF-ui.svg?style=flat-square&label=visitors&color=0e75b6" alt="Repository visitors" />
  </a>
</p>

> [!IMPORTANT]
> This is **not** the official [JustArchiNET/ASF-ui](https://github.com/JustArchiNET/ASF-ui) project. License is Apache-2.0 from upstream. Support is the fork maintainer’s responsibility.

## Features

- Dashboard and bot cards for the current ArchiSteamFarm instance
- Official ASF screens: bots, configuration, commands, logs, plugins, and mass editor
- Steam sign-in wizard with QR or credentials, using official ASF IPC
- Bot Social: friends, community, games, wishlist, inventory transfer, idle, and reviews
- Multi-action and bulk operations across several bots

Bot Social screens require the companion plugin **[ASFBotSocial](https://github.com/Jeremias0618/ASF-Plugin)**.

## Preview

<table>
  <tr>
    <td align="center"><img src=".github/previews/Screenshot_1.png" alt="Dashboard" /><br/>Dashboard</td>
    <td align="center"><img src=".github/previews/Screenshot_2.png" alt="Inventory" /><br/>Inventory</td>
  </tr>
  <tr>
    <td align="center"><img src=".github/previews/Screenshot_3.png" alt="Trade offers" /><br/>Trade offers</td>
    <td align="center"><img src=".github/previews/Screenshot_4.png" alt="Games stats" /><br/>Games — stats</td>
  </tr>
  <tr>
    <td align="center"><img src=".github/previews/Screenshot_5.png" alt="Achievements" /><br/>Achievements</td>
    <td align="center"><img src=".github/previews/Screenshot_6.png" alt="Idle" /><br/>Idle</td>
  </tr>
  <tr>
    <td align="center" colspan="2"><img src=".github/previews/Screenshot_7.png" alt="Batch transfer" /><br/>Batch actions — transfer inventory</td>
  </tr>
</table>

## Requirements

- ArchiSteamFarm with IPC enabled, plus permission to replace the `www/` folder
- A current browser; default UI address `http://localhost:1242` or your IPC address
- Optional: [ASFBotSocial](https://github.com/Jeremias0618/ASF-Plugin) for Bot Social screens

End users do **not** need Node.js.

## Installation

**[Download latest release](https://github.com/Jeremias0618/ASF-ui/releases/latest)**

Stopping ArchiSteamFarm before replacing `www/` is recommended. The UI is static files, so an update can run while ASF is still up, but requests may fail briefly or mix files from two versions. Always install into a **clean** `www` directory. Do not extract a new ZIP on top of old files: hashed script names change between builds, and leftover files can remain.

### Option 1 — Manual installation

Recommended

1. Stop ArchiSteamFarm if you can.
2. Download `ASF-ui.zip` from the latest release.
3. Rename the existing `www` directory, for example to `www.bak`.
4. Extract the archive into a clean `www` directory.
5. Start ASF if you stopped it, then open `http://localhost:1242`.

### Option 2 — Command line installation

Run the install block from the ArchiSteamFarm folder. It uses the current terminal directory, downloads the latest release, extracts it to a staging directory, requires `index.html`, renames the previous `www` as a backup, and replaces that folder completely. If replacement fails, the backup is renamed back to `www`. On Windows PowerShell use `curl.exe`, not the `curl` alias.

**Windows (PowerShell)**

Optional, only if you are not already in the ArchiSteamFarm folder:

```powershell
Set-Location -LiteralPath "PATH_TO_YOUR_ARCHISTEAMFARM" -ErrorAction Stop
```

```powershell
$ErrorActionPreference = "Stop"
if (-not (
  (Test-Path "ArchiSteamFarm.exe" -PathType Leaf) -or
  (Test-Path "ArchiSteamFarm" -PathType Leaf) -or
  (Test-Path "ArchiSteamFarm.dll" -PathType Leaf)
)) { throw "Run this command from the ArchiSteamFarm folder" }
curl.exe -fL -o ASF-ui.zip "https://github.com/Jeremias0618/ASF-ui/releases/latest/download/ASF-ui.zip"
if ($LASTEXITCODE -ne 0) { throw "ASF-ui.zip download failed" }
$staging = Join-Path $env:TEMP ("asf-ui-" + [guid]::NewGuid().ToString("N"))
Expand-Archive -Path ASF-ui.zip -DestinationPath $staging -Force
if (-not (Test-Path (Join-Path $staging "index.html"))) { throw "Extracted ZIP is missing index.html" }
$backup = $null
$installing = $false
if (Test-Path "www") {
  $backup = "www.bak-" + (Get-Date -Format "yyyyMMddHHmmss") + "-$PID"
  Rename-Item "www" $backup
}
$installing = $true
try {
  New-Item -ItemType Directory -Path "www" | Out-Null
  Copy-Item -Path (Join-Path $staging "*") -Destination "www" -Recurse -Force
  if (-not (Test-Path "www\index.html")) { throw "Installed www is missing index.html" }
} catch {
  if ($installing) {
    if (Test-Path "www") { Remove-Item "www" -Recurse -Force }
    if ($backup -and (Test-Path $backup)) { Rename-Item $backup "www" }
  }
  throw
}
Remove-Item $staging -Recurse -Force
Remove-Item ASF-ui.zip
```

**Linux / macOS (Bash)**

Optional, only if you are not already in the ArchiSteamFarm folder:

```bash
cd "/path/to/ArchiSteamFarm"
```

```bash
if [ ! -f ArchiSteamFarm.exe ] && [ ! -f ArchiSteamFarm ] && [ ! -f ArchiSteamFarm.dll ]; then
  echo "Run this command from the ArchiSteamFarm folder" >&2
elif curl -fL -o ASF-ui.zip "https://github.com/Jeremias0618/ASF-ui/releases/latest/download/ASF-ui.zip"; then
  staging="$(mktemp -d)"
  if unzip -q ASF-ui.zip -d "$staging" && [ -f "$staging/index.html" ]; then
    backup=""
    renamed=1
    if [ -d www ]; then
      backup="www.bak-$(date +%Y%m%d%H%M%S)-$$"
      if mv www "$backup"; then
        renamed=1
      else
        renamed=0
        backup=""
        echo "Could not rename www; original directory was left unchanged" >&2
      fi
    fi
    if [ "$renamed" -eq 1 ]; then
      if mv "$staging" www && [ -f www/index.html ]; then
        rm -f ASF-ui.zip
      else
        rm -rf www
        [ -n "$backup" ] && [ -d "$backup" ] && mv "$backup" www
        echo "ASF-ui install failed; restored backup if available" >&2
      fi
    else
      rm -rf "$staging" ASF-ui.zip
    fi
  else
    rm -rf "$staging" ASF-ui.zip
    echo "ASF-ui extract failed" >&2
  fi
else
  echo "ASF-ui.zip download failed" >&2
fi
```

Open `http://localhost:1242`. Official ASF updates can overwrite `www/`; install this UI again afterwards.

## Documentation

Local drafts prepared for the GitHub Wiki (not published yet). They cover SHA-256 checks, specific versions, backup restore, troubleshooting, and development:

[Documentation home](docs/Home.md) · [Installation](docs/Installation.md) · [SHA-256 verification](docs/SHA-256-Verification.md) · [Troubleshooting](docs/Troubleshooting.md) · [Development](docs/Development.md)

## Related projects

- Official ArchiSteamFarm: https://github.com/JustArchiNET/ArchiSteamFarm
- Official ASF-ui: https://github.com/JustArchiNET/ASF-ui
- ASFBotSocial plugin: https://github.com/Jeremias0618/ASF-Plugin

## License and credits

- Upstream: [JustArchiNET/ASF-ui](https://github.com/JustArchiNET/ASF-ui) — Apache-2.0
- Fork and Yeremi changes: [Jeremias0618/ASF-ui](https://github.com/Jeremias0618/ASF-ui)
- License: [Apache-2.0](LICENSE)
