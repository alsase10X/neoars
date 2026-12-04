# Grupos de esculturas y unidades del panel en la app — diseño

4 de diciembre de 2026 · segunda versión, corregida con Alberto · para aprobar

## Para qué

Hoy una unidad creada en el panel libre solo existe dentro del panel. Este trabajo:

1. **Lleva las unidades a la app.** Que una unidad se abra en el móvil desde su QR con la app que ya está hecha (la pantalla de `urbano-pruebas/`: estilos, sello arriba o abajo, «Empezar», voz, lista y mapa) y diga lo mismo que en el panel.
2. **Permite agruparlas.** Alberto monta grupos de unidades bajo un tema o propósito: toda una ciudad, una zona como la Ciudadela o un tema transversal como «Mujeres en Pamplona». Desde cualquier pieza, el visitante ve su grupo en lista o mapa y descubre que hay más, quizá cerca.

El porqué: la curaduría la pone Alberto al elegir qué piezas y bajo qué tema; el descubrimiento lo hace la app.

## Principio

**La unidad es siempre la misma.** Funciona igual sola que dentro de uno o varios grupos, y igual en el panel que en la app. **El grupo es de la app, no del modelo**: sirve para dibujar la carátula y el modelo no lo ve nunca. Si un tema tiene que aplicarse a varias piezas, se duplican las unidades y se reescribe cada prompt.

## No objetivos (por ahora)

- Que el grupo o el recorrido lleguen al modelo.
- Orden en los grupos (rutas con principio y fin).
- Comparar unidades lado a lado, guardar las pruebas.
- Versión pública de verdad: prompts en el servidor, límites de uso, placas.
- Voz propia de cada unidad (la app usa la voz por defecto de la página).
- Sugerencias hechas por otro modelo o en otra llamada (más adelante).
- Rediseñar la app o tocar `unidad/`.

## Lo que lo haría fracasar aunque funcione

- Que la pieza diga en la app algo distinto de lo que dice en el panel.
- Que el QR dependa del grupo: crear un grupo nuevo no debe obligar a cambiar placas.
- Perder los estilos y opciones de la app actual, o romper las pruebas antiguas (`?pieza=`).

## Lo que ha decidido Alberto

- Los grupos los elige él: selecciona unidades de entre todas y escribe el tema o propósito. Una unidad puede estar en varios grupos.
- El QR es solo la pieza; la app hace lo demás. Con un grupo, la flecha va a él; con varios, primero «Esta escultura forma parte de…».
- La carátula del grupo es la de la app: lista y mapa.
- El recorrido se recuerda solo en la app: el móvil guarda qué piezas ha conocido el visitante y la carátula enseña «Has conocido 2 de 5». La pieza no lo sabe.
- Sin orden en los grupos.
- La app es la pantalla del banco de pruebas (`urbano-pruebas/`), que ya está definida.
- Las preguntas sugeridas son de cada unidad: se activan o no desde el panel. Activadas, las escribe la pieza en su misma respuesta.

## Caminos considerados

1. **Que la app urbana (`unidad/sala`) lea las unidades.** `unidad/` no se toca. Descartado.
2. **Que la app del banco de pruebas (`urbano-pruebas/index.html`) aprenda a abrir unidades y grupos del panel.** Ya tiene todo lo que ve el visitante; solo hay que conectarla. **Elegido.**
3. **Una página nueva.** Obligaría a rehacer lo que la app ya tiene. Descartado.

## El diseño

### Lo que se guarda

**Unidad** (`urbano-pruebas/unidades/<id>.json`), campos nuevos:

- `ubicacion`: `{lat, lng, dir}`, opcional. Sin ella, la pieza sale en la lista del grupo pero no en el mapa.
- `sugerencias`: sí o no, y `sugerencias_texto`: el texto que pide las preguntas, editable en el panel (hecho: paso 1).
- `ahora`: sí o no (la situación del visitante; hoy este interruptor se guarda en el navegador).

**Grupo** (`urbano-pruebas/grupos/<id>.json`, y la lista en `urbano-pruebas/grupos.json`):

```json
{
  "id": "mujeres-pamplona",
  "nombre": "Mujeres en Pamplona",
  "tema": "El tema o propósito; la app lo enseña bajo el nombre",
  "unidades": ["fueros", "..."]
}
```

Es lo mismo que hoy es una sala de la app (`unidad/salas/pamplona.json`: nombre, descripción, lista de piezas), pero hecho con unidades del panel y desde el panel. `grupos.json` guarda `{id, nombre, unidades}` de cada grupo, para saber en qué grupos está una unidad sin abrirlos todos; el panel escribe los dos, como hace con `unidades.json`.

