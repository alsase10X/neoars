# Pruebas de la app de llamada (urbano-pruebas/llamada/), con el intermediario y la librería de ElevenLabs simulados:
# no se gasta ni un minuto de ElevenLabs ni se llama al intermediario de verdad.
#
# La dirección de jsDelivr de la librería se desvía a una librería falsa con la misma forma (startSession con sus avisos,
# sendUserMessage, sendContextualUpdate, endSession), y la prueba hace hablar, callar, oír, corregir y colgar al agente.
#
# Necesita Python 3 y Playwright:  pip install playwright && playwright install chromium
# Uso, desde cualquier sitio:       python3 urbano-pruebas/llamada/pruebas/app_llamada.py [--capturas carpeta]
# Con otro Chrome:                  CHROME=/usr/bin/google-chrome python3 …
import contextlib, json, os, re, socket, subprocess, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

REPO = Path(__file__).resolve().parents[3]
U = REPO / 'urbano-pruebas'
CAPTURAS = Path(sys.argv[sys.argv.index('--capturas') + 1]) if '--capturas' in sys.argv else None
API = 'https://artmedium-ia.alberto-studio76.workers.dev'
SDK = 'https://cdn.jsdelivr.net/npm/@elevenlabs/client@1.39.1/+esm'
PUERTO = 8767
AGENTE = 'agent_prueba123456'

# Los datos reales de la web, para las pruebas sin intermediario: una pieza publicada con agente, sus grupos y,
# si la hay, una publicada sin agente
AGENTES = json.loads((U / 'llamada/agentes.json').read_text())
PUBLICADAS = sorted(p.stem for p in (U / 'publicadas').glob('*.json'))
CON_AGENTE = next((i for i in AGENTES if i in PUBLICADAS), None)
SIN_AGENTE = next((i for i in PUBLICADAS if i not in AGENTES), None)
GRUPOS_WEB = json.loads((U / 'grupos.json').read_text()).get('grupos', [])

UNIDAD = {'id': 'prueba', 'nombre': 'Monumento de prueba', 'avatar': 'img/calle/fueros.jpg', 'identidad': 'Soy el monumento.', 'contexto': 'Me pagaron entre muchos.',
          'ahora': True, 'ubicacion': {'lat': 42.81, 'lng': -1.64, 'dir': 'Paseo de Sarasate, Pamplona'}}
GRUPOS = [{'id': 'pamplona', 'nombre': 'Esculturas de Pamplona', 'tema': 'La ciudad', 'n': 3}]

FALSA = """
export const Conversation = { async startSession(o){
  window.__ag = {opciones:o, enviados:[], contextos:[], cerrada:false, cierres:0};
  window.__sesiones = (window.__sesiones || 0) + 1;
  if(window.__agFalla) { const e = new Error('Permission denied'); e.name = 'NotAllowedError'; throw e; }
  const conv = {
    sendUserMessage(t){ window.__ag.enviados.push(t); },
    sendContextualUpdate(t){ window.__ag.contextos.push(t); },
    async endSession(){ window.__ag.cierres++; if(window.__ag.cerrada) return; window.__ag.cerrada = true; o.onDisconnect && o.onDisconnect({reason:'user'}); }
  };
  // Como la de verdad: startSession termina con la conversación ya conectada y escuchando
  await new Promise(r => setTimeout(r, 30));
  o.onConnect && o.onConnect({conversationId:'conv_prueba'});
  o.onModeChange && o.onModeChange({mode:'listening'});
  return conv;
}};
// Como la de verdad, el texto de la pieza llega un poco antes de que empiece a sonar
window.__agHabla = t => { const o = window.__ag.opciones; o.onMessage({message:t, role:'agent', source:'ai'}); o.onModeChange({mode:'speaking'}); };
window.__agCalla = () => window.__ag.opciones.onModeChange({mode:'listening'});
window.__agOye = t => window.__ag.opciones.onMessage({message:t, role:'user', source:'user'});
window.__agCorrige = (a, b) => window.__ag.opciones.onAgentResponseCorrection({original_agent_response:a, corrected_agent_response:b});
window.__agAlinea = (chars, ini, dur) => window.__ag.opciones.onAudioAlignment({chars, char_start_times_ms:ini, char_durations_ms:dur});
window.__agCuelga = () => { window.__ag.cerrada = true; window.__ag.opciones.onDisconnect({reason:'agent'}); };
"""
PRIMERA = 'Hola, soy el Monumento de prueba. Te he llamado porque te he visto mirar la cadena.'
LARGA = 'Me pagó la gente del pueblo, con cuotas de veinticinco céntimos, y cada nombre salió en los periódicos.'

