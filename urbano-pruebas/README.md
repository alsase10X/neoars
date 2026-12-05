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
| `publicadas/` | La copia publicada de cada unidad: la que abre la app. |
| `grupos/`, `grupos.json` | Los grupos del panel libre (rutas o conjuntos de piezas con un tema), y su lista con sus piezas. |
| `clientes/`, `clientes.json` | Los clientes: nombre, logo (en `img/clientes/`) y presentación, y su lista. |

## El panel libre

[alsase10x.github.io/neoars/urbano-pruebas/libre/](https://alsase10x.github.io/neoars/urbano-pruebas/libre/). Sirve para encontrar prompts que funcionen antes de hacer plantillas. No toca el motor ni el otro panel.

- **Identidad y contexto**, dos cajas de texto libre. Viajan juntas, la identidad primero, como instrucciones de sistema: nada más, ni envoltorios ni reglas escondidas. «Insertar guía» escribe los apartados posibles para rellenarlos o borrarlos; con la caja vacía se ven en gris. Ninguno es obligatorio. Cada caja tiene un selector de guía: la nuestra (Hello Heritage) y las de otros sistemas de creación de personajes (Inworld Runtime, Character.AI, ElevenLabs y Ask Mona de Versalles en la identidad; Inworld Runtime, el Lorebook de Character.AI y Ask Mona de Versalles en el contexto), para comparar la misma pieza ordenada de otra manera. Son sus apartados, no su sistema: todo viaja como texto. La identidad tiene además la **guía neutra**: no habla la pieza, sino una guía de la institución sin nombre ni historia propia, que habla de la pieza en tercera persona, separa lo documentado de las interpretaciones y responde en hasta unas 110 palabras. Está deducida de cómo responde la guía de Ask Mona en el Museu das Favelas (no es su texto) y escrita en positivo; sirve para piezas o clientes que prefieren que nadie hable en nombre de la obra, y como referencia para comparar con una unidad con identidad.
- **Imagen del avatar**: se reduce a 800 px y se guarda en `img/unidades/`.
- **Modelo y parámetros**: diez modelos de Anthropic, OpenAI, Google y xAI, todos por Perplexity con la misma clave; razonamiento; longitud máxima; temperatura solo en los modelos que la aceptan.
- **Probar**: el visitante escribe (para que empiece la pieza, una acotación como «(Alguien se para delante)»). Bajo cada respuesta, el modelo que respondió, el tiempo, los tokens y el coste aproximado. «Ver lo que se ha enviado» enseña exactamente lo que ha recibido el modelo. «Otra respuesta» repite la última con lo mismo.
- **Voz de la unidad**: opcional, en la ficha, y se guarda con la unidad. Quién pone la voz (Gemini, Mistral, ElevenLabs o la del móvil), la voz (con «Cargar voces» para Mistral y ElevenLabs), el estilo en Gemini (cómo suena, en palabras) y el modelo de voz en ElevenLabs (Eleven v4 por defecto). Encendida, cada respuesta lleva «Escuchar»; la misma respuesta con la misma voz no se vuelve a pagar. La voz nunca lee las marcas de imágenes, audios ni preguntas. Con ElevenLabs v4, v4 Turbo o v3, «La pieza puede dirigir su voz» añade a las instrucciones (tras los medios) un texto editable que le permite escribir acotaciones en inglés entre corchetes, como [whispers]: en «Probar» se ven atenuadas y solo las oye ElevenLabs; con cualquier otra voz se quitan antes de leer. ElevenLabs necesita la clave `ELEVENLABS_API_KEY` en Cloudflare.
- **Inicio**: al entrar, cuatro pestañas, cada una con su número. **Unidades**, con un buscador (todas las palabras, en cualquier orden y sin importar las tildes) y un filtro por cliente (o «Sin cliente»); cada una con su avatar, su modelo y su estado («Publicada el…», «Hay cambios sin publicar», «Sin publicar» y si hay un borrador sin guardar en ese navegador), con «Abrir», «Duplicar», «Borrar» y «Ver en la app». **Grupos**, con su tema y cuántas piezas tienen. **Clientes**, con su logo y cuántas unidades tienen. **App**, el aspecto general (ver abajo). Cada pestaña y cada cosa tiene su dirección (`#unidades`, `#grupos`, `#clientes`, `#app`; `#u=<unidad>`, `#g=<grupo>`, `#c=<cliente>`; algo nuevo, `#nueva`, `#nuevo-grupo`, `#nuevo-cliente`), así que el «atrás» del navegador funciona y se puede guardar un enlace directo. En cada editor, la flecha vuelve a su pestaña (y avisa si hay cambios sin guardar).
- **Pestaña App**: el aspecto de la app para todos los visitantes, guardado en `app.json`. Plantilla (Material 3 Expressive de fábrica; ADN y Cristal tintado), la pieza (dónde va el avatar, su tamaño y, solo con ADN, botones y cristal), la entrada a cada pieza (botón «Empezar» o llamada entrante, ver abajo), cómo se enseñan las piezas de los grupos (lista, carrusel, mapa y carrusel, mapa y tarjetas) y el mapa (estilo de OpenFreeMap o automático, marcadores con avatar o punto, juntar las cercanas). Al lado, la vista previa: la app de verdad, con el grupo o la unidad que se elija (versiones de trabajo), que cambia al momento con lo que se edita, antes de guardar. Guardado, los visitantes lo ven en menos de un minuto.
- **Dónde está y de quién**: en el editor de la unidad, su cliente (de la lista de clientes) y su punto: tocando el mapa, pegando las coordenadas como las copia Google Maps («42.8157, -1.6436») o con «Usar mi ubicación» si se está delante; y su dirección, que es lo que lee el visitante. Se guarda con la unidad (`ubicacion: {lat, lng, dir}`, `cliente`); la lista de unidades apunta si tiene punto y de quién es. Hace falta publicar para que la app lo vea.
- **Grupos**: rutas o conjuntos de piezas con un tema, elegidos a mano: todas las de una ciudad, las de la Ciudadela, las esculturas de mujeres… Cada grupo tiene nombre, **cliente** (o ninguno: el aspecto general de Hello Heritage), tema (el texto que lee el visitante encima de la lista y del mapa), cómo se ve (lista y mapa, solo lista o solo mapa; un grupo nuevo empieza como diga su cliente) y sus piezas, marcadas de entre las de su cliente; una pieza puede estar en varios grupos. Un grupo de antes, sin cliente, toma el de sus piezas. Al marcar, avisa de las piezas sin publicar (no salen en la app) y sin punto (no salen en el mapa), y dice qué marca lleva el grupo: la de su cliente. Guardar un grupo lo pone en la app al momento (las piezas tienen que estar publicadas). «Ver en la app» y «Vista previa» (con las piezas sin publicar). **Los grupos son solo de la app: el modelo no los ve**, y una pieza habla igual sola que en cualquier grupo. Si un tema necesita otra pieza, se duplica la unidad y se cambia su prompt.
- **Clientes**: quien encarga las piezas. Su ficha tiene tres partes, con una vista previa de la app al lado que enseña la ficha tal como está, antes de guardar:
  - **Identidad**: nombre, logo y logo para fondo oscuro (SVG, PNG, JPG o WebP, de menos de 1 MB; un SVG con código no se acepta), tema claro u oscuro, color de acento y de fondo (o los de la plantilla), tipografía de títulos y de texto (una lista corta de Google Fonts, en `comun/marca.js`) y presentación. En el tema oscuro sale el logo para fondo oscuro, si lo hay.
  - **Lo suyo**: el nombre y el icono de la app instalada (el icono se recorta a 512 × 512 en PNG), la dirección propia (se usará cuando la app tenga su alojamiento) y su «Sobre esta experiencia», que la app enseña el primero como «Quién la ofrece».
  - **Cómo se ve**: cómo empiezan sus grupos nuevos (lista y mapa, solo lista, solo mapa) y cómo se enseñan sus piezas (como en la pestaña App o lista, carrusel, mapa y carrusel, mapa y tarjetas).
  El cliente cambia la identidad, no la estructura. Borrar un cliente no toca sus unidades.
- **Guardar la unidad**: con la contraseña del panel. Lo que no se ha guardado se queda en este navegador. Guardar es para trabajar y probar: no cambia lo que oye el visitante.
- **Publicar**: guarda y deja una copia fija en `publicadas/<unidad>.json`, que es la que abre la app. Bajo los botones, el estado («Publicada el…», «Hay cambios sin publicar» o «Sin publicar») y dos enlaces: «Ver publicada» y «Vista previa» (la versión de trabajo, con el aspecto de la app). Borrar una unidad la retira también de la app.
- **Empezar como en la app**: en «Probar», envía lo mismo que la app al empezar: «(Alguien se para delante.)» o, si la pestaña App tiene guardada la entrada como llamada, el mensaje de «Contestar».
- **La entrada como llamada** (pestaña App › La entrada a cada pieza): la idea de Talking Statues, pero con conversación de verdad. Al abrir una pieza desde su QR, en vez del botón «Empezar» la pieza aparece llamando, con su avatar, su nombre y «te está llamando…». «Contestar» empieza la conversación y la app envía «(Alguien se ha parado delante y ha escaneado tu QR. Le has llamado al móvil y acaba de contestar.)», así que la pieza sabe que le han contestado; «Ahora no» deja el botón de siempre, y «Empezar» envía entonces el mensaje de siempre. La unidad no cambia: solo cómo empieza. Una vez por visita; desde un grupo se entra siempre con el botón. El móvil no puede sonar ni vibrar antes del primer toque, así que la llamada se ve pero no se oye. En el enlace, `&entrada=llamada` o `&entrada=empezar` manda sobre lo guardado (para probarla sin guardar).
- **Duplicar y borrar**: «Duplicar» guarda al momento una copia con otro nombre (comparte las imágenes y audios); «Borrar» quita el archivo de la unidad, su línea de la lista y su sitio en los grupos que la tenían, y deja sus imágenes y audios en el repositorio.
- **Situación del visitante**: opcional, en la columna «Probar», y se activa en cada unidad (se guarda con ella). «Rellenar con lo de ahora» escribe la fecha, la hora, la parte del día, que está delante (QR) y el idioma del navegador; ese texto se puede cambiar para simular y se queda en este navegador. Va al final de las instrucciones como «## Ahora». En la app se rellena solo. Dentro, **«Y el tiempo que hace junto a la pieza»** (se guarda con la unidad como `ahora_tiempo`) añade una línea con la temperatura, el cielo, el viento y la luz según la salida y la puesta del sol en ese sitio, por ejemplo «Hace 9 °C y llovizna, con viento. Ya ha anochecido: el sol se puso a las 17:43.». Necesita el punto en el mapa de la pieza; sin punto no se añade. La app lo pide al abrir la pieza, mientras se ve la portada o la llamada, así que no retrasa la primera respuesta; si no llega o falla, la pieza no lo sabe y ya está. En el panel, «Rellenar con lo de ahora» lo incluye igual que en la app. Datos de Open-Meteo, licencia CC BY 4.0, gratis solo para uso no comercial: antes de vender, su plan de pago o AEMET (solo cambia el intermediario).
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
- `?grupo=pamplona`: la carátula de un grupo. Su nombre, su tema encima y sus piezas publicadas, sin números ni línea de recorrido (un grupo no tiene orden), en lista y mapa o solo en uno de los dos, según el grupo. En el mapa, cada pieza es su avatar; las que en pantalla quedan muy juntas se ven como un solo marcador con su número: tocarlo acerca el mapa y, si están en el mismo sitio, sale una tarjeta para elegir. Con la capa de su cliente: tema, colores, tipografías, logo, presentación al pie, «Sobre esta experiencia» y cómo se enseñan sus piezas. «Has conocido 2 de 5» cuenta las piezas con las que ya se ha hablado en ese móvil (las cuentan todos sus grupos). Con `&previa=1`, las versiones de trabajo.
- **El aspecto** lo fija la pestaña App del panel (`GET /app`). El visitante no ve las opciones «· pruebas» del menú ⋯ ni la barra de pruebas: salen con `?pruebas=1`, y entonces vuelve a contar lo elegido en ese móvil. Lo que va en el enlace (`?plantilla=`, `?disp=`, `?indice=`, `?entrada=`) manda siempre.
- **La flecha de una pieza** (la de arriba a la izquierda, al llegar por su QR) lleva a sus grupos: si no está en ninguno, no hay flecha; si está en uno, va directa; si está en varios, pregunta «Esta escultura forma parte de…». Solo lleva a los grupos de su cliente. Dentro de un grupo, la flecha vuelve a su carátula.

Conserva todo lo de la app (estilos, sello arriba o abajo, «Empezar», voz, menú ⋯). Lo que dice la pieza sale del mismo código que usa el panel (`comun/unidad.js`), así que recibe exactamente las mismas instrucciones; el modelo y sus ajustes los pone el intermediario a partir de la unidad. En pantalla no se ve ninguna marca: las imágenes y audios salen con la respuesta, las preguntas sugeridas van a los botones y las acotaciones de voz solo las oye ElevenLabs. Sin voz propia, habla con Gemini (Charon). Sin avatar, una imagen de reserva. Si la unidad no está publicada, lo dice. Una pieza con cliente lleva su capa, como en sus grupos. La app instalada en el móvil lleva el nombre y el icono del cliente (sin cliente, los de Hello Heritage, con `icono.png`). La barra de pruebas lista las unidades y los grupos del panel junto a las piezas.

El intermediario sirve lo que la app necesita sin contraseña: `GET /unidad?id=`, `GET /grupos?unidad=` (los grupos de una pieza), `GET /grupo?id=` (el grupo con sus piezas publicadas y su cliente), `GET /cliente?id=`, `GET /app` (el aspecto general), `GET /manifest?cliente=&inicio=` (el manifiesto de la app instalada) y `GET /tiempo?lat=&lng=` (el tiempo que hace en ese punto, de Open-Meteo, guardado 30 minutos por punto redondeado a unos 1 km; solo desde las webs permitidas).

