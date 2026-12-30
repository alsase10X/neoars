// La web en Cloudflare. Los archivos los sirve Cloudflare directamente; este código solo hace dos cosas:
// 1. Llevar la raíz del dominio a /neoars/, donde vive la web (las mismas rutas que en GitHub Pages).
// 2. Servir audio y vídeo por trozos (Range): Cloudflare no lo hace con los archivos estáticos y Safari lo necesita.
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === '/' || url.pathname === '/neoars') return Response.redirect(url.origin + '/neoars/' + url.search, 302);

    const rango = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get('Range') || '');
    const pide = new Headers(req.headers);
    pide.delete('Range');
    const r = await env.ASSETS.fetch(new Request(req.url, {method: req.method, headers: pide}));
    if (r.status !== 200) return r;
    const h = new Headers(r.headers);
    h.set('Accept-Ranges', 'bytes');
    if (req.method !== 'GET' || !rango || (!rango[1] && !rango[2])) return new Response(r.body, {status: 200, headers: h});

    const datos = await r.arrayBuffer(), total = datos.byteLength;
    // «bytes=-500» pide los últimos 500; «bytes=100-» pide desde el 100 hasta el final
    const desde = rango[1] ? +rango[1] : Math.max(0, total - +rango[2]);
    const hasta = rango[1] && rango[2] ? Math.min(+rango[2], total - 1) : total - 1;
    if (desde > hasta) return new Response(null, {status: 416, headers: {'Content-Range': `bytes */${total}`}});
    h.set('Content-Range', `bytes ${desde}-${hasta}/${total}`);
    h.set('Content-Length', String(hasta - desde + 1));
    return new Response(datos.slice(desde, hasta + 1), {status: 206, headers: h});
  }
};
