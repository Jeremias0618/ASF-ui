# Development

## Local development (Windows)

The scripts in `scripts/` are **Windows-only** (Windows PowerShell 5.1 or PowerShell 7 on Windows). They run an isolated, official ArchiSteamFarm (version `ASFTargetVersion` from the sibling `ASF-Plugin` repository) with ASFBotSocial in the background, and the webpack dev server with hot reload on top of it.

Requirements: Node.js 22.13+, pnpm (`corepack enable`), .NET SDK (to build the plugin). Linux and macOS can still use `pnpm run dev` against a separately started ASF instance. Use `pnpm run lint` to verify ESLint and `pnpm run lint:fix` only when an intentional automatic fix is wanted.

```powershell
.\scripts\Start-Dev.ps1          # backend + frontend (idempotent)
.\scripts\Get-DevStatus.ps1      # processes, ports, ASF/plugin versions, proxy check
.\scripts\Restart-Backend.ps1    # restart only ASF (UI keeps running)
.\scripts\Build-Plugin.ps1       # build ASFBotSocial, install it and restart ASF
.\scripts\Stop-Dev.ps1           # stop only the processes managed by these scripts
```

| | |
|---|---|
| UI (HMR) | `http://127.0.0.1:5173` |
| ASF IPC | `http://127.0.0.1:1242` (localhost only) |
| Install | `..\ASF-Dev` (outside the repositories) |
| IPC password | `..\ASF-Dev\.dev\ipc-password.txt` (generated) |
| Logs | `..\ASF-Dev\log.txt`, `..\ASF-Dev\.dev\logs\` |

- The frontend starts only after `/Api/ASF` answers and ASFBotSocial is loaded. Ports used by other processes are reported, never stopped. Occupied ports are detected independently of optional reserved-port lists.
- The managed directory is isolated from the repositories and from unmarked real ASF installs. It is identified by `.asf-ui-dev`. Stop operations only target processes owned by the current user whose executable or command line belongs to this environment. A graceful ASF exit is attempted before a forced stop.
- The generated IPC password is stored outside the repository, the file ACL is restricted to the current user, and the secret is not printed by the scripts.
- No bots or Steam sessions are copied: create a bot from the UI. Use `Start-Dev.ps1 -Visible` (or `Restart-Backend.ps1 -Visible`) when ASF needs console input.
- Updates are disabled in this instance. After changing `ASFTargetVersion`, run `Start-Dev.ps1 -ReinstallBackend` (keeps `config/` and `plugins/`). A failed reinstall restores the previous managed binaries.
- Overrides: `ASF_DEV_DIR`, `ASF_PLUGIN_REPO`, `ASF_DEV_IPC_PORT`, `ASF_DEV_UI_PORT`, `ASF_DEV_RESERVED_PORTS` (optional comma-separated ports). Plain `pnpm run dev` honours `ASF_IPC_URL` as proxy target (default `http://localhost:1242`).

## Useful commands

```powershell
pnpm install --frozen-lockfile
pnpm run lint
pnpm run build
pnpm run deploy
node scripts/check-dist.js
```

`pnpm run deploy` is the production UI build used for releases. See [Build and distribution](Build-and-Distribution.md).

`pnpm-workspace.yaml` lists `html-minifier@5.8.6` in `minimumReleaseAgeExclude` because that patched minifier was published inside pnpm's default one-day `minimumReleaseAge` window. The exception is limited to that exact version so the security fix can be installed without waiting, while every other package still has to meet the age requirement.
