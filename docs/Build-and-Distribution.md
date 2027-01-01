# Build and distribution

End users install the published ZIP. Building from source is only needed for development or to produce a release artifact.

## Production build

```powershell
pnpm install --frozen-lockfile
pnpm run deploy
node scripts/check-dist.js
```

`pnpm run deploy` writes the static UI to `dist/`. The release workflow then:

1. Confirms `dist/index.html` exists
2. Packs the contents of `dist/` as `ASF-ui.zip`
3. Rejects source maps, secrets, and other forbidden files
4. Re-extracts the ZIP and runs `scripts/check-dist.js` again
5. Writes `ASF-ui.zip.sha256`
6. Uploads both assets to the GitHub release

CI also builds the frontend and validates the distribution. See `.github/workflows/ci.yml` and `.github/workflows/release.yml`.

## What the ZIP contains

The archive root is the `www` tree: `index.html`, scripts, images, and other static files. Extract those contents into a clean ASF `www/` directory. Do not nest an extra folder.

## Integrity

`scripts/check-dist.js` fails if the distribution contains source maps, private files, local paths, or BOM-prefixed CSS selectors. Production CSS is injected into the page, so a UTF-8 BOM at the start of a stylesheet can break the first selector after minification. Webpack Sass compilation therefore disables charset emission, and `check-dist.js` rejects BOM-prefixed selectors in the built bundles.
