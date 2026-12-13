# La llamada

Una app aparte para la experiencia de llamada: la pieza llama al móvil de quien ha escaneado su QR y se habla con ella como por teléfono. La app de pantalla (`../`, estilo Ask Mona) sigue igual; las dos usan la misma unidad del panel libre.

- En la web: `https://alsase10x.github.io/neoars/urbano-pruebas/llamada/?unidad=<id>`
- Ahora mismo, con llamada: [Monumento a los Fueros](https://alsase10x.github.io/neoars/urbano-pruebas/llamada/?unidad=monumento-a-los-fueros)
- Con Gemini Live en vez de ElevenLabs (para comparar): [la misma pieza con `&motor=gemini`](https://alsase10x.github.io/neoars/urbano-pruebas/llamada/?unidad=monumento-a-los-fueros&motor=gemini). Ver «El motor Gemini», abajo.

## Qué hace

1. **La portada.** El retrato, el nombre, «quiere hablar contigo», el idioma, «Recibir la llamada» y dos avisos: que suba el volumen y que hablará con una inteligencia artificial que pone voz a la pieza y usa el micrófono (la ley europea de IA pide avisar desde el 2 de agosto de 2026). Como en Talking Statues, la portada existe por el toque: el navegador no deja sonar ni vibrar sin él.
2. **Suena.** Un momento después del toque (1,5 s), la pieza llama: el retrato, su nombre y «te está llamando…», con «Ahora no» y «Contestar». Suena un timbre de teléfono (un tono doble hecho en la página, sin archivo) y el móvil vibra donde se puede (en iPhone, no). Sin contestar en 30 s, es una llamada perdida.
3. **La llamada.** Al contestar se abre la conversación con el agente de ElevenLabs de la pieza: su voz, su escucha, las interrupciones y el modelo son suyos. En pantalla, el retrato, en qué está («Conectando…» con un arco que gira, sin las ondas de cuando suena, para que no parezca otra llamada; «Hablando…»; «Escuchando…»), el nombre, la dirección, los subtítulos (van con la voz, nunca antes; se quitan y se ponen, y se recuerda) y «Colgar». Se le interrumpe hablando.
4. **El final.** «Llamada terminada · m:ss» (o «Llamada perdida», o «No se ha podido conectar», con el motivo) y un botón para volver a llamar. Si la pieza está en grupos, «Forma parte de…» con sus grupos, que abren la app de pantalla con las demás piezas en lista y mapa.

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
- **La voz**: la del panel. Cada unidad tiene una voz en cada proveedor (bloque «Voz»): la llamada con ElevenLabs usa su voz de ElevenLabs y la de Gemini, su voz de Gemini con su estilo. Con ElevenLabs, la voz cambia solo para esa llamada, así que el agente tiene que permitirlo (en ElevenLabs, Security › Overrides: «Voice ID»; el de los Fueros, sí). Si la unidad no tiene voz de ElevenLabs, el agente habla con la suya.

El prompt del agente vive en ElevenLabs (identidad y contexto de la unidad, más la sección «Al teléfono»). Sin servidor: el agente es público, así que cualquiera con su identificador gasta minutos de la cuenta. Antes de la calle: agente privado con un permiso por llamada desde el intermediario, límites de gasto, el agente como campo de cada unidad y «Publicar» que actualice su prompt.

## El idioma

El de la portada: el que se elige allí (se recuerda en el móvil) o, la primera vez, el del móvil (en euskera, catalán o gallego, el español; en otro idioma que no esté, el inglés). Por ahora, español e inglés: cada idioma más es un bloque de textos en `index.html`.
- La app se ve en ese idioma.
- La pieza recibe en «## Ahora» el idioma y, si no es el español, `## Idioma`: «Quien me escucha ha elegido hablar en inglés: le hablo en inglés.»
- Con ElevenLabs, el idioma del agente cambia solo para esa llamada (el agente de los Fueros tiene permitido que la app le cambie el idioma y la voz; lo demás, no).
- Con Gemini, en otro idioma no se pide el acento de España a su voz.

## El motor Gemini (`&motor=gemini`)

La misma app, la misma pantalla y la misma pieza, pero la conversación la lleva Gemini Live de Google en vez del agente de ElevenLabs. Sirve para comparar voz, rapidez, escucha y coste. ElevenLabs sigue siendo el motor por defecto.

- **En el enlace:** `&modelo=4` (Gemini 4 Live, por defecto; en vista previa) o `&modelo=3.8` (Gemini 3.8 Live); `&voz=<nombre>` para otra voz de Google (por ejemplo `Kore` o `Aoede`, de mujer); `&eco=directo` para oír la voz sin la conexión de llamada (abajo), y comparar.
- **No hace falta agente:** las instrucciones se montan aquí con la unidad publicada: identidad, contexto, «## Al teléfono» (el mismo texto del agente de los Fueros, sin lo propio de esa pieza), el estilo de su voz de Gemini (si se usa esa voz y la llamada es en español), «## Ahora» y, al volver a llamar, lo ya dicho. Lo que se cambia en el panel y se publica llega a la llamada sin copiar nada.
- **La voz:** sin `&voz=`, la voz de Gemini que la unidad tiene en el panel, con su estilo (los Fueros: Charon, con acento de España), aunque la pantalla suene con otra; si la unidad no tiene voz de Gemini, Kore.
- **Cómo empieza:** el mismo aviso que con ElevenLabs, como texto. Si en 5 s no ha empezado a hablar, se manda otra vez como turno cerrado.
- **El permiso:** el móvil habla directamente con Google por WebSocket, con un permiso temporal que da el intermediario (`POST /llamada/gemini`, con la clave `GEMINI_API_KEY` de Cloudflare, que no sale de allí). Sirve para empezar en 2 minutos, dos intentos (si Google rechaza una versión de la API, v1beta o v1alpha, se prueba la otra) y dura 30 minutos como mucho.
- **Lo que hace la página:** manda el micrófono a 16 kHz (con la cancelación de eco, el ruido y el volumen del navegador), reproduce la voz que llega a 24 kHz, la corta al instante si Google avisa de que se le ha interrumpido, y pone los subtítulos con la transcripción de Google, cada trozo cuando empieza a sonar su audio (un poco menos fino que con ElevenLabs, que da el momento de cada letra).
- **El eco:** la voz no va directa a los altavoces, sino por una conexión de llamada dentro del propio navegador (WebRTC), como la de ElevenLabs, para que la cancelación de eco de las llamadas impida que la pieza se oiga a sí misma por el micrófono y se interrumpa sola. Si esa conexión no se monta en 4 s, la voz va directa.
- **Colgar, volver a llamar y el final** son los mismos. Si Google cierra la sesión (las de solo audio duran como mucho unos 10 a 15 minutos), sale el final.
- **Coste:** Gemini cobra por tokens (unos 0,005 $ por minuto de entrada y 0,018 $ de salida), y en cada turno vuelve a contar el audio acumulado: una llamada larga cuesta más que la suma simple. Con la clave del nivel gratuito, Google usa lo que se dice para mejorar sus productos; para visitantes, nivel de pago.

Lo que solo se ve en un móvil de verdad: si el eco se cancela bien con el altavoz (en Android y en iPhone), cómo suena cada voz y si el acento es de España.

## El motor propio (`&motor=propio`): para probar modelos y voces

Sin agente de ElevenLabs. El móvil escucha con el reconocimiento de voz del navegador, el modelo contesta por el intermediario en modo panel (con la contraseña del panel, que se guarda en el móvil; la clave de OpenRouter nunca está en la página) y la pieza habla con la voz elegida.

- **En la portada, «Prueba»:** el modelo (Claude Sonnet 5.5, Haiku 5.5, Opus 5.5 o DeepSeek V4.1 Flash, por OpenRouter, sin razonar, 1500 de salida), la voz (apagada por defecto: solo subtítulos, a ritmo de lectura; la del móvil; Gemini · Charon o Mistral, por `/voz`) la guía y, con guía, las preguntas en pantalla. Se recuerda lo elegido. Si el móvil no tiene la contraseña del panel, se pide ahí.
- **La versión original de Andersen** (`?unidad=andersen-original&motor=propio`): su prompt y su guía tal cual, leídos de `../andersen-original/`. Tras cada respuesta, la guía (Haiku) devuelve PENDIENTE, que se añade al final del prompt en el turno siguiente, como en la página original. Las PREGUNTAS salen como botones bajo los subtítulos (hasta 3; tocar una es decirla), salvo que en «Prueba» se elija «Preguntas: No (llamada pura)».
- **Lo que recibe al empezar:** el mismo aviso que con los otros motores, como primer mensaje; sin «## Ahora».
- **Interrumpir:** no se le interrumpe hablando (el micrófono se abre cuando calla); tocar el retrato le corta y vuelve a escuchar. Se queda lo que llegó a salir.
- **El final** dice el modelo, la voz, si hubo guía y lo que ha costado la llamada en el modelo.

Durante la llamada, con cualquier motor, un contador como el del móvil (00:21) empieza cuando la pieza habla por primera vez; «Llamada terminada · m:ss» dice lo mismo.

## Pruebas

`pruebas/app_llamada.py` (Python y Playwright: `pip install playwright && playwright install chromium`) prueba la app con el intermediario y la librería de ElevenLabs simulados, sin gastar minutos: contestar, colgar, volver a llamar, llamada perdida, que cuelgue la pieza, sin intermediario, sin agente, sin publicar, sin micrófono, los subtítulos con la voz y la voz de cada motor. Con Gemini, hace de Google (Playwright recibe lo que manda la app por WebSocket y le contesta con audio y texto): lo que se le manda al empezar, el micrófono, hablar y callar, los subtítulos, interrumpir, colgar, volver a llamar, que Google cuelgue, la otra versión de la API, los fallos y `&eco=directo`. El motor propio, con `pruebas/motor_propio.py` (intermediario, voz y reconocimiento de voz simulados). El permiso del intermediario se prueba aparte, con Node: `node urbano-pruebas/llamada/pruebas/worker_gemini.mjs`. Se lanza desde cualquier sitio con `python3 urbano-pruebas/llamada/pruebas/app_llamada.py`; con `--capturas <carpeta>` guarda además las pantallas en dos tamaños de móvil, y con `CHROME=<ruta>` usa otro Chrome.

No se registra: lo que se dice en la llamada solo se guarda mientras la página está abierta (para volver a llamar). Las piezas con las que se ha hablado se apuntan en este móvil, igual que en la app de pantalla, para el «Has conocido X de N» de sus grupos.
