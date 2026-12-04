# Grupos de esculturas y unidades del panel en la calle — diseño

4 de diciembre de 2026 · borrador para que lo apruebe Alberto

## Para qué

Hoy una unidad creada en el panel libre solo existe dentro del panel, en su chat de prueba. Este trabajo hace tres cosas:

1. **Llevarla a la calle.** Que se abra en el móvil desde su QR, con la pantalla del banco de pruebas que Alberto ya usa (estilos, posición del sello, «Empezar», voz), y que diga lo mismo que dijo en el panel.
2. **Agruparla.** Que Alberto pueda montar grupos de unidades bajo un tema o propósito (toda una ciudad, una zona como la Ciudadela, un tema transversal como «Mujeres en Pamplona»), y que el visitante, desde cualquier pieza, vea el grupo en lista o mapa y descubra que hay más, quizá cerca.
3. **Dar a la pieza algo más que su unidad, a elección.** Bloques que la app añade al final de las instrucciones y que se activan o no en cada unidad: su grupo, a quién ha conocido ya el visitante, la situación de ahora y las preguntas sugeridas.

El porqué: el valor está en la curaduría (Alberto elige qué piezas y bajo qué tema) y en lo relacional (que unas piezas lleven a otras). Cada pieza sigue empezando por su QR.

## Objetivos

- Abrir cualquier unidad del panel en `urbano-pruebas/?unidad=<id>`, con la pantalla y las opciones actuales.
- Crear, editar y borrar grupos desde el panel: elegir unidades y escribir el tema.
- Desde la pieza, una flecha al grupo (o a sus grupos) con lista y mapa.
- Recordar en el móvil qué piezas ha conocido el visitante.
- Cuatro bloques opcionales por unidad, probables en el panel y usados igual en la calle.
- Una pantalla de inicio en el panel con las unidades y los grupos.

## No objetivos (por ahora)

- Orden en los grupos (rutas con principio y fin).
- Comparar dos unidades lado a lado, guardar las pruebas.
- Versión pública de verdad: prompts guardados en el servidor, límites de uso, placas.
- Elegir la voz de cada unidad (la calle usa la voz por defecto de la página).
- Una voz del propio grupo (guía al estilo Virgil), memorias de personas.
- Sugerencias hechas por otro modelo o en otra llamada (se probará más adelante).
- Tocar `unidad/`.

## Lo que lo haría fracasar aunque funcione

- Que la pieza diga en la calle algo distinto de lo que dice en el panel con los mismos bloques.
- Que el QR dependa del grupo: una pieza nueva en un grupo nuevo no debe obligar a cambiar placas.
- Perder los estilos y opciones de la pantalla actual, o romper las pruebas antiguas (`?pieza=`).
- Que la pieza suene a anuncio de sus compañeras: por eso el bloque del grupo es opcional y se prueba antes.

## Lo que ha decidido Alberto

- Los grupos los elige él: selecciona unidades de entre todas y escribe el tema o propósito. Una unidad puede estar en varios grupos.
- El QR es solo la pieza; la app hace lo demás. Con un grupo, la flecha va a él; con varios, primero «Esta escultura forma parte de…».
- La carátula del grupo es lista y mapa (las dos vistas que ya tiene la pantalla).
- El recorrido se recuerda (idea 2). Sin orden en los grupos.
- La pieza puede saber de su grupo (idea 1), como bloque que se activa y se prueba. La línea que presenta cada pieza dentro de un grupo se escribe en el grupo, no en la unidad, y es opcional.
- Lo que ve el visitante es la pantalla del banco de pruebas (`urbano-pruebas/`), no una página nueva.
- Las preguntas sugeridas se activan o no desde el panel. Activadas, las escribe la pieza en la misma respuesta; otra llamada u otro modelo, más adelante.

## Caminos considerados

1. **Que la app urbana (`unidad/sala`) lea las unidades.** Tiene todo (portada, lista, mapa, voz, marca), pero es el motor antiguo y `unidad/` no se toca. Descartado.
2. **Que la pantalla del banco de pruebas (`urbano-pruebas/index.html`) aprenda a abrir unidades.** Conserva los estilos, el sello arriba o abajo, «Empezar», la voz y el mapa que Alberto ya usa. Hay que injertar el formato nuevo junto al antiguo. **Elegido.**
3. **Una página nueva solo para unidades.** Limpia, pero obliga a rehacer los tres estilos y las opciones de disposición. Se descartó al saber que lo que ve el visitante debe ser esa pantalla.

