# Compilación y distribución

Los usuarios finales instalan el ZIP publicado. Compilar desde el código solo hace falta para desarrollo o para producir un artefacto de release.

## Compilación de producción

```powershell
pnpm install --frozen-lockfile
pnpm run deploy
node scripts/check-dist.js
```

`pnpm run deploy` escribe la UI estática en `dist/`. El workflow de release después:

1. Confirma que existe `dist/index.html`
2. Empaqueta el contenido de `dist/` como `ASF-ui.zip`
3. Rechaza source maps, secretos y otros archivos prohibidos
4. Vuelve a extraer el ZIP y ejecuta otra vez `scripts/check-dist.js`
5. Escribe `ASF-ui.zip.sha256`
6. Sube ambos assets al release de GitHub

CI también compila el frontend y valida la distribución. Consulta `.github/workflows/ci.yml` y `.github/workflows/release.yml`.

## Qué contiene el ZIP

La raíz del archivo es el árbol `www`: `index.html`, scripts, imágenes y otros archivos estáticos. Extrae ese contenido en un directorio `www/` limpio de ASF. No dejes una carpeta extra anidada.

## Integridad

`scripts/check-dist.js` falla si la distribución contiene source maps, archivos privados, rutas locales o selectores CSS prefijados con BOM. El CSS de producción se inyecta en la página, así que un BOM UTF-8 al inicio de una hoja de estilos puede romper el primer selector tras minificar. Por eso la compilación Sass de Webpack desactiva la emisión de charset, y `check-dist.js` rechaza selectores prefijados con BOM en los bundles compilados.
