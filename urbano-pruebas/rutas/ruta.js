/* La ruta: convierte los datos de una ruta en tres pantallas (mapa, charla y despedida).
   Lo usan el creador (index.html), la ruta a pantalla completa (?ver=) y la muestra de Viena. Necesita maplibregl. Ver README.md */
const Ruta=(()=>{
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
/* ---------- Color y textura: los mismos del creador de pantallas ---------- */
const CLAVES=['base','halo','m1','m2','deep','fg','sub','line','btn','bfg'];
const FONDOS=Object.fromEntries(Object.entries({
 bronce:['Bronce','#3E7263 #A3CDB9 #5C9A86 #285458 #142D29 #F1FBF5 #C4DDD1 #9CC4B3 #E8F7EE #142D29'],
 aurora:['Aurora','#234468 #8FE0CB #6A5FC4 #1F8F8C #0E1B33 #F0FBFA #BCD3DF #86AFC4 #E4F8F4 #0E1B33'],
 atardecer:['Atardecer','#9C4650 #F8BD8C #D9694F #6A3468 #2E1430 #FFF5EC #EBC9C2 #D59C97 #FFEEDF #2E1430'],
 noche:['Noche','#232B58 #7F8CD0 #3A4690 #45286A #0B0E20 #F5F5FF #C2C7E4 #8C94C8 #ECEDFF #0B0E20'],
 oro:['Oro','#7A5718 #F2D488 #B47F24 #4E431C #271D0B #FFF9E8 #E3D1A6 #C7A863 #FFF3D2 #271D0B'],
 niebla:['Niebla','#C3D2DA #FFFFFF #A9C6D3 #D3C6DD #E8EFF2 #17282F #3C525B #6F8994 #17282F #F3F8FA']
}).map(([k,[n,c]])=>[k,{n,...Object.fromEntries(CLAVES.map((x,i)=>[x,c.split(' ')[i]]))}]));
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const hsl=h=>{const[r,g,b]=rgb(h).map(v=>v/255),M=Math.max(r,g,b),m=Math.min(r,g,b),d=M-m,l=(M+m)/2;let H=0;if(d)H=M===r?((g-b)/d+6)%6:M===g?(b-r)/d+2:(r-g)/d+4;return[H*60,d?d/(1-Math.abs(2*l-1)):0,l]};
const hex=(h,s,l)=>{h=(h+360)%360;const f=n=>{const k=(n+h/30)%12;return Math.round(255*(l-s*Math.min(l,1-l)*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,'0')};return'#'+f(0)+f(8)+f(4)};
const crea=main=>{const[h,s0,l0]=hsl(main),s=Math.min(s0,.62),cl=l0>.72,H=(a,b,c)=>hex(h+a,s*b,c);
 return cl?{base:H(0,.7,.82),halo:'#ffffff',m1:H(25,.7,.76),m2:H(-35,.6,.84),deep:H(0,.5,.94),fg:H(0,.8,.13),sub:H(0,.5,.29),line:H(0,.4,.5),btn:H(0,.8,.13),bfg:H(0,.5,.96)}
 :{base:H(0,.85,Math.min(.38,Math.max(.22,l0))),halo:H(-12,1,.74),m1:H(32,.9,.46),m2:H(-38,.9,.27),deep:H(0,.8,.12),fg:H(0,.6,.97),sub:H(0,.5,.83),line:H(0,.5,.7),btn:H(0,.8,.95),bfg:H(0,.8,.12)}};
const paleta=a=>/^#[0-9a-f]{6}$/i.test(a.color)?crea(a.color):FONDOS[a.color]||FONDOS.bronce;
const mezcla=(a,b,t)=>'#'+rgb(a).map((v,i)=>Math.round(v+(rgb(b)[i]-v)*t).toString(16).padStart(2,'0')).join('');
const tinta=a=>{const p=paleta(a);return CLAVES.map(k=>`--${k}:${p[k]}`).join(';')};
const TEXTURAS={nada:'Ninguna',grano:'Grano',papel:'Papel',trama:'Trama',rayas:'Rayas'};
const RUIDO=(f,o,a,c,w=240)=>`url(&quot;data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='${w}' height='240'%3E%3Cfilter id='n' x='0' y='0' width='1' height='1'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='${f}' numOctaves='${o}' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 ${c} 0 0 0 0 ${c} 0 0 0 0 ${c} ${a}'/%3E%3C/filter%3E%3Crect width='${w}' height='240' filter='url(%23n)'/%3E%3C/svg%3E&quot;)`;
const textura=a=>{const p=paleta(a),t=(a.fuerza??50)/100,cl=hsl(p.fg)[2]>.5;let f,o;
 switch(a.textura){
  case'grano':f=`background:${RUIDO('.85',2,'1.6 0 0 0 -.62',cl?1:0)}`;o=t*(cl?.7:.45);break;
  case'papel':f=`background:${RUIDO('.012 .19',4,'2.4 0 0 0 -.95',cl?1:0,520)}`;o=t*(cl?.4:.2);break;
  case'trama':f=`background:radial-gradient(circle,${p.fg} 1.1px,transparent 1.5px) 0 0/7px 7px`;o=t*.36;break;
  case'rayas':f=`background:repeating-linear-gradient(0deg,${p.fg} 0 1px,transparent 1px 5px)`;o=t*.35;break;
  default:return''}
 return`<div class="tx" style="${f};opacity:${o.toFixed(2)}"></div>`};
/* El aspecto de una parada: el suyo, o el de toda la ruta si es un solo color o una sola textura */
const aspecto=(d,x)=>({color:d.mapa.unico?d.mapa.color:x.color,textura:d.mapa.textunica?d.mapa.textura:x.textura,fuerza:d.mapa.textunica?d.mapa.fuerza:x.fuerza});

/* ---------- El camino a pie: FOSSGIS (OpenStreetMap). Se calcula una vez, al crear la ruta, y viaja con ella ---------- */
const clave=d=>d.paradas.map(x=>x.lat.toFixed(5)+','+x.lon.toFixed(5)).join(';');
async function camina(d){
 const P=d.paradas,c=clave(d);if(P.length<2)return d.pasos={clave:c,min:[[0]],m:[[0]],linea:[]};
 const q=P.map(x=>x.lon.toFixed(5)+','+x.lat.toFixed(5)).join(';'),U='https://routing.openstreetmap.de/routed-foot/';
 const pide=async u=>{const r=await fetch(U+u);if(!r.ok)throw Error(r.status);const j=await r.json();if(j.code!=='Ok')throw Error(j.code);return j};
 const t=await pide(`table/v1/foot/${q}?annotations=duration,distance`);
 await new Promise(s=>setTimeout(s,1100)); // su norma: una petición por segundo
 const r=await pide(`route/v1/foot/${q}?overview=full&geometries=geojson`);
 return{clave:c,min:t.durations.map(f=>f.map(v=>v==null?null:Math.round(v/60))),m:t.distances.map(f=>f.map(v=>v==null?null:Math.round(v))),linea:r.routes[0].geometry.coordinates.map(p=>p.map(v=>+v.toFixed(5)))};
}
const metros=m=>m<950?`${Math.round(m/50)*50||50} m`:`${(m/1000).toFixed(1).replace('.',',')} km`;
const lejos=(d,i,j)=>{const p=d.pasos;if(!p||p.clave!==clave(d)||p.min?.[i]?.[j]==null)return null;const min=Math.max(1,p.min[i][j]),q=[];if(d.tarjeta.tiempo!=='m')q.push(min+' min');if(d.tarjeta.tiempo!=='min')q.push(metros(p.m[i][j]));return{min,t:q.join(', ')}};

/* ---------- El mapa, con nuestros colores ---------- */
const TESELAS='https://tiles.openfreemap.org/planet';
const colores=(p,m)=>{const cl=hsl(p.fg)[2]<.5,b=p.deep,f=m.fuerte/100;return{
 fondo:b,verde:mezcla(b,p.base,cl?.55:.3+.4*f),agua:mezcla(b,p.halo,cl?.9:.22+.3*f),casa:mezcla(b,p.base,cl?.3:.1+.24*f),
 menor:mezcla(b,p.line,.09+.17*f),media:mezcla(b,p.line,.18+.3*f),mayor:mezcla(b,p.line,.28+.4*f),nombre:mezcla(b,p.sub,.82),paso:p.fg}};
const ancho=(a,b)=>['interpolate',['exponential',1.6],['zoom'],12,a,18,b];
const MAYOR=['match',['get','class'],['motorway','trunk','primary','secondary'],true,false],MEDIA=['match',['get','class'],['tertiary','minor'],true,false],CHICA=['match',['get','class'],['service','path','track','pedestrian'],true,false];
function estilo(p,m,linea,o){
 const c=colores(p,m),S={source:'osm'};
 return{version:8,transition:{duration:700},glyphs:(o.letra||new URL('letra/',document.baseURI).href)+'{range}.pbf?{fontstack}',
  sources:{osm:o.teselas?{type:'vector',tiles:[o.teselas],minzoom:o.zooms[0],maxzoom:o.zooms[1]}:{type:'vector',url:TESELAS},paso:{type:'geojson',data:trazo(linea)}},
  layers:[
   {id:'fondo',type:'background',paint:{'background-color':c.fondo}},
   {id:'verde1',...S,'source-layer':'landcover',type:'fill',filter:['match',['get','class'],['grass','wood'],true,false],paint:{'fill-color':c.verde,'fill-opacity':.55}},
   {id:'verde2',...S,'source-layer':'park',type:'fill',paint:{'fill-color':c.verde}},
   {id:'agua',...S,'source-layer':'water',type:'fill',paint:{'fill-color':c.agua}},
   {id:'rio',...S,'source-layer':'waterway',type:'line',filter:['!=',['get','brunnel'],'tunnel'],paint:{'line-color':c.agua,'line-width':ancho(1,9)}},
   {id:'casas',...S,'source-layer':'building',type:'fill',minzoom:13,layout:{visibility:m.casas?'visible':'none'},paint:{'fill-color':c.casa}},
   {id:'chicas',...S,'source-layer':'transportation',type:'line',minzoom:13.5,filter:CHICA,layout:{visibility:m.calles==='todas'?'visible':'none','line-cap':'round','line-join':'round'},paint:{'line-color':c.menor,'line-width':ancho(.3,5)}},
   {id:'medias',...S,'source-layer':'transportation',type:'line',filter:MEDIA,layout:{visibility:m.calles==='pocas'?'none':'visible','line-cap':'round','line-join':'round'},paint:{'line-color':c.media,'line-width':ancho(.5,13)}},
   {id:'mayores',...S,'source-layer':'transportation',type:'line',filter:MAYOR,layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':c.mayor,'line-width':ancho(1.2,22)}},
   {id:'paso',source:'paso',type:'line',layout:{visibility:m.camino==='nada'?'none':'visible','line-cap':'round','line-join':'round'},paint:{'line-color':c.paso,'line-width':3.2,'line-dasharray':m.camino==='linea'?[1]:[0,2.1]}},
   {id:'nombres',...S,'source-layer':'transportation_name',type:'symbol',minzoom:13,filter:['match',['get','class'],['service','path','track'],false,true],layout:{visibility:m.nombres?'visible':'none','symbol-placement':'line','symbol-spacing':340,'text-field':['coalesce',['get','name:latin'],['get','name']],'text-font':['Instrument'],'text-size':['interpolate',['linear'],['zoom'],13,13,17,19],'text-max-angle':28,'text-padding':14},paint:{'text-color':c.nombre,'text-halo-color':c.fondo,'text-halo-width':1.6}}
  ]};
}
const trazo=l=>({type:'Feature',properties:{},geometry:{type:'LineString',coordinates:l||[]}});
const MINTAS={fondo:{'background-color':'fondo'},verde1:{'fill-color':'verde'},verde2:{'fill-color':'verde'},agua:{'fill-color':'agua'},rio:{'line-color':'agua'},casas:{'fill-color':'casa'},chicas:{'line-color':'menor'},medias:{'line-color':'media'},mayores:{'line-color':'mayor'},paso:{'line-color':'paso'},nombres:{'text-color':'nombre','text-halo-color':'fondo'}};

/* ---------- Dibujos ---------- */
const I={mapa:'<svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20zM9 4v13.5M15 6.5V20"/></svg>',
 cierra:'<svg aria-hidden="true" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
 mas:'<svg aria-hidden="true" width="24" height="24" fill="currentColor"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>',
 tecla:'<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><rect x="3" y="6" width="18" height="12" rx="2.5"/><path d="M7 10h.01M12 10h.01M17 10h.01M8 14h8"/></svg>',
 micro:'<svg aria-hidden="true" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/></svg>',
 voz:'<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="M4 10v4h3l4 3.5v-11L7 10zM15 9.5a4 4 0 0 1 0 5M17.5 7a8 8 0 0 1 0 10"/></svg>'};
const ondas=(n,a,k)=>`<div class="ondas">${Array.from({length:n},(_,i)=>`<b style="width:${a+i*k}px;height:${a+i*k}px;--o:${(.34-i*.07).toFixed(2)};--d:${i*.25}s"></b>`).join('')}</div>`;

/* ---------- La ruta ---------- */
function monta(caja,datos,o={}){
 let d=datos,sel=null,ult=null,vista='mapa',mapa=null,listo=false,marcas={},reloj=0,muerta=false;
 const oidas=new Set(d.oidas||[]),quieto=matchMedia('(prefers-reduced-motion:reduce)').matches;
 const P=()=>d.paradas,una=id=>P().find(x=>x.id===id),indice=id=>P().findIndex(x=>x.id===id),asp=x=>aspecto(d,x);
 const CHARLA=`<div class="luz"></div><div class="txc"></div><div class="cima"><button class="ico" data-va="mapa" aria-label="Ver el mapa de la ruta">${I.mapa}</button><h2 class="serif"></h2><button class="ico" data-k="despide" aria-label="Despedirse">${I.cierra}</button></div><div class="figura">${ondas(4,250,74)}<div class="cuerpo"></div></div><div class="dice"><p class="tuya" hidden></p><p class="voz" aria-live="polite"></p><div class="sugiere" hidden></div></div><div class="mandos"><button data-k="nota" aria-label="Escribir">${I.tecla}</button><button class="micro" data-k="nota" aria-label="Hablar">${I.micro}</button><button data-k="mudo" aria-pressed="false" aria-label="Silenciar">${I.voz}</button></div><p class="pie">Recreación con IA. Muestra sin conectar</p>`;
 const PANT={mapa:`<div class="cab"><div><h1 class="serif"></h1><p aria-live="polite"></p></div><button class="ico" data-k="info" aria-label="Sobre esta ruta">${I.mas}</button></div><div class="plano"><div class="lienzo"></div><button class="otra" data-k="otra"></button></div><div class="bajo"></div><div class="fichas"></div><p class="pie">Mapa: <a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">© OpenMapTiles</a>, datos de <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a></p>`,charla:CHARLA,
  adios:`<div class="paso"></div><div class="txc"></div><svg class="hilo" aria-hidden="true"></svg><div class="cima"><button class="ico" data-va="mapa" aria-label="Ver el mapa de la ruta">${I.mapa}</button></div><div class="ultima"><span class="quien"></span><p></p></div><div class="llega">${ondas(5,210,84)}<h2 class="serif"></h2><div class="cuerpo"></div></div><div class="fin"><p></p><button class="pulsa" data-k="lleva"></button><button class="pulsa dos" data-k="queda"></button><p class="pie">Recreación con IA. Muestra sin conectar</p></div>`};
 const pan=k=>`<section class="pantalla ${k}${k==='mapa'?' vista':''}">${PANT[k]}</section>`;
 caja.classList.add('ruta');caja.classList.toggle('tres',!!o.tres);
 caja.innerHTML=o.tres?Object.keys(PANT).map(k=>`<figure><div class="marco">${pan(k)}</div><figcaption>${esc(o.tres[k])}</figcaption></figure>`).join(''):Object.keys(PANT).map(pan).join('');
 caja.insertAdjacentHTML('beforeend','<div class="hoja" role="dialog" aria-modal="true"><div></div></div>');
 const $=(s,r=caja)=>r.querySelector(s),M=$('.mapa'),C=$('.charla'),A=$('.adios'),plano=$('.plano'),fichas=$('.fichas'),hoja=$('.hoja');
 if(o.tres)hoja.style.position='fixed';
 const figura=x=>x.img&&d.tarjeta.figura;
 const src=x=>esc(x.img.src.startsWith('img/')?(o.base||'')+x.img.src:x.img.src);
 const disco=(x,r)=>{const t=textura(asp(x)),q=d.tarjeta.disco;if(!x.img||q!=='foto')return`<span class="disco" style="${tinta(asp(x))}"><i>${t}</i><span class="letra"><b>${q==='numero'?indice(x.id)+1:esc((x.nombre||'?')[0])}</b></span></span>`;
  const[a,b,z]=x.img.cara;return`<span class="disco" style="${tinta(asp(x))}"><i>${t}<img src="${src(x)}" alt="" style="width:${z*100}%;left:${50-a*z*100}%;top:0;transform:translateY(calc(-${b*100}% + ${r/2}px))"></i></span>`};
 const cuerpo=x=>x.img?`<img src="${src(x)}" alt="Estatua de ${esc(x.nombre)}">`:`<span class="disco"><span class="letra"><b>${esc((x.nombre||'?')[0])}</b></span></span>`;
 const sigue=x=>{const i=indice(x.id);if(x.sigue&&x.sigue!==x.id&&una(x.sigue))return una(x.sigue);const f=[...P().slice(i+1),...P().slice(0,i)];return f.find(y=>!oidas.has(y.id))||f[0]};

 /* Mapa */
 const desde=x=>{const i=indice(x.id);if(d.orden==='libre'){const u=ult&&una(ult);return u&&u!==x?indice(u.id):-1}return i-1};
 const textoLejos=x=>{const j=desde(x),i=indice(x.id);if(j<0)return d.orden==='libre'?(x.id===ult?'<b>Estás aquí</b>':esc(x.lugar)):`<b>Empieza aquí</b>${esc(x.lugar)}`;const l=d.tarjeta.tiempo==='nada'?null:lejos(d,j,i);return l?`<b>${l.t}</b>desde ${esc(P()[j].nombre)}`:esc(x.lugar)};
 const colorMapa=()=>{const x=una(sel);return d.mapa.sigue&&x?asp(x).color:d.mapa.color};
 function pintaMapa(){
  const a={color:colorMapa()},p=paleta(a),x=una(sel);M.style.cssText=tinta(a)+`;--mfg:${p.fg};--mdeep:${p.deep}`;
  const n=oidas.size;$('.cab p',M).textContent=[d.frase,n?`Llevas ${n} de ${P().length}`:''].filter(Boolean).join('. ');
  for(const y of P()){const b=marcas[y.id]?.b;if(b){b.setAttribute('aria-pressed',y.id===sel);b.classList.toggle('oida',oidas.has(y.id))}const f=fichas.querySelector(`[data-f="${y.id}"] .lejos`);if(f)f.innerHTML=textoLejos(y)}
  plano.querySelector(':scope>.tx')?.remove();if(d.mapa.textura!=='nada'||!d.mapa.textunica){const t=d.mapa.textunica||!x?d.mapa:asp(x);plano.insertAdjacentHTML('beforeend',textura({textura:t.textura,fuerza:t.fuerza*.45,...a}))};
  if(listo){const c=colores(p,d.mapa);for(const[k,v]of Object.entries(MINTAS))for(const q in v)mapa.setPaintProperty(k,q,c[v[q]])}
 }
 const lados=()=>{ // El nombre de cada disco, donde no pise a otro
  const t=d.tarjeta.tam,W=plano.clientWidth,Q=P().filter(x=>marcas[x.id]).map(x=>{const q=mapa.project([x.lon,x.lat]);return{x,px:q.x,py:q.y,w:marcas[x.id].e.offsetWidth}}),cajas=Q.map(q=>[q.px-t/2-6,q.py-t/2-6,q.px+t/2+6,q.py+t/2+6]);
  const pisa=(a,b)=>Math.max(0,Math.min(a[2],b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[3],b[3])-Math.max(a[1],b[1]));
  Q.forEach((q,i)=>{const op={abajo:[q.px-q.w/2,q.py+t/2+7,q.px+q.w/2,q.py+t/2+29],izq:[q.px-t/2-11-q.w,q.py-12,q.px-t/2-9,q.py+12],der:[q.px+t/2+9,q.py-12,q.px+t/2+11+q.w,q.py+12],arriba:[q.px-q.w/2,q.py-t/2-29,q.px+q.w/2,q.py-t/2-7]};
   let m='abajo',v=1e9;for(const k in op){const c=op[k],s=cajas.reduce((z,b,j)=>z+(j===i?0:pisa(c,b)),0)+Math.max(0,8-c[0])*40+Math.max(0,c[2]-W+8)*40;if(s<v-1)v=s,m=k}marcas[q.x.id].e.dataset.l=m;cajas.push(op[m])})};
 function encuadra(suave=true){
  if(!mapa||!P().length)return;const H=plano.clientHeight,t=d.tarjeta.tam,o2={duration:suave&&!quieto?900:0,pitch:d.mapa.inclina,bearing:0},x=una(sel);
  if(H<60)return;
  if(d.mapa.encuadre==='sigue'&&x||P().length===1)return mapa.easeTo({...o2,center:[(x||P()[0]).lon,(x||P()[0]).lat],zoom:15.4,offset:[0,8]});
  const b=new maplibregl.LngLatBounds();for(const y of P())b.extend([y.lon,y.lat]);
  mapa.fitBounds(b,{...o2,maxZoom:16,padding:{top:Math.min(H*.3,d.otra.nombre?74:54),bottom:Math.min(H*.32,t/2+64),left:t/2+18,right:t/2+18}});
 }
 function discos(){
  for(const k in marcas){marcas[k].m.remove()}marcas={};if(!mapa)return;
  for(const x of P()){const c=document.createElement('div'),b=document.createElement('button');b.className='sitio';b.style.cssText=tinta(asp(x))+`;--tam:${d.tarjeta.tam}px`;b.setAttribute('aria-label',x.nombre);b.innerHTML=disco(x,d.tarjeta.tam)+`<em>${esc(x.nombre)}</em>`;c.append(b);
   const m=new maplibregl.Marker({element:c,draggable:!!o.mueve}).setLngLat([x.lon,x.lat]).addTo(mapa);let movida=0;
   b.onclick=()=>{if(Date.now()-movida>250)elige(x.id)};
   if(o.mueve){m.on('dragstart',()=>elige(x.id));m.on('dragend',()=>{movida=Date.now();const q=m.getLngLat();o.mueve(x.id,+q.lat.toFixed(6),+q.lng.toFixed(6))})}
   marcas[x.id]={m,b,e:b.querySelector('em')}}
  lados();
 }
 const ponFichas=()=>{fichas.innerHTML=P().map(x=>`<article class="ficha${figura(x)?' con':''}" data-f="${x.id}" style="${tinta(asp(x))}">${textura(asp(x))}${figura(x)?`<img src="${src(x)}" alt="" style="--x:${x.img.cara[0]};--y:${x.img.cara[1]};--w:${Math.round(x.img.cara[2]*112)}px">`:''}<h2 class="serif alto${x.nombre.length>11?' largo':''}">${esc(x.nombre)}</h2><p class="frase alto">${esc(x.frase)}</p><p class="lejos"></p><button class="hablar" data-habla="${x.id}">Hablar</button></article>`).join('')};
 const alinea=suave=>{const f=fichas.querySelector(`[data-f="${sel}"]`);if(f)fichas.scrollTo({left:f.offsetLeft-(fichas.clientWidth-f.clientWidth)/2,behavior:suave&&!quieto?'smooth':'instant'})};
 let mudo=0;
 function marca(id,avisa=true){const cambia=sel!==id;sel=id;pintaMapa();if(cambia&&d.mapa.encuadre==='sigue')encuadra();if(avisa&&cambia)o.elige?.(id)}
 function elige(id,avisa=true){if(!una(id))return;mudo=Date.now()+800;marca(id,avisa);alinea(true)}
 fichas.addEventListener('scroll',()=>{if(Date.now()<mudo)return;const m=fichas.scrollLeft+fichas.clientWidth/2;let b=null,q=1e9;for(const f of fichas.children){const v=Math.abs(f.offsetLeft+f.clientWidth/2-m);if(v<q)q=v,b=f.dataset.f}if(b&&b!==sel)marca(b)});

 /* Charla */
 const voz=$('.voz',C),sug=$('.sugiere',C),dice=$('.dice',C),hechas=new Set();let quien=null,n=0;
 const ADIOS='Tengo que irme',saludo=x=>x.saludo||x.frase||`Hola. Soy ${x.nombre}.`;
 const acaba=()=>{clearInterval(reloj);for(const s of voz.children)s.className='ya';C.classList.remove('suena');sug.hidden=false;sug.replaceChildren(...[...(quien.preguntas||[]).map(r=>r[0]).filter(t=>!hechas.has(t)),ADIOS].map(t=>{const b=document.createElement('button');b.textContent=t;return b}));dice.scrollTo({top:dice.scrollHeight,behavior:'smooth'})};
 function di(t,q,ya){clearInterval(reloj);n=0;voz.replaceChildren(...t.split(/\s+/).map(w=>{const s=document.createElement('span');s.textContent=w+' ';return s}));const u=$('.tuya',C);u.hidden=!q;u.textContent=q||'';sug.hidden=true;dice.scrollTop=0;if(ya||quieto)return acaba();
  C.classList.add('suena');reloj=setInterval(()=>{if(muerta)return clearInterval(reloj);const s=voz.children[n++];if(!s)return acaba();s.className='ya';const y=s.offsetTop-dice.clientHeight*.55;if(y>dice.scrollTop)dice.scrollTo({top:y,behavior:'smooth'})},200)}
 function charla(x,ya){quien=x;hechas.clear();C.style.cssText=tinta(asp(x));$('.cima h2',C).textContent=x.nombre;$('.cuerpo',C).innerHTML=cuerpo(x);$('.txc',C).innerHTML=textura(asp(x));di(saludo(x),'',ya)}
 sug.addEventListener('click',v=>{const b=v.target.closest('button');if(!b)return;const r=(quien.preguntas||[]).find(r=>r[0]===b.textContent);if(r){hechas.add(r[0]);di(r[1],r[0])}else despide()});

 /* Despedida */
 const regla=document.createElement('canvas').getContext('2d');
 function adios(x){
  const y=sigue(x);if(!y)return false;const a=paleta(asp(x)),l=lejos(d,indice(x.id),indice(y.id));A.dataset.de=x.id;A.dataset.a=y.id;
  regla.font='400 100px "Instrument Serif"';const k=regla.measureText(y.nombre).width/100-.03*y.nombre.length;
  A.style.cssText=tinta(asp(y))+`;--de-base:${a.base};--de-deep:${a.deep};--de-fg:${a.fg};--z:min(104px,calc(84cqw/${Math.max(k,1).toFixed(2)}))`;
  $('.quien',A).innerHTML=disco(x,64);$('.ultima p',A).textContent=x.adios||`Antes de irte, un favor. Cerca de aquí está ${y.nombre}. Ve a verle y dile que vas de mi parte.`;
  $('.llega h2',A).innerHTML='<small>Te espera</small>'+esc(y.nombre);$('.cuerpo',A).innerHTML=cuerpo(y);$('.txc',A).innerHTML=textura(asp(y));
  $('.fin p',A).textContent=l?`A unos ${l.min===1?'pasos':l.min+' minutos andando'}`:y.lugar;$('[data-k=lleva]',A).textContent=y.nombre.length>14?'Llévame':`Llévame con ${y.nombre}`;$('[data-k=queda]',A).textContent=x.nombre.length>14?'Quedarme aquí':`Quedarme con ${x.nombre}`;hilo();return true}
 function hilo(){const q=$('.quien .disco',A);if(!q)return;const m=A.getBoundingClientRect(),e=m.width/A.offsetWidth||1,a=q.getBoundingClientRect(),h=$('.llega h2',A).getBoundingClientRect(),x=(a.left-m.left)/e+32,y=(a.bottom-m.top)/e+12,y2=(h.top-m.top)/e+14,x2=A.offsetWidth/2-72;
  $('.hilo',A).innerHTML=y2-y>10?`<path d="M${x},${y}C${x},${y2} ${x},${y2} ${x2},${y2}" fill="none" stroke="var(--fg)" stroke-opacity=".8" stroke-width="2" stroke-dasharray="1 7" stroke-linecap="round"/>`:''}
 function despide(){clearInterval(reloj);if(quien&&!sug.childElementCount)acaba();oye(quien.id);if(!adios(quien))return va('mapa');va('adios')}
 const oye=id=>{oidas.add(id);ult=id;pintaMapa()};

 /* Moverse */
 function va(k){vista=k;if(o.tres)return $('.'+k).closest('figure').scrollIntoView({behavior:quieto?'instant':'smooth',inline:'center',block:'nearest'});for(const q of[M,C,A])q.classList.toggle('vista',q.classList.contains(k));if(k==='adios')hilo();o.va?.(k)}
 const nota=(t,h)=>{hoja.firstChild.innerHTML=`<h2>${esc(t)}</h2>${h}<button class="pulsa" data-k="cierra">Cerrar</button>`;hoja.classList.add('abierta');hoja.querySelector('button').focus()};
 caja.addEventListener('click',v=>{
  if(v.target===hoja)return hoja.classList.remove('abierta');const b=v.target.closest('button');if(!b)return;
  if(b.dataset.va)va(b.dataset.va);
  if(b.dataset.habla){const x=una(b.dataset.habla);if(x.pantalla&&!x.saludo)return o.abre?o.abre(x):void(location.href=(o.creador||'../creador/')+'?ver='+encodeURIComponent(x.pantalla));sel=x.id;if(d.soloHablan&&!x.saludo)return nota(x.nombre,`<p>En esta muestra todavía no habla. ${esc(x.nombre)} tendría aquí su propia charla, con su color y su voz.</p>`);charla(x);va('charla')}
  switch(b.dataset.k){
   case'nota':return nota(`${quien.nombre} te escucha`,'<p>Aquí contestaría a lo que le preguntes. Esta muestra no tiene IA conectada.</p>');
   case'mudo':return b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true');
   case'despide':return despide();
   case'queda':return va('charla');
   case'lleva':oye(A.dataset.de);elige(A.dataset.a);return va('mapa');
   case'otra':return nota(d.otra.nombre,`<p>${esc(d.otra.texto)}</p>`);
   case'info':return nota(d.nombre||'La ruta',(d.sobre||'').split('\n').filter(Boolean).map(t=>`<p>${esc(t)}</p>`).join('')+'<p>Mapa y caminos con datos de OpenStreetMap, servidos por OpenFreeMap y FOSSGIS. <a href="https://www.openstreetmap.org/fixthemap" target="_blank" rel="noopener">Corregir el mapa</a>.</p>');
   case'cierra':return hoja.classList.remove('abierta')}
 });

 function textos(){const t=d.nombre||'Tu ruta';$('.cab h1',M).textContent=t;M.style.setProperty('--t','54px');$('.cab h1',M).style.setProperty('--t',t.length>20?'40px':'54px');$('.otra',M).textContent=d.otra.nombre;$('.otra',M).hidden=!d.otra.nombre}
 function pinta(nuevo,enc){ // nuevo: los datos; enc: volver a encuadrar
  if(nuevo)d=nuevo;if(!una(sel))sel=(una(d.empieza)||P()[0])?.id||null;for(const i of[...oidas])if(!una(i))oidas.delete(i);if(!ult||!una(ult))ult=[...oidas].at(-1)||null;
  textos();ponFichas();discos();pintaMapa();alinea(false);
  if(listo){const m=d.mapa,v=(k,s)=>mapa.setLayoutProperty(k,'visibility',s?'visible':'none');v('casas',m.casas);v('chicas',m.calles==='todas');v('medias',m.calles!=='pocas');v('nombres',m.nombres);v('paso',m.camino!=='nada'&&d.orden==='fijo');mapa.setPaintProperty('paso','line-dasharray',m.camino==='linea'?[1]:[0,2.1]);mapa.getSource('paso').setData(trazo(d.pasos?.clave===clave(d)?d.pasos.linea:P().map(x=>[x.lon,x.lat])));if(enc)encuadra()}
  const x=una(o.tres?d.empieza:vista==='mapa'?sel:quien?.id)||una(sel);if(x){if(o.tres||vista!=='mapa')charla(x,true);else quien=x;if(o.tres||vista==='adios')adios(x)}
 }
 const primera=P()[0]||{lon:d.centro?.[0]??16.37,lat:d.centro?.[1]??48.2};sel=(una(d.empieza)||P()[0])?.id||null;
 try{
  mapa=new maplibregl.Map({container:$('.lienzo'),style:estilo(paleta({color:colorMapa()}),d.mapa,d.pasos?.linea,o),center:[primera.lon,primera.lat],zoom:14,attributionControl:false,dragRotate:false,pitchWithRotate:false,touchPitch:false,maxPitch:60,fadeDuration:200,renderWorldCopies:false,...(o.limites?{maxBounds:o.limites,minZoom:o.zooms[0]}:{})});
  mapa.touchZoomRotate.disableRotation();mapa.on('load',()=>{listo=true;pinta(null,false);encuadra(false)});mapa.on('move',lados);mapa.on('error',e=>o.falla?.(e.error));
  if(o.toca)mapa.on('click',e=>o.toca(+e.lngLat.lat.toFixed(6),+e.lngLat.lng.toFixed(6)));
 }catch(e){$('.lienzo').innerHTML='<p class="aviso">Este navegador no puede dibujar el mapa.</p>'}
 pinta();
 const ro=new ResizeObserver(()=>{alinea(false);encuadra(false);hilo()});ro.observe(plano);document.fonts.ready.then(()=>{if(!muerta){lados&&mapa&&lados();if(A.dataset.de&&una(A.dataset.de))adios(una(A.dataset.de));hilo()}});
 return{pinta,elige,encuadra,va,muestra(k,id){const x=una(id)||una(sel);if(k!=='mapa'&&x){if(k==='charla')charla(x);else{quien=x;if(!adios(x))return false}}va(k);return true},mapa:()=>mapa,centro:()=>{const c=mapa.getCenter();return[c.lng,c.lat]},vuela:(lon,lat,zoom)=>mapa.easeTo({center:[lon,lat],zoom:zoom||15,duration:quieto?0:900}),vista:()=>vista,quita(){muerta=true;clearInterval(reloj);ro.disconnect();mapa?.remove();caja.replaceChildren()}};
}

/* ---------- Datos ---------- */
const VACIA={v:1,nombre:'',frase:'',proposito:'',sobre:'',otra:{nombre:'',texto:''},orden:'fijo',empieza:'',paradas:[],mapa:{sigue:true,unico:false,color:'bronce',textunica:false,textura:'nada',fuerza:50,fuerte:50,calles:'todas',casas:true,nombres:true,camino:'puntos',encuadre:'toda',inclina:0},tarjeta:{tiempo:'ambos',figura:true,disco:'foto',tam:48},pasos:null};
const ELIGE={orden:['fijo','libre'],calles:['todas','medias','pocas'],camino:['puntos','linea','nada'],encuadre:['toda','sigue'],tiempo:['ambos','min','m','nada'],disco:['foto','inicial','numero']};
const color=c=>c in FONDOS&&Object.hasOwn(FONDOS,c)||/^#[0-9a-f]{6}$/i.test(c)?c:'bronce',tope=(v,a,b,x)=>Number.isFinite(+v)?Math.min(b,Math.max(a,+v)):x,txt=(v,n=2000)=>String(v??'').slice(0,n);
const foto=u=>typeof u==='string'&&/^(img\/[\w-]+\.webp|data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+)$/.test(u);
// Un archivo de fuera solo entra con los valores que se conocen
function limpia(x){
 if(!x||typeof x!=='object'||!Array.isArray(x.paradas))throw Error('no es una ruta');
 const caso=(o,b)=>Object.fromEntries(Object.entries(b).map(([k,v])=>{const w=o?.[k];return[k,ELIGE[k]?(ELIGE[k].includes(w)?w:v):k==='color'?color(w??v):k==='textura'?(Object.hasOwn(TEXTURAS,w)?w:v):typeof v==='boolean'?(typeof w==='boolean'?w:v):typeof v==='number'?tope(w,...({tam:[32,72],inclina:[0,60]}[k]||[0,100]),v):txt(w)]}));
 const ids=new Set(),r={v:1,nombre:txt(x.nombre,80),frase:txt(x.frase,120),proposito:txt(x.proposito),sobre:txt(x.sobre),otra:{nombre:txt(x.otra?.nombre,40),texto:txt(x.otra?.texto)},orden:x.orden==='libre'?'libre':'fijo',mapa:caso(x.mapa,VACIA.mapa),tarjeta:caso(x.tarjeta,VACIA.tarjeta)};
 r.paradas=x.paradas.slice(0,25).filter(p=>p&&Number.isFinite(+p.lat)&&Number.isFinite(+p.lon)&&Math.abs(p.lat)<=85&&Math.abs(p.lon)<=180).map(p=>{
  let id=txt(p.id,40).replace(/[^\w-]/g,'')||'p';while(ids.has(id))id+='x';ids.add(id);const c=p.img?.cara;
  return{id,nombre:txt(p.nombre,60),lugar:txt(p.lugar,80),frase:txt(p.frase,160),lat:+p.lat,lon:+p.lon,color:color(p.color),textura:Object.hasOwn(TEXTURAS,p.textura)?p.textura:'nada',fuerza:tope(p.fuerza,0,100,50),img:p.img&&foto(p.img.src)?{src:p.img.src,cara:Array.isArray(c)&&c.length===3&&c.every(Number.isFinite)?c.map((v,i)=>tope(v,i<2?0:.3,i<2?1:12,.5)):[.5,.2,2]}:null,pantalla:txt(p.pantalla,60).replace(/[^a-z0-9-]/g,''),saludo:txt(p.saludo),preguntas:(Array.isArray(p.preguntas)?p.preguntas:[]).filter(q=>Array.isArray(q)&&q[0]&&q[1]).slice(0,5).map(q=>[txt(q[0],120),txt(q[1])]),adios:txt(p.adios,400),sigue:txt(p.sigue,40)}});
 r.empieza=ids.has(x.empieza)?x.empieza:r.paradas[0]?.id||'';r.oidas=(Array.isArray(x.oidas)?x.oidas:[]).filter(i=>ids.has(i));r.soloHablan=x.soloHablan===true;
 const s=x.pasos,nn=r.paradas.length,tabla=t=>Array.isArray(t)&&t.length===nn&&t.every(f=>Array.isArray(f)&&f.length===nn&&f.every(v=>v===null||Number.isFinite(v)));
 r.pasos=s&&s.clave===clave(r)&&tabla(s.min)&&tabla(s.m)&&Array.isArray(s.linea)?{clave:s.clave,min:s.min,m:s.m,linea:s.linea.filter(q=>Array.isArray(q)&&q.length===2&&q.every(Number.isFinite))}:null;
 return r;
}
/* Una parada puede salir de un diseño del creador de pantallas: nombre, lugar, frase, color, textura e imagen vienen de allí */
const REPO='alsase10X/neoars',CARPETA='urbano-pruebas/piezas',API=`https://api.github.com/repos/${REPO}/contents/${CARPETA}`;
// Primero la API de GitHub, que da lo último guardado; si no contesta, la copia pública y la de esta web
async function lee(f){for(const[u,o]of[[`${API}/${f}.json`,{headers:{Accept:'application/vnd.github.raw+json'}}],[`https://raw.githubusercontent.com/${REPO}/main/${CARPETA}/${f}.json`],[`../piezas/${f}.json`]]){try{const q=await fetch(u,{cache:'no-cache',...o});if(q.ok)return await q.json()}catch{}}throw Error('no está')}
function viste(x,g){const e=g.diseno||g,m=e.img,t=e.textos?.es&&e.idioma!=='es'?{...e,...e.textos.es}:e;
 x.nombre=txt([t.previo,t.nombre].filter(Boolean).join(' ').trim(),60)||x.nombre;x.lugar=txt(t.lugar,80);x.frase=txt(t.frase,160);x.color=e.color==='propio'&&e.propio?color(e.propio.main):color(e.color);x.textura=Object.hasOwn(TEXTURAS,e.textura)?e.textura:'nada';x.fuerza=tope(e.fuerza,0,100,50);
 if(e.modo!=='nada'&&m&&Array.isArray(m.foco)&&m.foco.length===4&&m.foco.every(Number.isFinite)){const u=e.duo==='natural'&&m.natural||m.src;if(foto(u)){const[a,b,w,h]=m.foco;x.img={src:u.startsWith('img/')?'../creador/'+u:u,cara:[a+w/2,b+h*.45,tope(.72/w,.3,12,2)]}}}else if(e.modo==='nada')x.img=null;
 return x}
const completa=async d=>{await Promise.all(d.paradas.filter(x=>x.pantalla).map(async x=>{try{viste(x,await lee('pantalla-'+x.pantalla))}catch{}}));return d};
return{lee,viste,completa,REPO,CARPETA,API,monta,limpia,camina,clave,lejos,metros,paleta,textura,tinta,FONDOS,TEXTURAS,VACIA,esc,foto};
})();