@contextlib.contextmanager
def servidor():
    p = subprocess.Popen([sys.executable, '-m', 'http.server', str(PUERTO)], cwd=REPO, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for _ in range(50):
        with socket.socket() as s:
            if s.connect_ex(('127.0.0.1', PUERTO)) == 0: break
        time.sleep(.1)
    try: yield
    finally: p.terminate()

def pagina(p, enlace, intermediario='bien', falla=False, tam=(390, 844), unidad=None, google=None, permiso=None, locale='es-ES', reloj=False):
    """intermediario: 'bien' (responde con UNIDAD y GRUPOS), '404' (la unidad no está publicada) o 'caido' (no responde)."""
    b = p.chromium.launch(executable_path=os.environ.get('CHROME') or None,
                          args=['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'])
    page = b.new_page(viewport={'width': tam[0], 'height': tam[1]}, is_mobile=True, has_touch=True, locale=locale)
    if falla: page.add_init_script('window.__agFalla = true;')
    # La vibración, apuntada para comprobarla
    page.add_init_script("window.__vib = []; Object.defineProperty(Navigator.prototype, 'vibrate', {configurable: true, value: p => { window.__vib.push(p); return true; }});")
    if reloj: page.clock.install()
    errores = []
    page.on('pageerror', lambda e: errores.append(str(e)))
    page.errores = errores
    cors = {'Access-Control-Allow-Origin': '*'}
    def api(route):
        if intermediario == 'caido': return route.abort()
        u = route.request.url
        if '/unidad?' in u:
            if intermediario == '404': return route.fulfill(status=404, body='Esa unidad no está publicada', headers=cors)
            return route.fulfill(json=unidad or UNIDAD, headers=cors)
        if '/grupos?' in u: return route.fulfill(json=GRUPOS, headers=cors)
        if u.endswith('/llamada/gemini'):
            if route.request.method == 'OPTIONS': return route.fulfill(status=204, headers={**cors, 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Allow-Methods': 'POST'})
            if permiso is None: return route.fulfill(json={'token': 'auth_tokens/prueba', 'version': 'v1beta'}, headers=cors)
            return route.fulfill(status=permiso, body='Google no responde', headers=cors)
        return route.fulfill(status=404, body='', headers=cors)
    page.route(API + '/**', api)
    page.route(SDK, lambda r: r.fulfill(body=FALSA, content_type='application/javascript', headers=cors))
    if google: page.route_web_socket(re.compile(r'^wss://generativelanguage\.googleapis\.com/'), google.servidor)
    page.goto(f'http://127.0.0.1:{PUERTO}/urbano-pruebas/llamada/{enlace}')
    return b, page

def a_sonar(page):
    # La portada y su toque; un momento después, suena
    expect(page.locator('#portada')).to_be_visible(timeout=10000)
    page.click('#poSi')
    expect(page.locator('#suena')).to_be_visible(timeout=5000)

def estado(page, t, ms=5000):
    page.wait_for_function(f'() => document.querySelector("#elEstado").textContent === {t!r}', timeout=ms)

def enviados(page, n=1):
    page.wait_for_function(f'() => window.__ag && window.__ag.enviados.length === {n}', timeout=5000)
    return page.evaluate('window.__ag')

def sin_errores(page):
    assert not page.errores, page.errores

def prueba_llamada(p):
    b, page = pagina(p, f'?unidad=prueba&agente={AGENTE}')
    a_sonar(page)
    expect(page.locator('#suNom')).to_have_text('Monumento de prueba')
    page.click('#suSi')
    expect(page.locator('#enLlamada')).to_be_visible()
    expect(page.locator('#elEstado')).to_have_text('Conectando…')
    expect(page.locator('#elSub')).to_have_text('Paseo de Sarasate, Pamplona')
    ag = enviados(page)
    assert ag['opciones']['agentId'] == AGENTE and ag['opciones']['connectionType'] == 'webrtc', ag['opciones']
    assert 'Le has llamado al móvil' in ag['enviados'][0], ag['enviados']
    # Lo que tiene que saber de ahora, antes de hablar (la unidad tiene «ahora»)
    assert len(ag['contextos']) == 1 and ag['contextos'][0].startswith('## Ahora\n') and 'escaneado mi QR' in ag['contextos'][0], ag['contextos']
    # El texto llega antes que la voz: hasta que suena, «Conectando…» y sin subtítulos
    page.evaluate(f"window.__ag.opciones.onMessage({{message:{PRIMERA!r}, role:'agent'}})")
    time.sleep(.2); expect(page.locator('#elEstado')).to_have_text('Conectando…')
    page.evaluate("window.__ag.opciones.onModeChange({mode:'speaking'})")
    estado(page, 'Hablando…')
    assert 'cadena' not in page.locator('#elCap').inner_text()
    expect(page.locator('#elCap')).to_contain_text('te he visto mirar la cadena', timeout=3000)
    page.evaluate('window.__agCalla()'); estado(page, 'Escuchando…')
    page.evaluate('window.__agOye("¿Quién te pagó?")')
    page.evaluate(f'window.__agHabla({LARGA!r})'); estado(page, 'Hablando…')
    # Interrumpida: se queda lo que llegó a oírse
    page.evaluate(f'window.__agCorrige({LARGA!r}, "Me pagó la gente del pueblo")')
    expect(page.locator('#elCap')).to_have_text('Me pagó la gente del pueblo…')
    page.evaluate('window.__agCalla()'); estado(page, 'Escuchando…')
    # Subtítulos fuera y dentro (se recuerda)
    page.click('#elSubB')
    expect(page.locator('#elSubB')).to_have_attribute('aria-checked', 'false')
    assert page.evaluate('localStorage.getItem("am.llamada.subtitulos")') == '0'
    page.click('#elSubB')
    expect(page.locator('#elSubB')).to_have_attribute('aria-checked', 'true')
    # Colgar: se cierra la conversación y se ve el final, con sus grupos (a la app de pantalla)
    page.click('#elColgar')
    expect(page.locator('#fin')).to_be_visible()
    assert re.fullmatch(r'Llamada terminada · 0:0\d', page.locator('#fiT').inner_text()), page.locator('#fiT').inner_text()
    expect(page.locator('#fiOtraT')).to_have_text('Volver a llamar')
    assert page.evaluate('window.__ag.cierres') == 1
    href = page.locator('#fiGrupos a').first.get_attribute('href')
    assert href.endswith('/urbano-pruebas/?grupo=pamplona'), href
    expect(page.locator('#fiGrupos')).to_contain_text('Esculturas de Pamplona')
    expect(page.locator('#fiGrupos')).to_contain_text('3 piezas')
    assert 'prueba' in json.loads(page.evaluate('localStorage.getItem("am.recorrido")'))
    # Volver a llamar: otra conversación, que sabe lo que ya se dijeron (lo que llegó a oírse, no lo que no)
    page.click('#fiOtra')
    expect(page.locator('#enLlamada')).to_be_visible()
    ag = enviados(page)
    assert page.evaluate('window.__sesiones') == 2
    assert 'te vuelve a llamar' in ag['enviados'][0], ag['enviados']
    ctx = ag['contextos'][0]
    assert '## Lo que ya nos hemos dicho por teléfono' in ctx and 'Visitante: ¿Quién te pagó?' in ctx and 'Yo: Me pagó la gente del pueblo…' in ctx, ctx
    assert 'veinticinco' not in ctx, ctx
    # La pieza cuelga después de hablar: el final normal
    page.evaluate('window.__agHabla("Me tengo que ir, vuelve cuando quieras.")'); estado(page, 'Hablando…')
    page.evaluate('window.__agCuelga()')
    expect(page.locator('#fin')).to_be_visible()
    expect(page.locator('#fiT')).to_contain_text('Llamada terminada')
    sin_errores(page)
    b.close(); print('llamada, colgar y volver a llamar: bien')

def prueba_perdida(p):
    b, page = pagina(p, f'?unidad=prueba&agente={AGENTE}')
    a_sonar(page)
    page.click('#suNo')
    expect(page.locator('#fin')).to_be_visible()
    expect(page.locator('#fiT')).to_have_text('Llamada perdida')
    expect(page.locator('#fiOtraT')).to_have_text('Devolver la llamada')
    assert page.evaluate('window.__sesiones || 0') == 0   # «Ahora no» no abre nada con ElevenLabs
    page.click('#fiOtra')
    ag = enviados(page)
    assert 'te devuelve la llamada' in ag['enviados'][0], ag['enviados']
    # Se corta antes de que hable: no se pudo conectar, y se repite igual
    page.evaluate('window.__agCuelga()')
    expect(page.locator('#fiT')).to_have_text('No se ha podido conectar')
    expect(page.locator('#fiOtraT')).to_have_text('Volver a intentarlo')
    page.click('#fiOtra')
    ag = enviados(page)
    assert 'te devuelve la llamada' in ag['enviados'][0], ag['enviados']
    sin_errores(page)
    b.close(); print('llamada perdida y devolverla: bien')

def prueba_sin_intermediario(p):
    # El intermediario no responde (bloqueado o caído): la pieza de esta web, su agente de agentes.json y los grupos de esta web
    if not CON_AGENTE: print('sin intermediario: ninguna pieza publicada tiene agente, no se prueba'); return
    u = json.loads((U / f'publicadas/{CON_AGENTE}.json').read_text())
    grupos = [g for g in GRUPOS_WEB if CON_AGENTE in (g.get('unidades') or []) and (g.get('cliente') or '') == (u.get('cliente') or '')]
    b, page = pagina(p, f'?unidad={CON_AGENTE}', intermediario='caido')
    a_sonar(page)
    expect(page.locator('#suNom')).to_have_text(u.get('nombre') or CON_AGENTE)
    page.click('#suSi')
    ag = enviados(page)
    assert ag['opciones']['agentId'] == AGENTES[CON_AGENTE], ag['opciones']
    page.click('#elColgar')
    expect(page.locator('#fin')).to_be_visible()
    if grupos: expect(page.locator('#fiGrupos')).to_contain_text(grupos[0]['nombre'])
    else: expect(page.locator('#fiGrupos')).to_be_hidden()
    sin_errores(page)
    b.close(); print('sin intermediario: bien')

def prueba_avisos(p):
    casos = [(f'?unidad=no-existe&agente={AGENTE}', '404', 'todavía no está publicada'), ('', 'bien', 'Falta la pieza')]
    if SIN_AGENTE: casos.insert(0, (f'?unidad={SIN_AGENTE}', 'caido', 'todavía no tiene llamada'))
    for enlace, inter, texto in casos:
        b, page = pagina(p, enlace, intermediario=inter)
        expect(page.locator('#aviso')).to_be_visible(timeout=10000)
        expect(page.locator('#avT')).to_contain_text(texto)
        sin_errores(page)
        b.close()
    print('avisos: bien')

def prueba_microfono(p):
    b, page = pagina(p, f'?unidad=prueba&agente={AGENTE}', falla=True)
    a_sonar(page)
    page.click('#suSi')
    expect(page.locator('#fin')).to_be_visible()
    expect(page.locator('#fiT')).to_have_text('No se ha podido conectar')
    expect(page.locator('#fiQ')).to_contain_text('micrófono')
    expect(page.locator('#fiOtraT')).to_have_text('Volver a intentarlo')
    sin_errores(page)
    b.close(); print('sin micrófono: bien')

def prueba_subtitulos(p):
    # Con la alineación de ElevenLabs, letra a letra según suena; sin ella, el texto entero al poco de empezar a hablar
    b, page = pagina(p, f'?unidad=prueba&agente={AGENTE}')
    a_sonar(page)
    page.click('#suSi'); enviados(page)
    texto = 'Hola, soy el Monumento.'
    page.evaluate(f'window.__agHabla({texto!r})')
    time.sleep(.3)
    assert 'Monumento' not in page.locator('#elCap').inner_text()
    chars = list(texto); ini = [i * 60 for i in range(len(chars))]; dur = [60] * len(chars)
    page.evaluate(f'window.__agAlinea({chars!r}, {ini!r}, {dur!r})')
    time.sleep(.55)
    medio = page.locator('#elCap').inner_text()
    assert medio.startswith('Hola') and 'Monumento' not in medio, medio
    time.sleep(1.4)
    expect(page.locator('#elCap')).to_have_text(texto)
    page.evaluate('window.__agCalla()')
    otro = 'Me pagó la gente del pueblo.'
    page.evaluate(f'window.__agHabla({otro!r})')
    time.sleep(.3)
    assert 'pueblo' not in page.locator('#elCap').inner_text()
    expect(page.locator('#elCap')).to_have_text(otro, timeout=3000)
    sin_errores(page)
    b.close(); print('subtítulos con la voz: bien')

# ======================= El motor Gemini Live (&motor=gemini) =======================
# Un Google falso: recibe lo que manda la app por WebSocket y le contesta con audio (PCM a 24 kHz) y texto
import base64, math, struct
UNIDAD_GEMINI = {**UNIDAD, 'voz_de': 'gemini', 'voz_id': 'Charon', 'voz_estilo': 'Castilian Spanish accent from Spain.'}

class Google:
    def __init__(self, rechazar=()):
        self.ws, self.urls, self.recibidos, self.rechazar, self.cerradas = None, [], [], set(rechazar), 0
    def servidor(self, ws):
        self.urls.append(ws.url)
        if any(f'.{v}.' in ws.url for v in self.rechazar):
            # Como Google: acepta la conexión y la cierra al recibir el setup (cerrarla dentro del manejador bloquea Playwright)
            ws.on_message(lambda m: ws.close(code=1008, reason='models/gemini-4-live is not found for this API version')); return
        self.ws = ws
        def llega(m):
            d = json.loads(m if isinstance(m, str) else m.decode())
            self.recibidos.append(d)
            if 'setup' in d: ws.send(json.dumps({'setupComplete': {}}).encode())   # Google manda binario
        ws.on_message(llega)
        ws.on_close(lambda *a: setattr(self, 'cerradas', self.cerradas + 1))
    def setups(self): return [d['setup'] for d in self.recibidos if 'setup' in d]
    def textos(self): return [d['realtimeInput']['text'] for d in self.recibidos if 'text' in d.get('realtimeInput', {})]
    def audios(self): return [d['realtimeInput']['audio'] for d in self.recibidos if 'audio' in d.get('realtimeInput', {})]
    def manda(self, **sc): self.ws.send(json.dumps({'serverContent': sc}).encode())
    def habla(self, texto, segundos):
        n = int(24000 * segundos)
        pcm = b''.join(struct.pack('<h', int(8000 * math.sin(2 * math.pi * 220 * i / 24000))) for i in range(n))
        self.manda(modelTurn={'parts': [{'inlineData': {'mimeType': 'audio/pcm;rate=24000', 'data': base64.b64encode(pcm).decode()}}]}, outputTranscription={'text': texto})

# Con Playwright síncrono, lo que llega del WebSocket solo se atiende mientras se le está pidiendo algo: se espera con la página
ESPERA = {'page': None}
def espera(cond, s=5, msg=''):
    t = time.time()
    while time.time() - t < s:
        if cond(): return
        ESPERA['page'].wait_for_timeout(50)
    raise AssertionError(msg or 'no ha pasado a tiempo')

def prueba_gemini(p):
    G = Google()
    b, page = pagina(p, '?unidad=prueba&motor=gemini', unidad=UNIDAD_GEMINI, google=G); ESPERA['page'] = page
    a_sonar(page)   # sin agente: con Gemini no hace falta
    t0 = time.time(); page.click('#suSi')
    expect(page.locator('#enLlamada')).to_be_visible()
    espera(lambda: G.setups(), 6, 'no llega el setup')
    assert time.time() - t0 < 3, 'tarda demasiado en conectar (¿falla la conexión de llamada para el eco?)'
    assert '.v1beta.GenerativeService.BidiGenerateContentConstrained?access_token=auth_tokens/prueba' in G.urls[0], G.urls
    su = G.setups()[0]
    assert su['model'] == 'models/gemini-4-live', su['model']
    assert su['generationConfig']['responseModalities'] == ['AUDIO']
    assert su['generationConfig']['speechConfig']['voiceConfig']['prebuiltVoiceConfig']['voiceName'] == 'Charon'
    assert su['inputAudioTranscription'] == {} and su['outputAudioTranscription'] == {}
    ins = su['systemInstruction']['parts'][0]['text']
    for trozo in ['Soy el monumento.', 'Me pagaron entre muchos.', '## Al teléfono\nHe llamado yo', '## Cómo suena mi voz\nCastilian Spanish accent from Spain.', '## Ahora\n']:
        assert trozo in ins, (trozo, ins)
    # Después, el aviso de cómo empieza y el micrófono: 100 ms a 16 kHz y 16 bits = 3200 bytes por trozo
    espera(lambda: G.textos(), 3, 'no llega el aviso')
    assert 'Le has llamado al móvil' in G.textos()[0], G.textos()
    espera(lambda: len(G.audios()) >= 3, 4, 'no llega el micrófono')
    a = G.audios()[0]
    assert a['mimeType'] == 'audio/pcm;rate=16000' and len(base64.b64decode(a['data'])) == 3200, (a['mimeType'], len(a['data']))
    expect(page.locator('#elEstado')).to_have_text('Conectando…')
    # Habla: «Hablando…» mientras suena, con su subtítulo; al acabar el audio, «Escuchando…»
    G.habla(' Hola, soy el monumento de prueba.', .7); G.manda(turnComplete=True)
    estado(page, 'Hablando…', 3000)
    expect(page.locator('#elCap')).to_have_text('Hola, soy el monumento de prueba.', timeout=2000)
    estado(page, 'Escuchando…', 3000)
    # El visitante pregunta; la pieza empieza una respuesta larga y se le interrumpe: se calla al momento y se queda lo que sonó
    G.manda(inputTranscription={'text': ' ¿Quién te'}); G.manda(inputTranscription={'text': ' pagó?'})
    G.habla(' Me pagó la gente del pueblo,', .6); G.habla(' con cuotas de veinticinco céntimos.', 3)
    estado(page, 'Hablando…', 3000)
    # (cada trozo de texto sale cuando empieza a sonar su audio; Google los manda pequeños, aquí son grandes: se corta en el primero)
    page.wait_for_timeout(250)
    G.manda(interrupted=True)
    t = time.time(); estado(page, 'Escuchando…', 2000); assert time.time() - t < .5, 'no se calla al momento'
    cap = page.locator('#elCap').inner_text()
    assert cap.endswith('…') and 'veinticinco' not in cap, cap
    # Subtítulos fuera y dentro, como con ElevenLabs
    page.click('#elSubB'); expect(page.locator('#elSubB')).to_have_attribute('aria-checked', 'false'); page.click('#elSubB')
    # Colgar: se cierra la conexión con Google
    page.click('#elColgar')
    expect(page.locator('#fin')).to_be_visible()
    expect(page.locator('#fiT')).to_contain_text('Llamada terminada')
    espera(lambda: G.cerradas >= 1, 3, 'no se cierra la conexión con Google')
    # Volver a llamar: otra sesión que sabe lo que ya se dijeron (lo que sonó, no lo que no)
    G.recibidos.clear(); page.click('#fiOtra')
    espera(lambda: G.setups(), 6, 'no llega el segundo setup')
    ins = G.setups()[0]['systemInstruction']['parts'][0]['text']
    assert '## Lo que ya nos hemos dicho por teléfono' in ins and 'Visitante: ¿Quién te pagó?' in ins and 'Yo: Me pagó la gente del pueblo,' in ins, ins
    assert 'veinticinco' not in ins, ins
    espera(lambda: G.textos(), 3); assert 'te vuelve a llamar' in G.textos()[0], G.textos()
    # Google cuelga después de que la pieza hable: el final de siempre
    G.habla(' Hola otra vez.', .3); estado(page, 'Hablando…', 3000)
    G.ws.close(code=1000, reason='')
    expect(page.locator('#fin')).to_be_visible(timeout=3000)
    expect(page.locator('#fiT')).to_contain_text('Llamada terminada')
    sin_errores(page)
    b.close(); print('gemini: llamada, interrumpir, colgar y volver a llamar: bien')

def prueba_gemini_versiones(p):
    # Google rechaza la versión del permiso: se prueba la otra
    G = Google(rechazar=['v1beta'])
    b, page = pagina(p, '?unidad=prueba&motor=gemini&modelo=3.8&voz=Kore', unidad=UNIDAD_GEMINI, google=G); ESPERA['page'] = page
    a_sonar(page)
    page.click('#suSi')
    espera(lambda: G.setups(), 6, 'no llega el setup por v1alpha')
    assert '.v1beta.' in G.urls[0] and '.v1alpha.' in G.urls[1], G.urls
    su = G.setups()[0]
    assert su['model'] == 'models/gemini-3.8-live' and su['generationConfig']['speechConfig']['voiceConfig']['prebuiltVoiceConfig']['voiceName'] == 'Kore', su
    assert '## Cómo suena mi voz' not in su['systemInstruction']['parts'][0]['text']   # el acento es el de la voz de la unidad, no el de otra
    page.click('#elColgar'); expect(page.locator('#fin')).to_be_visible()
    b.close()
    # Rechaza las dos: no se puede conectar, y se dice lo que ha dicho Google
    G = Google(rechazar=['v1beta', 'v1alpha'])
    b, page = pagina(p, '?unidad=prueba&motor=gemini', unidad=UNIDAD_GEMINI, google=G); ESPERA['page'] = page
    a_sonar(page); page.click('#suSi')
    expect(page.locator('#fiT')).to_have_text('No se ha podido conectar', timeout=6000)
    expect(page.locator('#fiQ')).to_contain_text('is not found')
    sin_errores(page); b.close()
    # El intermediario no da el permiso
    G = Google()
    b, page = pagina(p, '?unidad=prueba&motor=gemini', unidad=UNIDAD_GEMINI, google=G, permiso=500); ESPERA['page'] = page
    a_sonar(page); page.click('#suSi')
    expect(page.locator('#fiT')).to_have_text('No se ha podido conectar', timeout=6000)
    expect(page.locator('#fiQ')).to_contain_text('Google no ha dado permiso')
    assert not G.urls
    sin_errores(page); b.close()
    # Sin la conexión de llamada para el eco (&eco=directo): suena igual
    G = Google()
    b, page = pagina(p, '?unidad=prueba&motor=gemini&eco=directo', unidad=UNIDAD_GEMINI, google=G); ESPERA['page'] = page
    a_sonar(page); page.click('#suSi')
    espera(lambda: G.textos(), 6)
    G.habla(' Hola.', .4); estado(page, 'Hablando…', 3000); estado(page, 'Escuchando…', 3000)
    sin_errores(page); b.close()
    print('gemini: versiones, fallos y eco directo: bien')

def prueba_portada(p):
    # La portada: la pieza, el idioma del móvil, el aviso de IA; el toque, la espera, el timbre y la vibración; contestar los para
    b, page = pagina(p, f'?unidad=prueba&agente={AGENTE}')
    expect(page.locator('#portada')).to_be_visible(timeout=10000)
    expect(page.locator('#poNom')).to_have_text('Monumento de prueba')
    expect(page.locator('#portada')).to_contain_text('inteligencia artificial')
    expect(page.locator('#poLenguas [data-l=es]')).to_have_attribute('aria-pressed', 'true')
    page.click('#poSi')
    expect(page.locator('#poSiT')).to_have_text('Esperando la llamada…')
    expect(page.locator('#suena')).to_be_visible(timeout=5000)
    vib = page.evaluate('window.__vib')
    assert vib and vib[0][:4] == [400, 200, 400, 2000], vib
    page.click('#suSi'); enviados(page)
    assert page.evaluate('window.__vib')[-1] == 0, page.evaluate('window.__vib')   # deja de vibrar al contestar
    sin_errores(page); b.close()
    # Sin contestar en 30 s: llamada perdida
    b, page = pagina(p, f'?unidad=prueba&agente={AGENTE}', reloj=True)
    expect(page.locator('#portada')).to_be_visible(timeout=10000)
    page.click('#poSi'); page.clock.run_for(1600)
    expect(page.locator('#suena')).to_be_visible()
    page.clock.run_for(31000)
    expect(page.locator('#fiT')).to_have_text('Llamada perdida')
    assert page.evaluate('window.__vib')[-1] == 0
    sin_errores(page); b.close()
    print('portada, timbre y llamada perdida: bien')

def prueba_ingles(p):
    # Un móvil en inglés: la app en inglés y la pieza le habla en inglés (ElevenLabs: el idioma del agente, solo para esa llamada)
    b, page = pagina(p, f'?unidad=prueba&agente={AGENTE}', locale='en-GB')
    expect(page.locator('#portada')).to_be_visible(timeout=10000)
    expect(page.locator('#poSiT')).to_have_text('Get the call')
    expect(page.locator('#poLenguas [data-l=en]')).to_have_attribute('aria-pressed', 'true')
    page.click('#poSi'); expect(page.locator('#suQ')).to_have_text('is calling you…', timeout=5000)
    page.click('#suSi')
    expect(page.locator('#elEstado')).to_have_text('Connecting…')
    ag = enviados(page)
    assert ag['opciones'].get('overrides') == {'agent': {'language': 'en'}}, ag['opciones'].get('overrides')
    ctx = ag['contextos'][0]
    assert '## Idioma\nQuien me escucha ha elegido hablar en inglés: le hablo en inglés.' in ctx and 'Su móvil está en inglés' in ctx, ctx
    page.click('#elColgar'); expect(page.locator('#fiT')).to_contain_text('Call ended')
    expect(page.locator('#fiOtraT')).to_have_text('Call again')
    sin_errores(page); b.close()
    # Un móvil en español que elige inglés: se recuerda; y al volver al español, ni idioma ni cambio del agente
    b, page = pagina(p, f'?unidad=prueba&agente={AGENTE}')
    expect(page.locator('#portada')).to_be_visible(timeout=10000)
    page.click('#poLenguas [data-l=en]'); expect(page.locator('#poSiT')).to_have_text('Get the call')
    page.reload(); expect(page.locator('#poLenguas [data-l=en]')).to_have_attribute('aria-pressed', 'true', timeout=10000)
    page.click('#poLenguas [data-l=es]'); expect(page.locator('#poSiT')).to_have_text('Recibir la llamada')
    page.click('#poSi'); expect(page.locator('#suena')).to_be_visible(timeout=5000); page.click('#suSi')
    ag = enviados(page)
    assert 'overrides' not in ag['opciones'] and '## Idioma' not in ag['contextos'][0], ag['contextos']
    sin_errores(page); b.close()
    # Con Gemini, en inglés: la línea del idioma y sin el acento de España de su voz
    G = Google()
    b, page = pagina(p, '?unidad=prueba&motor=gemini', unidad=UNIDAD_GEMINI, google=G, locale='en-US'); ESPERA['page'] = page
    a_sonar(page); page.click('#suSi')
    espera(lambda: G.setups(), 6, 'no llega el setup')
    ins = G.setups()[0]['systemInstruction']['parts'][0]['text']
    assert '## Idioma\nQuien me escucha ha elegido hablar en inglés' in ins and '## Cómo suena mi voz' not in ins, ins
    page.click('#elColgar'); sin_errores(page); b.close()
    print('idioma: bien')

def prueba_voces(p):
    # Una voz por proveedor (panel): la llamada usa la del motor que habla, aunque la pantalla suene con otra
    U2 = {**UNIDAD, 'voz_de': 'elevenlabs', 'voz_id': 'voz_eleven_prueba', 'voz_estilo': 'Voz serena, de mujer.',
          'voces': {'elevenlabs': {'id': 'voz_eleven_prueba', 'modelo': 'eleven_v4'}, 'gemini': {'id': 'Leda', 'estilo': 'Voz serena, de mujer.'}}}
    # ElevenLabs: su voz, solo para esta llamada; en inglés, también el idioma
    for loc, esperado in [('es-ES', {'tts': {'voiceId': 'voz_eleven_prueba'}}),
                          ('en-GB', {'agent': {'language': 'en'}, 'tts': {'voiceId': 'voz_eleven_prueba'}})]:
        b, page = pagina(p, f'?unidad=prueba&agente={AGENTE}', unidad=U2, locale=loc)
        a_sonar(page); page.click('#suSi')
        ag = enviados(page)
        assert ag['opciones'].get('overrides') == esperado, (loc, ag['opciones'].get('overrides'))
        page.click('#elColgar'); sin_errores(page); b.close()
    # Gemini: su voz de Gemini y su estilo, aunque la pantalla suene con ElevenLabs
    G = Google()
    b, page = pagina(p, '?unidad=prueba&motor=gemini', unidad=U2, google=G); ESPERA['page'] = page
    a_sonar(page); page.click('#suSi')
    espera(lambda: G.setups(), 6, 'no llega el setup')
    su = G.setups()[0]
    assert su['generationConfig']['speechConfig']['voiceConfig']['prebuiltVoiceConfig']['voiceName'] == 'Leda', su
    assert '## Cómo suena mi voz\nVoz serena, de mujer.' in su['systemInstruction']['parts'][0]['text']
    page.click('#elColgar'); sin_errores(page); b.close()
    # &voz= manda sobre la de la unidad, y sin su estilo
    G = Google()
    b, page = pagina(p, '?unidad=prueba&motor=gemini&voz=Puck', unidad=U2, google=G); ESPERA['page'] = page
    a_sonar(page); page.click('#suSi')
    espera(lambda: G.setups(), 6, 'no llega el setup')
    su = G.setups()[0]
    assert su['generationConfig']['speechConfig']['voiceConfig']['prebuiltVoiceConfig']['voiceName'] == 'Puck', su
    assert '## Cómo suena mi voz' not in su['systemInstruction']['parts'][0]['text']
    page.click('#elColgar'); sin_errores(page); b.close()
    # Sin voz de ElevenLabs (unidad de antes, con Gemini en pantalla): el agente habla con la suya
    b, page = pagina(p, f'?unidad=prueba&agente={AGENTE}', unidad=UNIDAD_GEMINI)
    a_sonar(page); page.click('#suSi')
    assert 'overrides' not in enviados(page)['opciones']
    page.click('#elColgar'); sin_errores(page); b.close()
    print('una voz por proveedor: bien')

def capturas(p, carpeta):
    carpeta.mkdir(parents=True, exist_ok=True)
    for tam, suf in [((390, 844), ''), ((375, 667), '-pequeno')]:
        b, page = pagina(p, f'?unidad=prueba&agente={AGENTE}', tam=tam)
        expect(page.locator('#portada')).to_be_visible(timeout=10000)
        time.sleep(.8); page.screenshot(path=str(carpeta / f'0-portada{suf}.png'))
        page.click('#poSi'); expect(page.locator('#suena')).to_be_visible(timeout=5000)
        time.sleep(1.2); page.screenshot(path=str(carpeta / f'1-suena{suf}.png'))
        page.click('#suSi'); enviados(page)
        page.evaluate(f'window.__agHabla({PRIMERA!r})'); time.sleep(1.6)
        page.screenshot(path=str(carpeta / f'2-hablando{suf}.png'))
        page.evaluate('window.__agCalla()'); time.sleep(.8)
        page.screenshot(path=str(carpeta / f'3-escuchando{suf}.png'))
        page.click('#elColgar'); time.sleep(.5)
        page.screenshot(path=str(carpeta / f'4-fin{suf}.png'))
        b.close()
    print('capturas en', carpeta)

if __name__ == '__main__':
    with servidor(), sync_playwright() as p:
        prueba_llamada(p)
        prueba_perdida(p)
        prueba_sin_intermediario(p)
        prueba_avisos(p)
        prueba_microfono(p)
        prueba_subtitulos(p)
        prueba_gemini(p)
        prueba_gemini_versiones(p)
        prueba_portada(p)
        prueba_ingles(p)
        prueba_voces(p)
        if CAPTURAS: capturas(p, CAPTURAS)
