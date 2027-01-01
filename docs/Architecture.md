# Architecture

ASF-ui is a Vue 2 single-page application. Webpack builds it into static files that ArchiSteamFarm serves from `www/` through IPC.

## Runtime

- The browser loads `www/index.html` from the ASF IPC address.
- The UI calls official ASF IPC endpoints for bots, configuration, commands, logs, and plugins.
- Bot Social screens call additional IPC routes provided by ASFBotSocial when that plugin is loaded.
- Development uses webpack-dev-server and proxies `/Api` and `/swagger` to ASF. See [Development](Development.md).

## Source layout

- `src/` — Vue views, components, store, router, styles, and i18n
- `webpack/` — development, production, and deploy configs
- `scripts/` — dist checks, i18n checks, and Windows development helpers
- `.github/workflows/` — CI and release packaging

## Production CSS

Deploy builds inject CSS into the page. A leading UTF-8 BOM in a compiled stylesheet can prefix the first selector after minification and drop rules such as modal container padding. The production toolchain disables Sass charset emission and `scripts/check-dist.js` checks the built bundles for BOM-prefixed selectors.

## What this project does not do

ASF-ui does not replace ArchiSteamFarm, does not ship the ASFBotSocial plugin, and does not modify bot configs when the `www/` directory is replaced.
