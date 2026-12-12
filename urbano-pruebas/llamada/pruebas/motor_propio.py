# Pruebas del motor propio de la app de llamada (&motor=propio): el selector de prueba de la portada (modelo, voz y guía), la
# versión original de Andersen con su prompt y su guía tal cual, la nota PENDIENTE inyectada en el turno siguiente, la voz
# apagada (subtítulos a ritmo de lectura), las PREGUNTAS de la guía como botones, la voz de Gemini por /voz, cortar tocando el retrato y el contador 00:00.
# El intermediario, la voz y el reconocimiento de voz del navegador están simulados: no se gasta nada.
#
# Uso: python3 urbano-pruebas/llamada/pruebas/motor_propio.py   (con otro Chrome: CHROME=/usr/bin/google-chrome …)
import io, json, os, sys, wave
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
sys.path.insert(0, str(Path(__file__).parent))
from app_llamada import servidor, a_sonar, estado, API, PUERTO, U

PROMPT = (U / 'andersen-original/prompt.txt').read_text()
GUIA = (U / 'andersen-original/guia.txt').read_text()
UNIDAD = json.loads((U / 'publicadas/andersen-original.json').read_text())
AVISO = '(Alguien se ha parado delante y ha escaneado tu QR. Le has llamado al móvil y acaba de contestar.)'
R1 = 'Aquí me siento con un patito y un libro abierto. Nací en Odense, hijo de un zapatero.'
R2 = 'El patito está ahí porque le leo su cuento. Nada viaja más ligero que el pensamiento.'
INY = '\n\nCosas que aún no has contado y que podrías dejar caer si viene a cuento (no tienes por qué usarlas):\n<pendiente>\nLa cuerda en la maleta por miedo al fuego.\nLa visita a Dickens.\n</pendiente>'

SR = """
window.__sr = {starts:0, actual:null};
class SRFalso { start(){ __sr.starts++; __sr.actual = this; } abort(){ if(__sr.actual === this) __sr.actual = null; setTimeout(() => this.onend && this.onend(), 0); } stop(){ this.abort(); } }
window.SpeechRecognition = window.webkitSpeechRecognition = SRFalso;
window.__oye = t => { const r = __sr.actual; __sr.actual = null; const x = [{transcript:t}]; x.isFinal = true; r.onresult({results:[x]}); r.onend(); };
"""

