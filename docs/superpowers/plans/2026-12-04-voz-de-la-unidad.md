# Voz de la unidad — plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Cada unidad puede tener su voz (Gemini, Mistral, ElevenLabs o la del móvil) y se escucha cada respuesta desde el panel; con ElevenLabs, la pieza puede dirigir su voz con acotaciones.

**Architecture:** El intermediario suma ElevenLabs a `/voz` y a `/voces`. El panel guarda la voz en la unidad, añade «Escuchar» bajo cada respuesta, un bloque opcional de acotaciones en las instrucciones y las pinta atenuadas.

**Tech Stack:** Worker de Cloudflare (JS); panel en HTML + JS; pruebas con Node (worker con `fetch` simulado) y Playwright (panel con el intermediario simulado).

**Spec:** `docs/superpowers/specs/2026-12-04-grupos-y-unidades-en-la-calle-design.md`, «La voz de la unidad».

## Global Constraints

- Modelos de ElevenLabs admitidos: `eleven_v4`, `eleven_v4_turbo`, `eleven_v3`, `eleven_multilingual_v2`, `eleven_flash_v2_5`; por defecto `eleven_v4`. Con acotaciones: `eleven_v4`, `eleven_v4_turbo`, `eleven_v3`.
- ElevenLabs: `POST https://api.elevenlabs.io/v1/text-to-speech/{voice_id}?output_format=mp3_44100_128`, cabecera `xi-api-key`, cuerpo `{text, model_id}`. Lista: `GET https://api.elevenlabs.io/v2/voices?page_size=100`. Clave: `ELEVENLABS_API_KEY`.
- Valores por defecto de la unidad: `voz_activa:false`, `voz_de:'gemini'`, `voz_id:'Charon'`, `voz_estilo:'Castilian Spanish accent from Spain.'`, `voz_modelo:'eleven_v4'`, `voz_etiquetas:false`, `voz_etiquetas_texto:''`. Voz de Mistral por defecto: `01a0f318-4afd-77a5-aa5e-f4d741c30187`.
- `ETIQ_PARTIDA`, exacto: `## Cómo suena mi voz\nMi voz la pone un intérprete que entiende acotaciones entre corchetes, en inglés, delante de la frase a la que afectan, como [whispers], [sighs], [laughs softly] o [curious]. Las uso pocas veces, cuando el momento lo pide.`
- Orden de las instrucciones: identidad, contexto, medios, acotaciones, Ahora, Al terminar.

## Review Focus

- Una respuesta con `[imagen: …]` y acotaciones: la voz no lee la marca de la imagen; las acotaciones solo con v4/v3.
- Cambiar de proveedor deja una voz válida para ese proveedor (no un identificador de Mistral en Gemini).
- ElevenLabs sin voz elegida: aviso, sin llamada.
- Pulsar «Escuchar» dos veces: no se paga dos veces.
- Una unidad guardada antes: se abre sin cambios pendientes y sin voz.

---

### Task 1: ElevenLabs en el intermediario

**Files:** Modify `intermediario/worker.js`. Test: `/tmp/prueba-worker/voz.mjs`.

- [ ] **Step 1: Prueba** — `/voz` con `voz:'eleven:abc'` y `modelo:'eleven_v3'` llama a la URL de ElevenLabs con `xi-api-key` y `{text, model_id:'eleven_v3'}` y devuelve `audio/mpeg`; sin `modelo`, `eleven_v4`; modelo fuera de la lista, 400; sin clave, 500; `GET /voces?de=elevenlabs` sin contraseña, 401; con ella, `[{id, nombre, categoria}]`; Gemini y Mistral siguen igual; la línea de estado dice «voz ElevenLabs».
- [ ] **Step 2: Ejecutarla** → falla.
- [ ] **Step 3: Implementar** las dos rutas y la línea de estado; documentar la clave en la cabecera del archivo.
- [ ] **Step 4: Ejecutarla** → pasa. **Step 5: Commit.**

### Task 2: La voz en el panel

**Files:** Modify `urbano-pruebas/libre/index.html`, `urbano-pruebas/README.md`. Test: `/tmp/prueba-panel/voz.py`.

**Interfaces:** Consumes `/voz` (`voz:'gemini:…' | '<id mistral>' | 'eleven:<id>'`, `estilo`, `modelo`) y `/voces?de=elevenlabs` de la tarea 1. Produces `textoParaVoz(texto): string`, `dirigirVoz(): string`, `ETIQ_PARTIDA`, `async escuchar(m)`.

- [ ] **Step 1: Prueba** — unidad antigua sin cambios pendientes ni «Escuchar»; al activar: Gemini, Charon y el estilo de partida; «Escuchar» manda `{texto sin [imagen: …], voz:'gemini:Charon', estilo}`; segundo clic sin nueva petición; Mistral pone su voz por defecto y no manda estilo; ElevenLabs sin voz avisa y no llama; «Cargar voces» rellena la lista; con voz `abc` manda `voz:'eleven:abc'` y `modelo:'eleven_v4'`; acotaciones: el bloque va después de los medios y antes de «Ahora», `[whispers]` se ve atenuado y llega a la voz con v4, y no con `eleven_flash_v2_5` (con la que el interruptor se oculta y el bloque no va); la del móvil usa `speechSynthesis` sin llamar al intermediario; se guarda y se recupera al recargar.
- [ ] **Step 2: Ejecutarla** → falla.
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Ejecutarla, y las anteriores** → pasan. **Step 5: README, commit, PR, fusión y comprobar el despliegue del intermediario.**
