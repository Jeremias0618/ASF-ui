# Instalación

Los usuarios finales **no** necesitan Node.js. ASF-ui se distribuye como un paquete `www` ya compilado: [ASF-ui.zip](https://github.com/Jeremias0618/ASF-ui/releases/latest).

Los pasos cortos están en el [README](../../README-ESP.md#instalación). Esta página cubre respaldo, restauración, versiones concretas y una CLI más defensiva.

Se recomienda detener ArchiSteamFarm antes de reemplazar `www/`. La UI son archivos estáticos, así que una actualización puede hacerse con ASF en marcha, pero las peticiones pueden fallar un momento o mezclar archivos de dos versiones.

Sustituye siempre `www/` por un árbol limpio. No extraigas un ZIP nuevo encima de un `www/` antiguo: los nombres con hash cambian entre compilaciones y pueden quedar archivos residuales.

Una actualización oficial de ASF puede pisar `www/`. Tras actualizar ASF, vuelve a instalar esta UI, o desactiva el auto-update de la UI si mantienes un `www/` personalizado.

Algunas pantallas de Bot Social requieren **[ASFBotSocial](https://github.com/Jeremias0618/ASF-Plugin)**. Consulta [Compatibilidad](Compatibilidad.md).

## Instalación manual

1. Detén ArchiSteamFarm si puedes.
2. Descarga `ASF-ui.zip` desde el [último release](https://github.com/Jeremias0618/ASF-ui/releases/latest).
3. Opcional: verifica el ZIP con [SHA-256](Verificacion-SHA-256.md).
4. En la carpeta de ASF (junto a `ArchiSteamFarm.exe`), renombra el directorio `www` existente, por ejemplo a `www.bak`.
5. Crea un directorio `www` vacío.
6. Extrae **todo** el contenido del ZIP en ese `www` nuevo. Después debe existir `www/index.html`.
7. Arranca ASF y abre `http://localhost:1242`, o la dirección IPC que hayas configurado.

Si la UI nueva no carga, detén ASF, elimina el `www` incompleto, restaura el nombre del respaldo a `www` y arranca ASF de nuevo.

## Versiones concretas

Sustituye `latest/download` por `download/vX.Y.Z` en cada URL de descarga. Descarga el ZIP y el checksum del **mismo** release.

Ejemplo: `https://github.com/Jeremias0618/ASF-ui/releases/download/v1.1.0/ASF-ui.zip`

## Respaldo y restauración

Un respaldo es una copia renombrada del `www` anterior, como `www.bak` o `www.bak-20261230120000`.

Para restaurar:

1. Detén ArchiSteamFarm.
2. Elimina o renombra el `www` actual.
3. Renombra el directorio de respaldo otra vez a `www`.
4. Arranca ASF.

Las instalaciones por CLI conservan el directorio de respaldo tras un reemplazo correcto. Borra las carpetas `www.bak*` antiguas solo cuando confirmes que la UI nueva funciona.

La instalación no toca `config/`, bots, autenticadores, plugins ni otros datos de ASF.

## CLI avanzada

Estos comandos descargan el último release, verifican SHA-256, extraen a un directorio temporal único, exigen `index.html`, reemplazan `www` por completo y restauran el respaldo si el reemplazo falla.

En PowerShell de Windows usa `curl.exe`. **No** uses el alias `curl`, `Invoke-Expression` ni tuberías remotas `curl | bash`.

Ejecuta el bloque de instalación desde la carpeta actual de ArchiSteamFarm. Si todavía no estás ahí, cambia de directorio primero.

### Windows (PowerShell)

Opcional:

```powershell
Set-Location -LiteralPath "RUTA_DE_TU_ARCHISTEAMFARM" -ErrorAction Stop
```

```powershell
$ErrorActionPreference = "Stop"
if (-not (
  (Test-Path "ArchiSteamFarm.exe" -PathType Leaf) -or
  (Test-Path "ArchiSteamFarm" -PathType Leaf) -or
  (Test-Path "ArchiSteamFarm.dll" -PathType Leaf)
)) { throw "Ejecuta este comando desde la carpeta de ArchiSteamFarm" }

$releaseBase = "https://github.com/Jeremias0618/ASF-ui/releases/latest/download"
# Ejemplo de versión concreta:
# $releaseBase = "https://github.com/Jeremias0618/ASF-ui/releases/download/v1.1.0"

$staging = Join-Path ([System.IO.Path]::GetTempPath()) ("asf-ui-extract-" + [guid]::NewGuid().ToString("N"))
$backup = $null
$installing = $false

try {
  curl.exe -fL -o ASF-ui.zip "$releaseBase/ASF-ui.zip"
  if ($LASTEXITCODE -ne 0) { throw "No se pudo descargar ASF-ui.zip" }

  curl.exe -fL -o ASF-ui.zip.sha256 "$releaseBase/ASF-ui.zip.sha256"
  if ($LASTEXITCODE -ne 0) { throw "No se pudo descargar ASF-ui.zip.sha256" }

  $expected = ((Get-Content "ASF-ui.zip.sha256" -Raw).Trim() -split "\s+")[0].ToLowerInvariant()
  if ($expected -notmatch "^[0-9a-f]{64}$") { throw "El archivo ASF-ui.zip.sha256 no es válido" }

  $actual = (Get-FileHash "ASF-ui.zip" -Algorithm SHA256).Hash.ToLowerInvariant()
  if ($actual -ne $expected) { throw "El checksum de ASF-ui.zip no coincide" }

  New-Item -ItemType Directory -Path $staging | Out-Null
  Expand-Archive -Path "ASF-ui.zip" -DestinationPath $staging -Force
  if (-not (Test-Path (Join-Path $staging "index.html"))) {
    throw "El ZIP extraído no contiene index.html"
  }

  if (Test-Path "www") {
    $backup = "www.bak-" + (Get-Date -Format "yyyyMMddHHmmss") + "-$PID"
    Rename-Item "www" $backup
  }
  $installing = $true

  New-Item -ItemType Directory -Path "www" | Out-Null
  Copy-Item -Path (Join-Path $staging "*") -Destination "www" -Recurse -Force
  if (-not (Test-Path "www/index.html")) {
    throw "La carpeta www instalada no contiene index.html"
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

Opcional:

```bash
cd "/ruta/de/ArchiSteamFarm"
```

```bash
set -euo pipefail
if [ ! -f ArchiSteamFarm.exe ] && [ ! -f ArchiSteamFarm ] && [ ! -f ArchiSteamFarm.dll ]; then
  echo "Ejecuta este comando desde la carpeta de ArchiSteamFarm" >&2
  exit 1
fi

release_base="https://github.com/Jeremias0618/ASF-ui/releases/latest/download"
# Ejemplo de versión concreta:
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
      echo "La instalación falló; se restauró www desde el respaldo." >&2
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
    echo "No se pudo renombrar www para el respaldo" >&2
    exit 1
  fi
fi
installing=1

mv "$staging" www
staging=""
test -f www/index.html
```

### macOS

Usa los comandos de Linux, pero verifica el checksum con `shasum -a 256 -c ASF-ui.zip.sha256`, porque `sha256sum` no está disponible de forma predeterminada en todas las instalaciones de macOS.

## Después de instalar

Arranca ASF y abre la UI. Recarga de forma forzada una vez si el navegador sigue mostrando la interfaz anterior.
