/* Portada estilo póster y charla con el mismo aspecto. Solo se carga si la pieza trae «poster» en piezas.json (ver LEEME.md).
   No cambia cómo funciona la charla: viste los mismos botones y textos de index.html, y añade el círculo de la estatua. */
const CLAVES = ['base', 'halo', 'm1', 'm2', 'deep', 'fg', 'sub', 'line', 'btn', 'bfg'];
// Cada fondo: base, halo, dos manchas, color de abajo, texto, texto suave, línea, botón, su texto; y los cuatro tonos de la estatua, de sombra a luz
const FONDOS = {
  bronce: ['#3E7263 #A3CDB9 #5C9A86 #285458 #142D29 #F1FBF5 #C4DDD1 #9CC4B3 #E8F7EE #142D29', '#1E2436 #4E5D72 #A3BFB8 #EDFAF2'],
  aurora: ['#234468 #8FE0CB #6A5FC4 #1F8F8C #0E1B33 #F0FBFA #BCD3DF #86AFC4 #E4F8F4 #0E1B33', '#0F1730 #3E4F86 #9FC8D6 #F0FCF8'],
  atardecer: ['#9C4650 #F8BD8C #D9694F #6A3468 #2E1430 #FFF5EC #EBC9C2 #D59C97 #FFEEDF #2E1430', '#2A1230 #7A3B52 #E5AD90 #FFF4E6'],
  noche: ['#232B58 #7F8CD0 #3A4690 #45286A #0B0E20 #F5F5FF #C2C7E4 #8C94C8 #ECEDFF #0B0E20', '#0C1024 #3C4678 #A9B4DE #F6F5FF'],
  oro: ['#7A5718 #F2D488 #B47F24 #4E431C #271D0B #FFF9E8 #E3D1A6 #C7A863 #FFF3D2 #271D0B', '#21180A #6E5322 #DBC080 #FFF9E6'],
  niebla: ['#C3D2DA #FFFFFF #A9C6D3 #D3C6DD #E8EFF2 #17282F #3C525B #6F8994 #17282F #F3F8FA', '#17282F #4C6570 #A3B8C2 #FBFDFE']
};
const TEXTOS = {
  es: {habla: 'Habla con', pausa: 'Toca la estatua para pausar', sigue: 'Toca la estatua para seguir', fin: 'Toca el micrófono para hablar', oye: 'Te escucho…', piensa: 'Un momento…', estatua: 'Estatua de '},
  en: {habla: 'Talk to', pausa: 'Tap the statue to pause', sigue: 'Tap the statue to continue', fin: 'Tap the microphone to talk', oye: 'Listening…', piensa: 'One moment…', estatua: 'Statue of '}
};
const nodo = (cls, padre, tag = 'div') => { const e = document.createElement(tag); e.className = cls; padre.append(e); return e; };