**Recorrido**, solo en el móvil del visitante (localStorage `am.recorrido`): las unidades conocidas. Una unidad cuenta como conocida cuando ha respondido al menos una vez.

### Lo que recibe el modelo

Solo la unidad, en este orden, igual en el panel y en la app:

```
identidad
contexto
## Lo que puedo enseñar o hacer sonar        (si tiene medios; ya existe)
## Ahora                                     (si la unidad lo tiene activado; ya existe)
## Al terminar                               (si la unidad tiene activadas las sugerencias)
```

- **Ahora**: en la app se rellena solo, con la misma función que «Rellenar con lo de ahora»; en el panel sigue siendo la caja editable para simular.
- **Al terminar**: el texto de las sugerencias de la unidad. El de partida pide tres preguntas cortas que podría hacerle quien la escucha, cada una como `[pregunta: …]`; Alberto lo edita en cada unidad. La app las quita del texto y de la voz y las enseña como botones, también en el chat del panel. No vuelven al modelo en la conversación.

El primer mensaje que envía «Empezar» (por defecto «(Alguien se para delante.)») está en `urbano-pruebas/comun/bloques.json`, para pulirlo sin tocar código. La forma de montar las instrucciones vive en un solo archivo, `urbano-pruebas/comun/instrucciones.js`, que cargan el panel y la app: es la garantía de que la pieza dice lo mismo en los dos sitios.

### Preguntas sugeridas por otra llamada (añadido el 4 de diciembre)

Dentro de «Preguntas sugeridas», la unidad elige quién las escribe:

- **La pieza** (lo hecho en el paso 1): el texto «Al terminar» va al final de sus instrucciones y ella escribe las marcas `[pregunta: …]`.
- **Otra llamada**: la pieza responde sin esa instrucción y, en cuanto su respuesta está en pantalla, el panel hace una segunda llamada que solo escribe las preguntas. Lleva su propio prompt (editable, con texto de partida), su modelo (por defecto Claude Haiku 5.5) y lo que ve: los últimos mensajes de la conversación (por defecto 4; 0, toda) como una transcripción «Visitante: … / Pieza: …», y, si se marca, el contexto de la unidad. La identidad no. Devuelve una pregunta por línea; cada línea es un botón. Si falla, la respuesta de la pieza queda igual y se avisa en pequeño. «Ver lo que se ha enviado» enseña también esta llamada.

Campos de la unidad: `sugerencias_modo` (`pieza` u `otra`), `sugerencias_prompt`, `sugerencias_modelo`, `sugerencias_contexto` (sí o no) y `sugerencias_mensajes`. En la app entrará con el paso 2.

### La voz de la unidad (añadido el 4 de diciembre)

Opción «Voz de la unidad» en la ficha, guardada con la unidad. Dentro: quién pone la voz (Gemini, Mistral, ElevenLabs o la del móvil), la voz (con «Cargar voces» para Mistral y ElevenLabs), el estilo en Gemini y el modelo de voz en ElevenLabs (eleven_v4 por defecto). Encendida, cada respuesta lleva «Escuchar» (a demanda; la misma respuesta con la misma voz no se vuelve a pagar).

Con ElevenLabs v4, v4 turbo o v3, el interruptor «La pieza puede dirigir su voz» añade a las instrucciones un bloque editable (después de los medios, antes de «Ahora») que le dice que puede escribir acotaciones entre corchetes, en inglés, como [whispers]. En el panel se ven atenuadas; en la app no se verán; a la voz solo le llegan con esos modelos, y con cualquier otra voz se quitan antes de leer. Las marcas propias (`[imagen: …]`, `[audio: …]`, `[pregunta: …]`) nunca se leen.

Campos: `voz_activa`, `voz_de`, `voz_id`, `voz_estilo`, `voz_modelo`, `voz_etiquetas`, `voz_etiquetas_texto`. El intermediario suma ElevenLabs a `/voz` (voces `eleven:<id>`, con `modelo`) y `GET /voces?de=elevenlabs` (con contraseña), con la clave `ELEVENLABS_API_KEY`.

### Publicar (añadido el 4 de diciembre, hecho en el paso 2)

«Guardar» es para trabajar y probar; «Publicar» guarda y deja una copia fija en `urbano-pruebas/publicadas/<id>.json`, que es la que abre la app (`?unidad=<id>`). La vista previa (`&previa=1`) abre la de trabajo. El panel dice si está publicada y si hay cambios sin publicar. Borrar retira también la publicada. El QR, más adelante, apuntará a un dominio propio que redirija a la publicada.

