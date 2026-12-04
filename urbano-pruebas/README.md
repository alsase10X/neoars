# Pruebas urbanas

Banco de pruebas para encontrar el prompt maestro de las piezas urbanas: una sola pieza, sin mapa, y varias versiones de reglas para comparar en el móvil, delante de la pieza. `unidad/` no se toca.

- En la web: [alsase10x.github.io/neoars/urbano-pruebas/](https://alsase10x.github.io/neoars/urbano-pruebas/)
- Abajo a la izquierda, una barra con dos menús: **qué pieza** y **qué reglas**. Al cambiar, la página se recarga.
- También por la dirección: `?pieza=fueros&reglas=personaje`.

## Qué hay

| Carpeta o archivo | Para qué |
| --- | --- |
| `index.html` | Copia del motor de `unidad/sala`, con estos cambios: abre una sola pieza (`?pieza=`), lee las reglas de `reglas/` (`?reglas=`), no tiene visita grabada (la pieza abre hablando), muestra las sugerencias que genera el modelo y lleva la barra de pruebas. |
| `piezas/` | Las piezas de prueba, con el mismo formato que `unidad/obras/calle/`. |
| `reglas/` | Las versiones de reglas. `actual` es copia de `unidad/prompt.json`. |
| `pruebas.json` | Lo que ofrece la barra. Para añadir una pieza o unas reglas: su archivo y una línea aquí. |
| `libre/` | El panel libre: crear una unidad (escultura o estatua) y probarla sin plantillas. Ver abajo. |
| `unidades/`, `unidades.json` | Las unidades que guarda el panel libre, y su lista. |

## El panel libre

[alsase10x.github.io/neoars/urbano-pruebas/libre/](https://alsase10x.github.io/neoars/urbano-pruebas/libre/). Sirve para encontrar prompts que funcionen antes de hacer plantillas. No toca el motor ni el otro panel.

- **Identidad y contexto**, dos cajas de texto libre. Viajan juntas, la identidad primero, como instrucciones de sistema: nada más, ni envoltorios ni reglas escondidas. «Insertar guía» escribe los apartados posibles para rellenarlos o borrarlos; con la caja vacía se ven en gris. Ninguno es obligatorio. Cada caja tiene un selector de guía: la nuestra (Hello Heritage) y las de otros sistemas de creación de personajes (Inworld Runtime, Character.AI y ElevenLabs en la identidad; Inworld Runtime y el Lorebook de Character.AI en el contexto), para comparar la misma pieza ordenada de otra manera. Son sus apartados, no su sistema: todo viaja como texto.
- **Imagen del avatar**: se reduce a 800 px y se guarda en `img/unidades/`.
- **Modelo y parámetros**: diez modelos de Anthropic, OpenAI, Google y xAI, todos por Perplexity con la misma clave; razonamiento; longitud máxima; temperatura solo en los modelos que la aceptan.
- **Probar**: el visitante escribe (para que empiece la pieza, una acotación como «(Alguien se para delante)»). Bajo cada respuesta, el modelo que respondió, el tiempo, los tokens y el coste aproximado. «Ver lo que se ha enviado» enseña exactamente lo que ha recibido el modelo. «Otra respuesta» repite la última con lo mismo.
- **Voz de la unidad**: opcional, en la ficha, y se guarda con la unidad. Quién pone la voz (Gemini, Mistral, ElevenLabs o la del móvil), la voz (con «Cargar voces» para Mistral y ElevenLabs), el estilo en Gemini (cómo suena, en palabras) y el modelo de voz en ElevenLabs (Eleven v4 por defecto). Encendida, cada respuesta lleva «Escuchar»; la misma respuesta con la misma voz no se vuelve a pagar. La voz nunca lee las marcas de imágenes, audios ni preguntas. Con ElevenLabs v4, v4 Turbo o v3, «La pieza puede dirigir su voz» añade a las instrucciones (tras los medios) un texto editable que le permite escribir acotaciones en inglés entre corchetes, como [whispers]: en «Probar» se ven atenuadas y solo las oye ElevenLabs; con cualquier otra voz se quitan antes de leer. ElevenLabs necesita la clave `ELEVENLABS_API_KEY` en Cloudflare.
- **Inicio**: al entrar, la lista de unidades con su avatar, su modelo y su estado («Publicada el…», «Hay cambios sin publicar», «Sin publicar» y si hay un borrador sin guardar en ese navegador), con «Abrir», «Duplicar», «Borrar» y «Ver en la app». Cada unidad tiene su dirección (`#u=<unidad>`; una nueva, `#nueva`), así que el «atrás» del navegador funciona y se puede guardar un enlace directo. En el editor, «← Inicio» vuelve.
- **Guardar la unidad**: con la contraseña del panel. Lo que no se ha guardado se queda en este navegador. Guardar es para trabajar y probar: no cambia lo que oye el visitante.
- **Publicar**: guarda y deja una copia fija en `publicadas/<unidad>.json`, que es la que abre la app. Bajo los botones, el estado («Publicada el…», «Hay cambios sin publicar» o «Sin publicar») y dos enlaces: «Ver publicada» y «Vista previa» (la versión de trabajo, con el aspecto de la app). Borrar una unidad la retira también de la app.
- **Empezar como en la app**: en «Probar», envía lo mismo que la app al pulsar «Empezar»: «(Alguien se para delante.)».
- **Duplicar y borrar**: «Duplicar» guarda al momento una copia con otro nombre (comparte las imágenes y audios); «Borrar» quita el archivo de la unidad y su línea de la lista, y deja sus imágenes y audios en el repositorio.
- **Situación del visitante**: opcional, en la columna «Probar», y se activa en cada unidad (se guarda con ella). «Rellenar con lo de ahora» escribe la fecha, la hora, la parte del día, que está delante (QR) y el idioma del navegador; ese texto se puede cambiar para simular y se queda en este navegador. Va al final de las instrucciones como «## Ahora». En la app se rellena solo.
- **Preguntas sugeridas**: opcional, en la columna «Probar», y se guarda con la unidad. Al encenderlo aparece su texto, editable y con «Volver al texto de partida»; va el último en las instrucciones, después de «## Ahora». Las preguntas que la pieza escribe como `[pregunta: …]` se quitan del texto y salen como botones bajo la respuesta: tocar uno lo envía como si lo dijera el visitante. No vuelven al modelo en la conversación. Las puede escribir **la pieza** (con ese texto al final de sus instrucciones) u **otra llamada**: en cuanto la pieza responde, el panel pide las preguntas aparte, con su propio prompt (editable), su modelo (por defecto Claude Haiku 5.5) y lo que ve: los últimos mensajes de la conversación y, si se marca, el contexto de la unidad, nunca la identidad. Cada línea que devuelve es un botón; bajo ellos, el modelo, el tiempo y el coste de esa llamada, que también sale en «Ver lo que se ha enviado».
- **Medios disponibles**: imágenes y audios de cada unidad, con nombre, descripción y fuente; se suben al momento a `img/unidades/<unidad>/` (imágenes, reducidas a 1200 px) y a `audio/unidades/<unidad>/` (audios de hasta unos 3 MB, tal cual). Si la unidad tiene alguno, el panel añade al final de las instrucciones su lista y cómo usarlos (`[imagen: nombre]`, `[audio: nombre]`), y el chat cambia la marca por la imagen o el reproductor. La marca se queda en la conversación: así la pieza sabe qué ha enseñado o hecho sonar. Las unidades guardadas con «imagenes» pasan solas a «medios».
- **Memoria**: cuántos de los últimos mensajes se mandan en cada turno (0, toda la conversación; el intermediario corta en 40).
- **Fragmentos guardados**: trozos de prompt con nombre y descripción, para reutilizarlos en cualquier unidad («A la identidad», «Al contexto»), editarlos o borrarlos. Se guardan todos en `unidades/_fragmentos.json`.

La llamada es la misma que hará la unidad publicada: `POST` al intermediario con `{instrucciones, input, modelo, razonar, max_salida, temperatura?}`. Lo que funcione aquí funcionará igual en la calle.

Necesita el intermediario nuevo (`intermediario/worker.js`) publicado en Cloudflare. Con el antiguo, el panel avisa: la pieza contesta sin identidad ni contexto y con Haiku.

## Las versiones de reglas

Todas comparten la parte técnica que el motor necesita: los datos de la pieza, las zonas, la base documental, las imágenes, el marcado de cada frase (fuente, vista, lectura, general) y el formato de la respuesta. Cambia la voz:

- **actual**: el reglamento de la sala, con voz de guía. Se queda como referencia.
- **personaje**: la pieza quiere que sigas hablando con ella. Solo quién es, la situación y lo que quiere.
- **híbrido**: personaje más dos líneas del mediador (escucha en audio, de pie; lo que no quedó registrado, con naturalidad).
- **duro**: el objetivo oculto de Alberto tal cual: que se quede hablando, sin desvelarlo, cada respuesta acaba en pregunta y a los cinco intercambios se despide.
- **mediador**: acompaña la curiosidad del visitante, admite conocimiento general y está escrito para el oído.
- **reglamento**: reconstrucción del estilo de Ask Mona a partir de lo que contó su propio modelo (no es su texto), sin lo que solo tiene sentido en un museo.

## Los tipos de pieza

Lo que cambia entre tipos no es el prompt, sino la memoria de la pieza. En la ficha, el campo `representa` es una frase que separa la pieza de lo que representa:

- **Persona real** (Goya): «Él fue la persona; tú eres el bronce».
- **Hecho o causa** (Fueros): «Tú no viviste aquello: te pusieron aquí para recordarlo».
- **Objeto útil o recreación** (almadía): «Quienes te hicieron y te usaron son otros».

## Cómo funciona una prueba

- **Sin visita grabada.** Al pulsar «Empezar», la pieza abre la conversación con lo que genere el prompt a partir de la situación (`apertura` en cada archivo de reglas).
- **Las sugerencias las genera el prompt**, dos al final de cada respuesta (sección «Para seguir» y campo `sugerencias` del formato). En `actual` sigue saliendo una sola, la de `sigue`.
- **Las piezas solo traen lo que es de la pieza:** base documental, zonas, foto y la línea `representa`. La entrada y las preguntas son del prompt, no de la pieza.

## Al probar

- Las piezas con `"nube": true` contestan por el intermediario (Claude Haiku a través de Perplexity) y gastan del saldo de Perplexity.

## Las unidades en la app

La app (`index.html` de esta carpeta, la de las piezas) abre también las unidades del panel libre:

- `?unidad=fueros`: la versión publicada. Es la dirección que llevaría el QR.
- `?unidad=fueros&previa=1`: la versión de trabajo, para verla antes de publicar.

Conserva todo lo de la app (estilos, sello arriba o abajo, «Empezar», voz, menú ⋯). Lo que dice la pieza sale del mismo código que usa el panel (`comun/unidad.js`), así que recibe exactamente las mismas instrucciones; el modelo y sus ajustes los pone el intermediario a partir de la unidad. En pantalla no se ve ninguna marca: las imágenes y audios salen con la respuesta, las preguntas sugeridas van a los botones y las acotaciones de voz solo las oye ElevenLabs. Sin voz propia, habla con Gemini (Charon). Sin avatar, una imagen de reserva. Si la unidad no está publicada, lo dice. La barra de pruebas lista las unidades del panel junto a las piezas.

