# SHA-256 verification

Each GitHub release publishes two assets:

- `ASF-ui.zip`
- `ASF-ui.zip.sha256`

Download both files from the **same** release. The checksum file contains a SHA-256 digest and the archive name.

## Windows (PowerShell)

```powershell
$expected = ((Get-Content "ASF-ui.zip.sha256" -Raw).Trim() -split "\s+")[0].ToLowerInvariant()
$actual = (Get-FileHash "ASF-ui.zip" -Algorithm SHA256).Hash.ToLowerInvariant()
if ($actual -ne $expected) { throw "ASF-ui.zip checksum mismatch" }
```

## Linux

```bash
sha256sum -c ASF-ui.zip.sha256
```

## macOS

```bash
shasum -a 256 -c ASF-ui.zip.sha256
```

If verification fails, delete the downloaded files and download them again. Do not extract or install an archive that failed the checksum.

The [advanced CLI](Installation.md) performs this check automatically. The short README commands check that the download succeeded and that `index.html` is present; use this page when you also want digest verification.
