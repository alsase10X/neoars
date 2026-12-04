# Paso 2: publicar la unidad y abrirla en la app — plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** «Publicar» congela una copia de la unidad; la app (`urbano-pruebas/?unidad=<id>`) la abre con su aspecto de siempre y la pieza dice lo mismo que en el panel, con su voz.

**Architecture:** Un archivo compartido `urbano-pruebas/comun/unidad.js` (`window.AM_UNIDAD`) monta las instrucciones y trata el texto igual en el panel y en la app. El intermediario lee la unidad (publicada o de trabajo) para servirla y para usar su modelo sin contraseña. La app convierte la unidad en una «obra» de su motor y la conversación de la unidad va por un camino propio (texto libre).

**Tech Stack:** JS sin dependencias; worker de Cloudflare; pruebas con Node y Playwright.

**Spec:** `docs/superpowers/specs/2026-12-04-grupos-y-unidades-en-la-calle-design.md`.

## Global Constraints

- Publicada: `urbano-pruebas/publicadas/<id>.json` = la unidad guardada + `publicada` (fecha ISO). Trabajo: `urbano-pruebas/unidades/<id>.json`.
- App: `?unidad=<id>` (publicada) y `?unidad=<id>&previa=1` (trabajo). `?pieza=` no cambia.
- Primer mensaje: `(Alguien se para delante.)` (`AM_UNIDAD.PRIMER_MENSAJE`).
- Orden de las instrucciones: identidad, contexto, medios, acotaciones, Ahora, Al terminar.
- `ahora` pasa a ser campo de la unidad (por defecto false); el texto simulado sigue en el navegador del panel; en la app se rellena solo.
- Sin voz propia, la app habla con Gemini Charon y «Castilian Spanish accent from Spain.».
- El intermediario: `GET /unidad?id=&previa=1` (sin contraseña, solo esas dos carpetas); `POST /` con `unidad` (+ `previa`, + `sugerencias`) usa el modelo y los ajustes de la unidad; las rutas `publicadas/` se pueden escribir y borrar con contraseña.

## Review Focus

- Unidad sin avatar: la app la abre igual (imagen de reserva).
- Unidad no publicada abierta sin `previa`: la app lo dice en vez de quedarse en blanco.
- Pedir con `unidad` un modelo distinto del de la unidad: manda el de la unidad.
- Respuesta con marcas de imagen, preguntas y acotaciones: en la app no se ve ninguna marca; la voz solo recibe acotaciones con ElevenLabs v4/v3.
- Borrar una unidad publicada: deja de oírse en la app.

---

### Task 1: Código compartido y «Ahora» en la unidad
Files: create `urbano-pruebas/comun/unidad.js`; modify `urbano-pruebas/libre/index.html`. Test: todas las pruebas del panel + `/tmp/prueba-panel/comun.py` (instrucciones idénticas antes y después; `ahora` se guarda con la unidad; «Empezar como en la app» envía el primer mensaje).

### Task 2: El intermediario lee unidades
Files: `intermediario/worker.js`. Test: `/tmp/prueba-worker/unidad.mjs` (GET /unidad publicada y previa, 404, ruta inventada; POST con unidad usa su modelo, razonamiento, longitud y memoria aunque se pida otro; sugerencias con su modelo y 300; publicadas se escriben y se borran con contraseña).

### Task 3: Publicar en el panel
Files: `urbano-pruebas/libre/index.html`. Test: `/tmp/prueba-panel/publicar.py` (Publicar guarda y copia; estado «Publicada el…» y «Hay cambios sin publicar»; enlaces; Borrar quita también la publicada).

### Task 4: La app abre unidades
Files: `urbano-pruebas/index.html`. Test: `/tmp/prueba-panel/app-unidad.py` (abre publicada y previa; no publicada avisa; Empezar manda el primer mensaje con las mismas instrucciones que el panel; texto sin marcas; imagen; botones de preguntas, de la pieza y de otra llamada; voz con la de la unidad y acotaciones solo con v4/v3; `?pieza=` igual).

### Task 5: README, diseño, publicar y comprobar el despliegue.
