<p align="center">
  <img src=".github/previews/steam-logo-transparent.png" alt="ASF-ui" width="96" height="96" /><br/>
  <strong>ASF-ui</strong>
</p>

<p align="center">
  Interfaz web personalizada de <strong>ArchiSteamFarm</strong> para gestión de bots, Bot Social y multi-action.<br/>
  Fork de la UI oficial — no es un fork del núcleo de ASF.
</p>

<p align="center"><a href="README.md">English</a> · <strong>Español</strong></p>

<p align="center">
  <a href="https://github.com/Jeremias0618/ASF-ui"><img src="https://img.shields.io/badge/repo-Jeremias0618%2FASF--ui-181717?style=flat&logo=github&logoColor=white" alt="Repositorio" /></a>
  <a href="https://github.com/JustArchiNET/ASF-ui"><img src="https://img.shields.io/badge/upstream-JustArchiNET%2FASF--ui-2ea44f?style=flat&logo=github&logoColor=white" alt="Upstream" /></a>
  <img src="https://img.shields.io/badge/Vue-2.7-4FC08D?style=flat&logo=vuedotjs&logoColor=white" alt="Vue" />
  <img src="https://img.shields.io/badge/license-Apache--2.0-blue?style=flat" alt="Licencia" />
  <a href="https://github.com/Jeremias0618/ASF-ui/releases"><img src="https://img.shields.io/github/downloads/Jeremias0618/ASF-ui/total?style=flat&label=descargas" alt="Descargas de GitHub Releases" /></a>
</p>

<p align="center">
  <a href="https://hits.sh/github.com/Jeremias0618/ASF-ui/">
    <img src="https://hits.sh/github.com/Jeremias0618/ASF-ui.svg?style=flat-square&label=visitors&color=0e75b6" alt="Visitas al repositorio" />
  </a>
</p>

