# Creador de rutas

[alsase10x.github.io/neoars/urbano-pruebas/rutas/](https://alsase10x.github.io/neoars/urbano-pruebas/rutas/)

Une varias estatuas en una ruta: mapa real con nuestro estilo, una tarjeta deslizante por personaje, su charla y una despedida que manda a la siguiente. Empieza con el ejemplo «Viena que suena» (`viena.json`). Las charlas son una muestra, sin voz ni IA.

- `ruta.js` y `ruta.css`: lo que ve el visitante (mapa, charla, despedida). Lo usan el creador y la muestra de Viena.
- `index.html`: el creador. Pestañas Ruta, Paradas, Color, Mapa, Tarjetas y Recorrido.
- `letra/`: Instrument Serif Italic convertida para el mapa (licencia OFL).
- `img/`: los cinco músicos de Viena, imágenes hechas con IA y recortadas. No se han comparado con los monumentos reales.

## El diseño de cada estatua

Cada parada puede tomar nombre, color, textura e imagen de un diseño guardado en el creador de pantallas (`piezas/pantalla-<nombre>.json`), o escribirse aquí. En Color, toda la ruta puede ir con un solo color y una sola textura.

## Guardar y enlaces

- **Guardar** escribe `piezas/ruta-<nombre>.json` con el intermediario de Cloudflare y la contraseña del panel, igual que el creador de pantallas. El repositorio es público: no subir fotos sin derechos.
- `?ver=<nombre>`: la ruta a pantalla completa, para el móvil (`?ver=viena`, el ejemplo).
- `?ruta=<nombre>`: abre la ruta para editarla.

Un archivo solo entra con los valores conocidos: lo filtra `limpia()` en `ruta.js`. Al añadir una opción, añadirla también ahí.

## Mapa, camino y búsqueda

- Dibujo: MapLibre GL con teselas de [OpenFreeMap](https://openfreemap.org/), datos de OpenStreetMap. Sin clave. La atribución del pie es obligatoria.
- Camino, metros y minutos: OSRM de FOSSGIS (`routing.openstreetmap.de`, perfil a pie), máximo una petición por segundo. Solo lo llama el creador al cambiar las paradas; el resultado se guarda en `pasos`, así que el visitante no lo llama.
- Búsqueda: Nominatim, solo al pulsar Buscar. Va mejor con «personaje, ciudad» que con «estatua de…».

Son servicios gratuitos sin garantía: para una ruta real con público habría que contratar uno o alojarlo.

## Lo que no hace

No usa la posición del visitante (geofencing): la distancia es de una parada a la siguiente.