### El panel

**Pantalla de inicio**, al entrar:

```
Unidades                                      [ + Nueva unidad ]
[avatar] Fueros               Sonnet 5.5      Abrir · Duplicar · Borrar
[avatar] Fueros · Inworld     Opus 5.5        Abrir · Duplicar · Borrar

Grupos                                        [ + Nuevo grupo ]
Mujeres en Pamplona           5 piezas        Abrir · Borrar
La Ciudadela                  4 piezas        Abrir · Borrar
```

Al abrir una unidad o un grupo se pasa a su editor, con «← Inicio» para volver. (Hecho para las unidades el 4 de diciembre: la lista guarda nombre, avatar, modelo y cuándo se guardó y publicó cada una.)

**Editor de unidad** (el de ahora), con estos añadidos:

- **Ubicación**: la dirección y un mapa pequeño donde se pone el punto tocando, más «Usar mi ubicación» para cuando Alberto está delante de la estatua.
- **Preguntas sugeridas** y **Ahora**: dos interruptores que se guardan con la unidad. El texto simulado de «Ahora» sigue en el navegador.
- **Empezar como en la app**: envía el mismo primer mensaje que la app.
- **Ver en el móvil**: enlace a `urbano-pruebas/?unidad=<id>`.

**Editor de grupo**: nombre, tema o propósito, y la lista de todas las unidades con su avatar para marcar las que entran. Borrar un grupo quita su archivo y su línea de la lista; las unidades no se tocan.

### La app (`urbano-pruebas/index.html`)

Lo que ve el visitante ya existe; solo se conecta:

- **Entrada**: `?unidad=<id>` abre la unidad. `?pieza=` sigue como hasta ahora.
- **Pantalla de la pieza**: la de siempre, con sus estilos y opciones. El sello es el avatar entero, sin zonas. «Empezar» envía el primer mensaje.
- **Respuesta**: texto libre, como en el panel. Se parte en párrafos para la pantalla y la voz; `[imagen: …]` y `[audio: …]` se dibujan como en el panel; `[pregunta: …]` va a los botones de sugerencias que ya tiene la pantalla. La memoria de la conversación es la que tenga la unidad.
- **Flecha**: aparece si la unidad está en algún grupo. Con uno, lleva a su carátula; con varios, a una pantalla nueva y corta, «Esta escultura forma parte de…», con el nombre, el tema y el número de piezas de cada grupo.
- **Carátula del grupo**: la de la app (nombre, tema como entradilla, lista, carrusel o mapa, ordenada por cercanía si hay ubicación), con las unidades del grupo como piezas: avatar, nombre y distancia. Lo nuevo es la línea «Has conocido 2 de 5». Tocar una pieza la abre.
- **Barra de pruebas**: las unidades del panel aparecen en «qué pieza», debajo de las piezas antiguas; con una unidad, los selectores de reglas y modelo se ocultan porque manda la unidad.

```
←  Mujeres en Pamplona                     Lista | Mapa
   El tema o propósito del grupo
   Has conocido 2 de 5
   [avatar] Fueros · 300 m
   [avatar] Fuente de Santa Cecilia · 450 m
```

### El intermediario

- **Leer unidades y grupos sin contraseña**: `GET /unidad?id=` y `GET /grupos` devuelven los archivos frescos de GitHub (solo esas rutas, solo lectura), con un minuto de caché, para no esperar a que GitHub Pages publique cada guardado.
- **Hablar con una unidad**: una petición a `/` con `unidad: <id>` usa el modelo y los ajustes guardados en esa unidad (razonamiento, longitud, temperatura, memoria) sin la contraseña del panel. Las instrucciones las manda la página, montadas con `comun/instrucciones.js`. Una unidad que no existe da error.
- **Guardar y borrar grupos**: las rutas de grupos se añaden a las que el panel puede escribir y borrar.

## Cómo se comprueba

- Panel: crear, editar y borrar un grupo; los interruptores se guardan con la unidad; las sugerencias salen como botones y no en el texto.
- App: `?unidad=` abre la unidad con cada estilo; «Empezar» envía el primer mensaje; la voz no lee las preguntas; la flecha con cero, uno y varios grupos; «Has conocido» cuenta bien; `?pieza=` sigue igual.
- Intermediario: con `unidad` se usa su modelo aunque la petición pida otro; unidad inexistente, error; borrar un grupo sí, borrar la lista no.
- El panel y la app envían exactamente las mismas instrucciones para la misma unidad.

