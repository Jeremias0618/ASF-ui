# Compatibilidad

## ArchiSteamFarm

ASF-ui es una interfaz web personalizada para [ArchiSteamFarm](https://github.com/JustArchiNET/ArchiSteamFarm) oficial. Sustituye el directorio `www/` que sirve el IPC de ASF. No es un fork del núcleo de ASF.

Requisitos para usuarios finales:

- Una instalación funcional de ArchiSteamFarm con IPC habilitado
- Permiso para reemplazar la carpeta `www/` junto a `ArchiSteamFarm.exe` o al binario de ASF
- Un navegador actual

La dirección predeterminada de la UI es `http://localhost:1242`. Usa el host y el puerto de tu configuración IPC de ASF si los cambiaste.

ASF-ui habla con el IPC oficial de ASF. No lee logs de ASF, no escribe en stdin ni modifica ASF.

## ASFBotSocial

Las pantallas de Bot Social necesitan el plugin **[ASFBotSocial](https://github.com/Jeremias0618/ASF-Plugin)**:

- Amigos
- Comunidad
- Juegos
- Lista de deseos
- Transferencia de inventario
- Juegos en inactividad
- Reseñas propias

La UI de stock de ASF (`www/`) no incluye esas pantallas. Sin el plugin, ASF-ui muestra un aviso de instalación. Una DLL antigua del plugin puede pedirte que lo actualices.

El asistente de inicio de sesión en Steam usa solo el IPC oficial de ASF (`Bot`, `Bot/Input`, `Bot/Start`, `Bot/Stop`) y **no** necesita ASFBotSocial.

Instala la compilación del plugin que coincida con tu versión de ArchiSteamFarm y reinicia ASF.

## UI upstream

Este proyecto es un fork de [JustArchiNET/ASF-ui](https://github.com/JustArchiNET/ASF-ui). No es la UI oficial y no es un canal de publicación de JustArchiNET.
