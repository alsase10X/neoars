# Preguntas sugeridas por otra llamada — plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dentro de «Preguntas sugeridas», elegir que las escriba otra llamada al modelo, con su prompt, su modelo y lo que ve.

**Architecture:** Todo en `urbano-pruebas/libre/index.html`. Campos nuevos en la unidad; `alTerminar()` solo cuenta en modo `pieza`; tras cada respuesta, en modo `otra`, `sugerirAparte(m)` hace la segunda llamada al intermediario (modo panel, ya admite instrucciones y modelo) y pinta los botones en ese mensaje.

**Tech Stack:** HTML + JS; pruebas Playwright contra Chrome sin cabeza con el intermediario simulado.

**Spec:** `docs/superpowers/specs/2026-12-04-grupos-y-unidades-en-la-calle-design.md`, «Preguntas sugeridas por otra llamada».

## Global Constraints

- Campos: `sugerencias_modo` ('pieza' | 'otra', por defecto 'pieza'), `sugerencias_prompt` (por defecto `SUG_OTRA_PARTIDA`), `sugerencias_modelo` (por defecto 'anthropic/claude-haiku-5-5'), `sugerencias_contexto` (por defecto true), `sugerencias_mensajes` (por defecto 4; 0 = toda).
- `SUG_OTRA_PARTIDA`, exacto: `Delante de una escultura hay una persona que está hablando con ella. Por lo que acaba de oír, escribe tres preguntas cortas que esa persona podría hacerle ahora. Escribe solo las preguntas, una por línea.`
- Instrucciones de la segunda llamada: el prompt y, con contexto, `## Lo que sabe la escultura` + el contexto. Mensaje único del visitante: la transcripción con «Visitante: » y «Pieza: », separada por líneas en blanco. `razonar: 'modelo'`, `max_salida: 300`.
- La identidad no va en la segunda llamada. Las preguntas no vuelven al modelo.

## Review Focus

- El visitante envía otra pregunta antes de que lleguen las sugerencias: los botones se quedan en su respuesta, no en la nueva.
- La segunda llamada falla o devuelve vacío: la respuesta de la pieza queda igual, aviso pequeño, sin errores en la página.
- El modelo numera o pone viñetas («1.», «-», «•») o usa la marca `[pregunta: …]`: se limpian.
- Una unidad guardada antes (sin estos campos): se abre sin cambios pendientes y en modo «la pieza».
- «Otra respuesta» en modo «otra llamada»: pide preguntas nuevas para la nueva respuesta.

---

### Task 1: Modo «otra llamada»

**Files:**
- Modify: `urbano-pruebas/libre/index.html`, `urbano-pruebas/README.md`
- Test: `/tmp/prueba-panel/otra-llamada.py`

**Interfaces:**
- Consumes: `separarPreguntas`, `alTerminar`, `SUG_PARTIDA`, `pintarChat`, `CHAT` (paso 1).
- Produces: `SUG_OTRA_PARTIDA`; `lineasPreguntas(texto: string): string[]` (como mucho 6); `async sugerirAparte(m: mensajeDeCHAT): void`.

- [ ] **Step 1: Prueba** — modo por defecto «la pieza» en una unidad antigua sin cambios pendientes; al elegir «otra llamada» salen `#sugPrompt` = `SUG_OTRA_PARTIDA` y `#sugModelo` = Haiku; tras «Hola», la primera petición no lleva `## Al terminar` y la segunda lleva modelo Haiku, instrucciones que empiezan por el prompt y contienen el contexto, y un solo mensaje con «Visitante: Hola» y «Pieza: »; la respuesta `1. ¿Quién?\n- ¿Cuándo?\n• [pregunta: ¿Por qué?]` da tres botones limpios; sin contexto, no va; con 2 mensajes, la transcripción solo tiene los 2 últimos; «Ver lo que se ha enviado» enseña la segunda llamada; si falla, aviso y la respuesta intacta; enviar otra pregunta antes de que lleguen deja los botones en la respuesta anterior; se guarda y al recargar sigue en «otra llamada».
- [ ] **Step 2: Ejecutarla** → falla.
- [ ] **Step 3: Implementar** — en `#sugCaja`, selector «Las escribe: la pieza / otra llamada» (`name="sugModo"`); la caja actual solo en «la pieza»; en «otra llamada», `#sugPrompt` con «Volver al texto de partida» (`#sugPromptPartida`), `#sugModelo`, `#sugContexto`, `#sugMensajes` y una nota. `alTerminar()` vacío en modo «otra». En `responder()`, tras pintar la respuesta y si toca, `sugerirAparte(mensaje)`: marca `cargando`, llama, rellena `preguntas` y `metaSug`, o `errorSug`; añade la llamada a «Ver lo que se ha enviado».
- [ ] **Step 4: Ejecutar la prueba y las anteriores** (`sugerencias.py`, `gestion.py`, `medios.py` desde su carpeta) → pasan.
- [ ] **Step 5: README, commit, PR y fusión.**