## Decisiones mías, para que Alberto las revise

1. El **tema del grupo se enseña** en la carátula, bajo el nombre, como la entradilla de las salas de hoy.
2. Los interruptores de **sugerencias y Ahora empiezan apagados**, y el de Ahora pasa del navegador a la unidad.
3. Una pieza cuenta como **conocida** cuando ha respondido una vez.
4. Las preguntas sugeridas usan el marcador **`[pregunta: …]`**.
5. El primer mensaje de la app es **«(Alguien se para delante.)»**, editable en `comun/bloques.json`.
6. La **ubicación** se pone tocando un mapa o con «Usar mi ubicación».
7. La app habla con la **voz por defecto** de la página hasta que cada unidad tenga la suya.
8. El intermediario **lee la unidad** para usar su modelo sin contraseña; las instrucciones siguen siendo públicas, como todo el repositorio en esta fase.

## Grupos v1 (hecho el 4 de diciembre)

Lo acordado: lista y mapa con lo que ya hay (MapLibre y OpenFreeMap), marcadores con el avatar, agrupación automática, el tema encima, el logo y la presentación del cliente, y cada unidad con su punto. Cómo quedó:

- **Cada unidad**: «Dónde está y de quién» en su editor. Punto (mapa, coordenadas pegadas de Google Maps o «Usar mi ubicación»), dirección y cliente. Se guardan en la unidad: `ubicacion: {lat, lng, dir}` y `cliente`.
- **Clientes**: en el inicio del panel, con su editor. `clientes/<id>.json` = `{id, nombre, logo, presentacion}`; el logo en `img/clientes/`.
- **Grupos**: en el inicio del panel, con su editor. `grupos/<id>.json` = `{id, nombre, tema, vista, unidades}`; `vista` es `ambas`, `lista` o `mapa`. La lista `grupos.json` lleva también el tema y las piezas, para que el intermediario sepa en qué grupos está cada una sin abrirlos todos. No hay «Publicar» de grupos: guardar basta, porque lo que se publica son las piezas.
- **Intermediario**: `GET /grupos?unidad=`, `GET /grupo?id=[&previa=1]` (con sus piezas publicadas en su orden, saltando las que no lo están, y el cliente de la primera que tenga) y `GET /cliente?id=`. El panel puede guardar y borrar grupos, clientes y logos (las listas no se borran).
- **App**: `?grupo=` abre la carátula; la flecha de una pieza suelta lleva a sus grupos (ninguno, sin flecha; uno, directa; varios, «Esta escultura forma parte de…»); «Has conocido X de N».

Decisiones mías en esta versión, para revisar:

1. **Agrupar en el mapa** se hace en pantalla: dos piezas a menos de 44 píxeles se juntan en un marcador con el avatar de la primera y el número. Tocarlo acerca el mapa; si están a menos de 25 metros entre sí (por ejemplo, dos unidades de la misma estatua), sale una tarjeta para elegir. La pieza elegida no se esconde nunca en un montón.
2. **«Has conocido»** cuenta una pieza en cuanto responde la primera vez, también con «Empezar». Se guarda en el móvil (`am.recorrido`) y vale para todos sus grupos. Sin ninguna conocida, dice «5 piezas por conocer».
3. **Una pieza suelta con cliente** lleva también su logo y su presentación, como en sus grupos.
4. **El logo** se enseña como imagen, tal cual: no toma el color del texto como los SVG de las marcas de antes. Un logo oscuro no se verá sobre el tema oscuro; conviene subir la versión clara. Esto puede ir a la futura pestaña App («logo para fondo oscuro»).
5. **Un SVG con código no se acepta** (script, eventos, `javascript:`, HTML dentro): se sirve desde la misma dirección que el panel, donde está guardada su contraseña.
6. Con **«Solo mapa»**, la app abre en el mapa y sin selector; las piezas sin punto siguen en la lista de debajo. Con **«Solo lista»**, no hay mapa en ningún índice.
7. **Borrar una unidad** no la quita de sus grupos: la app ya no la enseña, pero el número de piezas del grupo en el panel y en «forma parte de» la sigue contando hasta que se vuelve a guardar el grupo. Pendiente.

## Lo que se deja al constructor

Cómo se adaptan las unidades al formato de pieza que espera la app; el aspecto de los editores dentro del estilo del panel (Pico); la redacción inicial de «Al terminar».
