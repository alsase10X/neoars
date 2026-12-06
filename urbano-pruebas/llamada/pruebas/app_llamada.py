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

def pagina(p, enlace, intermediario='bien', falla=False, tam=(390, 844)):
    """intermediario: 'bien' (responde con UNIDAD y GRUPOS), '404' (la unidad no está publicada) o 'caido' (no responde)."""
    b = p.chromium.launch(executable_path=os.environ.get('CHROME') or None)
    page = b.new_page(viewport={'width': tam[0], 'height': tam[1]}, is_mobile=True, has_touch=True)
    if falla: page.add_init_script('window.__agFalla = true;')
    errores = []
    page.on('pageerror', lambda e: errores.append(str(e)))
    page.errores = errores
    cors = {'Access-Control-Allow-Origin': '*'}
    def api(route):
        if intermediario == 'caido': return route.abort()
        u = route.request.url
        if '/unidad?' in u:
            if intermediario == '404': return route.fulfill(status=404, body='Esa unidad no está publicada', headers=cors)
            return route.fulfill(json=UNIDAD, headers=cors)
        if '/grupos?' in u: return route.fulfill(json=GRUPOS, headers=cors)
        return route.fulfill(status=404, body='', headers=cors)
    page.route(API + '/**', api)
    page.route(SDK, lambda r: r.fulfill(body=FALSA, content_type='application/javascript', headers=cors))
    page.goto(f'http://127.0.0.1:{PUERTO}/urbano-pruebas/llamada/{enlace}')
    return b, page

def estado(page, t, ms=5000):
    page.wait_for_function(f'() => document.querySelector("#elEstado").textContent === {t!r}', timeout=ms)

def enviados(page, n=1):
    page.wait_for_function(f'() => window.__ag && window.__ag.enviados.length === {n}', timeout=5000)
    return page.evaluate('window.__ag')

def sin_errores(page):
    assert not page.errores, page.errores

def prueba_llamada(p):
    b, page = pagina(p, f'?unidad=prueba&agente={AGENTE}')
    expect(page.locator('#suena')).to_be_visible(timeout=10000)
    expect(page.locator('#suNom')).to_have_text('Monumento de prueba')
    page.click('#suSi')
    expect(page.locator('#enLlamada')).to_be_visible()
    expect(page.locator('#elEstado')).to_have_text('Llamando…')
    expect(page.locator('#elSub')).to_have_text('Paseo de Sarasate, Pamplona')
    ag = enviados(page)
    assert ag['opciones']['agentId'] == AGENTE and ag['opciones']['connectionType'] == 'webrtc', ag['opciones']
    assert 'Le has llamado al móvil' in ag['enviados'][0], ag['enviados']
    # Lo que tiene que saber de ahora, antes de hablar (la unidad tiene «ahora»)
    assert len(ag['contextos']) == 1 and ag['contextos'][0].startswith('## Ahora\n') and 'escaneado mi QR' in ag['contextos'][0], ag['contextos']
    # El texto llega antes que la voz: hasta que suena, «Llamando…» y sin subtítulos
    page.evaluate(f"window.__ag.opciones.onMessage({{message:{PRIMERA!r}, role:'agent'}})")
    time.sleep(.2); expect(page.locator('#elEstado')).to_have_text('Llamando…')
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
    expect(page.locator('#suena')).to_be_visible(timeout=10000)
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
    expect(page.locator('#suena')).to_be_visible(timeout=10000)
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
    expect(page.locator('#suena')).to_be_visible(timeout=10000)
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
    expect(page.locator('#suena')).to_be_visible(timeout=10000)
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

def capturas(p, carpeta):
    carpeta.mkdir(parents=True, exist_ok=True)
    for tam, suf in [((390, 844), ''), ((375, 667), '-pequeno')]:
        b, page = pagina(p, f'?unidad=prueba&agente={AGENTE}', tam=tam)
        expect(page.locator('#suena')).to_be_visible(timeout=10000)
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
        if CAPTURAS: capturas(p, CAPTURAS)
