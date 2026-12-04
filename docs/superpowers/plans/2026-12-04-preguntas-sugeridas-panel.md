# Preguntas sugeridas en el panel libre — plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Cada unidad puede activar las preguntas sugeridas; su texto se ve y se edita en el panel, va al final de las instrucciones y las preguntas que escribe la pieza salen como botones en la columna «Probar».

**Architecture:** Todo en `urbano-pruebas/libre/index.html` (vanilla JS, Pico CSS). Dos campos nuevos en la unidad; un bloque más en `instrucciones()`; una función que separa las marcas `[pregunta: …]` del texto antes de guardarlo en `CHAT`, de modo que no vuelven al modelo.

**Tech Stack:** HTML + JS sin dependencias; pruebas con Playwright (Python) contra Chrome sin cabeza, con el intermediario simulado, como las anteriores en `/tmp/prueba-panel/`.

**Spec:** `docs/superpowers/specs/2026-12-04-grupos-y-unidades-en-la-calle-design.md` (paso 1, con lo acordado después: el texto se guarda en cada unidad y se edita en el panel).

## Global Constraints

- La unidad es siempre la misma: el texto de las sugerencias se guarda con la unidad, no en el navegador.
- Orden de las instrucciones: identidad, contexto, medios, `## Ahora`, el texto de las sugerencias.
- Marca: `[pregunta: …]`. El texto de partida, exacto:
  `## Al terminar\nCuando acabes de hablar, añade tres preguntas cortas que podría hacerte quien te escucha, nacidas de lo que acabas de contar. Escribe cada una en una línea aparte, así: [pregunta: ¿…?]`
- Las preguntas no vuelven al modelo en la conversación.
- Interruptor apagado por defecto.
- Textos de la interfaz en castellano.

## Review Focus

- La pieza mete la marca en mitad de una frase: se quita igual y la frase queda limpia (sin dobles espacios ni líneas vacías sobrantes).
- La pieza no usa la marca (lista numerada, por ejemplo): no salen botones y el texto queda tal cual.
- Unidad guardada antes de este cambio: se abre sin «cambios sin guardar» y con el interruptor apagado.
- «Otra respuesta» con sugerencias: desaparecen las de la respuesta descartada y salen las nuevas.
- Interruptor apagado pero marcas en la respuesta (porque la identidad las pide): se convierten en botones igualmente.

---

### Task 1: El interruptor y su texto

**Files:**
- Modify: `urbano-pruebas/libre/index.html` (VACIA, columna `section.probar`, `pintarFicha`, `instrucciones`, CSS)
- Test: `/tmp/prueba-panel/sugerencias.py`

**Interfaces:**
- Produces: campos de unidad `sugerencias: boolean` y `sugerencias_texto: string`; constante `SUG_PARTIDA` (el texto de partida); función `alTerminar(): string` (el texto si está activado y no vacío; si no, `''`).

- [ ] **Step 1: Escribir la prueba** — abre el panel con una unidad guardada sin los campos nuevos y comprueba: no hay «Hay cambios sin guardar»; `#conSug` apagado; al encenderlo, `#sugTexto` vale `SUG_PARTIDA`; tras enviar «Hola», las instrucciones enviadas terminan en `SUG_PARTIDA` y, con «Situación del visitante» encendida, `## Ahora` va antes; al editar el texto y pulsar `#sugPartida`, vuelve a `SUG_PARTIDA`; «Guardar la unidad» escribe `sugerencias: true` y el texto; al recargar, el interruptor sigue encendido. Apagado: las instrucciones no contienen `## Al terminar`.
- [ ] **Step 2: Ejecutarla** — `python3 /tmp/prueba-panel/sugerencias.py` → falla (no existe `#conSug`).
- [ ] **Step 3: Implementar** — título `<h2>Probar</h2>` al principio de `section.probar`; debajo de la caja de situación, interruptor «Preguntas sugeridas» (`#conSug`, con la nota «se guarda con la unidad») y caja `#sugCaja` con `#sugTexto`, botón «Volver al texto de partida» (`#sugPartida`) y la nota «Va al final de las instrucciones. La marca [pregunta: …] debe quedarse: es la que convierte las preguntas en botones.». Encender con el texto vacío lo rellena con `SUG_PARTIDA`. Cada cambio pasa por `cambio()` para el borrador. `instrucciones()` añade `alTerminar()` al final.
- [ ] **Step 4: Ejecutar la prueba** → pasa.
- [ ] **Step 5: Commit** — «Panel libre: preguntas sugeridas, interruptor y texto por unidad».

### Task 2: Las preguntas como botones

**Files:**
- Modify: `urbano-pruebas/libre/index.html` (`responder`, `pintarChat`, delegación de clics en `#chat`, CSS), `urbano-pruebas/README.md`, el diseño (`docs/superpowers/specs/…`: el texto de «Al terminar» se guarda en cada unidad)
- Test: `/tmp/prueba-panel/sugerencias.py` (amplía la de la tarea 1)

**Interfaces:**
- Consumes: `alTerminar()` de la tarea 1.
- Produces: `separarPreguntas(texto: string): {texto: string, preguntas: string[]}` (como mucho 6); los mensajes de la pieza en `CHAT` llevan `preguntas`.

- [ ] **Step 1: Ampliar la prueba** — el intermediario simulado responde `Me pagó la gente.\n[pregunta: ¿Quién puso dinero?]\n[pregunta: ¿Cuánto costé?] y también\n[pregunta: ¿Y hoy?]`: en el chat se ve «Me pagó la gente.» y «y también» sin marcas, y tres botones `.sug`; al tocar «¿Cuánto costé?», la petición siguiente lleva ese mensaje del visitante y la respuesta anterior sin ninguna `[pregunta:`; «Otra respuesta» quita los botones viejos y pinta los nuevos; una respuesta sin marcas no tiene botones; con el interruptor apagado y marcas en la respuesta, salen botones.
- [ ] **Step 2: Ejecutarla** → falla.
- [ ] **Step 3: Implementar** — `separarPreguntas` quita cada `[pregunta: …]` (sin distinguir mayúsculas) y recoge su texto; limpia espacios dobles, espacios antes de salto de línea y líneas vacías sobrantes. `responder()` guarda el texto limpio en `content` y la lista en `preguntas`. `pintarChat()` pone los botones bajo cada respuesta que los tenga; un clic hace lo mismo que enviar el formulario con ese texto.
- [ ] **Step 4: Ejecutar la prueba** → pasa; repasar también `gestion.py` y `medios.py` → pasan.
- [ ] **Step 5: README y diseño** — en «El panel libre», una línea sobre el título «Probar» y otra sobre «Preguntas sugeridas»; en el diseño, que el texto de «Al terminar» se guarda y se edita en cada unidad.
- [ ] **Step 6: Commit, PR y fusión** — «Panel libre: las preguntas sugeridas salen como botones».
