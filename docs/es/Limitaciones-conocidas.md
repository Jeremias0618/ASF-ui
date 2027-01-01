# Limitaciones conocidas

## Instalación

- Superponer un ZIP nuevo sobre un `www/` antiguo puede dejar archivos con hash de compilaciones anteriores.
- Las actualizaciones oficiales de ASF pueden pisar un `www/` personalizado.
- Esta UI todavía no tiene un actualizador automático. Vuelve a instalar desde GitHub Releases cuando se publique una versión nueva.

## ASFBotSocial

Las pantallas de Bot Social necesitan un plugin compatible. Una DLL ausente o antigua desactiva esas pantallas o vuelve a las páginas de Steam.

## Inicio de sesión en Steam

La matriz completa está en [Asistente de inicio de sesión en Steam](Inicio-de-sesion-Steam.md). En resumen:

- El inicio con QR necesita un ASF no headless.
- Una pregunta `Y/N` ya abierta en la consola de ASF debe responderse allí.
- El asistente no gestiona Cryptkey.
- En la ronda de pruebas registrada no se completó de principio a fin un inicio válido hasta «Conectado» con una cuenta real aprobada.

## Reseñas propias

Las reseñas escritas por la cuenta del bot necesitan las capacidades de ASFBotSocial `reviews.own.read`, `reviews.own.edit` y `reviews.own.publish`. La UI no permite eliminar una reseña; usa *Gestionar en Steam*.

Una ronda de pruebas registrada contra ASF 6.3.10.3 cubrió el listado, la búsqueda, la paginación, el editor, un guardado fallido y una edición real de texto que después se restauró. **No** cubrió publicar una reseña nueva en Steam, cambiar la recomendación de una reseña existente ni las pantallas de respaldo con una DLL sin las capacidades de escritura.

## CSS de producción

Si un paquete publicado pierde el padding esperado u otros estilos de la primera regla, la distribución puede contener un selector prefijado con BOM. Las compilaciones actuales rechazan esa condición en `scripts/check-dist.js`. Vuelve a instalar desde un release que pase esa comprobación.
