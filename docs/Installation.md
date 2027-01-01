# Installation

End users do **not** need Node.js. ASF-ui is distributed as a prebuilt `www` bundle: [ASF-ui.zip](https://github.com/Jeremias0618/ASF-ui/releases/latest).

The short install steps live in the [README](../README.md#installation). This page covers backup, restore, specific versions, and a more defensive CLI.

Stopping ArchiSteamFarm before replacing `www/` is recommended. The UI is static files, so an update can run while ASF is still up, but requests may fail briefly or mix files from two versions.

Always replace `www/` with a clean tree. Do not extract a new ZIP on top of an old `www/`: hashed script names change between builds, and leftover files can remain.

Official ASF updates can overwrite `www/`. After an ASF update, install this UI again, or disable UI auto-update if you keep a custom `www/`.

Some Bot Social screens require **[ASFBotSocial](https://github.com/Jeremias0618/ASF-Plugin)**. See [Compatibility](Compatibility.md).

## Manual installation

1. Stop ArchiSteamFarm if you can.
2. Download `ASF-ui.zip` from the [latest release](https://github.com/Jeremias0618/ASF-ui/releases/latest).
3. Optional: verify the ZIP with [SHA-256](SHA-256-Verification.md).
4. In the ASF folder (next to `ArchiSteamFarm.exe`), rename the existing `www` directory, for example to `www.bak`.
5. Create an empty `www` directory.
6. Extract **all** ZIP contents into that new `www` directory. `www/index.html` must exist afterwards.
7. Start ASF and open `http://localhost:1242`, or the IPC address you configured.

If the new UI does not load, stop ASF, remove the incomplete `www`, restore the backup name to `www`, and start ASF again.

## Specific versions

Replace `latest/download` with `download/vX.Y.Z` in every download URL. Download the ZIP and checksum from the **same** release.

Example: `https://github.com/Jeremias0618/ASF-ui/releases/download/v1.1.0/ASF-ui.zip`

## Backup and restore

A backup is a renamed copy of the previous `www` directory, such as `www.bak` or `www.bak-20261230120000`.

To restore:

1. Stop ArchiSteamFarm.
2. Remove or rename the current `www`.
3. Rename the backup directory back to `www`.
4. Start ASF.

CLI installs keep the backup directory after a successful replacement. Delete old `www.bak*` folders only after you confirm the new UI works.

Installation never touches `config/`, bots, authenticators, plugins, or other ASF data.

## Advanced CLI

These commands download the latest release, verify SHA-256, extract to a unique temporary directory, require `index.html`, replace `www` completely, and restore the backup if replacement fails.

On Windows PowerShell use `curl.exe`. Do **not** use the `curl` alias, `Invoke-Expression`, or remote `curl | bash` pipelines.

Run the install block from the current ArchiSteamFarm folder. If you are not already there, change directory first.

### Windows (PowerShell)

Optional:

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

$releaseBase = "https://github.com/Jeremias0618/ASF-ui/releases/latest/download"
# Specific version example:
# $releaseBase = "https://github.com/Jeremias0618/ASF-ui/releases/download/v1.1.0"

$staging = Join-Path ([System.IO.Path]::GetTempPath()) ("asf-ui-extract-" + [guid]::NewGuid().ToString("N"))
$backup = $null
$installing = $false

try {
  curl.exe -fL -o ASF-ui.zip "$releaseBase/ASF-ui.zip"
  if ($LASTEXITCODE -ne 0) { throw "Failed to download ASF-ui.zip" }

  curl.exe -fL -o ASF-ui.zip.sha256 "$releaseBase/ASF-ui.zip.sha256"
  if ($LASTEXITCODE -ne 0) { throw "Failed to download ASF-ui.zip.sha256" }

  $expected = ((Get-Content "ASF-ui.zip.sha256" -Raw).Trim() -split "\s+")[0].ToLowerInvariant()
  if ($expected -notmatch "^[0-9a-f]{64}$") { throw "Invalid ASF-ui.zip.sha256 file" }

  $actual = (Get-FileHash "ASF-ui.zip" -Algorithm SHA256).Hash.ToLowerInvariant()
  if ($actual -ne $expected) { throw "ASF-ui.zip checksum mismatch" }

  New-Item -ItemType Directory -Path $staging | Out-Null
  Expand-Archive -Path "ASF-ui.zip" -DestinationPath $staging -Force
  if (-not (Test-Path (Join-Path $staging "index.html"))) {
    throw "Extracted ZIP does not contain index.html"
  }

  if (Test-Path "www") {
    $backup = "www.bak-" + (Get-Date -Format "yyyyMMddHHmmss") + "-$PID"
    Rename-Item "www" $backup
  }
  $installing = $true

  New-Item -ItemType Directory -Path "www" | Out-Null
  Copy-Item -Path (Join-Path $staging "*") -Destination "www" -Recurse -Force
  if (-not (Test-Path "www/index.html")) {
    throw "Installed www is missing index.html"
  }
} catch {
  if ($installing) {
    if (Test-Path "www") { Remove-Item "www" -Recurse -Force }
    if ($backup -and (Test-Path $backup)) { Rename-Item $backup "www" }
  }
  throw
} finally {
  if (Test-Path $staging) { Remove-Item $staging -Recurse -Force }
  Remove-Item "ASF-ui.zip", "ASF-ui.zip.sha256" -ErrorAction SilentlyContinue
}
```

### Linux

Optional:

```bash
cd "/path/to/ArchiSteamFarm"
```

```bash
set -euo pipefail
if [ ! -f ArchiSteamFarm.exe ] && [ ! -f ArchiSteamFarm ] && [ ! -f ArchiSteamFarm.dll ]; then
  echo "Run this command from the ArchiSteamFarm folder" >&2
  exit 1
fi

release_base="https://github.com/Jeremias0618/ASF-ui/releases/latest/download"
# Specific version example:
# release_base="https://github.com/Jeremias0618/ASF-ui/releases/download/v1.1.0"

staging="$(mktemp -d "${TMPDIR:-/tmp}/asf-ui-extract.XXXXXX")"
backup=""
installing=0

cleanup() {
  status=$?
  trap - EXIT
  if [ "$status" -ne 0 ] && [ "$installing" -eq 1 ]; then
    if [ -n "$backup" ] && [ -d "$backup" ]; then
      rm -rf www
      mv "$backup" www
      echo "Installation failed; restored www from backup." >&2
    elif [ -d www ] && [ ! -f www/index.html ]; then
      rm -rf www
    fi
  fi
  if [ -n "$staging" ]; then
    rm -rf "$staging"
  fi
  rm -f ASF-ui.zip ASF-ui.zip.sha256
  exit "$status"
}
trap cleanup EXIT

curl -fL -o ASF-ui.zip "$release_base/ASF-ui.zip"
curl -fL -o ASF-ui.zip.sha256 "$release_base/ASF-ui.zip.sha256"
sha256sum -c ASF-ui.zip.sha256

unzip -q ASF-ui.zip -d "$staging"
test -f "$staging/index.html"

if [ -d www ]; then
  backup="www.bak-$(date +%Y%m%d%H%M%S)-$$"
  if ! mv www "$backup"; then
    backup=""
    echo "Could not rename www for backup" >&2
    exit 1
  fi
fi
installing=1

mv "$staging" www
staging=""
test -f www/index.html
```

### macOS

Use the Linux commands, but verify the checksum with `shasum -a 256 -c ASF-ui.zip.sha256` because `sha256sum` is not available by default on every macOS install.

## After install

Start ASF and open the UI. Hard-reload once if the browser still shows the previous interface.
