# Habla con… (v2)

Portada nueva, nacida de la prueba del Andersen de Bratislava (27 dic 2026). No toca el visor de `visor-3d/`.

- `index.html?pieza=andersen`: una página para cada estatua. Sin `?pieza=`, sale la primera de la lista.
- `piezas.json`: lo de cada estatua.
  - `corto`: el nombre corto; `nombre`, el que se ve en la portada.
  - `archivo`: el GLB o una foto recortada.
  - `monologo`: `texto`; `audio` (opcional, mp3 grabado); `cuentos` que ofrece al terminar.
  - `preguntas`: `n`, `q`, `r` (la respuesta cerrada), `despues` (las dos siguientes) y `cuentos`.
  - `primeras`: las preguntas que salen al terminar el monólogo.
  - `cuentos`: los que hay en la lista; con `donde`, el sitio de la escultura donde está el personaje.
  - `creditos`: una línea al pie.
  - Opcionales: `halo` (r,g,b), `exposicion`, `giro`, `luz` (valores de partida de «Ajustar la luz»: `dir`, `alt`, `fuerza`, `tono`, `contra`, `frio`, `relleno`).
  - `unidad`: la IA que contesta. La de Andersen es `andersen-v2`, que solo ofrece los cuentos de esta pantalla. Cuando cuenta uno escribe `[cuento: id]` y la página lo lee después de sus palabras, así que los `id` de su prompt tienen que ser los de `cuentos.json`.
  - `base`: el `id` de otra estatua de la que hereda todo lo que no se repita.
  - `hilo`: true en el formato mixto (monólogo fijo y conversación). La IA recibe como dicho por ella el monólogo, hasta donde se ha oído, y las respuestas escritas.
- `?pieza=andersen-mixto`: prueba del formato mixto, con la unidad `andersen-mixto`.
- `?pieza=andersen-hablamos`: el mixto con arranque de charla, para la señal «¿Hablamos?» / «Let's talk». Usa la unidad `andersen-mixto`. Campos que estrena:
  - `boton`: el texto del botón de la portada (sin él, «Te escucho»).
  - `charla`: true para que la barra diga «Interrúmpeme cuando quieras» mientras habla y «Contesta o pregunta» cuando calla.
  - `monologo.respuestas`: si el monólogo acaba preguntando, lo que salen son respuestas del visitante en vez de `primeras`. Van a la IA, salvo que se parezcan a una pregunta escrita.
- `?pieza=andersen-regalo`: el de «¿Hablamos?» con final. Campo `despedida`: true. Al decir adiós (o tocar «Me tengo que ir», que sale cuando ya se ha hablado algo), la IA elige uno de los `cuentos` por lo hablado y se despide; el visitante se lo lleva, lo lee entero o lo regala con dedicatoria.
  - El enlace es `?pieza=…&lang=…#cuento=patito&para=…&de=…`. Todo lo personal va detrás de `#`: esa parte no se envía al servidor ni a la IA, y los nombres no se guardan.
- `cuentos.json`: los cuentos completos, traducidos del danés para el proyecto. Andersen es dominio público.
- Voz: la del móvil, frase a frase. Todo pasa por el objeto `voz` (`decir`, `parar`), así que para usar otra voz basta con cambiar ese objeto. Si un monólogo trae `audio`, suena el mp3 y el halo late con su volumen real.
- Las preguntas salen al terminar el monólogo o al pararlo. Los cuentos se pueden parar, y el móvil recuerda por dónde ibas.

## Andersen de Bratislava (no está aquí)

El modelo 3D es de noe-3d.at (Sketchfab), con licencia CC BY-NC 4.0, que no permite uso comercial. Por eso no está en este repositorio público. Si llega el permiso del autor, basta con:

1. Copiar el GLB aligerado (3 MB, en los archivos del proyecto: `prototipo-3d/bratislava/`) a `v2/modelos/andersen-bratislava.glb`.
2. Añadir su entrada a `piezas.json`. La de la prueba privada está en los archivos del proyecto, en `andersen-bratislava/artefacto/`.

