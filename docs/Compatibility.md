# Compatibility

## ArchiSteamFarm

ASF-ui is a custom web interface for official [ArchiSteamFarm](https://github.com/JustArchiNET/ArchiSteamFarm). It replaces the `www/` directory served by ASF IPC. It is not a fork of the ASF core.

Requirements for end users:

- A working ArchiSteamFarm installation with IPC enabled
- Permission to replace the `www/` folder next to `ArchiSteamFarm.exe` or the ASF binary
- A current browser

The default UI address is `http://localhost:1242`. Use the host and port from your ASF IPC settings if you changed them.

ASF-ui talks to official ASF IPC. It does not parse ASF logs, write to stdin, or modify ASF itself.

## ASFBotSocial

Bot Social screens need the companion plugin **[ASFBotSocial](https://github.com/Jeremias0618/ASF-Plugin)**:

- Friends
- Community
- Games
- Wishlist
- Inventory transfer
- Idle games
- Own reviews

The stock ASF `www/` UI does not include those screens. Without the plugin, ASF-ui shows an install notice. An older plugin DLL can ask you to update it.

The Steam sign-in wizard uses only official ASF IPC (`Bot`, `Bot/Input`, `Bot/Start`, `Bot/Stop`) and does **not** need ASFBotSocial.

Install the plugin build that matches your ArchiSteamFarm version, then restart ASF.

## Upstream UI

This project is a fork of [JustArchiNET/ASF-ui](https://github.com/JustArchiNET/ASF-ui). It is not the official UI and is not affiliated with JustArchiNET as a release channel.
