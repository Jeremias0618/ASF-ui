# Solución de problemas

## La UI no abre

- Confirma que ArchiSteamFarm está en ejecución.
- Abre `http://localhost:1242`, o la URL y el puerto IPC de tu configuración de ASF.
- Recarga el navegador de forma forzada una vez después de reemplazar `www/`.

## Sigue apareciendo la UI anterior

El navegador puede estar usando scripts con hash antiguos. Recarga de forma forzada, o detén ASF y confirma que `www/index.html` pertenece al paquete nuevo.

Si quedan archivos de una compilación anterior, la instalación superpuso archivos en lugar de reemplazar `www/`. Detén ASF, restaura o renombra el `www` actual e instala de nuevo en un directorio limpio.

## ASF pisó la UI personalizada

Las actualizaciones oficiales de ASF pueden reemplazar `www/`. Vuelve a instalar ASF-ui tras la actualización, o desactiva el auto-update de la UI si mantienes una interfaz personalizada.

## Las pantallas de Bot Social piden un plugin

Amigos, comunidad, juegos, lista de deseos, transferencia de inventario, inactividad y reseñas necesitan **ASFBotSocial**. Instala el plugin que coincida con tu versión de ASF y reinicia ASF. Consulta [Compatibilidad](Compatibilidad.md).

## Falló la descarga o la extracción

- En PowerShell de Windows usa `curl.exe`, no el alias `curl`.
- Confirma que la URL del release existe y que el equipo puede acceder a GitHub.
- Extrae primero a un directorio temporal y comprueba `index.html` antes de reemplazar `www/`.
- Si el reemplazo ya había empezado, restaura el directorio `www.bak*` como se describe en [Instalación](Instalacion.md).

## El checksum no coincide

Vuelve a descargar `ASF-ui.zip` y `ASF-ui.zip.sha256` del mismo release. No instales el archivo. Consulta [Verificación SHA-256](Verificacion-SHA-256.md).

## Preguntas de inicio de sesión en Steam

El inicio con QR, Steam Guard y los avisos de consola se cubren en [Asistente de inicio de sesión en Steam](Inicio-de-sesion-Steam.md) y [Limitaciones conocidas](Limitaciones-conocidas.md).
