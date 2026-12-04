/* La marca de un cliente: lo que comparten el panel (para editarla) y la app (para aplicarla).
   Tipografías de Google Fonts: el trozo de la dirección de cada una y, en las de títulos, su peso. */
(function(){
  const TITULOS = {
    'Fraunces': {css:'Fraunces:opsz,wght@9..144,100..900', peso:700},
    'Playfair Display': {css:'Playfair+Display:wght@400..900', peso:800},
    'DM Serif Display': {css:'DM+Serif+Display', peso:400},
    'Libre Baskerville': {css:'Libre+Baskerville:wght@400;700', peso:700},
    'Archivo': {css:'Archivo:wght@100..900', peso:800},
    'Space Grotesk': {css:'Space+Grotesk:wght@300..700', peso:700},
    'Bricolage Grotesque': {css:'Bricolage+Grotesque:opsz,wght@12..96,200..800', peso:800}
  };
  const TEXTO = {
    'Inter': {css:'Inter:opsz,wght@14..32,100..900'},
    'Source Sans 3': {css:'Source+Sans+3:wght@200..900'},
    'IBM Plex Sans': {css:'IBM+Plex+Sans:wght@400;600;700'},
    'Atkinson Hyperlegible': {css:'Atkinson+Hyperlegible:wght@400;700'},
    'Lora': {css:'Lora:wght@400..700'},
    'Libre Baskerville': {css:'Libre+Baskerville:wght@400;700'}
  };
  const url = f => `https://fonts.googleapis.com/css2?family=${f.css}&display=swap`;
  const color = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
  // Luminancia relativa (WCAG) y el color que se lee encima de un fondo: casi negro o blanco
  const luz = hex => { const n = parseInt(hex.slice(1), 16), c = [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => { v /= 255; return v <= .03928 ? v/12.92 : ((v + .055)/1.055)**2.4; }); return .2126*c[0] + .7152*c[1] + .0722*c[2]; };
  const encima = hex => { const L = luz(hex); return (L + .05)/.05 >= 1.05/(L + .05) ? '#0b0b0b' : '#ffffff'; };
  window.AM_MARCA = {TITULOS, TEXTO, url, color, luz, encima,
    VISTAS:['ambas', 'lista', 'mapa'], INDICES:['', 'lista', 'carrusel', 'mapa-carrusel', 'mapa-tarjetas']};
})();
