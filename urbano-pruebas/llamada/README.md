# La llamada

Una app aparte para la experiencia de llamada: la pieza llama al móvil de quien ha escaneado su QR y se habla con ella como por teléfono. La app de pantalla (`../`, estilo Ask Mona) sigue igual; las dos usan la misma unidad del panel libre.

- En la web: `https://alsase10x.github.io/neoars/urbano-pruebas/llamada/?unidad=<id>`
- Ahora mismo, con llamada: [Monumento a los Fueros](https://alsase10x.github.io/neoars/urbano-pruebas/llamada/?unidad=monumento-a-los-fueros)

## Qué hace

1. **Suena.** El retrato de la pieza, su nombre y «te está llamando…», con «Ahora no» y «Contestar». El móvil no puede sonar ni vibrar antes del primer toque, así que la llamada se ve pero no se oye.
2. **La llamada.** Al contestar se abre la conversación con el agente de ElevenLabs de la pieza: su voz, su escucha, las interrupciones y el modelo son suyos. En pantalla, el retrato, en qué está («Llamando…», «Hablando…», «Escuchando…»), el nombre, la dirección, los subtítulos (van con la voz, nunca antes; se quitan y se ponen, y se recuerda) y «Colgar». Se le interrumpe hablando.
3. **El final.** «Llamada terminada · m:ss» (o «Llamada perdida», o «No se ha podido conectar», con el motivo) y un botón para volver a llamar. Si la pieza está en grupos, «Forma parte de…» con sus grupos, que abren la app de pantalla con las demás piezas en lista y mapa.

Lo que se le dice al agente al empezar depende de cómo empieza:

| Cómo empieza | Lo que recibe |
| --- | --- |
| Contestar | `(Alguien se ha parado delante y ha escaneado tu QR. Le has llamado al móvil y acaba de contestar.)` (el mismo de la app de pantalla, de `comun/unidad.js`) |
| Devolver la llamada (tras «Ahora no») | `(Alguien se ha parado delante y ha escaneado tu QR. Le llamaste al móvil y no lo cogió; ahora te devuelve la llamada y acabas de contestar.)` |
| Volver a llamar (tras hablar) | `(Quien acaba de hablar contigo por teléfono te vuelve a llamar y acabas de contestar.)` |

Antes, como contexto que no le hace hablar: si la unidad tiene «Situación del visitante», `## Ahora` (fecha, hora, parte del día, el tiempo si se pide, que está delante y el idioma del móvil); y al volver a llamar, `## Lo que ya nos hemos dicho por teléfono` (lo último de la llamada anterior; si se le interrumpió, solo lo que llegó a oírse).

## De dónde saca cada cosa

- **La unidad**: del intermediario (`/unidad`), tal como está en GitHub. Si no responde en 5 segundos (bloqueos de LaLiga, sin conexión con él), la copia de `../publicadas/` de esta misma web. Con `&previa=1`, la de trabajo.
- **El agente**: de `agentes.json` (`{"<unidad>": "agent_…"}`), hasta que el panel tenga ese campo en cada unidad. Para probar otro, `&agente=agent_…` en el enlace. Sin agente, la página lo dice y no suena.
- **Los grupos**: del intermediario (`/grupos`) o, si no responde, de `../grupos.json`, con la misma regla: una pieza solo lleva a los grupos de su cliente.
- **La librería**: `@elevenlabs/client` 1.39.1 desde jsDelivr, cargada mientras suena para que contestar sea inmediato.

El prompt del agente vive en ElevenLabs (identidad y contexto de la unidad, más la sección «Al teléfono»). Sin servidor: el agente es público, así que cualquiera con su identificador gasta minutos de la cuenta. Antes de la calle: agente privado con un permiso por llamada desde el intermediario, límites de gasto, el agente como campo de cada unidad y «Publicar» que actualice su prompt.

## Pruebas

`pruebas/app_llamada.py` (Python y Playwright: `pip install playwright && playwright install chromium`) prueba la app con el intermediario y la librería de ElevenLabs simulados, sin gastar minutos: contestar, colgar, volver a llamar, llamada perdida, que cuelgue la pieza, sin intermediario, sin agente, sin publicar, sin micrófono y los subtítulos con la voz. Se lanza desde cualquier sitio con `python3 urbano-pruebas/llamada/pruebas/app_llamada.py`; con `--capturas <carpeta>` guarda además las pantallas en dos tamaños de móvil, y con `CHROME=<ruta>` usa otro Chrome.

No se registra: lo que se dice en la llamada solo se guarda mientras la página está abierta (para volver a llamar). Las piezas con las que se ha hablado se apuntan en este móvil, igual que en la app de pantalla, para el «Has conocido X de N» de sus grupos.
