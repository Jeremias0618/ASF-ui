# Desarrollo

## Desarrollo local (Windows)

Los scripts de `scripts/` son **solo para Windows** (Windows PowerShell 5.1 o PowerShell 7 en Windows). Ejecutan en segundo plano un ArchiSteamFarm oficial aislado (versión `ASFTargetVersion` del repositorio hermano `ASF-Plugin`) con ASFBotSocial, y encima el servidor de desarrollo de webpack con recarga en caliente.

Requisitos: Node.js 22.13+, pnpm (`corepack enable`), SDK de .NET (para compilar el plugin). En Linux y macOS se puede usar `pnpm run dev` contra una instancia de ASF iniciada por separado. Usa `pnpm run lint` para verificar ESLint y `pnpm run lint:fix` solo cuando se quiera una corrección automática intencional.

```powershell
.\scripts\Start-Dev.ps1          # backend + frontend (idempotente)
.\scripts\Get-DevStatus.ps1      # procesos, puertos, versiones de ASF/plugin, prueba del proxy
.\scripts\Restart-Backend.ps1    # reinicia solo ASF (la UI sigue activa)
.\scripts\Build-Plugin.ps1       # compila ASFBotSocial, lo instala y reinicia ASF
.\scripts\Stop-Dev.ps1           # detiene solo los procesos gestionados por estos scripts
```

| | |
|---|---|
| UI (HMR) | `http://127.0.0.1:5173` |
| IPC de ASF | `http://127.0.0.1:1242` (solo localhost) |
| Instalación | `..\ASF-Dev` (fuera de los repositorios) |
| Contraseña IPC | `..\ASF-Dev\.dev\ipc-password.txt` (generada) |
| Logs | `..\ASF-Dev\log.txt`, `..\ASF-Dev\.dev\logs\` |

- El frontend solo arranca cuando `/Api/ASF` responde y ASFBotSocial está cargado. Los puertos ocupados por otros procesos se informan, nunca se detienen. La detección de puertos ocupados funciona aunque no se configure una lista de puertos reservados.
- El directorio gestionado queda aislado de los repositorios y de instalaciones reales de ASF sin marcar. Se identifica con `.asf-ui-dev`. Las detenciones solo afectan a procesos del usuario actual cuyo ejecutable o línea de comandos pertenece a este entorno. Primero se intenta una salida ordenada de ASF y, si hace falta, una detención forzada.
- La contraseña IPC generada se guarda fuera del repositorio, el archivo queda restringido al usuario actual y los scripts no la imprimen.
- No se copian bots ni sesiones de Steam: crea un bot desde la UI. Usa `Start-Dev.ps1 -Visible` (o `Restart-Backend.ps1 -Visible`) cuando ASF necesite entrada por consola.
- Las actualizaciones están desactivadas en esta instancia. Tras cambiar `ASFTargetVersion`, ejecuta `Start-Dev.ps1 -ReinstallBackend` (conserva `config/` y `plugins/`). Si la reinstalación falla, se restauran los binarios gestionados anteriores.
- Variables: `ASF_DEV_DIR`, `ASF_PLUGIN_REPO`, `ASF_DEV_IPC_PORT`, `ASF_DEV_UI_PORT`, `ASF_DEV_RESERVED_PORTS` (puertos opcionales separados por comas). `pnpm run dev` a secas usa `ASF_IPC_URL` como destino del proxy (por defecto `http://localhost:1242`).

## Comandos útiles

```powershell
pnpm install --frozen-lockfile
pnpm run lint
pnpm run build
pnpm run deploy
node scripts/check-dist.js
```

`pnpm run deploy` es la compilación de producción de la UI que usan los releases. Consulta [Compilación y distribución](Compilacion-y-distribucion.md).

`pnpm-workspace.yaml` incluye `html-minifier@5.8.6` en `minimumReleaseAgeExclude` porque ese minificador corregido se publicó dentro de la ventana predeterminada de un día de `minimumReleaseAge` de pnpm. La excepción se limita a esa versión exacta para poder instalar el parche de seguridad de inmediato, mientras el resto de paquetes sigue teniendo que cumplir el requisito de antigüedad.