> [!IMPORTANT]
> Esto **no** es el proyecto oficial [JustArchiNET/ASF-ui](https://github.com/JustArchiNET/ASF-ui). Licencia Apache-2.0 del upstream. El soporte es responsabilidad del mantenedor del fork.

## Funcionalidades

- Dashboard y tarjetas de bots de la instancia actual de ArchiSteamFarm
- Pantallas oficiales de ASF: bots, configuración, comandos, logs, plugins y editor masivo
- Asistente de inicio de sesión en Steam con QR o credenciales, usando el IPC oficial de ASF
- Bot Social: amigos, comunidad, juegos, lista de deseos, transferencia de inventario, inactividad y reseñas
- Multi-action y operaciones por lote sobre varios bots

Las pantallas de Bot Social requieren el plugin **[ASFBotSocial](https://github.com/Jeremias0618/ASF-Plugin)**.

## Vista previa

<table>
  <tr>
    <td align="center"><img src=".github/previews/Screenshot_1.png" alt="Dashboard" /><br/>Dashboard</td>
    <td align="center"><img src=".github/previews/Screenshot_2.png" alt="Inventario" /><br/>Inventario</td>
  </tr>
  <tr>
    <td align="center"><img src=".github/previews/Screenshot_3.png" alt="Ofertas de intercambio" /><br/>Ofertas de intercambio</td>
    <td align="center"><img src=".github/previews/Screenshot_4.png" alt="Juegos — stats" /><br/>Juegos — stats</td>
  </tr>
  <tr>
    <td align="center"><img src=".github/previews/Screenshot_5.png" alt="Logros" /><br/>Logros</td>
    <td align="center"><img src=".github/previews/Screenshot_6.png" alt="Idle" /><br/>Idle</td>
  </tr>
  <tr>
    <td align="center" colspan="2"><img src=".github/previews/Screenshot_7.png" alt="Acciones por lote — transferir inventario" /><br/>Acciones por lote — transferir inventario</td>
  </tr>
</table>

## Requisitos

- ArchiSteamFarm con IPC habilitado y permiso para reemplazar la carpeta `www/`
- Un navegador actual; dirección predeterminada `http://localhost:1242` o tu dirección IPC
- Opcional: [ASFBotSocial](https://github.com/Jeremias0618/ASF-Plugin) para las pantallas de Bot Social

Los usuarios finales **no** necesitan Node.js.

## Instalación

**[Descargar el último release](https://github.com/Jeremias0618/ASF-ui/releases/latest)**

Se recomienda detener ArchiSteamFarm antes de reemplazar `www/`. La UI son archivos estáticos, así que una actualización puede hacerse con ASF en marcha, pero las peticiones pueden fallar un momento o mezclar archivos de dos versiones. Instala siempre en un directorio `www` **limpio**. No extraigas un ZIP nuevo encima de archivos antiguos: los nombres con hash cambian entre compilaciones y pueden quedar archivos residuales.

### Opción 1 — Instalación manual

Recomendada

1. Detén ArchiSteamFarm si puedes.
2. Descarga `ASF-ui.zip` del último release.
3. Renombra el directorio `www` existente, por ejemplo a `www.bak`.
4. Extrae el archivo en un directorio `www` limpio.
5. Arranca ASF si lo detuviste y abre `http://localhost:1242`.

### Opción 2 — Instalación por línea de comandos

Ejecuta el bloque de instalación desde la carpeta de ArchiSteamFarm. Usa el directorio actual de la terminal, descarga el último release, lo extrae a un directorio de preparación, exige `index.html`, renombra el `www` anterior como respaldo y reemplaza esa carpeta por completo. Si el reemplazo falla, el respaldo vuelve a llamarse `www`. En PowerShell de Windows usa `curl.exe`, no el alias `curl`.

**Windows (PowerShell)**

Opcional, solo si todavía no estás en la carpeta de ArchiSteamFarm:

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
curl.exe -fL -o ASF-ui.zip "https://github.com/Jeremias0618/ASF-ui/releases/latest/download/ASF-ui.zip"
if ($LASTEXITCODE -ne 0) { throw "No se pudo descargar ASF-ui.zip" }
$staging = Join-Path $env:TEMP ("asf-ui-" + [guid]::NewGuid().ToString("N"))
Expand-Archive -Path ASF-ui.zip -DestinationPath $staging -Force
if (-not (Test-Path (Join-Path $staging "index.html"))) { throw "El ZIP extraído no contiene index.html" }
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
  if (-not (Test-Path "www\index.html")) { throw "La carpeta www instalada no contiene index.html" }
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

Opcional, solo si todavía no estás en la carpeta de ArchiSteamFarm:

```bash
cd "/ruta/de/ArchiSteamFarm"
```

```bash
if [ ! -f ArchiSteamFarm.exe ] && [ ! -f ArchiSteamFarm ] && [ ! -f ArchiSteamFarm.dll ]; then
  echo "Ejecuta este comando desde la carpeta de ArchiSteamFarm" >&2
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
        echo "No se pudo renombrar www; el directorio original no se modificó" >&2
      fi
    fi
    if [ "$renamed" -eq 1 ]; then
      if mv "$staging" www && [ -f www/index.html ]; then
        rm -f ASF-ui.zip
      else
        rm -rf www
        [ -n "$backup" ] && [ -d "$backup" ] && mv "$backup" www
        echo "Falló la instalación de ASF-ui; se restauró el respaldo si existía" >&2
      fi
    else
      rm -rf "$staging" ASF-ui.zip
    fi
  else
    rm -rf "$staging" ASF-ui.zip
    echo "Falló la extracción de ASF-ui" >&2
  fi
else
  echo "No se pudo descargar ASF-ui.zip" >&2
fi
```

Abre `http://localhost:1242`. Una actualización oficial de ASF puede pisar `www/`; vuelve a instalar esta UI después.

## Documentación

Borradores locales preparados para la Wiki de GitHub (todavía no publicados). Cubren la verificación SHA-256, versiones concretas, restauración del respaldo, solución de problemas y desarrollo:

[Inicio de la documentación](docs/es/Inicio.md) · [Instalación](docs/es/Instalacion.md) · [Verificación SHA-256](docs/es/Verificacion-SHA-256.md) · [Solución de problemas](docs/es/Solucion-de-problemas.md) · [Desarrollo](docs/es/Desarrollo.md)

## Proyectos relacionados

- ArchiSteamFarm oficial: https://github.com/JustArchiNET/ArchiSteamFarm
- ASF-ui oficial: https://github.com/JustArchiNET/ASF-ui
- Plugin ASFBotSocial: https://github.com/Jeremias0618/ASF-Plugin

## Licencia y créditos

- Upstream: [JustArchiNET/ASF-ui](https://github.com/JustArchiNET/ASF-ui) — Apache-2.0
- Fork y cambios Yeremi: [Jeremias0618/ASF-ui](https://github.com/Jeremias0618/ASF-ui)
- Licencia: [Apache-2.0](LICENSE)