## El diseño

### Lo que se guarda

**Unidad** (`urbano-pruebas/unidades/<id>.json`), dos campos nuevos:

- `ubicacion`: `{lat, lng, dir}`, opcional. Sin ella, la pieza sale en la lista del grupo pero no en el mapa.
- `bloques`: `{grupo, recorrido, situacion, sugerencias}`, cada uno sí o no. Por defecto, todos en no.

**Grupo** (`urbano-pruebas/grupos/<id>.json`, y la lista en `urbano-pruebas/grupos.json`):

```json
{
  "id": "mujeres-pamplona",
  "nombre": "Mujeres en Pamplona",
  "descripcion": "Lo que ve el visitante bajo el nombre (opcional)",
  "tema": "El tema o propósito: lo reciben las piezas que tienen activado el bloque «grupo»; el visitante no lo ve",
  "piezas": [ {"unidad": "fueros", "linea": "Cómo presenta este grupo a esta pieza (opcional)"} ]
}
```

`grupos.json` guarda `{id, nombre, piezas: [ids]}` de cada grupo, para saber en qué grupos está una unidad sin abrirlos todos. El panel escribe los dos, como hace con `unidades.json`.

**Recorrido**, solo en el móvil del visitante (localStorage `am.recorrido`): las unidades conocidas, con la hora. Una unidad cuenta como conocida cuando ha respondido al menos una vez.

### Los bloques que añade la app

Las instrucciones quedan siempre en este orden, igual en el panel y en la calle:

```
identidad
contexto
## Lo que puedo enseñar o hacer sonar        (si tiene medios; ya existe)
## Mi grupo                                  (bloque «grupo»)
## Quien me escucha ya ha conocido           (bloque «recorrido»)
## Ahora                                     (bloque «situacion»; ya existe)
## Al terminar                               (bloque «sugerencias»)
```

- **Mi grupo**: por cada grupo de la unidad, su nombre, su tema y las otras piezas con su dirección, la distancia desde esta (si las dos tienen ubicación, redondeada a 50 m) y la línea del grupo si la hay.
- **Recorrido**: los nombres de las piezas conocidas en las últimas 6 horas, sin la actual, y cuál fue la última. La carátula, en cambio, cuenta todas las conocidas.
- **Ahora**: en la calle se rellena solo, con la misma función que el botón «Rellenar con lo de ahora»; en el panel sigue siendo la caja editable para simular.
- **Al terminar**: pide a la pieza que termine con tres preguntas cortas que podría hacerle quien la escucha, cada una como `[pregunta: …]`. La app las quita del texto y de la voz y las enseña como botones; también en el chat del panel. No se guardan en la conversación que se reenvía.

El texto de cada bloque se escribe una sola vez, en `urbano-pruebas/comun/bloques.json`, y lo usan el panel y la calle. Así se puede pulir la redacción sin tocar el código, y lo mismo vale para el primer mensaje que envía «Empezar» (por defecto, «(Alguien se para delante.)»).

La forma de montar las instrucciones (unidad, medios y bloques) vive en un solo archivo, `urbano-pruebas/comun/instrucciones.js`, que cargan el panel y la calle. Es la garantía de que la pieza dice lo mismo en los dos sitios.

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

Al abrir una unidad o un grupo se pasa a su editor, con «← Inicio» para volver.

**Editor de unidad** (el de ahora), con tres añadidos:

- **Ubicación**: la dirección y un mapa pequeño donde se pone el punto tocando, más «Usar mi ubicación» para cuando Alberto está delante de la estatua con el móvil.
- **Bloques**: cuatro interruptores (Mi grupo, Recorrido, Ahora, Preguntas sugeridas) que se guardan con la unidad. El interruptor de «Situación del visitante», que hoy se guarda en el navegador, pasa a ser este de la unidad; el texto simulado sigue en el navegador.
- **Probar**: para simular el recorrido, una lista de las otras unidades donde marcar «ha conocido a…». El grupo no se simula: se usan los grupos reales de la unidad. Un botón «Empezar como en la calle» envía el mismo primer mensaje que la calle. Un enlace «Ver en el móvil» abre `urbano-pruebas/?unidad=<id>`.

**Editor de grupo**: nombre, descripción (la ve el visitante), tema o propósito (lo reciben las piezas) y la lista de todas las unidades con su avatar para marcar las que entran; cada una marcada tiene su línea opcional. Borrar un grupo quita su archivo y su línea de la lista; las unidades no se tocan.

