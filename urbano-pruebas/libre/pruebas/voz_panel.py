# Pruebas del bloque «Voz» del panel libre: una voz por proveedor.
# Sirve el repositorio en local, sin intermediario (el panel lee las unidades de ../unidades/), y comprueba que:
# - una unidad con voces (Fueros) enseña su voz de ElevenLabs, la de Gemini y su estilo;
# - cambiar con qué suena la pantalla no borra la voz de los demás proveedores, y voz_id/voz_estilo/voz_modelo las repiten;
# - una unidad de antes (sin voces) conserva su voz como la de su proveedor.
# Uso: CHROME=/usr/bin/google-chrome python3 urbano-pruebas/libre/pruebas/voz_panel.py
import contextlib, os, socket, subprocess, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

REPO = Path(__file__).resolve().parents[3]
PUERTO = 8768
IA = 'https://artmedium-ia.alberto-studio76.workers.dev'

@contextlib.contextmanager
def servidor():
    p = subprocess.Popen([sys.executable, '-m', 'http.server', str(PUERTO)], cwd=REPO, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for _ in range(50):
        with socket.socket() as s:
            if s.connect_ex(('127.0.0.1', PUERTO)) == 0: break
        time.sleep(.1)
    try: yield
    finally: p.terminate()

def abrir(p, id):
    b = p.chromium.launch(executable_path=os.environ.get('CHROME') or None)
    page = b.new_page(viewport={'width': 1280, 'height': 900})
    errores = []; page.on('pageerror', lambda e: errores.append(str(e))); page.errores = errores
    page.route(IA + '/**', lambda r: r.fulfill(status=404, body='', headers={'Access-Control-Allow-Origin': '*'}))
    page.goto(f'http://127.0.0.1:{PUERTO}/urbano-pruebas/libre/#u={id}')
    page.wait_for_function(f'() => typeof U !== "undefined" && U.id === {id!r} && U.nombre', timeout=10000)
    return b, page

def prueba_fueros(p):
    b, page = abrir(p, 'monumento-a-los-fueros')
    expect(page.locator('#vozEl')).to_have_value('dgs9qwxtKfETdISgL0th')
    expect(page.locator('#vozGe')).to_have_value('Charon')
    expect(page.locator('#vozEstilo')).to_have_value('Castilian Spanish accent from Spain.')
    # La pantalla, con ElevenLabs: su voz de ElevenLabs; la de Gemini sigue ahí
    page.check('#conVoz'); page.select_option('#vozDe', 'elevenlabs')
    u = page.evaluate('U')
    assert u['voz_de'] == 'elevenlabs' and u['voz_id'] == 'dgs9qwxtKfETdISgL0th' and u['voz_modelo'] == 'eleven_v4', u
    assert u['voces']['gemini'] == {'id': 'Charon', 'estilo': 'Castilian Spanish accent from Spain.'}, u['voces']
    expect(page.locator('#vozEleven')).to_be_visible(); expect(page.locator('#vozOtraL')).to_be_hidden()
    # Se cambia la de Gemini: la pantalla no se entera, la llamada con Gemini sí
    page.fill('#vozGe', 'Leda'); page.fill('#vozEstilo', 'Voz serena.')
    u = page.evaluate('U')
    assert u['voces']['gemini'] == {'id': 'Leda', 'estilo': 'Voz serena.'} and u['voz_id'] == 'dgs9qwxtKfETdISgL0th' and u['voz_estilo'] == 'Voz serena.', u
    assert page.evaluate("AM_UNIDAD.vozEn(U, 'gemini')") == {'id': 'Leda', 'estilo': 'Voz serena.', 'modelo': ''}
    # Mistral para la pantalla: su voz por defecto; volver a Gemini recupera Leda
    page.select_option('#vozDe', 'mistral'); expect(page.locator('#vozOtraL')).to_be_visible()
    u = page.evaluate('U'); assert u['voz_id'] == u['voces']['mistral']['id'] != '', u
    page.select_option('#vozDe', 'gemini')
    u = page.evaluate('U')
    assert u['voz_id'] == 'Leda' and u['voces']['elevenlabs']['id'] == 'dgs9qwxtKfETdISgL0th', u
    assert page.evaluate("AM_UNIDAD.vozDe(U)") == {'voz': 'gemini:Leda', 'estilo': 'Voz serena.'}
    assert not page.errores, page.errores
    b.close()
    print('Fueros: una voz por proveedor: bien')

def prueba_antigua(p):
    # El Encierro no tiene voces: su voz pasa a ser la de su proveedor
    b, page = abrir(p, 'monumento-al-encierro')
    u = page.evaluate('U')
    de, id = u['voz_de'], u['voz_id']
    assert u['voces'][de]['id'] == id, u
    assert u['voces']['elevenlabs']['modelo'] == u['voz_modelo'] and u['voces']['gemini']['estilo'] == u['voz_estilo'], u
    expect(page.locator('#vozGe' if de == 'gemini' else '#vozEl')).to_have_value(id) if de in ('gemini', 'elevenlabs') else None
    assert not page.errores, page.errores
    b.close()
    # Una nueva: Charon con su estilo para Gemini y sin voz de ElevenLabs
    b, page = abrir(p, 'monumento-a-los-fueros')
    page.evaluate("location.hash = 'nueva'")
    page.wait_for_function('() => !U.id', timeout=5000)
    u = page.evaluate('U')
    assert u['voces']['gemini']['id'] == 'Charon' and u['voces']['elevenlabs']['id'] == '', u['voces']
    assert not page.errores, page.errores
    b.close()
    print('unidades de antes y nuevas: bien')

if __name__ == '__main__':
    with servidor(), sync_playwright() as p:
        prueba_fueros(p)
        prueba_antigua(p)
