# Habla con… (v2)

Portada nueva, nacida de la prueba del Andersen de Bratislava (27 dic 2026). No toca el visor de `visor-3d/`.

- `index.html?pieza=andersen`: una página para cada estatua. Sin `?pieza=`, sale la primera de la lista.
- `piezas.json`: lo de cada estatua.
  - `corto`: el nombre que va en «Habla con …».
  - `archivo`: el GLB.
  - `monologo`: `texto`; `audio` (opcional, mp3 grabado); `cuentos` que ofrece al terminar.
  - `preguntas`: `n`, `q`, `r` (la respuesta cerrada), `despues` (las dos siguientes) y `cuentos`.
  - `primeras`: las preguntas que salen al terminar el monólogo.
  - `cuentos`: los que hay en la lista; con `donde`, el sitio de la escultura donde está el personaje.
  - `creditos`: una línea al pie.
  - Opcionales: `halo` (r,g,b), `exposicion`, `giro`.
  - `unidad`: la IA que contesta. La de Andersen es `andersen-v2`, que solo ofrece los cuentos de esta pantalla. Cuando cuenta uno escribe `[cuento: id]` y la página lo lee después de sus palabras, así que los `id` de su prompt tienen que ser los de `cuentos.json`.
  - `base`: el `id` de otra estatua de la que hereda todo lo que no se repita.
  - `hilo`: true en el formato mixto (monólogo fijo y conversación). La IA recibe como dicho por ella el monólogo, hasta donde se ha oído, y las respuestas escritas.
- `?pieza=andersen-mixto`: prueba del formato mixto, con la unidad `andersen-mixto`.
- `cuentos.json`: los cuentos completos, traducidos del danés para el proyecto. Andersen es dominio público.
- Voz: la del móvil, frase a frase. Todo pasa por el objeto `voz` (`decir`, `parar`), así que para usar otra voz basta con cambiar ese objeto. Si un monólogo trae `audio`, suena el mp3 y el halo late con su volumen real.
- Las preguntas salen al terminar el monólogo o al pararlo. Los cuentos se pueden parar, y el móvil recuerda por dónde ibas.

## Andersen de Bratislava (no está aquí)

El modelo 3D es de noe-3d.at (Sketchfab), con licencia CC BY-NC 4.0, que no permite uso comercial. Por eso no está en este repositorio público. Si llega el permiso del autor, basta con:

1. Copiar el GLB aligerado (3 MB, en los archivos del proyecto: `prototipo-3d/bratislava/`) a `v2/modelos/andersen-bratislava.glb`.
2. Añadir su entrada a `piezas.json`. La de la prueba privada está en los archivos del proyecto, en `andersen-bratislava/artefacto/`.

## Idiomas

La portada lleva un selector («ES · EN») si la pieza tiene traducciones. Los textos de la página están en `UI`, dentro de index.html; para añadir un idioma, otra entrada allí.
Los de cada estatua van en piezas.json, en `"idiomas": {"en": {…}}`: `monologo.texto`, `preguntas` (por `n`, solo `q` y `r`), `cuentos` (por `id`, p. ej. `donde`), `creditos`, `aviso`, `logo`… Lo que falte queda como en castellano; el audio grabado no pasa a otro idioma (se usa la voz del móvil).
Los cuentos de cada idioma van en `cuentos.<idioma>.json` (p. ej. cuentos.en.json). La IA contesta en el idioma elegido. Se puede forzar con `&lang=en`.

## Portada

Dos versiones para comparar: «Título arriba» (Habla con… + nombre, por defecto) y «Nombre abajo» (solo el nombre bajo la estatua, que sube y crece). Se elige en el menú (Portada) y se guarda en el móvil; `&portada=nombre` o `&portada=titulo` la fuerza.