### La calle (`urbano-pruebas/index.html`)

- **Entrada**: `?unidad=<id>` abre la unidad. `?pieza=` sigue funcionando como hasta ahora.
- **Pantalla**: la de siempre, con los estilos, el sello arriba o abajo y el menú ⋯. El sello es el avatar entero, sin zonas. «Empezar» envía el primer mensaje.
- **Respuesta**: texto libre, como en el panel. Se parte en párrafos para la pantalla y la voz; los marcadores `[imagen: …]` y `[audio: …]` se dibujan como en el panel; las preguntas `[pregunta: …]` van a los botones de sugerencias que ya tiene la pantalla. La memoria de la conversación es la de la unidad.
- **Flecha**: aparece si la unidad está en algún grupo. Con uno, lleva a su carátula; con varios, a «Esta escultura forma parte de…», con el nombre, la descripción y el número de piezas de cada grupo.
- **Carátula**: el nombre y la descripción del grupo, «Has conocido 2 de 5», y las vistas que ya existen (lista, carrusel, mapa) con avatar, nombre, la línea del grupo y la distancia si hay ubicación. Tocar una pieza la abre.
- **Barra de pruebas**: las unidades del panel aparecen en «qué pieza», debajo de las piezas antiguas. Con una unidad, los selectores de reglas y de modelo no aplican y se ocultan: manda la unidad.

```
←  Mujeres en Pamplona                     Lista | Mapa
   Has conocido 2 de 5
   [avatar] Fueros · 300 m        Cómo la presenta este grupo…
   [avatar] Fuente de Santa Cecilia · 450 m
```

### El intermediario

- **Leer unidades y grupos sin contraseña**: `GET /unidad?id=` y `GET /grupos` devuelven los archivos frescos de GitHub (solo esas rutas, solo lectura), con un minuto de caché. La calle lee de ahí y no de GitHub Pages, que tarda en publicar cada guardado.
- **Hablar con una unidad**: una petición a `/` con `unidad: <id>` usa el modelo y los ajustes guardados en esa unidad (razonamiento, longitud, temperatura, memoria), aunque no lleve la contraseña del panel. Las instrucciones las manda la página, montadas con `comun/instrucciones.js`. Una unidad que no existe da error.
- **Guardar y borrar grupos**: las rutas de grupos se añaden a las que el panel puede escribir y borrar.

## Cómo se comprueba

- Panel: crear, editar y borrar un grupo; los bloques aparecen en «Ver lo que se ha enviado» en el orden de arriba; las sugerencias salen como botones y no en el texto.
- Calle: `?unidad=` abre la unidad con cada estilo; «Empezar» envía el primer mensaje; la voz no lee las preguntas; la flecha con cero, uno y varios grupos; la cuenta del recorrido; `?pieza=` sigue igual.
- Intermediario: con `unidad` se usa su modelo aunque la petición pida otro; unidad inexistente, error; borrar un grupo sí, borrar la lista no.
- Que el panel y la calle envíen exactamente las mismas instrucciones para la misma unidad y los mismos bloques.

## Decisiones mías, para que Alberto las revise

1. El grupo tiene **descripción** (la ve el visitante) y **tema** (lo reciben las piezas) por separado, para que el tema pueda funcionar como objetivo que la pieza no dice.
2. Los cuatro bloques empiezan **desactivados** en cada unidad.
3. El interruptor de **«Ahora» pasa a la unidad** (hoy está en el navegador).
4. Una pieza cuenta como **conocida** cuando ha respondido una vez; el bloque menciona solo las de las **últimas 6 horas**.
5. Las preguntas sugeridas usan el marcador **`[pregunta: …]`** y no vuelven al modelo en la conversación.
6. Los textos de los bloques y el primer mensaje («(Alguien se para delante.)») viven en **`comun/bloques.json`**, compartido.
7. La **ubicación** se pone tocando un mapa o con «Usar mi ubicación».
8. La calle habla con la **voz por defecto** de la página hasta que cada unidad tenga la suya.
9. Para que la calle use el modelo de la unidad sin contraseña, el intermediario **lee la unidad** y aplica sus ajustes; las instrucciones siguen siendo públicas, como todo el repositorio en esta fase.

## Lo que se deja al constructor

Cómo se reparte el código de la pantalla de la calle entre lo antiguo y lo nuevo; el aspecto exacto de los editores dentro del estilo del panel (Pico); la redacción inicial de cada bloque, que luego Alberto pule.
