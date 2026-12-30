// artmedium · intermediario de IA (Cloudflare Worker)
// Guarda las claves y reenvía a los proveedores lo que pide la sala:
//   POST /       {input: [{role, content}, ...], modelo?}  → texto de Perplexity (Agent API); en la cabecera X-Modelo, el modelo que ha respondido
//                modelo (opcional): 'haiku' o 'sonnet'. Sin él, el de la variable MODELO o, si no hay, Haiku
//                stream (opcional): true → el texto llega a trozos según lo escribe el modelo, en vez de todo al final
//                instrucciones (opcional): texto que va como instrucciones de sistema (identidad y contexto de la unidad)
//                razonar (opcional): none, minimal, low, medium o high; 'modelo' deja el del modelo. Sin él, el de RAZONAR
//                max_salida (opcional): tokens de respuesta, hasta 1500 (hasta 4000 desde el panel)
//                Desde el panel libre, con la contraseña en X-Panel-Clave: modelo con su nombre completo (MODELOS_PANEL),
//                temperatura (0 a 2) y conversaciones más largas. Devuelve además X-Uso (tokens) y X-Instrucciones: si
//   POST /voz    {texto, voz}                      → audio mp3 de Mistral (Voxtral TTS 3)
//   POST /voz    {texto, voz: 'gemini:Charon', estilo} → audio wav de Google (Gemini TTS); estilo, en lenguaje natural
//   POST /voz    {texto, voz: 'eleven:<id>', modelo} → audio mp3 de ElevenLabs; modelo: eleven_v4 (por defecto), eleven_v4_turbo,
//                                                     eleven_v3, eleven_multilingual_v2 o eleven_flash_v2_5. El texto va tal cual,
//                                                     con sus acotaciones entre corchetes ([whispers]) si las lleva
//   GET  /voces  ?language=es&gender=&query=       → lista de voces predefinidas de Mistral (JSON)
//   GET  /voces  ?de=elevenlabs                    → las voces de la cuenta de ElevenLabs (JSON), solo desde el panel, con contraseña
//   GET  /archivo  ?ruta=unidad/prompt.json         → el archivo tal cual está en GitHub ahora (sin esperar a Pages)
//   GET  /iaph     ?ruta=busqueda/inmaterial/q=provincia_smv:Cádiz&rows=300
//                                                   → la API de datos abiertos del IAPH (Guía Digital del Patrimonio Cultural de Andalucía),
//                                                     solo lectura; las imágenes de un bien, con ?ruta=bien/inmaterial/{id}/{idImagen}
//                                                     El token no llega nunca al navegador
//   PUT  /archivo  {ruta, contenido, mensaje}        → lo guarda en GitHub como un commit (solo desde el panel, con contraseña)
//   DELETE /archivo {ruta, mensaje}                  → borra una unidad del panel libre (urbano-pruebas/unidades/<unidad>.json) o su versión
//                                                     publicada (urbano-pruebas/publicadas/<unidad>.json), con contraseña
//   GET  /unidad   ?id=fueros[&previa=1]           → la unidad publicada (o, con previa, la de trabajo) tal como está en GitHub ahora
//                                                     con sus citas {{biblioteca:…}} ya sustituidas (urbano-pruebas/biblioteca/)
//   GET  /app                                       → el aspecto general de la app (urbano-pruebas/app.json), o {}
//   GET  /grupos   ?unidad=fueros                  → los grupos que la tienen: [{id, nombre, tema, n}]
//   GET  /grupo    ?id=pamplona[&previa=1]         → el grupo con sus unidades publicadas (o de trabajo) y el cliente de sus piezas
//   GET  /cliente  ?id=ayuntamiento-de-pamplona    → un cliente: nombre, logo y presentación
//   GET  /manifest ?cliente=…&inicio=<url>          → el manifiesto de la app instalada, con el nombre y el icono del cliente
//   POST /       con unidad: '<id>' (y previa: true) → usa el modelo y los ajustes de esa unidad (razonamiento, longitud, memoria,
//                temperatura) sin la contraseña del panel; con sugerencias: true, su modelo de preguntas sugeridas
//   POST /llamada/gemini                           → {token, version}: permiso temporal para la llamada con Gemini Live (app de llamada)
//   GET  /                                         → estado de las claves
//
// El panel manda la contraseña en la cabecera X-Panel-Clave. Solo se pueden guardar datos: los de unidad/, las piezas,
// las reglas, las unidades y la lista de urbano-pruebas/, las imágenes de img/ y los audios de audio/. Nunca código.
//
// En Cloudflare (Settings › Variables and Secrets):
//   PERPLEXITY_API_KEY  (Secret)  la clave de la consola de Perplexity
//   MISTRAL_API_KEY     (Secret)  la clave de la consola de Mistral
//   GEMINI_API_KEY      (Secret)  la clave de Google AI Studio, para las voces «gemini:…» y la llamada con Gemini Live
//   ELEVENLABS_API_KEY  (Secret)  la clave de ElevenLabs (elevenlabs.io › Developers › API Keys), para las voces «eleven:…»
//   GITHUB_TOKEN        (Secret)  token «fine-grained» de GitHub, solo para este repositorio, con permiso Contents: Read and write
//   PANEL_CLAVE         (Secret)  la contraseña del panel de creación
//   IAPH_TOKEN          (Secret)  token de acceso de la tienda del IAPH (guiadigital.iaph.es/store › Applications › hello-heritage ›
//                                 Production Keys), generado con una validez larga: su servidor no da tokens desde fuera
//   HISTORIAL           (D1, en wrangler.jsonc)  la base «artmedium-historial»: cada turno de la pieza y de la guía, para revisarlo
//   REPO                (Text, opcional)  por defecto alsase10X/neoars; RAMA, por defecto main
//   MODELO              (Text, opcional)  por defecto anthropic/claude-haiku-5-5
//   MODELO_VOZ          (Text, opcional)  por defecto voxtral-mini-tts-3-0
//   MODELO_VOZ_GEMINI   (Text, opcional)  por defecto gemini-3.8-flash-tts
//   RAZONAR             (Text, opcional)  cuánto razona el modelo antes de escribir: none, minimal, low… (ahora: minimal)
//   ORIGENES            (Text, opcional)  webs que pueden llamarlo, separadas por comas
//
// Sin herramientas: el modelo no busca en la web y responde solo con la base de la pieza que le manda la página.
//
// Se publica solo: Cloudflare (Workers Builds) lo despliega cada vez que cambia main en GitHub, con wrangler.jsonc.
// No hace falta copiarlo a mano en el editor de Cloudflare.

