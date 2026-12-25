# Visor 3D

Prototipo de estatua que habla con su modelo 3D: la escultura gira sobre un orbe animado, el texto aparece palabra a palabra y se pregunta manteniendo pulsado el botón (reconocimiento de voz del navegador) o escribiendo.

Si el modelo tiene `unidad` en `modelos.json`, habla esa unidad de urbano-pruebas: mismo Worker, mismas instrucciones (`comun/unidad.js`), su modelo, su voz, su guía de preguntas sugeridas, sus cuentos y el historial D1. La entrada la escribe la IA a partir del primer mensaje de la app. En Ajustes, «Quién piensa» (las variantes de la unidad) y «Quién guía» (sus guías). Sin unidad, lee un guion de prueba con la voz del móvil.

- En la web: [alsase10x.github.io/neoars/urbano-pruebas/visor-3d/](https://alsase10x.github.io/neoars/urbano-pruebas/visor-3d/)
- Un modelo concreto al abrir: `?modelo=<id>`.

## Añadir un modelo

1. Subir el archivo (GLB, OBJ o STL; mejor GLB, y por debajo de unos 20 MB para que cargue rápido en el móvil) a `modelos/`.
2. Añadir una línea a `modelos/modelos.json`: `{"id": "pensador", "nombre": "El pensador", "archivo": "pensador.glb", "unidad": "pensador"}`. `archivo` es relativo a `modelos/`; `unidad` (opcional) es la unidad publicada que le da voz. `?unidad=<id>` la cambia al abrir y empieza en Conversación. Por ejemplo, para comparar dos prompts de Andersen con la misma ficha (`biblioteca/andersen/ficha-breve.md`), modelo y voz, y sin preguntas sugeridas: `?modelo=andersen&unidad=andersen-objetivo` (situación y objetivo) y `?modelo=andersen&unidad=andersen-askmona` (ficha cerrada, estructura al estilo de Ask Mona, con texto nuestro).

El primero de la lista se carga al abrir. «Otro modelo desde el móvil» sigue sirviendo para probar uno sin subirlo.

## Ajustes

Texto en pantalla, color de la luz (el primero es el tono de la estatua, calculado del modelo), orbe y su color (dos tonos, como la luz o complementario), estilo (Revista con EB Garamond; Neutro con Instrument Serif e Inter, mismos colores), tema (automático: fondo oscuro si la estatua es clara) y movimiento. La escultura se ve siempre con su material original. Son de prueba: la versión para visitantes llevará menos.

El orbe está adaptado del componente Orb de [ElevenLabs UI](https://github.com/elevenlabs/ui) (licencia MIT).
