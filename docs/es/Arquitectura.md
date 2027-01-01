# Arquitectura

ASF-ui es una aplicación de una sola página en Vue 2. Webpack la compila a archivos estáticos que ArchiSteamFarm sirve desde `www/` a través de IPC.

## Ejecución

- El navegador carga `www/index.html` desde la dirección IPC de ASF.
- La UI llama a endpoints IPC oficiales de ASF para bots, configuración, comandos, logs y plugins.
- Las pantallas de Bot Social llaman a rutas IPC adicionales de ASFBotSocial cuando ese plugin está cargado.
- En desarrollo se usa webpack-dev-server y se hace de proxy de `/Api` y `/swagger` hacia ASF. Consulta [Desarrollo](Desarrollo.md).

## Organización del código

- `src/` — vistas Vue, componentes, store, router, estilos e i18n
- `webpack/` — configuraciones de desarrollo, producción y deploy
- `scripts/` — comprobaciones de dist, de i18n y ayudas de desarrollo para Windows
- `.github/workflows/` — CI y empaquetado de releases

## CSS de producción

Las compilaciones de deploy inyectan el CSS en la página. Un BOM UTF-8 al inicio de una hoja compilada puede prefijar el primer selector tras minificar y hacer que se pierdan reglas como el padding del contenedor de un modal. La cadena de producción desactiva la emisión de charset de Sass, y `scripts/check-dist.js` revisa los bundles compilados en busca de selectores prefijados con BOM.

## Lo que este proyecto no hace

ASF-ui no sustituye a ArchiSteamFarm, no incluye el plugin ASFBotSocial y no modifica las configs de los bots al reemplazar el directorio `www/`.