const MODELO = 'anthropic/claude-haiku-5-5';
// Los modelos que puede pedir la página, y solo estos: así nadie puede usar el intermediario con uno caro
const MODELOS = {haiku: 'anthropic/claude-haiku-5-5', sonnet: 'anthropic/claude-sonnet-5-5'};
// Los que puede pedir el panel libre (con contraseña), por su nombre en Perplexity. Algunos son caros: solo para probar
const MODELOS_PANEL = [
  'anthropic/claude-fable-5-1', 'anthropic/claude-opus-5-5', 'anthropic/claude-sonnet-5-5', 'anthropic/claude-haiku-5-5',
  'openai/gpt-6-astra', 'openai/gpt-6.1-sol', 'openai/gpt-6-luna',
  'google/gemini-4-argon', 'google/gemini-3.8-flash', 'xai/grok-4.7',
  'openrouter:anthropic/claude-sonnet-5.5', 'openrouter:anthropic/claude-opus-5.5', 'openrouter:anthropic/claude-haiku-5.5',
  'openrouter:deepseek/deepseek-v4.1-flash', 'openrouter:deepseek/deepseek-v4.1-flash-1017'
];
// Los que empiezan por «openrouter:» no van por Perplexity, sino por OpenRouter (clave OPENROUTER_API_KEY), con su nombre allí
const OPENROUTER = 'openrouter:';
// Por OpenRouter, el esfuerzo de razonamiento se pide tal cual (reasoning.effort), y se deja sitio para lo que piense
// además de lo que se pide de salida (tokens)
const HOLGURA_RAZONAR = {low: 1024, medium: 4096, high: 16000};
const RAZONES = ['none', 'minimal', 'low', 'medium', 'high'];
const MAX_CUERPO_PANEL = 200000; // el panel puede mandar una identidad y un contexto largos
const MAX_TURNOS_PANEL = 40;
const MAX_SALIDA_PANEL = 4000;
const MODELO_VOZ = 'voxtral-mini-tts-3-0';
const MODELO_VOZ_GEMINI = 'gemini-3.8-flash-tts';
// La web en GitHub Pages y su copia en Cloudflare (carpeta web/). La primera es la de partida: no cambiar el orden
const ORIGENES = 'https://alsase10x.github.io,https://neoars.alberto-studio76.workers.dev';
const MAX_CUERPO = 60000;   // caracteres: la base de una pieza y unos pocos turnos caben de sobra
const MAX_TURNOS = 12;
const MAX_SALIDA = 1500;    // tokens de respuesta, contando lo que el modelo razona antes de escribir
// Los modelos de voz de ElevenLabs que se pueden pedir
const MODELOS_VOZ_ELEVEN = ['eleven_v4', 'eleven_v4_turbo', 'eleven_v3', 'eleven_multilingual_v2', 'eleven_flash_v2_5'];
// Las unidades del panel libre: la publicada (la que oye el visitante) o la de trabajo (vista previa), leídas de GitHub.
// Un poco de memoria para no pedírsela a GitHub en cada mensaje: 30 segundos la publicada, 5 la de trabajo
const CACHE_UNIDAD = new Map();
const ID_UNIDAD = /^[a-z0-9][\w-]{0,80}$/;
const rutaUnidad = (id, previa) => `urbano-pruebas/${previa ? 'unidades' : 'publicadas'}/${id}.json`;
// El texto de un archivo del repositorio; null si no existe. Con el token, por la API. Si falta o ha caducado (401), por la
// dirección pública (el repositorio es público), que puede tardar unos 5 minutos en enseñar un cambio: las piezas siguen hablando
async function leerArchivo(env, ruta){
  if (env.GITHUB_TOKEN) {
    const g = await fetch(`https://api.github.com/repos/${env.REPO || REPO}/contents/${ruta}?ref=${env.RAMA || RAMA}`, {
      headers: {'Authorization': 'Bearer ' + env.GITHUB_TOKEN, 'Accept': 'application/vnd.github+json', 'User-Agent': 'artmedium-panel'}
    });
    if (g.status === 404) return null;
    if (g.ok) return new TextDecoder().decode(Uint8Array.from(atob((await g.json()).content.replace(/\n/g, '')), c => c.charCodeAt(0)));
    if (g.status !== 401) throw new Error('GitHub no ha respondido (' + g.status + ')');
    console.warn('GITHUB_TOKEN no vale (401): se lee por la dirección pública');
  }
  const p = await fetch(`https://raw.githubusercontent.com/${env.REPO || REPO}/${env.RAMA || RAMA}/${ruta}`);
  if (p.status === 404) return null;
  if (!p.ok) throw new Error('GitHub no ha respondido (' + p.status + ')');
  return p.text();
}
// Un JSON del repositorio, con esa memoria; null si no existe
async function leerRepo(env, ruta, ttl){
  const c = CACHE_UNIDAD.get(ruta);
  if (c && Date.now() - c.t < ttl) return c.u;
  const t = await leerArchivo(env, ruta);
  if (t === null) return null;
  const u = JSON.parse(t);
  CACHE_UNIDAD.set(ruta, {t: Date.now(), u});
  return u;
}
const leerUnidad = (env, id, previa) => leerRepo(env, rutaUnidad(id, previa), previa ? 5000 : 30000);
// La biblioteca: piezas de texto que comparten varias unidades (la ficha de hechos de un personaje, sus temas, sus monólogos…),
// en urbano-pruebas/biblioteca/<ruta>.md. Una unidad las cita en su texto como {{biblioteca:andersen/ficha}} y aquí se sustituyen
// por su contenido tal cual, antes de dárselas a la app o al modelo: el prompt final es el mismo que si estuviera escrito entero.
// Si una pieza no existe, error: mejor que el modelo no reciba la marca sin sustituir
const BIBLIOTECA = /\{\{biblioteca:([a-z0-9][\w/-]{0,120})\}\}/g;
async function leerTexto(env, ruta, ttl){
  const clave = 'texto:' + ruta, c = CACHE_UNIDAD.get(clave);
  if (c && Date.now() - c.t < ttl) return c.u;
  const u = await leerArchivo(env, ruta);
  if (u === null) return null;
  CACHE_UNIDAD.set(clave, {t: Date.now(), u});
  return u;
}
async function expandir(env, texto, ttl = 30000){
  if (typeof texto !== 'string' || !texto.includes('{{biblioteca:')) return texto;
  const rutas = [...new Set([...texto.matchAll(BIBLIOTECA)].map(m => m[1]))];
  const piezas = await Promise.all(rutas.map(r => leerTexto(env, `urbano-pruebas/biblioteca/${r}.md`, ttl)));
  const falta = rutas.filter((r, i) => piezas[i] === null);
  if (falta.length) throw new Error('Falta en la biblioteca: ' + falta.join(', '));
  const mapa = Object.fromEntries(rutas.map((r, i) => [r, piezas[i]]));
  return texto.replace(BIBLIOTECA, (m, r) => mapa[r]);
}
// Una unidad con sus citas a la biblioteca ya sustituidas (una copia: la de la memoria no se toca)
async function expandirUnidad(env, u, ttl){
  if (!u || typeof u !== 'object') return u;
  const v = {...u};
  for (const k of Object.keys(v)) if (typeof v[k] === 'string' && v[k].includes('{{biblioteca:')) v[k] = await expandir(env, v[k], ttl);
  return v;
}
const MAX_VOZ = 3000;       // caracteres por locución (a 13 $ el millón, unos 4 céntimos como mucho)
const REPO = 'alsase10X/neoars', RAMA = 'main';
const MAX_ARCHIVO = 4000000; // caracteres de un archivo a guardar (una imagen en base64 cabe)
// Dónde puede escribir el panel: archivos de datos de la unidad y sus imágenes, nada de código
// Lo que se puede pedir a la API del IAPH: búsquedas, fichas, imágenes y municipios. Nada que escriba ni la lista entera del localizador
const IAPH = 'https://guiadigital.iaph.es';
const IAPH_OK = /^(busqueda\/(inmaterial|inmueble|mueble|paisaje|ruta|municipio|imagen)\/q=[^#]{1,400}|bien\/(inmueble|mueble|inmaterial)(\/enriquecido)?\/[\w-]+(\/[\w-]+)?|termino\/municipio\/[^/]{1,60}|municipio\/\d+|ruta\/\d+|paisaje\/\d+|repositorio\/imagen\/[\w-]+|localizador\/[\w-]+|tesauro(\/[\w.]+)?)$/;
// Lo único que se puede borrar: el archivo de una unidad del panel libre (no la lista, ni los fragmentos, ni imágenes o audios)
const BORRAR_OK = /^urbano-pruebas\/(unidades|publicadas|grupos|clientes)\/[a-z0-9][\w-]*\.json$/;
const RUTA_OK = /^(unidad\/(prompt\.json|(obras|salas|marcas|memorias)\/[\w./-]+\.json)|urbano-pruebas\/(pruebas\.json|(unidades|grupos|clientes|app)\.json|(piezas|reglas|unidades|publicadas|grupos|clientes)\/[\w-]+\.json|biblioteca\/[a-z0-9][\w-]*(\/[\w-]+)*\.md)|img\/[\w./-]+\.(jpe?g|png|webp)|img\/clientes\/[\w-]+\.svg|audio\/[\w./-]+\.(mp3|m4a|ogg|wav))$/;

export default {
  async fetch(req, env, ctx) {
    const permitidos = (env.ORIGENES || ORIGENES).split(',').map(s => s.trim()).filter(Boolean);
    const origen = req.headers.get('Origin') || '';
    const cors = {
      'Access-Control-Allow-Origin': permitidos.includes(origen) ? origen : permitidos[0],
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, X-Panel-Clave',
      'Access-Control-Expose-Headers': 'X-Sha, X-Modelo, X-Uso, X-Instrucciones',
      'Vary': 'Origin'
    };
    const texto = (t, status = 200) => new Response(t, {status, headers: {...cors, 'Content-Type': 'text/plain; charset=utf-8'}});
    const ruta = new URL(req.url).pathname.replace(/\/+$/, '') || '/';

    if (req.method === 'OPTIONS') return new Response(null, {status: 204, headers: cors});

    // El aspecto general de la app (plantilla, la pieza, el índice, el mapa), como lo deja la pestaña App del panel
    if (req.method === 'GET' && ruta === '/app') {
      let a;
      try { a = await leerRepo(env, 'urbano-pruebas/app.json', 30000); } catch (e) { return texto(e.message, 502); }
      return new Response(JSON.stringify(a || {}), {headers: {...cors, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store'}});
    }
    // Los grupos que tienen una unidad (para la flecha de la pieza): id, nombre, tema y cuántas piezas
    if (req.method === 'GET' && ruta === '/grupos') {
      const q = new URL(req.url).searchParams, id = q.get('unidad') || '';
      if (!ID_UNIDAD.test(id)) return texto('Unidad no válida', 400);
      let l, u;
      try { [l, u] = await Promise.all([leerRepo(env, 'urbano-pruebas/grupos.json', 30000), leerUnidad(env, id, q.get('previa') === '1').catch(() => null)]); } catch (e) { return texto(e.message, 502); }
      // Una pieza solo lleva a los grupos de su cliente (los grupos guardados antes, sin cliente, no se filtran)
      const suyo = (u && u.cliente) || '';
      const grupos = ((l && l.grupos) || []).filter(g => Array.isArray(g.unidades) && g.unidades.includes(id) && (!('cliente' in g) || (g.cliente || '') === suyo))
        .map(g => ({id: g.id, nombre: g.nombre, tema: g.tema || '', n: g.unidades.length}));
      return new Response(JSON.stringify(grupos), {headers: {...cors, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store'}});
    }
    // Un grupo para su carátula: el grupo, sus unidades publicadas (con previa, las de trabajo) y el cliente de sus piezas
    if (req.method === 'GET' && ruta === '/grupo') {
      const q = new URL(req.url).searchParams, id = q.get('id') || '', previa = q.get('previa') === '1';
      if (!ID_UNIDAD.test(id)) return texto('Grupo no válido', 400);
      try {
        const g = await leerRepo(env, `urbano-pruebas/grupos/${id}.json`, previa ? 5000 : 30000);
        if (!g) return texto('No existe ese grupo', 404);
        const ids = (Array.isArray(g.unidades) ? g.unidades : []).filter(u => ID_UNIDAD.test(String(u)));
        const unidades = (await Promise.all(ids.map(async u => expandirUnidad(env, await leerUnidad(env, u, previa), previa ? 5000 : 30000).catch(() => null)))).filter(Boolean);
        // La marca es la del cliente del grupo; los grupos de antes, sin cliente, la toman de sus piezas
        const c = 'cliente' in g ? g.cliente : (unidades.find(u => u.cliente && ID_UNIDAD.test(u.cliente)) || {}).cliente;
        const cliente = c ? await leerRepo(env, `urbano-pruebas/clientes/${c}.json`, 30000).catch(() => null) : null;
        return new Response(JSON.stringify({...g, unidades, cliente}), {headers: {...cors, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store'}});
      } catch (e) { return texto(e.message, 502); }
    }
    // El manifiesto de la app instalada: el nombre y el icono de su cliente (o los de Hello Heritage). Empieza donde se instaló
    if (req.method === 'GET' && ruta === '/manifest') {
      const q = new URL(req.url).searchParams, id = q.get('cliente') || '';
      let inicio = null; try { inicio = new URL(q.get('inicio') || ''); } catch (e) {}
      if (!inicio || inicio.protocol !== 'https:' || !permitidos.includes(inicio.origin)) inicio = new URL('/neoars/urbano-pruebas/', permitidos[0]);
      inicio.hash = '';
      const app = new URL('./', inicio), raiz = new URL('../', app);
      let c = null; if (ID_UNIDAD.test(id)) c = await leerRepo(env, `urbano-pruebas/clientes/${id}.json`, 30000).catch(() => null);
      const nombre = String((c && (c.appNombre || c.nombre)) || 'Hello Heritage').slice(0, 45);
      const m = {name: nombre, short_name: nombre.slice(0, 15), start_url: inicio.href, scope: app.href, display: 'standalone',
        background_color: c && c.tema === 'claro' ? '#F6F4EF' : '#0A0A0B', theme_color: c && c.tema === 'claro' ? '#F6F4EF' : '#0A0A0B',
        icons: [{src: c && c.icono ? new URL(c.icono, raiz).href : new URL('icono.png', app).href, sizes: '512x512', type: 'image/png', purpose: 'any'}]};
      return new Response(JSON.stringify(m), {headers: {...cors, 'Content-Type': 'application/manifest+json; charset=utf-8', 'Cache-Control': 'no-store'}});
    }
    // Un cliente: su nombre, su logo y su presentación
    if (req.method === 'GET' && ruta === '/cliente') {
      const id = new URL(req.url).searchParams.get('id') || '';
      if (!ID_UNIDAD.test(id)) return texto('Cliente no válido', 400);
      let c;
      try { c = await leerRepo(env, `urbano-pruebas/clientes/${id}.json`, 30000); } catch (e) { return texto(e.message, 502); }
      if (!c) return texto('No existe ese cliente', 404);
      return new Response(JSON.stringify(c), {headers: {...cors, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store'}});
    }

    // Una unidad del panel libre, para la app: la publicada o, con previa, la de trabajo
    if (req.method === 'GET' && ruta === '/unidad') {
      const q = new URL(req.url).searchParams, id = q.get('id') || '';
      if (!ID_UNIDAD.test(id)) return texto('Unidad no válida', 400);
      let u;
      try { u = await expandirUnidad(env, await leerUnidad(env, id, q.get('previa') === '1'), q.get('previa') === '1' ? 5000 : 30000); } catch (e) { return texto(e.message, 502); }
      if (!u) return texto(q.get('previa') === '1' ? 'No existe esa unidad' : 'Esa unidad no está publicada', 404);
      return new Response(JSON.stringify(u), {headers: {...cors, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store'}});
    }

    if (req.method === 'GET' && ruta === '/voces') {
      // Las voces de la cuenta de ElevenLabs: solo el panel, con su contraseña
      if (new URL(req.url).searchParams.get('de') === 'elevenlabs') {
        if (!env.PANEL_CLAVE || (req.headers.get('X-Panel-Clave') || '') !== env.PANEL_CLAVE) return texto('Contraseña incorrecta', 401);
        if (!env.ELEVENLABS_API_KEY) return texto('Falta la clave ELEVENLABS_API_KEY en Cloudflare', 500);
        const r = await fetch('https://api.elevenlabs.io/v2/voices?page_size=100', {headers: {'xi-api-key': env.ELEVENLABS_API_KEY}});
        if (!r.ok) return texto('ElevenLabs no ha respondido (' + r.status + '): ' + (await r.text()).slice(0, 200), 502);
        const j = await r.json();
        const voces = (j.voices || []).map(v => ({id: v.voice_id, nombre: v.name, categoria: v.category, desc: v.description || ''}));
        return new Response(JSON.stringify(voces), {headers: {...cors, 'Content-Type': 'application/json; charset=utf-8'}});
      }
      if (!env.MISTRAL_API_KEY) return texto('Falta la clave MISTRAL_API_KEY', 500);
      const q = new URL(req.url).searchParams, p = new URLSearchParams({type: 'preset', page_size: '100'});
      for (const k of ['language', 'gender', 'query']) if (q.get(k)) p.set(k, q.get(k).slice(0, 40));
      const r = await fetch('https://api.mistral.ai/v2/audio/voices?' + p, {headers: {'Authorization': 'Bearer ' + env.MISTRAL_API_KEY}});
      if (!r.ok) return texto('Mistral no ha respondido (' + r.status + ')', 502);
      const j = await r.json();
      const voces = (j.data || j.items || []).map(v => ({id: v.id, nombre: v.name, idiomas: v.languages, genero: v.gender, edad: v.age, desc: v.description, slug: v.slug}));
      return new Response(JSON.stringify(voces), {headers: {...cors, 'Content-Type': 'application/json; charset=utf-8'}});
    }

    // El panel de creación: leer y guardar archivos del repositorio
    if (ruta === '/archivo') {
      if (!permitidos.includes(origen)) return texto('Origen no permitido', 403);
      if (!env.PANEL_CLAVE || !env.GITHUB_TOKEN) return texto('Faltan PANEL_CLAVE o GITHUB_TOKEN en Cloudflare', 500);
      if ((req.headers.get('X-Panel-Clave') || '') !== env.PANEL_CLAVE) return texto('Contraseña incorrecta', 401);
      const gh = (camino, init) => fetch(`https://api.github.com/repos/${env.REPO || REPO}/contents/${camino}` + (init ? '' : `?ref=${env.RAMA || RAMA}`), {
        ...init, headers: {'Authorization': 'Bearer ' + env.GITHUB_TOKEN, 'Accept': 'application/vnd.github+json', 'User-Agent': 'artmedium-panel'}
      });
      const aBase64 = s => { const b = new TextEncoder().encode(s); let t = ''; for (let i = 0; i < b.length; i += 0x8000) t += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(t); };
      const rutaOk = r => typeof r === 'string' && RUTA_OK.test(r) && !r.includes('..');
      if (req.method !== 'GET') { try { const rr = JSON.parse(await req.clone().text()).ruta; if (typeof rr === 'string') CACHE_UNIDAD.delete(rr); } catch (e) {} }

      if (req.method === 'GET') {
        const r = new URL(req.url).searchParams.get('ruta') || '';
        if (!rutaOk(r)) return texto('Ruta no permitida', 400);
        const g = await gh(r);
        if (g.status === 404) return texto('No existe', 404);
        if (!g.ok) return texto('GitHub no ha respondido (' + g.status + ')', 502);
        const j = await g.json();
        const bytes = Uint8Array.from(atob(j.content.replace(/\n/g, '')), c => c.charCodeAt(0));
        return new Response(bytes, {headers: {...cors, 'Content-Type': /\.json$/.test(r) ? 'application/json; charset=utf-8' : 'application/octet-stream', 'X-Sha': j.sha}});
      }
      if (req.method === 'DELETE') {
        let d; try { d = JSON.parse(await req.text()); } catch (e) { return texto('JSON no válido', 400); }
        if (!rutaOk(d.ruta) || !BORRAR_OK.test(d.ruta)) return texto('Ruta no permitida', 400);
        const previo = await gh(d.ruta);
        if (previo.status === 404) return texto('No existe', 404);
        if (!previo.ok) return texto('GitHub no ha respondido (' + previo.status + ')', 502);
        const sha = (await previo.json()).sha;
        const g = await gh(d.ruta, {method: 'DELETE', body: JSON.stringify({
          message: (typeof d.mensaje === 'string' && d.mensaje.trim() ? d.mensaje.trim().slice(0, 200) : 'Panel: borra ' + d.ruta),
          sha, branch: env.RAMA || RAMA
        })});
        if (!g.ok) return texto('GitHub no ha borrado (' + g.status + '): ' + (await g.text()).slice(0, 300), 502);
        return new Response(JSON.stringify({borrado: d.ruta}), {headers: {...cors, 'Content-Type': 'application/json; charset=utf-8'}});
      }
      if (req.method !== 'PUT') return texto('Método no permitido', 405);
      const cuerpo = await req.text();
      if (cuerpo.length > MAX_ARCHIVO) return texto('Archivo demasiado grande', 413);
      let d; try { d = JSON.parse(cuerpo); } catch (e) { return texto('JSON no válido', 400); }
      if (!rutaOk(d.ruta)) return texto('Ruta no permitida', 400);
      if (typeof d.contenido !== 'string') return texto('Falta el contenido', 400);
      // Texto (JSON) se manda tal cual; una imagen, ya en base64 con base64: true
      const base64 = d.base64 ? d.contenido : aBase64(d.contenido);
      if (/\.json$/.test(d.ruta)) { try { JSON.parse(d.contenido); } catch (e) { return texto('El contenido no es JSON válido', 400); } }
      // Un logo SVG se sirve desde la misma dirección que el panel y la app: tiene que ser un SVG y nada en él puede ejecutarse
      if (/\.svg$/.test(d.ruta)) {
        let t = ''; try { t = new TextDecoder().decode(Uint8Array.from(atob(base64.replace(/\s/g, '')), c => c.charCodeAt(0))); } catch (e) {}
        if (!/^\s*(<\?xml[^>]*>\s*)?(<!--[\s\S]*?-->\s*)*(<!DOCTYPE[^>]*>\s*)?(<!--[\s\S]*?-->\s*)*<svg[\s>]/i.test(t) || /<script|<foreignObject|<iframe|<embed|<object|\bon[a-z]+\s*=|javascript:/i.test(t))
          return texto('Ese SVG no vale: tiene que ser un SVG sencillo, sin código. Si no, sube el logo en PNG.', 400);
      }
      // El sha del archivo actual, si existe: GitHub lo exige para cambiar un archivo y así no se pisa una versión que no se ha visto
      const previo = await gh(d.ruta);
      const sha = previo.ok ? (await previo.json()).sha : undefined;
      if (d.sha && sha && d.sha !== sha) return texto('El archivo ha cambiado desde que lo abriste', 409);
      const g = await gh(d.ruta, {method: 'PUT', body: JSON.stringify({
        message: (typeof d.mensaje === 'string' && d.mensaje.trim() ? d.mensaje.trim().slice(0, 200) : 'Panel: ' + d.ruta),
        content: base64, sha, branch: env.RAMA || RAMA
      })});
      if (!g.ok) return texto('GitHub no ha guardado (' + g.status + '): ' + (await g.text()).slice(0, 300), 502);
      const j = await g.json();
      return new Response(JSON.stringify({sha: j.content.sha, commit: j.commit.sha, url: j.commit.html_url}), {headers: {...cors, 'Content-Type': 'application/json; charset=utf-8'}});
    }

    // La API del IAPH: el token va por aquí y no llega nunca al navegador. Cada respuesta se guarda un día en la caché de Cloudflare
    if (req.method === 'GET' && ruta === '/iaph') {
      if (!env.IAPH_TOKEN) return texto('Falta IAPH_TOKEN en Cloudflare', 500);
      const r = new URL(req.url).searchParams.get('ruta') || '';
      if (!IAPH_OK.test(r) || r.includes('..')) return texto('Ruta no permitida', 400);
      // Las consultas, solo desde las webs permitidas; las imágenes, desde cualquier <img> (el navegador no manda el origen)
      const esImagen = /^bien\/\w+\/[\w-]+\/[\w-]+$/.test(r);
      if (!esImagen && !permitidos.includes(origen)) return texto('Origen no permitido', 403);
      const filas = /[?&]rows=(\d+)/.exec(r);
      if (filas && +filas[1] > 500) return texto('Como mucho 500 filas por consulta', 400);
      const destino = IAPH + '/api/1.0/' + r, cache = caches.default, clave = new Request(destino);
      let resp = await cache.match(clave);
      if (!resp) {
        let a;
        try { a = await fetch(destino, {headers: {'Authorization': 'Bearer ' + env.IAPH_TOKEN, 'Accept': 'application/json'}}); } catch (e) { return texto('El IAPH no ha respondido: ' + e.message, 502); }
        if (a.status === 401) return texto('El token del IAPH ha caducado o no vale: genera otro en guiadigital.iaph.es/store', 502);
        if (!a.ok) return texto('El IAPH no ha respondido (' + a.status + ')', 502);
        if (esImagen) {
          // Las imágenes llegan dentro de un JSON, en base64: se devuelven como imagen para poder ponerlas en un <img>
          const b64 = (await a.json().catch(() => null))?.imagen?.response;
          if (!b64) return texto('Sin imagen', 404);
          const tipo = b64.startsWith('/9j') ? 'image/jpeg' : b64.startsWith('iVBOR') ? 'image/png' : 'application/octet-stream';
          resp = new Response(Uint8Array.from(atob(b64), c => c.charCodeAt(0)), {headers: {'Content-Type': tipo, 'Cache-Control': 'public, max-age=604800'}});
        } else resp = new Response(a.body, {headers: {'Content-Type': a.headers.get('Content-Type') || 'application/octet-stream', 'Cache-Control': 'public, max-age=86400'}});
        await cache.put(clave, resp.clone());
      }
      const h = new Headers(resp.headers);
      for (const [k, v] of Object.entries(cors)) h.set(k, v);
      return new Response(resp.body, {status: resp.status, headers: h});
    }

    // El tiempo que hace junto a una pieza, para «Situación del visitante» (opción «el tiempo que hace»). La app lo pide al abrir
    // la pieza, mientras se ve la portada. Se guarda 30 minutos por punto, redondeado a unos 1 km. Servicio: Open-Meteo, sin clave,
    // gratis solo para uso no comercial (licencia CC BY 4.0); para vender, su plan de pago o AEMET. La app solo ve este formato
    if (req.method === 'GET' && ruta === '/tiempo') {
      if (!permitidos.includes(origen)) return texto('Origen no permitido', 403);
      const q = new URL(req.url).searchParams, lat = parseFloat(q.get('lat')), lng = parseFloat(q.get('lng'));
      if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return texto('Faltan lat y lng', 400);
      const destino = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(2)}&longitude=${lng.toFixed(2)}`
        + '&current=temperature_2m,weather_code,wind_speed_10m,is_day&daily=sunrise,sunset&timezone=auto&forecast_days=1';
      const cache = caches.default, clave = new Request(destino);
      let resp = await cache.match(clave);
      if (!resp) {
        let a;
        try { a = await fetch(destino); } catch (e) { return texto('Open-Meteo no ha respondido: ' + e.message, 502); }
        if (!a.ok) return texto('Open-Meteo no ha respondido (' + a.status + ')', 502);
        const d = await a.json().catch(() => ({})), c = d.current || {}, hora = s => (s || '').slice(11, 16);
        const t = {temperatura: Math.round(c.temperature_2m), codigo: c.weather_code, viento: Math.round(c.wind_speed_10m), dia: c.is_day === 1,
          sale: hora(d.daily && d.daily.sunrise && d.daily.sunrise[0]), pone: hora(d.daily && d.daily.sunset && d.daily.sunset[0]), fuente: 'Open-Meteo'};
        resp = new Response(JSON.stringify(t), {headers: {'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=1800'}});
        await cache.put(clave, resp.clone());
      }
      const h = new Headers(resp.headers);
      for (const [k, v] of Object.entries(cors)) h.set(k, v);
      return new Response(resp.body, {status: resp.status, headers: h});
    }

    // Abrir la dirección en el navegador sirve para comprobar que está bien montado
    if (req.method === 'GET') return texto('artmedium-ia: texto ' + (env.PERPLEXITY_API_KEY ? 'listo' : 'sin clave') + ' · voz ' + (env.MISTRAL_API_KEY ? 'lista' : 'sin clave') + ' · voz Gemini ' + (env.GEMINI_API_KEY ? 'lista' : 'sin clave') + ' · voz ElevenLabs ' + (env.ELEVENLABS_API_KEY ? 'lista' : 'sin clave') + ' · panel ' + (env.PANEL_CLAVE && env.GITHUB_TOKEN ? 'listo' : 'sin clave') + ' · IAPH ' + (env.IAPH_TOKEN ? 'listo' : 'sin token'));
    if (req.method !== 'POST') return texto('Método no permitido', 405);
    if (!permitidos.includes(origen)) return texto('Origen no permitido', 403);

    // La llamada con Gemini Live (app de llamada, &motor=gemini): un permiso de corta vida para que el móvil hable directamente
    // con Google sin ver la clave. Vale para empezar una sesión en los 2 minutos siguientes (dos intentos, por si la primera
    // versión de la API falla) y la llamada dura como mucho 30 minutos. Google lo da en v1beta; si esa versión no existe, en v1alpha
    if (ruta === '/llamada/gemini') {
      if (!env.GEMINI_API_KEY) return texto('Falta la clave GEMINI_API_KEY en Cloudflare', 500);
      const t0 = Date.now(), en = ms => new Date(t0 + ms).toISOString();
      const pedido = JSON.stringify({uses: 2, expireTime: en(30 * 60000), newSessionExpireTime: en(2 * 60000)});
      let fallo = 'Google no ha respondido';
      for (const version of ['v1beta', 'v1alpha']) {
        let r;
        try {
          r = await fetch(`https://generativelanguage.googleapis.com/${version}/auth_tokens`, {
            method: 'POST', headers: {'x-goog-api-key': env.GEMINI_API_KEY, 'Content-Type': 'application/json'}, body: pedido
          });
        } catch (e) { fallo = 'Google no ha respondido: ' + e.message; break; }
        const cuerpoR = await r.text();
        if (r.ok) {
          let j = null; try { j = JSON.parse(cuerpoR); } catch (e) {}
          if (j && typeof j.name === 'string' && j.name.startsWith('auth_tokens/'))
            return new Response(JSON.stringify({token: j.name, version}), {headers: {...cors, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store'}});
          fallo = 'Google no ha dado el permiso: respuesta sin nombre'; break;
        }
        fallo = `Google no ha dado el permiso (${r.status}): ` + cuerpoR.slice(0, 200);
        if (r.status !== 404) break;
      }
      return texto(fallo, 502);
    }

    // El panel libre manda la contraseña: con ella puede elegir más modelos y parámetros. Si la manda mal, se dice
    const claveEnviada = req.headers.get('X-Panel-Clave');
    const enPanel = !!(claveEnviada && env.PANEL_CLAVE && claveEnviada === env.PANEL_CLAVE);
    if (claveEnviada && !enPanel && ruta === '/') return texto('Contraseña incorrecta', 401);

    const cuerpo = await req.text();
    if (cuerpo.length > MAX_CUERPO_PANEL) return texto('Demasiado largo', 413);
    let datos;
    try { datos = JSON.parse(cuerpo); } catch (e) { return texto('JSON no válido', 400); }
    if (!enPanel && (datos == null || datos.unidad == null) && cuerpo.length > MAX_CUERPO) return texto('Demasiado largo', 413);

    if (ruta === '/voz') {
      const dicho = typeof datos.texto === 'string' ? datos.texto.trim() : '';
      if (!dicho) return texto('Falta el texto', 400);
      if (dicho.length > MAX_VOZ) return texto('Texto demasiado largo para una locución', 413);
      if (typeof datos.voz !== 'string' || !datos.voz || datos.voz.length > 80) return texto('Falta la voz', 400);
      // Voces de ElevenLabs: «eleven:<id>», con su modelo. El texto va tal cual: con v4 y v3, las acotaciones entre corchetes dirigen la voz
      if (datos.voz.startsWith('eleven:')) {
        const id = datos.voz.slice(7);
        if (!/^[\w-]{1,60}$/.test(id)) return texto('Falta la voz de ElevenLabs', 400);
        const modeloVoz = datos.modelo == null ? MODELOS_VOZ_ELEVEN[0] : datos.modelo;
        if (!MODELOS_VOZ_ELEVEN.includes(modeloVoz)) return texto('Modelo de voz no permitido', 400);
        if (!env.ELEVENLABS_API_KEY) return texto('Falta la clave ELEVENLABS_API_KEY en Cloudflare', 500);
        const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${id}?output_format=mp3_44100_128`, {
          method: 'POST',
          headers: {'xi-api-key': env.ELEVENLABS_API_KEY, 'Content-Type': 'application/json'},
          body: JSON.stringify({text: dicho, model_id: modeloVoz})
        });
        if (!r.ok) return texto('ElevenLabs no ha respondido (' + r.status + '): ' + (await r.text()).slice(0, 300), r.status === 429 ? 429 : 502);
        return new Response(await r.arrayBuffer(), {headers: {...cors, 'Content-Type': 'audio/mpeg'}});
      }
      // Voces de Google: «gemini:Charon». El estilo (cómo habla) va aparte del texto, que se dice tal cual
      if (datos.voz.startsWith('gemini:')) {
        if (!env.GEMINI_API_KEY) return texto('Falta la clave GEMINI_API_KEY', 500);
        const contenido = {type: 'text', text: dicho};
        const estilo = typeof datos.estilo === 'string' ? datos.estilo.trim().slice(0, 300) : '';
        if (estilo) contenido.annotations = [{type: 'speech_metadata', style: estilo}];
        const r = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
          method: 'POST',
          headers: {'x-goog-api-key': env.GEMINI_API_KEY, 'Content-Type': 'application/json'},
          body: JSON.stringify({
            model: env.MODELO_VOZ_GEMINI || MODELO_VOZ_GEMINI,
            input: [{type: 'user_input', content: [contenido]}],
            response_format: {type: 'audio', mime_type: 'audio/wav'},
            generation_config: {speech_config: [{voice: datos.voz.slice(7)}]}
          })
        });
        if (!r.ok) return texto('Gemini no ha respondido (' + r.status + '): ' + (await r.text()).slice(0, 300), r.status === 429 ? 429 : 502);
        const j = await r.json();
        const trozos = (j.steps || []).filter(s => s && s.type === 'model_output').flatMap(s => s.content || []).filter(c => c && c.type === 'audio' && c.data);
        if (!trozos.length) return texto('Gemini no ha devuelto audio', 502);
        let audio = Uint8Array.from(atob(trozos[trozos.length - 1].data), c => c.charCodeAt(0));
        // Si llega PCM sin cabecera (24 kHz, mono, 16 bits), se le pone la de WAV para que el navegador lo lea
        if (String.fromCharCode(...audio.subarray(0, 4)) !== 'RIFF') audio = conCabeceraWav(audio, 24000);
        return new Response(audio, {headers: {...cors, 'Content-Type': 'audio/wav'}});
      }
      if (!env.MISTRAL_API_KEY) return texto('Falta la clave MISTRAL_API_KEY', 500);
      const r = await fetch('https://api.mistral.ai/v1/audio/speech', {
        method: 'POST',
        headers: {'Authorization': 'Bearer ' + env.MISTRAL_API_KEY, 'Content-Type': 'application/json'},
        body: JSON.stringify({model: env.MODELO_VOZ || MODELO_VOZ, input: dicho, voice_id: datos.voz, response_format: 'mp3'})
      });
      if (!r.ok) return texto('Mistral no ha respondido (' + r.status + '): ' + (await r.text()).slice(0, 300), 502);
      const j = await r.json();
      if (!j.audio_data) return texto('Mistral no ha devuelto audio', 502);
      const audio = Uint8Array.from(atob(j.audio_data), c => c.charCodeAt(0));
      return new Response(audio, {headers: {...cors, 'Content-Type': 'audio/mpeg'}});
    }

    if (!env.PERPLEXITY_API_KEY) return texto('Falta la clave', 500);
    // Una unidad del panel libre (la app): manda su modelo y sus ajustes, no lo que pida la página
    let unidad = null;
    if (datos.unidad != null) {
      if (!ID_UNIDAD.test(String(datos.unidad))) return texto('Unidad no válida', 400);
      try { unidad = await leerUnidad(env, String(datos.unidad), datos.previa === true); } catch (e) { return texto(e.message, 502); }
      if (!unidad) return texto('Esa unidad no está publicada', 404);
      const sug = datos.sugerencias === true;
      datos.modelo = sug ? unidad.sugerencias_modelo : unidad.modelo;
      // La guía puede ser otra de las que ofrece la unidad (guias: [{modelo, nombre, desc}], menú «Quién guía»), y solo de esas
      if (sug && typeof datos.guia_modelo === 'string' && Array.isArray(unidad.guias) && unidad.guias.some(g => g && g.modelo === datos.guia_modelo)) datos.modelo = datos.guia_modelo;
      // Con guía (como el Andersen original), la guía piensa y escribe lo que diga la unidad: sus preguntas y lo pendiente
      const guia = sug && unidad.sugerencias_modo === 'guia';
      datos.razonar = sug ? (guia && unidad.sugerencias_razonar) || 'modelo' : (unidad.razonar || 'modelo');
      datos.max_salida = sug ? (guia && Number.isInteger(unidad.sugerencias_max_salida) ? unidad.sugerencias_max_salida : 300) : (Number.isInteger(unidad.max_salida) ? unidad.max_salida : MAX_SALIDA);
      if (sug || typeof unidad.temperatura !== 'number' || datos.temperatura !== unidad.temperatura) delete datos.temperatura;
    }
    const amplio = enPanel || !!unidad;
    const memoria = unidad && !datos.sugerencias && unidad.memoria > 0 ? Math.min(unidad.memoria, MAX_TURNOS_PANEL) : (amplio ? MAX_TURNOS_PANEL : MAX_TURNOS);
    const turnos = Array.isArray(datos.input)
      ? datos.input.filter(t => t && typeof t.content === 'string' && t.content.trim()).slice(-memoria)
          .map(t => ({role: t.role === 'assistant' ? 'assistant' : 'user', content: t.content}))
      : [];
    if (!turnos.length) return texto('Falta la conversación', 400);

    let modelo = (Object.hasOwn(MODELOS, datos.modelo) && MODELOS[datos.modelo]) || env.MODELO || MODELO;
    if (amplio && typeof datos.modelo === 'string' && datos.modelo.includes('/')) {
      if (!MODELOS_PANEL.includes(datos.modelo)) return texto('Modelo no permitido: ' + datos.modelo.slice(0, 60), 400);
      modelo = datos.modelo;
    }
    const tope = amplio ? MAX_SALIDA_PANEL : MAX_SALIDA;
    const salidaPedida = Number.isInteger(datos.max_salida) ? Math.min(Math.max(datos.max_salida, 50), tope) : MAX_SALIDA;
    const base = {model: modelo, max_output_tokens: salidaPedida};
    // Cuánto razona: el que pide la página, el de RAZONAR o ninguno. 'modelo' no lo manda y deja el que traiga el modelo
    if (RAZONES.includes(datos.razonar)) base.reasoning = {effort: datos.razonar};
    else if (datos.razonar !== 'modelo') base.reasoning = {effort: env.RAZONAR || 'none'};
    // Las instrucciones de sistema: la identidad y el contexto de la unidad, tal cual los escribe el panel
    // (las citas a la biblioteca, {{biblioteca:…}}, se sustituyen aquí por su texto: el panel manda la unidad tal cual la edita)
    let instrucciones = typeof datos.instrucciones === 'string' ? datos.instrucciones.trim() : '';
    try { instrucciones = await expandir(env, instrucciones, datos.previa === true || enPanel ? 5000 : 30000); } catch (e) { return texto(e.message, 502); }
    if (instrucciones) base.instructions = instrucciones;
    if (amplio && typeof datos.temperatura === 'number' && datos.temperatura >= 0 && datos.temperatura <= 2) base.temperature = datos.temperatura;
    const extra = {'X-Modelo': modelo, 'X-Instrucciones': 'si'};
    const enTexto = turnos.map(t => (t.role === 'assistant' ? 'Respuesta anterior: ' : '') + t.content).join('\n\n');
    // Por OpenRouter: las mismas instrucciones como mensaje de sistema y la conversación con sus papeles, sin otra capa
    // (no da la respuesta a trozos: si se pide así, llega entera de una vez)
    // Cada turno se guarda en el historial (D1, HISTORIAL) después de responder, sin retrasar la respuesta
    const t0 = Date.now();
    const anotar = resp => {
      if (env.HISTORIAL && ctx) ctx.waitUntil(guardarTurno(env, {req, datos, unidad, enPanel, modelo, base, turnos}, resp.clone(), Date.now() - t0).catch(() => {}));
      return resp;
    };
    if (modelo.startsWith(OPENROUTER)) return anotar(await porOpenRouter(env, cors, modelo.slice(OPENROUTER.length), base, turnos));
    // A trozos: Perplexity manda sucesos (Server-Sent Events) y aquí se pasa solo el texto, tal cual llega, a la página
    if (datos.stream === true) {
      let r = await pedir(env, {...base, input: turnos, stream: true});
      if (r.status === 400 || r.status === 422) r = await pedir(env, {...base, input: enTexto, stream: true});
      if (!r.ok || !r.body) return texto('El modelo no ha respondido (' + r.status + '): ' + (await r.text().catch(() => '')).slice(0, 300), 502);
      const {readable, writable} = new TransformStream(), w = writable.getWriter(), enc = new TextEncoder();
      trozos(r.body, t => w.write(enc.encode(t))).catch(() => {}).finally(() => w.close().catch(() => {}));
      return new Response(readable, {headers: {...cors, ...extra, 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store'}});
    }
    return anotar(await (async () => {
    // Primero, la conversación con sus papeles; si la API no la acepta así, la misma conversación en un solo texto
    let r = await pedir(env, {...base, input: turnos});
    if (r.status === 400 || r.status === 422) {
      const motivo = await r.text().catch(() => '');
      r = await pedir(env, {...base, input: enTexto});
      if (!r.ok) return texto('El modelo no ha respondido (' + r.status + '): ' + (motivo || await r.text().catch(() => '')).slice(0, 400), 502);
    }
    if (!r.ok) return texto('El modelo no ha respondido (' + r.status + '): ' + (await r.text().catch(() => '')).slice(0, 400), 502);

    const j = await r.json();
    const salida = (j.output || []).filter(o => o && o.type === 'message')
      .flatMap(o => o.content || []).filter(c => c && c.type === 'output_text').map(c => c.text).join('') || j.output_text || '';
    // Si no hay texto (p. ej. se le acabaron los tokens razonando), se dice por qué en vez de devolver nada
    if (!salida) return texto('Respuesta vacía del modelo: ' + JSON.stringify({estado: j.status, motivo: j.incomplete_details, tipos: (j.output || []).map(o => o && o.type), uso: j.usage}).slice(0, 600), 502);
    // El modelo que dice la API que ha respondido y lo que ha gastado (tokens), para el panel
    if (typeof j.model === 'string' && j.model) extra['X-Modelo'] = j.model.slice(0, 80);
    if (j.usage) extra['X-Uso'] = JSON.stringify(j.usage).slice(0, 1500);
    return new Response(salida, {headers: {...cors, ...extra, 'Content-Type': 'text/plain; charset=utf-8'}});
    })());
  }
};

// El historial: cada turno (de la pieza o de la guía) en la base D1 «artmedium-historial» (enlace HISTORIAL), para revisar
// las conversaciones y mejorar los prompts. Las instrucciones se guardan una sola vez en «prompts», por su huella
// (SHA-256, 16 caracteres); lo PENDIENTE de la guía, que cambia en cada turno, va aparte y no cuenta en la huella.
// La página puede mandar registro: {conversacion, unidad, tipo} (solo para el historial; no cambia nada de la respuesta)
const MARCA_PENDIENTE = '\n\nCosas que aún no has contado y que podrías dejar caer si viene a cuento';
const cortar = (t, n) => typeof t === 'string' ? t.slice(0, n) : null;
async function guardarTurno(env, {req, datos, unidad, enPanel, modelo, base, turnos}, resp, ms) {
  const reg = datos.registro && typeof datos.registro === 'object' ? datos.registro : {};
  const corto = v => typeof v === 'string' && /^[\w.:-]{1,80}$/.test(v) ? v : null;
  const tipo = corto(reg.tipo) || (datos.sugerencias === true ? 'guia' : 'pieza');
  const nombre = (unidad && unidad.id) || corto(datos.unidad) || corto(reg.unidad);
  let instr = base.instructions || '', pendiente = null;
  const i = instr.indexOf(MARCA_PENDIENTE);
  if (i >= 0) { const m = instr.slice(i).match(/<pendiente>\n?([\s\S]*?)\n?<\/pendiente>/); pendiente = m ? m[1] : instr.slice(i); instr = instr.slice(0, i); }
  const hash = instr ? [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(instr)))].map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 16) : null;
  const respuesta = await resp.text().catch(() => '');
  let uso = {}; try { uso = JSON.parse(resp.headers.get('X-Uso') || '{}'); } catch (e) {}
  const cuento = resp.ok ? (respuesta.match(/\[cuento:\s*([\w-]+)\s*\]/i) || [])[1] || null : null;
  const ultimo = turnos[turnos.length - 1];
  const origen = enPanel ? 'panel' : ((req.headers.get('Origin') || '').replace(/^https?:\/\//, '').slice(0, 80) || null);
  const db = env.HISTORIAL, consultas = [];
  if (hash) consultas.push(db.prepare('INSERT OR IGNORE INTO prompts (hash, unidad, tipo, texto) VALUES (?, ?, ?, ?)').bind(hash, nombre, tipo, instr));
  consultas.push(db.prepare(`INSERT INTO turnos (conversacion, unidad, tipo, origen, previa, modelo, razonar, prompt_hash, pendiente, n_mensajes,
      pregunta, respuesta, cuento, estado, ms, tokens_entrada, tokens_salida, coste) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .bind(corto(reg.conversacion), nombre, tipo, origen, datos.previa === true ? 1 : 0,
      cortar(resp.headers.get('X-Modelo') || modelo, 120), (base.reasoning && base.reasoning.effort) || null, hash, cortar(pendiente, 4000), turnos.length,
      cortar(ultimo && ultimo.content, 20000), cortar(respuesta, 20000), cuento, resp.status, ms,
      Number.isFinite(uso.input_tokens) ? uso.input_tokens : null, Number.isFinite(uso.output_tokens) ? uso.output_tokens : null,
      uso.cost && Number.isFinite(uso.cost.total_cost) ? uso.cost.total_cost : null));
  await db.batch(consultas);
}

// OpenRouter (API de chat): devuelve el texto y, en las cabeceras, el modelo y el proveedor que han respondido y el gasto,
// con los mismos nombres que Perplexity para que el panel lo enseñe igual
async function porOpenRouter(env, cors, modelo, base, turnos) {
  const texto = (t, status = 200) => new Response(t, {status, headers: {...cors, 'Content-Type': 'text/plain; charset=utf-8'}});
  if (!env.OPENROUTER_API_KEY) return texto('Falta la clave OPENROUTER_API_KEY', 500);
  // Claude 5.5 piensa siempre (pensamiento adaptativo): no admite «ninguno» y, sin esfuerzo, piensa en «medio».
  // Por eso «ninguno» y «mínimo» se le piden como «low», lo menos que acepta. A los demás, «mínimo» también es «low»;
  // «ninguno» se dice expresamente, porque algunos (DeepSeek) razonan por defecto si no se les dice nada
  const deClaude = modelo.startsWith('anthropic/');
  const pedido = base.reasoning && base.reasoning.effort;
  const esfuerzo = pedido === 'minimal' || (deClaude && pedido === 'none') ? 'low' : pedido;
  const holgura = HOLGURA_RAZONAR[esfuerzo] || (deClaude ? HOLGURA_RAZONAR.medium : 0);
  const cuerpo = {
    model: modelo,
    max_tokens: base.max_output_tokens + holgura,
    messages: [...(base.instructions ? [{role: 'system', content: base.instructions}] : []), ...turnos]
  };
  if (esfuerzo) cuerpo.reasoning = {effort: esfuerzo, exclude: true};
  if (typeof base.temperature === 'number') cuerpo.temperature = base.temperature;
  const pedirOR = c => fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {'Authorization': 'Bearer ' + env.OPENROUTER_API_KEY, 'Content-Type': 'application/json',
      'HTTP-Referer': 'https://alsase10x.github.io', 'X-Title': 'artmedium'},
    body: JSON.stringify(c)
  });
  let r = await pedirOR(cuerpo);
  // Si el modelo no acepta razonar así, se repite sin razonar
  if (!r.ok && cuerpo.reasoning && (r.status === 400 || r.status === 422)) {
    delete cuerpo.reasoning; cuerpo.max_tokens = base.max_output_tokens + (deClaude ? HOLGURA_RAZONAR.medium : 0);
    r = await pedirOR(cuerpo);
  }
  if (!r.ok) return texto('OpenRouter no ha respondido (' + r.status + '): ' + (await r.text().catch(() => '')).slice(0, 400), 502);
  const j = await r.json();
  const c0 = (j.choices || [])[0];
  const salida = c0 && c0.message && typeof c0.message.content === 'string' ? c0.message.content : '';
  if (!salida) return texto('Respuesta vacía del modelo: ' + JSON.stringify({motivo: c0 && c0.finish_reason, uso: j.usage}).slice(0, 600), 502);
  const extra = {'X-Modelo': (OPENROUTER + (j.model || modelo) + (j.provider ? ' (' + j.provider + ')' : '')).slice(0, 80), 'X-Instrucciones': 'si'};
  const u = j.usage;
  if (u) extra['X-Uso'] = JSON.stringify({
    input_tokens: u.prompt_tokens || 0, output_tokens: u.completion_tokens || 0,
    input_tokens_details: {cached_tokens: (u.prompt_tokens_details && u.prompt_tokens_details.cached_tokens) || 0},
    output_tokens_details: {reasoning_tokens: (u.completion_tokens_details && u.completion_tokens_details.reasoning_tokens) || 0},
    ...(typeof u.cost === 'number' ? {cost: {total_cost: u.cost}} : {})
  }).slice(0, 1500);
  return new Response(salida, {headers: {...cors, ...extra, 'Content-Type': 'text/plain; charset=utf-8'}});
}

const pedir = (env, cuerpo) => fetch('https://api.perplexity.ai/v1/agent', {
  method: 'POST',
  headers: {'Authorization': 'Bearer ' + env.PERPLEXITY_API_KEY, 'Content-Type': 'application/json'},
  body: JSON.stringify(cuerpo)
});

// Lee los sucesos de Perplexity y entrega solo los trozos de texto de la respuesta (response.output_text.delta).
// Un suceso termina en una línea en blanco y puede llegar partido entre dos lecturas
async function trozos(cuerpo, alTexto) {
  const rd = cuerpo.getReader(), dec = new TextDecoder();
  let buf = '';
  for (;;) {
    const {value, done} = await rd.read();
    buf += done ? dec.decode() : dec.decode(value, {stream: true});
    buf = buf.replace(/\r\n?/g, '\n');
    let i;
    while ((i = buf.indexOf('\n\n')) >= 0 || (done && buf.trim() && (i = buf.length) >= 0)) {
      const suceso = buf.slice(0, i); buf = buf.slice(i + 2);
      const datos = suceso.split('\n').filter(l => l.startsWith('data:')).map(l => l.slice(5).replace(/^ /, '')).join('\n');
      if (!datos || datos === '[DONE]') continue;
      let e; try { e = JSON.parse(datos); } catch (x) { continue; }
      if (e && e.type === 'response.output_text.delta' && typeof e.delta === 'string' && e.delta) await alTexto(e.delta);
    }
    if (done) break;
  }
}

// Cabecera WAV para PCM de 16 bits, mono
function conCabeceraWav(pcm, hz) {
  const out = new Uint8Array(44 + pcm.length), v = new DataView(out.buffer);
  const pon = (o, t) => { for (let i = 0; i < t.length; i++) out[o + i] = t.charCodeAt(i); };
  pon(0, 'RIFF'); v.setUint32(4, 36 + pcm.length, true); pon(8, 'WAVE');
  pon(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, hz, true); v.setUint32(28, hz * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  pon(36, 'data'); v.setUint32(40, pcm.length, true);
  out.set(pcm, 44);
  return out;
}
