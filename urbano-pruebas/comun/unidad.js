// Hello Heritage · lo que comparten el panel libre y la app.
// Cómo se montan las instrucciones de una unidad y cómo se trata lo que responde: el mismo código en los dos sitios,
// para que la pieza diga en la calle exactamente lo mismo que en el panel.
(function(){
  'use strict';
  const SUG_PARTIDA = '## Al terminar\nCuando acabes de hablar, añade tres preguntas cortas que podría hacerte quien te escucha, nacidas de lo que acabas de contar. Escribe cada una en una línea aparte, así: [pregunta: ¿…?]';
  const SUG_OTRA_PARTIDA = 'Delante de una escultura hay una persona que está hablando con ella. Por lo que acaba de oír, escribe tres preguntas cortas que esa persona podría hacerle ahora. Escribe solo las preguntas, una por línea.';
  const ETIQ_PARTIDA = '## Cómo suena mi voz\nMi voz la pone un intérprete que entiende acotaciones entre corchetes, en inglés, delante de la frase a la que afectan, como [whispers], [sighs], [laughs softly] o [curious]. Las uso pocas veces, cuando el momento lo pide.';
  // Con estos modelos de ElevenLabs la pieza puede dirigir su voz con acotaciones
  const ETIQ_MODELOS = ['eleven_v4', 'eleven_v4_turbo', 'eleven_v3'];
  // Lo que envía la app al pulsar «Empezar» (y el panel con «Empezar como en la app»)
  const PRIMER_MENSAJE = '(Alguien se para delante.)';
  // Con la entrada como llamada (pestaña App), la pieza llama al móvil de quien ha escaneado su QR; esto es lo que envía
  // la app al pulsar «Contestar». La unidad es la misma: solo cambia cómo empieza
  const PRIMER_MENSAJE_LLAMADA = '(Alguien se ha parado delante y ha escaneado tu QR. Le has llamado al móvil y acaba de contestar.)';
  const primerMensaje = entrada => entrada === 'llamada' ? PRIMER_MENSAJE_LLAMADA : PRIMER_MENSAJE;
  // La voz que pone cada proveedor si no se elige otra; y la de la app cuando la unidad no tiene voz propia
  const VOZ_DEF = {gemini:'Charon', mistral:'01a0f318-4afd-77a5-aa5e-f4d741c30187', elevenlabs:'', movil:''};
  const VOZ_APP = {voz:'gemini:Charon', estilo:'Castilian Spanish accent from Spain.'};
  // [whispers]: sin dos puntos ni números, para no confundirse con [imagen: …] ni [pregunta: …]
  const ACOT = /\[[^\[\]:\d\n]{1,40}\]/g;
  const MARCAS = /\[(imagen|audio|pregunta|cuento):[^\]]*\]/gi;
  // Acotaciones de escena que escribe el modelo y no se dicen ni se enseñan: «*(se ríe)*» en cualquier sitio,
  // un paréntesis al empezar un párrafo («(La figura de bronce…) Ah…») y una línea entera en cursiva («*Una hoja cae.*»).
  // Un paréntesis dentro de una frase se queda: puede ser parte de lo que dice
  const ESCENA = [/\*\([^()\n]{1,400}\)\*/g, /_\([^()\n]{1,400}\)_/g, /^[ \t]*\([^()\n]{1,400}\)[ \t]*/gm, /^[ \t]*\*[^*\n]{1,400}\*[ \t]*$/gm];
  const sinEscena = s => ESCENA.reduce((a, re) => a.replace(re, ' '), String(s)).replace(/\n[ \t]*(?=\n)/g, '\n').replace(/\n{3,}/g, '\n\n');

  const conAcot = u => u.voz_de === 'elevenlabs' && ETIQ_MODELOS.includes(u.voz_modelo);

  // Si la unidad tiene imágenes o audios: su lista y cómo usarlos
  function listaMedios(u){
    const l = u.medios || [];
    if(!l.length) return '';
    const hay = t => l.some(x => x.tipo === t);
    const como = [hay('imagen') ? 'para enseñar una imagen, escribo su marca en la respuesta, así: [imagen: nombre]' : '',
                  hay('audio') ? 'para que suene un audio, escribo su marca, así: [audio: nombre]' : ''].filter(Boolean).join('; ');
    return '## Lo que puedo enseñar o hacer sonar\n' + como.charAt(0).toUpperCase() + como.slice(1) + '.\n'
      + l.map(i => `- ${i.id} (${i.tipo}): ${i.descripcion || ''}${i.fuente ? ` (${i.fuente})` : ''}`).join('\n');
  }
  const dirigirVoz = u => u.voz_activa && conAcot(u) && u.voz_etiquetas && (u.voz_etiquetas_texto || '').trim() ? u.voz_etiquetas_texto.trim() : '';
  const alTerminar = u => u.sugerencias && !['otra', 'guia'].includes(u.sugerencias_modo) && (u.sugerencias_texto || '').trim() ? u.sugerencias_texto.trim() : '';
  // Las instrucciones de sistema, en este orden: identidad, contexto, medios, acotaciones, Ahora, Al terminar
  function instrucciones(u, op = {}){
    const ahora = (op.ahora || '').trim();
    return [(u.identidad || '').trim(), (u.contexto || '').trim(), listaMedios(u), dirigirVoz(u), ahora ? '## Ahora\n' + ahora : '', alTerminar(u)].filter(Boolean).join('\n\n');
  }
  // El tiempo que hace junto a la pieza (opción de «Situación del visitante»), en una línea. Llega del intermediario (/tiempo):
  // {temperatura, codigo (WMO), viento (km/h), dia, sale, pone (hora local)}. La luz se calcula con la salida y la puesta del sol
  const CIELO = {0:'el cielo está despejado', 1:'está casi despejado', 2:'hay algunas nubes', 3:'está nublado', 45:'hay niebla', 48:'hay niebla',
    51:'llovizna', 53:'llovizna', 55:'llovizna', 56:'cae llovizna helada', 57:'cae llovizna helada', 61:'llueve un poco', 63:'llueve', 65:'llueve con fuerza',
    66:'cae lluvia helada', 67:'cae lluvia helada', 71:'nieva un poco', 73:'nieva', 75:'nieva con fuerza', 77:'caen granos de nieve',
    80:'hay chubascos débiles', 81:'hay chubascos', 82:'hay chubascos fuertes', 85:'hay chubascos de nieve', 86:'hay chubascos de nieve',
    95:'hay tormenta', 96:'hay tormenta con granizo', 99:'hay tormenta con granizo'};
  function lineaDelTiempo(t, d = new Date()){
    if(!t || typeof t.temperatura !== 'number' || !isFinite(t.temperatura)) return '';
    const cielo = CIELO[t.codigo], v = +t.viento || 0;
    let s = `Hace ${Math.round(t.temperatura)} °C` + (cielo ? ` y ${cielo}` : '') + (v >= 39 ? ', con viento fuerte' : v >= 20 ? ', con viento' : '') + '.';
    const min = h => /^\d\d:\d\d$/.test(h || '') ? +h.slice(0, 2) * 60 + +h.slice(3) : null;
    const ya = d.getHours() * 60 + d.getMinutes(), sale = min(t.sale), pone = min(t.pone);
    if(sale != null && ya < sale) s += ` Aún no ha amanecido: el sol sale a las ${t.sale}.`;
    else if(pone != null && ya >= pone) s += ` Ya ha anochecido: el sol se puso a las ${t.pone}.`;
    else if(pone != null && pone - ya <= 45) s += ` Está atardeciendo: el sol se pone a las ${t.pone}.`;
    else if(pone != null) s += ` El sol se pondrá a las ${t.pone}.`;
    return s;
  }
  // La situación del visitante: fecha, hora, parte del día, el tiempo (si se pide), que está delante y el idioma de su móvil
  function situacionDeAhora(d = new Date(), lengua = (typeof navigator !== 'undefined' && navigator.language) || 'es', tiempo = null){
    const h = d.getHours();
    const parte = h < 6 ? 'Es de madrugada' : h < 12 ? 'Es por la mañana' : h < 15 ? 'Es mediodía' : h < 21 ? 'Es por la tarde' : 'Es de noche';
    const fecha = d.toLocaleDateString('es-ES', {weekday:'long', day:'numeric', month:'long', year:'numeric'});
    let idioma = lengua;
    try{ idioma = new Intl.DisplayNames(['es'], {type:'language'}).of(lengua.split('-')[0]); }catch(e){}
    const cielo = lineaDelTiempo(tiempo, d);
    return `${fecha.charAt(0).toUpperCase() + fecha.slice(1)}, ${d.toLocaleTimeString('es-ES', {hour:'2-digit', minute:'2-digit'})}. ${parte}.${cielo ? '\n' + cielo : ''}\nLa persona ha escaneado mi QR y está delante de mí.\nSu móvil está en ${idioma}.`;
  }
  // Las preguntas que escribe la pieza ([pregunta: …]) se sacan del texto: salen como botones y no vuelven al modelo
  function separarPreguntas(texto){
    const preguntas = [], marca = /\[pregunta:\s*([^\]]*?)\s*\]/gi;
    if(!marca.test(texto)) return {texto, preguntas};   // sin marcas, el texto queda tal cual
    const limpio = String(texto).replace(marca, (m, q) => { if(q && preguntas.length < 6) preguntas.push(q); return ''; })
      .replace(/[ \t]+\n/g, '\n').replace(/\n[ \t]+/g, '\n').replace(/[ \t]{2,}/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
    return {texto: limpio, preguntas};
  }
  // Lo que devuelve la otra llamada de sugerencias: una pregunta por línea, sin numeración, viñetas ni marcas
  function lineasPreguntas(texto){
    return String(texto).split('\n').map(l => l.replace(/\[pregunta:\s*([^\]]*?)\s*\]/gi, '$1').replace(/^\s*(?:[-*•–]|\d+[.)])\s*/, '').trim()).filter(Boolean).slice(0, 6);
  }
  // La otra llamada de sugerencias: su prompt, el contexto si se marca y la transcripción de los últimos mensajes
  function peticionSugerencias(u, trozo){
    const transcripcion = trozo.map(x => (x.role === 'user' ? 'Visitante: ' : 'Pieza: ') + x.content).join('\n\n');
    const ins = [(u.sugerencias_prompt || SUG_OTRA_PARTIDA).trim(), u.sugerencias_contexto && (u.contexto || '').trim() ? '## Lo que sabe la escultura\n' + u.contexto.trim() : ''].filter(Boolean).join('\n\n');
    return {instrucciones: ins, input: [{role:'user', content: transcripcion}], modelo: u.sugerencias_modelo || 'anthropic/claude-haiku-5-5', razonar: 'modelo', max_salida: 300, transcripcion};
  }
  // La guía (sugerencias_modo 'guia', como en el Andersen original): otro modelo lee la conversación después de cada respuesta
  // y devuelve PREGUNTAS (botones) y PENDIENTE (se añade a las instrucciones de la pieza en el turno siguiente).
  // El texto de la guía es sugerencias_prompt, tal cual; la conversación entera, con «Visitante:» y el nombre de la pieza
  const INYECCION_GUIA = pend => `\n\nCosas que aún no has contado y que podrías dejar caer si viene a cuento (no tienes por qué usarlas):\n<pendiente>\n${pend}\n</pendiente>`;
  function peticionGuia(u, chat, notas){
    const quien = (u.sugerencias_etiqueta || 'Pieza').trim();
    const conversacion = chat.map(m => (m.role === 'user' ? 'Visitante: ' : quien + ': ') + m.content).join('\n\n');
    const transcripcion = `Tus notas anteriores:\n${notas.length ? notas.join('\n') : '(ninguna)'}\n\nConversación:\n${conversacion}`;
    return {instrucciones: (u.sugerencias_prompt || '').trim(), input: [{role:'user', content: transcripcion}], transcripcion};
  }
  function leerGuia(t){
    const out = {preguntas:[], pendiente:[]}; let en = null;
    for(const l of String(t).split('\n')){
      const x = l.trim();
      if(/^\**\s*PREGUNTAS\s*:?\**/i.test(x)){ en = 'preguntas'; continue; }
      if(/^\**\s*PENDIENTE\s*:?\**/i.test(x)){ en = 'pendiente'; continue; }
      const v = x.replace(/^([-*•]|\d+[.)])\s*/, '').trim();
      if(en && v) out[en].push(v);
    }
    out.preguntas = out.preguntas.slice(0, 3);
    return out;
  }
  // Los cuentos de la unidad (u.cuentos: [{id, titulo, texto, audio?}]). La pieza decide cuándo contar uno escribiendo su marca,
  // [cuento: id], al final de su respuesta; la app lo hace sonar entero después y, al acabar, se lo dice a la pieza (AVISO_CUENTO)
  function cuentoDe(u, texto){
    const l = (u && Array.isArray(u.cuentos)) ? u.cuentos.filter(c => c && c.id && (c.texto || c.audio)) : [];
    if(!l.length) return null;
    const m = String(texto).match(/\[cuento:\s*([\w-]+)\s*\]/i);
    return m ? l.find(c => c.id.toLowerCase() === m[1].toLowerCase()) || null : null;
  }
  const AVISO_CUENTO = (c, entero) => entero ? `(Has terminado de contar «${c.titulo || c.id}». El visitante sigue a tu lado.)` : `(El visitante ha parado «${c.titulo || c.id}» antes del final.)`;
  const limpiar = s => s.replace(/[ \t]{2,}/g, ' ').replace(/ +\n/g, '\n').replace(/\n +/g, '\n').replace(/ +([.,;:!?])/g, '$1').trim();
  // Lo que se lee en voz alta: sin las marcas ni las acotaciones de escena; las de la voz ([whispers]), solo si la voz las entiende
  function textoParaVoz(u, t){
    let s = sinEscena(t).replace(MARCAS, ' ');
    if(!conAcot(u)) s = s.replace(ACOT, ' ');
    return limpiar(s);
  }
  // Lo que se ve en la app: sin marcas ni acotaciones
  const textoParaVer = t => limpiar(sinEscena(t).replace(MARCAS, ' ').replace(ACOT, ' '));
  // La voz de la unidad, como la pide el intermediario; null es la del móvil. Sin voz propia, la de la app
  function vozDe(u){
    if(!u.voz_activa) return {...VOZ_APP};
    const id = (u.voz_id || '').trim();
    if(u.voz_de === 'movil') return null;
    if(u.voz_de === 'gemini') return {voz:'gemini:' + (id || VOZ_DEF.gemini), estilo:(u.voz_estilo || '').trim()};
    if(u.voz_de === 'mistral') return {voz: id || VOZ_DEF.mistral};
    if(u.voz_de === 'elevenlabs') return id ? {voz:'eleven:' + id, modelo: u.voz_modelo || ETIQ_MODELOS[0]} : {...VOZ_APP};
    return {...VOZ_APP};
  }
  // La voz de la unidad en un proveedor ('elevenlabs', 'gemini', 'mistral' o 'movil'): {id, estilo, modelo} o null si no tiene.
  // La pieza tiene una voz en cada proveedor (u.voces); la llamada usa la del suyo y la pantalla, la del que se elija (voz_de).
  // Las unidades de antes solo tenían la del proveedor elegido (voz_id, voz_estilo, voz_modelo), que sigue valiendo para él
  function vozEn(u, de){
    u = u || {};
    const v = (u.voces || {})[de] || {}, suya = u.voz_de === de;
    const id = String(v.id || (suya ? u.voz_id : '') || '').trim();
    if(!id) return null;
    const estilo = v.estilo != null ? v.estilo : suya ? u.voz_estilo : '';
    return {id, estilo: String(estilo || '').trim(), modelo: v.modelo || (suya ? u.voz_modelo : '') || ''};
  }
  // La temperatura solo va a los modelos que la aceptan, con la misma regla que el panel: Gemini 3.8 Flash y Grok 4.7 siempre;
  // GPT-6.1 Sol y GPT-6 Luna, solo sin razonar. Los demás (Claude, Astra, Argon) no la reciben aunque la unidad la tenga
  const TEMP_SI = /^(google\/gemini-3\.8-flash|xai\/grok-4\.7)$/, TEMP_SIN_RAZONAR = /^openai\/gpt-6(\.1)?-(sol|luna)$/;
  const temperatura = u => typeof u.temperatura === 'number' && (TEMP_SI.test(u.modelo || '') || (TEMP_SIN_RAZONAR.test(u.modelo || '') && u.razonar === 'none')) ? u.temperatura : null;
  window.AM_UNIDAD = {SUG_PARTIDA, SUG_OTRA_PARTIDA, ETIQ_PARTIDA, ETIQ_MODELOS, PRIMER_MENSAJE, PRIMER_MENSAJE_LLAMADA, primerMensaje, VOZ_DEF, VOZ_APP, ACOT, conAcot, listaMedios,
    dirigirVoz, alTerminar, instrucciones, situacionDeAhora, lineaDelTiempo, separarPreguntas, lineasPreguntas, peticionSugerencias, INYECCION_GUIA, peticionGuia, leerGuia, cuentoDe, AVISO_CUENTO, textoParaVoz, textoParaVer, vozDe, vozEn, temperatura};
})();