def wav():
    b = io.BytesIO()
    with wave.open(b, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(24000); w.writeframes(b'\0\0' * 24000 * 3)
    return b.getvalue()

def pagina(p, enlace, clave=True):
    b = p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--autoplay-policy=no-user-gesture-required'])
    page = b.new_page(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True, locale='es-ES')
    page.add_init_script(SR)
    if clave: page.add_init_script("localStorage.setItem('am.panel.clave', 'clave-de-prueba')")
    page.errores = []; page.on('pageerror', lambda e: page.errores.append(str(e)))
    page.ia = []; page.voz = []
    cors = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Expose-Headers': 'X-Uso, X-Modelo'}
    def api(route):
        r = route.request
        if r.method == 'OPTIONS': return route.fulfill(status=204, headers=cors)
        u = r.url
        if '/unidad?' in u: return route.fulfill(json=UNIDAD, headers=cors)
        if '/grupos?' in u: return route.fulfill(json=[], headers=cors)
        if u.endswith('/voz'):
            page.voz.append(json.loads(r.post_data)); return route.fulfill(body=wav(), headers={**cors, 'Content-Type': 'audio/wav'})
        if u.rstrip('/') == API:
            d = json.loads(r.post_data); d['_clave'] = r.headers.get('x-panel-clave'); page.ia.append(d)
            if d['instrucciones'] == GUIA:
                t = 'PREGUNTAS:\n- ¿Por qué un patito?\n\nPENDIENTE:\n- La cuerda en la maleta por miedo al fuego.\n- La visita a Dickens.'
            else:
                t = R1 if len(d['input']) == 1 else R2
            return route.fulfill(body=t, headers={**cors, 'X-Uso': json.dumps({'cost': {'total_cost': 0.004}})})
        return route.fulfill(status=404, body='', headers=cors)
    page.route(API + '/**', api); page.route(API, api)
    page.goto(f'http://127.0.0.1:{PUERTO}/urbano-pruebas/llamada/{enlace}')
    return b, page

def cap(page): return page.locator('#elCap').text_content()

def prueba_original_sin_voz(p):
    b, page = pagina(p, '?unidad=andersen-original&motor=propio')
    expect(page.locator('#poPrueba')).to_be_visible(timeout=10000)
    assert page.locator('#prVoz').input_value() == '', 'la voz empieza apagada'
    assert page.locator('#prModelo').input_value() == 'openrouter:anthropic/claude-sonnet-5.5'
    opciones = page.locator('#prModelo option').all_text_contents()
    assert opciones == ['Claude Sonnet 5.5', 'Claude Haiku 5.5', 'Claude Opus 5.5', 'DeepSeek V4.1 Flash'], opciones
    assert page.locator('#prClaveL').is_hidden()
    assert page.locator('#poNom').text_content() == 'Hans Christian Andersen'
    a_sonar(page); page.click('#suSi')
    page.wait_for_function('() => document.querySelector("#elCap").textContent.length > 0', timeout=5000)
    d = page.ia[0]
    assert d['instrucciones'] == PROMPT, 'el prompt va tal cual'
    assert d['input'] == [{'role': 'user', 'content': AVISO}], d['input']
    assert (d['modelo'], d['razonar'], d['max_salida'], d['_clave']) == ('openrouter:anthropic/claude-sonnet-5.5', 'none', 1500, 'clave-de-prueba')
    estado(page, 'Hablando…')
    expect(page.locator('#elTiempo')).to_have_class('el-tiempo corre')
    assert R1.startswith(cap(page)) and cap(page) != R1, 'sin voz, el texto sale poco a poco: ' + cap(page)
    estado(page, 'Escuchando…', 8000)
    assert cap(page) == R1
    t = page.locator('#elTiempo').text_content(); assert t.startswith('00:0'), t
    # La guía: su prompt tal cual, con la conversación sin el aviso
    g = next(x for x in page.ia if x['instrucciones'] == GUIA)
    assert g['modelo'] == 'openrouter:anthropic/claude-haiku-5.5' and g['max_salida'] == 500
    assert g['input'][0]['content'] == f'Tus notas anteriores:\n(ninguna)\n\nConversación:\nAndersen: {R1}', g['input'][0]['content']
    page.wait_for_function('() => window.__sr.actual', timeout=3000)
    page.evaluate('__oye("¿Por qué tienes un patito?")')
    estado(page, 'Pensando…', 3000)
    page.wait_for_function(f'() => document.querySelector("#elCap").textContent.length > 0 && !document.querySelector("#elCap").textContent.startsWith("—")', timeout=5000)
    d2 = [x for x in page.ia if x['instrucciones'] != GUIA][1]
    assert d2['instrucciones'] == PROMPT + INY, 'lo PENDIENTE, al final del prompt'
    assert d2['input'] == [{'role': 'user', 'content': AVISO}, {'role': 'assistant', 'content': R1}, {'role': 'user', 'content': '¿Por qué tienes un patito?'}]
    page.click('#elColgar')
    expect(page.locator('#fin')).to_be_visible()
    q = page.locator('#fiQ').text_content()
    assert q.startswith('Prueba: Claude Sonnet 5.5 · voz apagada · con guía ·') and 'céntimos' in q, q
    assert page.evaluate('window.__sr.actual') is None
    assert page.voz == [], 'sin voz no se pide voz'
    assert not page.errores, page.errores
    b.close()

def prueba_gemini_y_cortar(p):
    b, page = pagina(p, '?unidad=andersen-original&motor=propio')
    expect(page.locator('#poPrueba')).to_be_visible(timeout=10000)
    page.select_option('#prVoz', 'gemini:Charon'); page.select_option('#prModelo', 'openrouter:deepseek/deepseek-v4.1-flash'); page.select_option('#prGuia', 'no')
    a_sonar(page); page.click('#suSi')
    estado(page, 'Hablando…', 8000)
    assert page.voz[0] == {'texto': R1, 'voz': 'gemini:Charon', 'estilo': 'Castilian Spanish accent from Spain.'}, page.voz
    assert page.ia[0]['modelo'] == 'openrouter:deepseek/deepseek-v4.1-flash'
    page.wait_for_timeout(800)
    page.click('#enLlamada .el-r')
    estado(page, 'Escuchando…', 2000)
    assert cap(page).endswith('…') and len(cap(page)) < len(R1), 'se queda lo que llegó a salir: ' + cap(page)
    page.evaluate('__oye("Sigue")')
    page.wait_for_function('() => window.__sr.starts >= 1', timeout=2000); page.wait_for_timeout(500)
    ias = [x for x in page.ia if x['instrucciones'] != GUIA]
    assert len(ias) == 2 and ias[1]['input'][1]['content'].endswith('…') and ias[1]['instrucciones'] == PROMPT, ias[1]
    assert all(x['instrucciones'] != GUIA for x in page.ia), 'sin guía'
    # Se recuerda lo elegido
    page.click('#elColgar'); page.reload()
    expect(page.locator('#poPrueba')).to_be_visible(timeout=10000)
    assert page.locator('#prVoz').input_value() == 'gemini:Charon' and page.locator('#prGuia').input_value() == 'no'
    assert not page.errores, page.errores
    b.close()

def prueba_preguntas(p):
    b, page = pagina(p, '?unidad=andersen-original&motor=propio')
    expect(page.locator('#prPreg')).to_be_visible(timeout=10000)
    assert page.locator('#prPreg').input_value() == 'si'
    a_sonar(page); page.click('#suSi')
    expect(page.locator('#elPreguntas button')).to_have_text(['¿Por qué un patito?'], timeout=8000)
    page.screenshot(path='/tmp/preguntas.png')
    page.click('#elPreguntas button')
    expect(page.locator('#elPreguntas')).to_be_hidden()
    page.wait_for_timeout(300)
    d = [x for x in page.ia if x['instrucciones'] != GUIA][1]
    assert d['input'][-1] == {'role': 'user', 'content': '¿Por qué un patito?'}, d['input']
    assert d['input'][1]['content'].endswith('…') or d['input'][1]['content'] == R1
    page.click('#elColgar'); b.close()
    # Sin preguntas en pantalla (llamada pura), o sin guía: no salen
    b, page = pagina(p, '?unidad=andersen-original&motor=propio')
    expect(page.locator('#prPreg')).to_be_visible(timeout=10000)
    page.select_option('#prPreg', 'no')
    a_sonar(page); page.click('#suSi')
    estado(page, 'Escuchando…', 8000); page.wait_for_timeout(300)
    assert any(x['instrucciones'] == GUIA for x in page.ia)
    expect(page.locator('#elPreguntas')).to_be_hidden()
    page.click('#elColgar'); page.reload()
    expect(page.locator('#poPrueba')).to_be_visible(timeout=10000)
    page.select_option('#prGuia', 'no')
    expect(page.locator('#prPreg')).to_be_hidden()
    assert not page.errores, page.errores
    b.close()

def prueba_sin_clave(p):
    b, page = pagina(p, '?unidad=andersen-original&motor=propio', clave=False)
    expect(page.locator('#prClaveL')).to_be_visible(timeout=10000)
    a_sonar(page); page.click('#suSi')
    expect(page.locator('#fin')).to_be_visible()
    assert 'contraseña del panel' in page.locator('#fiQ').text_content()
    assert page.ia == []
    b.close()

if __name__ == '__main__':
    with servidor(), sync_playwright() as p:
        for f in (prueba_original_sin_voz, prueba_gemini_y_cortar, prueba_preguntas, prueba_sin_clave):
            f(p); print(f.__name__ + ': bien')
