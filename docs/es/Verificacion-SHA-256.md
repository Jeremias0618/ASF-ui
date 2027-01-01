# Verificación SHA-256

Cada release de GitHub publica dos assets:

- `ASF-ui.zip`
- `ASF-ui.zip.sha256`

Descarga ambos archivos del **mismo** release. El archivo de checksum contiene un digest SHA-256 y el nombre del archivo.

## Windows (PowerShell)

```powershell
$expected = ((Get-Content "ASF-ui.zip.sha256" -Raw).Trim() -split "\s+")[0].ToLowerInvariant()
$actual = (Get-FileHash "ASF-ui.zip" -Algorithm SHA256).Hash.ToLowerInvariant()
if ($actual -ne $expected) { throw "El checksum de ASF-ui.zip no coincide" }
```

## Linux

```bash
sha256sum -c ASF-ui.zip.sha256
```

## macOS

```bash
shasum -a 256 -c ASF-ui.zip.sha256
```

Si la verificación falla, borra los archivos descargados y vuelve a descargarlos. No extraigas ni instales un archivo que no haya pasado el checksum.

La [CLI avanzada](Instalacion.md) hace esta comprobación de forma automática. Los comandos cortos del README comprueban que la descarga terminó bien y que existe `index.html`; usa esta página cuando también quieras verificar el digest.
