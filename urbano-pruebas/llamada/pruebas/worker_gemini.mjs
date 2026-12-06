// Prueba del permiso de Gemini Live en el intermediario (POST /llamada/gemini), con Google simulado.
// Uso, desde cualquier sitio: node urbano-pruebas/llamada/pruebas/worker_gemini.mjs
import assert from 'node:assert';
const W = (await import(process.argv[2] || new URL('../../../intermediario/worker.js', import.meta.url).href)).default;
const ORIGEN = 'https://alsase10x.github.io';
const env = {GEMINI_API_KEY: 'clave-secreta'};
let pedidos = [];
const google = respuestas => { pedidos = []; globalThis.fetch = async (url, op) => { pedidos.push({url, op}); const r = respuestas.shift(); return new Response(r.cuerpo, {status: r.status}); }; };
const pide = (origen = ORIGEN, e = env) => W.fetch(new Request('https://w.dev/llamada/gemini', {method: 'POST', headers: {Origin: origen, 'Content-Type': 'application/json'}, body: '{}'}), e);

// Bien en v1beta: un permiso de dos usos, 2 minutos para empezar y 30 de vida, con la clave en la cabecera
google([{status: 200, cuerpo: JSON.stringify({name: 'auth_tokens/abc123'})}]);
let r = await pide(); let j = await r.json();
assert.equal(r.status, 200); assert.deepEqual(j, {token: 'auth_tokens/abc123', version: 'v1beta'});
assert.equal(pedidos.length, 1); assert.equal(pedidos[0].url, 'https://generativelanguage.googleapis.com/v1beta/auth_tokens');
assert.equal(pedidos[0].op.headers['x-goog-api-key'], 'clave-secreta');
const c = JSON.parse(pedidos[0].op.body), ahora = Date.now();
assert.equal(c.uses, 2);
assert.ok(Math.abs(Date.parse(c.newSessionExpireTime) - ahora - 120000) < 5000);
assert.ok(Math.abs(Date.parse(c.expireTime) - ahora - 1800000) < 5000);
assert.equal(r.headers.get('Access-Control-Allow-Origin'), ORIGEN);
assert.ok(!JSON.stringify(j).includes('clave-secreta'));
// v1beta no existe: v1alpha
google([{status: 404, cuerpo: 'no'}, {status: 200, cuerpo: JSON.stringify({name: 'auth_tokens/def'})}]);
j = await (await pide()).json(); assert.deepEqual(j, {token: 'auth_tokens/def', version: 'v1alpha'});
// Otro error de Google: no se insiste y se dice
google([{status: 403, cuerpo: 'API key not valid'}]);
r = await pide(); assert.equal(r.status, 502); assert.match(await r.text(), /403.*API key not valid/); assert.equal(pedidos.length, 1);
// Otra web: no
google([]); r = await pide('https://otra.web'); assert.equal(r.status, 403); assert.equal(pedidos.length, 0);
// Sin clave
r = await pide(ORIGEN, {}); assert.equal(r.status, 500);
console.log('permiso de Gemini en el intermediario: bien');