## Idiomas

La portada lleva un botón con el otro idioma si la pieza tiene traducciones. Los textos de la página están en `UI`, dentro de index.html; para añadir un idioma, otra entrada allí.
Los de cada estatua van en piezas.json, en `"idiomas": {"en": {…}}`: `monologo.texto`, `preguntas` (por `n`, solo `q` y `r`), `cuentos` (por `id`, p. ej. `donde`), `creditos`, `aviso`, `logo`… Lo que falte queda como en castellano; el audio grabado no pasa a otro idioma (se usa la voz del móvil).
Los cuentos de cada idioma van en `cuentos.<idioma>.json` (p. ej. cuentos.en.json). La IA contesta en el idioma elegido. Se puede forzar con `&lang=en`.

## Portada («Cara a cara», elegida por Alberto el 28 dic 2026)

La misma para todas las estatuas: la estatua, de cerca, llena la pantalla; debajo, su nombre, su frase y los botones. La regla: **la frase la dice la estatua; los botones los dice el visitante**. Al pulsar «Te escucho», la cámara se aparta hasta verla entera y empieza el monólogo. De una estatua a otra solo cambia, en piezas.json:

- `frase`: dos líneas como mucho, sacada del monólogo. Sin ella sale la primera frase del monólogo. Va también en `idiomas`.
- `cara`: el encuadre, `{angulo, x, y, alto}`. `x` e `y`, el centro; `alto`, cuánta estatua cabe en la pantalla (la estatua mide 2,6 y está centrada en 0); `angulo`, desde qué lado se mira, en grados. Sin él, la mitad de arriba, de frente.
- La segunda opción: «Cuéntame un cuento» si la pieza tiene `cuentos`; si no, la pregunta cuyo número está en `peticion`.
- `logo` (opcional): arriba a la izquierda.

## Fotos en vez de 3D

`archivo` admite también una foto recortada con fondo transparente (png o webp), como la de Maman. Se ve de frente y casi no gira. Conviene que tenga 1000 px de lado o más, porque la portada la enseña de cerca.

## Sin imagen de la estatua

Si la pieza no trae `archivo`, en pantalla solo está el halo, que late con la voz: quien está delante ya ve la estatua. Sirve para montar una ciudad nueva antes de tener una foto con licencia. `?pieza=edith-cowan` (Geraldton, Australia) es la primera; con `&lang=en`, en inglés. Campos que estrena: `habla` (el acento, p. ej. `en-AU`) y `genero: "f"` (busca una voz de mujer en el móvil).

## Estilo póster (prueba)

`?pieza=andersen-poster`: la portada por capas del creador de pantallas de inicio, con la charla real vestida igual. Es otra pieza más: las demás no cambian. Con `&fondo=` se prueba otro color (`bronce`, `aurora`, `atardecer`, `noche`, `oro` o `niebla`, que es claro).

- Lo activa el campo `poster` de la pieza; lo pintan `poster.js` y `poster.css`. El `id` tiene que acabar en `-poster` para que no asome el fondo azul mientras carga.
  - `nombre`, y `previo` si el nombre es largo («Ramón y»); `color`; `textura` (`grano` o `nada`).
  - `img`: la estatua recortada. `foco`: lo que tiene que verse, `[x, y, ancho, alto]` en partes de la imagen (la cabeza, normalmente). `tono` (opcional): `[negro, blanco, brillo]` de la foto.
- La charla hereda el color, el duotono y las ondas, que salen del círculo y se mueven solo con la voz. Arranca en párrafo y con los tres botones, y guarda sus ajustes aparte. Tocar la estatua pausa y sigue.
- La imagen se hizo con IA a partir de la estatua de Copenhague, no la de Central Park. Por eso el saludo no habla del pato ni del libro abierto. La IA (`andersen-mixto`) sí cree estar en Central Park.
