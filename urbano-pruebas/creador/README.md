# Creador de pantallas de inicio

[alsase10x.github.io/neoars/urbano-pruebas/creador/](https://alsase10x.github.io/neoars/urbano-pruebas/creador/)

Una herramienta para diseñar la pantalla de inicio de cualquier estatua, por capas: color, textura, ondas, nombre, estatua y botones. Dos modelos con los mismos datos, Póster y Llamada. La charla que enseña es una muestra, sin voz ni IA; la letra se elige por separado para la conversación (`letra`) y para las sugerencias (`letra2`), entre Instrument Serif e Instrument Sans (las sugerencias, también en `cursiva`, que es lo que sale al elegir la estatua con ondas).

La imagen que acompaña la charla también se elige (`charla`): `sello` (el círculo, por defecto), `estatua` (la estatua de la portada arriba, con las ondas detrás, que se agitan mientras habla) o `3d` (lo mismo con el modelo 3D, que se gira con el dedo). El 3D solo se ofrece si la imagen tiene modelo en `TRES`, dentro de `index.html`; se descarga al abrir la charla y, si no llega, se queda la foto. Con la estatua, el fondo se oscurece sin corte. Su tamaño depende solo del alto de la pantalla y no cambia durante la charla: el texto largo se desliza siguiendo la voz, y se puede mover hacia atrás para releer. Las preguntas sugeridas pueden ir integradas (`fila: junta`, las cortas comparten línea) o deslizantes (`desliza`, una fila que se mueve con el dedo). Un diseño descargado en HTML lo pide a la web, así que necesita conexión.

`3d/andersen.glb` es la versión aligerada (1 MB, 36.000 triángulos, texturas WebP de 1024 px) de `visor-3d/modelos/andersen.glb`: [«Hans Christian Andersen»](https://sketchfab.com/3d-models/hans-christian-andersen-74f1cba24216401b9d843111ebae3737), de Rigsters, CC BY 4.0, modificada para reducir su peso.

## Guardar

- **Guardar en GitHub** escribe `urbano-pruebas/piezas/pantalla-<nombre>.json` a través del intermediario de Cloudflare, con la contraseña del panel (la misma de los otros paneles, en `am.panel.clave`). La página no lleva ninguna clave. Van en `piezas/` porque el intermediario ya puede escribir ahí; no están en `pruebas.json`, así que la app no los ve.
- El repositorio es público: también la imagen que se suba. No subir fotos sin derechos.
- El desplegable lee los diseños de la API de GitHub, sin esperar a que se actualice la web.
- **Descargar el diseño** da el mismo `.json`, y se vuelve a abrir desde el mismo cuadro.

## Enlaces

- `?ver=<nombre>`: el diseño a pantalla completa, para el móvil.
- `?diseno=<nombre>`: abre el diseño para editarlo.

## Del diseño a la app

Un diseño es solo el aspecto. Para que hable de verdad hay que pasarlo a mano a una pieza de `v2/piezas.json` (campo `poster`, ver `v2/LEEME.md`) y unirlo a la unidad de IA de la estatua. `v2` no tiene todavía todas las opciones del creador.

Un archivo solo entra con los valores que el creador conoce: lo filtra `limpia()` en `index.html`. Al añadir una opción nueva, añadirla también ahí.

## Imágenes de `img/`

- `andersen.webp`, `andersen-natural.webp`: hechas con IA a partir de la estatua de Copenhague.
- `maman.webp`: hecha con IA; escultura de Louise Bourgeois, «Maman» (1999).
- `gayarre.webp`: foto de Alberto, recortada.
- `manneken.webp`: Myrabella, 2011, [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Bruxelles_Manneken_Pis.jpg), CC BY-SA 3.0; reducida.

Cajal y Sarasate, que estaban en la primera versión, se quedaron fuera: sus fotos son del Ayuntamiento de Pamplona.

Al subir una foto propia, los textos que venían del ejemplo se cambian por unos neutros (`NEUTRO`) y los escritos a mano se quedan. Una pregunta ya hecha no se vuelve a ofrecer en la misma charla.

«Subir 3D», en Charla, abre un GLB propio para probarlo con el diseño (hasta 150 MB, sin Draco ni KTX2). Se queda en el navegador: no se guarda, ni sale en la página descargada, que lleva la foto. Si el diseño no tiene foto, la portada se hace con una vista del 3D. Para publicar un modelo hay que revisar su licencia, aligerarlo, ponerlo en `3d/` y añadir su línea en `TRES`.
