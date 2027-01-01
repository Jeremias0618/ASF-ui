# Configuración

ASF-ui usa los mismos archivos de configuración de ArchiSteamFarm que la UI oficial. Las configs de bots, autenticadores y plugins permanecen en el directorio de ASF. Reemplazar `www/` no reescribe esos archivos.

## IPC

La UI la sirve el IPC de ASF. Mantén IPC habilitado y abre la dirección configurada en un navegador. La dirección local habitual es `http://localhost:1242`.

Si IPC requiere contraseña, introdúcela en la pantalla de inicio de sesión de la UI. No pongas la contraseña en el README, la wiki ni en informes de incidencias.

## Ajustes de la UI

El tema, la vista predeterminada y las notificaciones los guarda la interfaz web. Las opciones globales de ASF, bots, plugins, comandos y logs siguen disponibles en las páginas correspondientes de ASF-ui.

## www personalizado

Este proyecto es un paquete `www/` personalizado. Tras una actualización oficial de ASF, ASF puede restaurar su propia UI. Vuelve a instalar ASF-ui después si quieres conservar esta interfaz.

## Plugin

Las funciones de Bot Social necesitan ASFBotSocial en `plugins/ASFBotSocial/`. Consulta [Compatibilidad](Compatibilidad.md).
