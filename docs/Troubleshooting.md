# Troubleshooting

## The UI does not open

- Confirm ArchiSteamFarm is running.
- Open `http://localhost:1242`, or the IPC URL and port from your ASF configuration.
- Hard-reload the browser once after replacing `www/`.

## The previous UI is still shown

The browser may be caching old hashed scripts. Hard-reload, or stop ASF and confirm that `www/index.html` belongs to the new bundle.

If leftover files from an older build remain, the install overlaid files instead of replacing `www/`. Stop ASF, restore or rename the current `www`, and install again into a clean directory.

## ASF overwrote the custom UI

Official ASF updates can replace `www/`. Install ASF-ui again after the update, or disable UI auto-update if you keep a custom interface.

## Bot Social screens ask for a plugin

Friends, community, games, wishlist, inventory transfer, idle, and reviews need **ASFBotSocial**. Install the plugin that matches your ASF version, then restart ASF. See [Compatibility](Compatibility.md).

## Download or extraction failed

- Use `curl.exe` on Windows PowerShell, not the `curl` alias.
- Confirm the release URL exists and the machine can reach GitHub.
- Extract first to a temporary directory and check for `index.html` before replacing `www/`.
- If replacement already started, restore the `www.bak*` directory as described in [Installation](Installation.md).

## Checksum mismatch

Download `ASF-ui.zip` and `ASF-ui.zip.sha256` again from the same release. Do not install the archive. See [SHA-256 verification](SHA-256-Verification.md).

## Steam sign-in questions

QR login, Steam Guard, and console prompts are covered in [Steam sign-in wizard](Steam-Sign-In.md) and [Known limitations](Known-Limitations.md).
