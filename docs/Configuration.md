# Configuration

ASF-ui uses the same ArchiSteamFarm configuration files as the official UI. Bot configs, authenticators, and plugins stay in the ASF directory. Replacing `www/` does not rewrite those files.

## IPC

The UI is served by ASF IPC. Keep IPC enabled and open the configured address in a browser. The usual local address is `http://localhost:1242`.

If IPC requires a password, enter it in the UI login screen. Do not put the password in the README, wiki, or issue reports.

## UI settings

Theme, default view, and notifications are stored by the web UI. Global ASF options, bots, plugins, commands, and logs remain available from the corresponding ASF-ui pages.

## Custom www

This project is a custom `www/` bundle. After an official ASF update, ASF may restore its own UI. Reinstall ASF-ui afterwards if you want to keep this interface.

## Plugin

Bot Social features need ASFBotSocial in `plugins/ASFBotSocial/`. See [Compatibility](Compatibility.md).