export async function montaPoster({P, T, L}){
  const $ = id => document.getElementById(id), o = P.poster, X = TEXTOS[L] || TEXTOS.es;
  await new Promise(ya => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'poster.css'; l.onload = l.onerror = ya; document.head.append(l); });
  // ?fondo=niebla prueba otro de los seis colores sin tocar la pieza
  const pedido = new URLSearchParams(location.search).get('fondo'), cual = Object.hasOwn(FONDOS, pedido || '') ? pedido : Object.hasOwn(FONDOS, o.color || '') ? o.color : 'bronce';
  const [colores, duo] = FONDOS[cual].map(s => s.split(' ')), c = Object.fromEntries(CLAVES.map((k, i) => [k, colores[i]])), raiz = document.documentElement;
  CLAVES.forEach(k => raiz.style.setProperty('--' + k, c[k]));
  raiz.style.colorScheme = cual === 'niebla' ? 'light' : 'dark';
  document.body.classList.add('poster');
  { const m = document.createElement('meta'); m.name = 'theme-color'; m.content = c.base; document.head.append(m); }

  // Capas de la portada, de atrás adelante: color, textura, ondas, nombre, estatua y sombra de abajo
  const caja = document.createElement('div'); caja.id = 'poster'; caja.setAttribute('aria-hidden', 'true'); document.body.prepend(caja);
  const fondo = nodo('p-fondo', caja); ['m1', 'm2', 'luz'].forEach(k => nodo('mancha ' + k, fondo));
  if(o.textura !== 'nada') nodo('p-grano', caja);
  nodo('p-calma', caja);
  const aros = nodo('p-ondas', caja, 'canvas');
  const nombre = nodo('p-nombre', caja), previo = nodo('', nombre, 'span');
  previo.textContent = (o.habla?.[L] || X.habla) + (o.previo ? ' ' + o.previo : ''); nombre.append(o.nombre || P.corto);
  // El nombre va de lado a lado: se mide la letra una vez cargada
  try{ await Promise.race([document.fonts.load('400 100px "Instrument Serif"'), new Promise(s => setTimeout(s, 1500))]); }catch(e){}
  const mide = () => { const g = document.createElement('canvas').getContext('2d'), t = o.nombre || P.corto; g.font = '400 100px "Instrument Serif",Georgia,serif';
    caja.style.setProperty('--z', `min(148px,calc(91cqw/${(g.measureText(t).width / 100 - .03 * t.length).toFixed(3)}))`); caja.style.setProperty('--k', /[gjpqyçQ]/.test(t) ? .92 : .72); };
  mide(); document.fonts.ready.then(mide);

  // La estatua, en cuatro tonos. «foco» es lo que tiene que verse (x, y, ancho y alto, en partes de la imagen); «tono», negro, blanco y brillo medio de la foto
  const [x, y, w, h] = o.foco, [lo, hi, g] = o.tono || [0, 1, 1], s = 1 / (hi - lo), fila = [.299 * s, .587 * s, .114 * s, 0, -lo * s].map(v => v.toFixed(3)).join(' ');
  const tonos = duo.map(v => [1, 3, 5].map(i => parseInt(v.slice(i, i + 2), 16) / 255));
  const cada = f => ['R', 'G', 'B'].map((l, i) => `<feFunc${l} ${f(i)}/>`).join('');
  caja.insertAdjacentHTML('beforeend', `<svg width="0" height="0" style="position:absolute"><filter id="duotono" color-interpolation-filters="sRGB" x="0" y="0" width="1" height="1"><feColorMatrix values="${fila} ${fila} ${fila} 0 0 0 1 0"/><feComponentTransfer>${cada(() => `type="gamma" exponent="${g}"`)}</feComponentTransfer><feComponentTransfer>${cada(i => `type="table" tableValues="${tonos.map(t => t[i].toFixed(3)).join(' ')}"`)}</feComponentTransfer></filter></svg>`);
  const fig = nodo('p-fig', caja, 'img'); fig.alt = '';
  const sello = document.createElement('button'); sello.id = 'sello'; sello.type = 'button';
  const disco = nodo('disco', sello, 'span'), chica = nodo('', disco, 'img'); chica.alt = '';
  const coloca = () => { const ar = fig.naturalWidth / fig.naturalHeight, q = h * 1.55;
    fig.style.cssText = `--h:max(${(138 / h).toFixed(0)}px,calc((100cqh - var(--n) - 128px)/${(1 - y).toFixed(3)}));left:calc(50% - var(--h)*${(ar * (x + w / 2)).toFixed(4)});top:calc(var(--n) - var(--h)*${y})`;
    chica.style.cssText = `height:${(100 / q).toFixed(1)}%;top:${(50 - (y + h * .72) / q * 100).toFixed(1)}%;transform:translateX(-${((x + w / 2) * 100).toFixed(1)}%)`; };
  fig.onload = coloca; fig.src = chica.src = o.img;
  nodo('p-velo', caja);

  // Charla: el nombre arriba y, debajo del texto, la estatua en su círculo
  const cima = document.createElement('div'); cima.id = 'cima'; cima.textContent = ((o.previo || '') + ' ' + (o.nombre || P.corto)).trim(); $('escena').append(cima);
  const estado = document.createElement('p'); estado.id = 'estado';
  $('barra').before(sello, estado);
  sello.addEventListener('click', () => { if([T.parar, T.seguir].includes($('hablar').textContent)) $('hablar').click(); });

  /* Ondas. En la portada salen de la cabeza y van en calma; en la charla salen del círculo y solo se mueven con la voz.
     La fuerza de la voz es la misma que ya mueve el halo (--s) */
  const quieto = matchMedia('(prefers-reduced-motion: reduce)'), k = 1.5; aros.width = aros.height = 900 * k;
  const pinta = aros.getContext('2d'); let ult = 0, fase = 0, antes = '', centro = null;
  const paso = t => {
    requestAnimationFrame(paso); if(t - ult < 33) return; const dt = Math.min(.1, (t - ult) / 1000); ult = t;
    const portada = document.body.dataset.vista === 'entrada', b = $('hablar').textContent, sonando = b === T.parar;
    const e = $('b-micro').classList.contains('on') ? 'oye' : sonando ? ($('texto').textContent === '…' ? 'piensa' : 'pausa') : b === T.seguir ? 'sigue' : 'fin';
    if(e !== antes){ antes = e; estado.textContent = X[e]; sello.setAttribute('aria-label', X.estatua + P.corto + '. ' + X[e]); }
    const voz = sonando && !portada ? Math.max(0, Math.min(1, ((parseFloat($('halo').style.getPropertyValue('--s')) || 1) - 1) / .16)) : 0;
    sello.style.setProperty('--v', quieto.matches ? 0 : voz.toFixed(3));
    if(quieto.matches){ if(!portada){ pinta.clearRect(0, 0, 9999, 9999); return; } fase = .5; } else fase += dt * (portada ? .035 : .05 + voz * .3);
    if(!portada){ const r = sello.getBoundingClientRect(); if(r.width) centro = [r.left + r.width / 2, r.top + r.height / 2]; }
    aros.style.left = portada || !centro ? '' : centro[0] + 'px'; aros.style.top = portada || !centro ? '' : centro[1] + 'px';
    pinta.setTransform(k, 0, 0, k, 0, 0); pinta.clearRect(0, 0, 900, 900); pinta.strokeStyle = c.fg; pinta.lineWidth = 1.2;
    const n = portada ? 9 : 5, r0 = portada ? 120 : 56, largo = portada ? 300 : 105;
    for(let i = 0; i < n; i++){ const f = (i / n + fase) % 1; pinta.globalAlpha = Math.sin(Math.PI * f) * (portada ? .45 : voz * .8); pinta.beginPath(); pinta.arc(450, 450, r0 + f * largo, 0, 7); pinta.stroke(); }
  };
  requestAnimationFrame(paso);
}
