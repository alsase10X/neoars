# La pestaña «App» y el aspecto general

*4 de diciembre de 2026. Aprobado por Alberto en la conversación («sí, creo todo bien»).*

## Para qué

Que el aspecto de la app lo fije el panel, no cada móvil. Hasta ahora la plantilla, la disposición, el índice o los botones se elegían en el menú ⋯ de la app («· pruebas») y se recordaban en cada dispositivo. El visitante no debe ver esas opciones.

## Lo decidido

- **Capa general** (pestaña App): plantilla, la pieza (disposición, **tamaño del avatar**, botones y cristal), el índice de los grupos y el mapa (estilo, marcadores, agrupar). Con una vista previa de móvil que cambia según se edita, antes de guardar.
- **Material 3 Expressive es la plantilla general.** ADN y Cristal siguen como opciones; Alberto quiere retocarlas más adelante.
- **Capa por cliente** (en su editor, siguiente paso): tema claro u oscuro, colores, tipografías y logo para fondo oscuro. El cliente cambia la identidad, no la estructura.
- **El menú ⋯ del visitante** se queda con lo suyo (voz, texto, ficha, volver a empezar). Las opciones «· pruebas» y la barra «Pruebas» solo salen con `?pruebas=1`.
- **Prioridad:** lo que va en el enlace (`?plantilla=`, `?disp=`, `?indice=`) > con `?pruebas=1`, lo elegido en ese móvil > `app.json` > lo de fábrica.
- **Conversación con subtítulos** (como Ask Mona): se revisa aparte antes de ofrecerla.
- **Extras aceptados**, en pasos siguientes: tamaño de letra para el visitante, «Sobre esta experiencia» editable, nombre e icono de la app instalada y el QR de cada unidad en el panel.

## Cómo

- `urbano-pruebas/app.json`: `{plantilla, disposicion, avatar, botones, cristal, indice, mapa:{estilo, marcadores, agrupar}}`. Lo guarda el panel y lo sirve el intermediario (`GET /app`), como las unidades, para no depender de GitHub Pages.
- La app aplica al arrancar la última copia guardada en el móvil (sin parpadeo) y luego la del intermediario.
- La vista previa del panel es la app de verdad en un marco; el panel le manda los ajustes sin guardar con `postMessage` y la app los aplica al momento.
- Mapa: estilos de OpenFreeMap (Positron, Bright, Liberty, Dark, Fiord) o «automático» (Positron, invertido en el tema oscuro, como hasta ahora). Marcadores con avatar o con punto; agrupar, sí o no.

## Decisiones mías

- Botones y cristal solo cambian algo con la plantilla ADN (así funciona hoy la app): en el panel se desactivan con las otras.
- Tamaño del avatar: pequeño, normal o grande; vale para la portada de la pieza y para el sello mientras habla.
