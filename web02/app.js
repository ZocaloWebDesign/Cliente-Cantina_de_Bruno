// Cuando la cantina confirme su WhatsApp, ponerlo en WHATSAPP con código de país (ej.: '549341...').
const WHATSAPP = '';
const $ = s => document.querySelector(s);
// horarios en minutos, por día (0 = domingo). Más de 1440 = pasada la medianoche.
const HORAS = { 0: [[720, 930], [1200, 1440]], 1: [] };
for (let d = 2; d <= 6; d++) HORAS[d] = [[1200, 1470]];
const hhmm = m => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
// ahora en Rosario (UTC-3 todo el año)
const ahora = () => {
  const d = new Date(Date.now() - 3 * 3600e3);
  return { min: d.getUTCHours() * 60 + d.getUTCMinutes(), iso: d.toISOString().slice(0, 10) };
};
const diaSemana = iso => new Date(iso + 'T12:00:00Z').getUTCDay();

const form = $('#form'), { nombre, fecha, horario, personas, telefono } = form.elements;
fecha.min = ahora().iso;
fecha.max = new Date(Date.now() + 90 * 864e5).toISOString().slice(0, 10);

// última mesa: una hora antes del cierre
function cargarHoras() {
  const antes = horario.value, n = ahora(), f = fecha.value, lista = [];
  if (f) HORAS[diaSemana(f)].forEach(([a, b]) => {
    for (let m = a; m <= b - 60; m += 30) if (f > n.iso || (f === n.iso && m > n.min)) lista.push(hhmm(m));
  });
  const aviso = !f ? 'Elegí la fecha' : lista.length ? 'Elegí la hora' : diaSemana(f) === 1 ? 'Los lunes cerramos' : 'No quedan horarios';
  horario.replaceChildren(new Option(aviso, ''), ...lista.map(h => new Option(h + ' hs', h)));
  if (lista.includes(antes)) horario.value = antes;
}
fecha.addEventListener('change', cargarHoras);

// si cambian los datos, el mensaje preparado ya no vale
const sinMensaje = $('#mensaje').textContent;
const limpiar = () => {
  $('#mensaje').textContent = sinMensaje;
  $('#enviar').hidden = $('#aviso-wsp').hidden = true;
};
form.addEventListener('input', e => {
  limpiar();
  $('#error').textContent = '';
  e.target.removeAttribute('aria-invalid');
});

form.addEventListener('submit', e => {
  e.preventDefault();
  limpiar();
  cargarHoras();
  const cuantos = Number(personas.value);
  const fallas = [
    [nombre, !nombre.value.trim(), 'Escribí tu nombre y apellido.'],
    [fecha, !fecha.value || fecha.value < fecha.min || fecha.value > fecha.max, 'Elegí una fecha dentro de los próximos tres meses.'],
    [horario, !horario.value, fecha.value && diaSemana(fecha.value) === 1 ? 'Los lunes cerramos. Elegí otro día.' : 'Elegí el horario.'],
    [personas, !Number.isInteger(cuantos) || cuantos < 1 || cuantos > 40, 'Indicá entre 1 y 40 personas.'],
    [telefono, telefono.value.replace(/\D/g, '').length < 8, 'Escribí un teléfono con código de área.']
  ];
  fallas.forEach(([c, mal]) => c.toggleAttribute('aria-invalid', mal));
  const primera = fallas.find(f => f[1]);
  $('#error').textContent = primera ? primera[2] : '';
  if (primera) return primera[0].focus();
  const texto = [
    '¡Hola! Quisiera reservar una mesa en la Cantina de Bruno.',
    `- Nombre: ${nombre.value.trim()}`,
    `- Fecha: ${fecha.value.split('-').reverse().join('/')}`,
    `- Horario: ${horario.value} hs`,
    `- Personas: ${cuantos}`,
    `- Teléfono: ${telefono.value.trim()}`
  ].join('\n');
  $('#mensaje').textContent = texto;
  $('#enviar').href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`;
  $('#enviar').hidden = false;
  $('#aviso-wsp').hidden = !!WHATSAPP;
  $('#enviar').focus();
});


// flechas de las filas
document.querySelectorAll('.carrusel').forEach(c=>{const f=c.querySelector('.fila,.resenas'),a=c.querySelector('.antes'),d=c.querySelector('.despues');
const estado=()=>{a.disabled=f.scrollLeft<5;d.disabled=f.scrollLeft+f.clientWidth>f.scrollWidth-5};
a.onclick=()=>f.scrollBy({left:-f.clientWidth*.8});d.onclick=()=>f.scrollBy({left:f.clientWidth*.8});
f.addEventListener('scroll',estado,{passive:true});addEventListener('resize',estado);addEventListener('load',estado);estado()})

// carta: el fondo cambia según el tipo de plato y cada plato abre su ficha
const FICHAS = {"tallarines-con-tuco": {"cat": "Pastas", "nombre": "Tallarines con tuco", "bajada": "", "datos": [["La pasta", "Amasada acá, todos los días."], ["Otras salsas", "Hay 22 para elegir."], ["Categoría", "Pastas"], ["Precio", "$17.500 · precio de referencia de la carta."]], "foto": ""}, "tallarines-bolognesa": {"cat": "Pastas", "nombre": "Tallarines bolognesa", "bajada": "Tallarines al huevo, hechos en casa.", "datos": [["La pasta", "Al huevo."], ["Salsa", "Bolognesa."], ["Otras salsas", "Hay 22 para elegir."], ["Categoría", "Pastas"], ["Precio", "$20.000 · precio de referencia de la carta."]], "foto": "fotos/platos/tallarines-bolognesa-grande.webp"}, "noquis-4-formaggi": {"cat": "Pastas", "nombre": "Ñoquis 4 formaggi", "bajada": "", "datos": [["La pasta", "Amasada acá, todos los días."], ["Otras salsas", "Hay 22 para elegir."], ["Categoría", "Pastas"], ["Precio", "$19.000 · precio de referencia de la carta."]], "foto": "fotos/noquis.webp"}, "lasana-con-tuco": {"cat": "Pastas", "nombre": "Lasaña con tuco", "bajada": "Una de las que nos hicieron conocidos.", "datos": [["Lleva", "Jamón, queso, huevo, carne y verdura."], ["Salsa", "Tuco."], ["La pasta", "Amasada acá, todos los días."], ["Otras salsas", "Hay 22 para elegir."], ["Categoría", "Pastas"], ["Precio", "$22.500 · precio de referencia de la carta."]], "foto": "fotos/platos/lasana-grande.webp"}, "canelones-con-tuco": {"cat": "Pastas", "nombre": "Canelones con tuco", "bajada": "", "datos": [["La pasta", "Amasada acá, todos los días."], ["Otras salsas", "Hay 22 para elegir."], ["Categoría", "Pastas"], ["Precio", "$22.500 · precio de referencia de la carta."]], "foto": ""}, "salsa-bruno-2-personas": {"cat": "Pastas", "nombre": "Salsa “Bruno” (2 personas)", "bajada": "", "datos": [["La pasta", "Amasada acá, todos los días."], ["Otras salsas", "Hay 22 para elegir."], ["Categoría", "Pastas"], ["Precio", "$44.000 · precio de referencia de la carta."]], "foto": ""}, "sorrentinos": {"cat": "Pastas", "nombre": "Sorrentinos", "bajada": "Rellenos de jamón y queso.", "datos": [["Relleno", "Jamón y queso."], ["Salsa", "La que elijas: hay 22."], ["La pasta", "Amasada acá, todos los días."], ["Otras salsas", "Hay 22 para elegir."], ["Categoría", "Pastas"], ["Precio", "Consultá el valor vigente al reservar."]], "foto": "fotos/platos/sorrentinos-grande.webp"}, "tallarines-al-filetto": {"cat": "Pastas", "nombre": "Tallarines al filetto", "bajada": "Tallarines al huevo con salsa filetto.", "datos": [["La pasta", "Al huevo."], ["Salsa", "Filetto."], ["Otras salsas", "Hay 22 para elegir."], ["Categoría", "Pastas"], ["Precio", "Consultá el valor vigente al reservar."]], "foto": "fotos/platos/filetto-grande.webp"}, "sopresata-bruno": {"cat": "Entradas", "nombre": "Sopresata “Bruno”", "bajada": "", "datos": [["Categoría", "Entradas"], ["Precio", "$35.000 · precio de referencia de la carta."]], "foto": ""}, "antipasto-bruno": {"cat": "Entradas", "nombre": "Antipasto “Bruno”", "bajada": "", "datos": [["Categoría", "Entradas"], ["Precio", "$72.000 · precio de referencia de la carta."]], "foto": ""}, "vitel-tone": {"cat": "Entradas", "nombre": "Vitel toné", "bajada": "", "datos": [["Categoría", "Entradas"], ["Precio", "$28.000 · precio de referencia de la carta."]], "foto": ""}, "rabas": {"cat": "Entradas", "nombre": "Rabas", "bajada": "", "datos": [["Categoría", "Entradas"], ["Precio", "$24.000 · precio de referencia de la carta."]], "foto": ""}, "berenjenas-en-escabeche": {"cat": "Entradas", "nombre": "Berenjenas en escabeche", "bajada": "", "datos": [["Categoría", "Entradas"], ["Precio", "$10.000 · precio de referencia de la carta."]], "foto": ""}, "bife-de-lomo": {"cat": "Carnes", "nombre": "Bife de lomo", "bajada": "", "datos": [["Categoría", "Carnes"], ["Precio", "$23.000 · precio de referencia de la carta."]], "foto": ""}, "lomo-al-champignon": {"cat": "Carnes", "nombre": "Lomo al champignon", "bajada": "Bruno no es solo pasta.", "datos": [["Lleva", "Lomo con salsa y papas."], ["Categoría", "Carnes"], ["Precio", "$29.000 · precio de referencia de la carta."]], "foto": "fotos/platos/lomo-champignon-grande.webp"}, "entrecot": {"cat": "Carnes", "nombre": "Entrecot", "bajada": "", "datos": [["Categoría", "Carnes"], ["Precio", "$26.000 · precio de referencia de la carta."]], "foto": ""}, "milanesa-napolitana": {"cat": "Carnes", "nombre": "Milanesa napolitana", "bajada": "", "datos": [["Categoría", "Carnes"], ["Precio", "$28.000 · precio de referencia de la carta."]], "foto": ""}, "escalope-al-marsala": {"cat": "Carnes", "nombre": "Escalope al Marsala", "bajada": "", "datos": [["Categoría", "Carnes"], ["Precio", "$27.000 · precio de referencia de la carta."]], "foto": ""}, "pollo-a-la-plancha": {"cat": "Aves", "nombre": "½ pollo a la plancha", "bajada": "", "datos": [["Categoría", "Aves"], ["Precio", "$19.000 · precio de referencia de la carta."]], "foto": ""}, "pollo-al-marsala": {"cat": "Aves", "nombre": "½ pollo al Marsala", "bajada": "", "datos": [["Categoría", "Aves"], ["Precio", "$23.000 · precio de referencia de la carta."]], "foto": ""}, "suprema-napolitana": {"cat": "Aves", "nombre": "Suprema napolitana", "bajada": "", "datos": [["Categoría", "Aves"], ["Precio", "$25.000 · precio de referencia de la carta."]], "foto": ""}, "suprema-maryland": {"cat": "Aves", "nombre": "Suprema Maryland", "bajada": "", "datos": [["Categoría", "Aves"], ["Precio", "$33.000 · precio de referencia de la carta."]], "foto": ""}, "rabas-fritas": {"cat": "Pescados", "nombre": "Rabas fritas", "bajada": "", "datos": [["Categoría", "Pescados"], ["Precio", "$24.000 · precio de referencia de la carta."]], "foto": ""}, "filete-de-merluza": {"cat": "Pescados", "nombre": "Filete de merluza", "bajada": "", "datos": [["Categoría", "Pescados"], ["Precio", "$26.000 · precio de referencia de la carta."]], "foto": ""}, "filete-de-abadejo": {"cat": "Pescados", "nombre": "Filete de abadejo", "bajada": "", "datos": [["Categoría", "Pescados"], ["Precio", "$42.000 · precio de referencia de la carta."]], "foto": ""}, "cazuela-de-mariscos": {"cat": "Pescados", "nombre": "Cazuela de mariscos", "bajada": "Bruno también es mar.", "datos": [["Lleva", "Langostinos, papas y tomate."], ["Categoría", "Pescados"], ["Precio", "Consultá el valor vigente al reservar."]], "foto": "fotos/platos/cazuela-grande.webp"}, "costeleta-a-la-riojana": {"cat": "Cerdo y varios", "nombre": "Costeleta a la riojana", "bajada": "Con morrones y papas.", "datos": [["Lleva", "Costeleta con morrones, papas y salsa."], ["Categoría", "Cerdo y varios"], ["Precio", "$29.000 · precio de referencia de la carta."]], "foto": "fotos/platos/guiso-grande.webp"}, "arroz-con-mariscos": {"cat": "Cerdo y varios", "nombre": "Arroz con mariscos", "bajada": "", "datos": [["Categoría", "Cerdo y varios"], ["Precio", "$34.000 · precio de referencia de la carta."]], "foto": ""}, "polenta-con-albondigas": {"cat": "Cerdo y varios", "nombre": "Polenta con albóndigas", "bajada": "", "datos": [["Categoría", "Cerdo y varios"], ["Precio", "$29.000 · precio de referencia de la carta."]], "foto": ""}, "mixta": {"cat": "Ensaladas", "nombre": "Mixta", "bajada": "", "datos": [["Categoría", "Ensaladas"], ["Precio", "$8.000 · precio de referencia de la carta."]], "foto": ""}, "waldorf": {"cat": "Ensaladas", "nombre": "Waldorf", "bajada": "", "datos": [["Categoría", "Ensaladas"], ["Precio", "$19.000 · precio de referencia de la carta."]], "foto": ""}, "capresse": {"cat": "Ensaladas", "nombre": "Capresse", "bajada": "", "datos": [["Categoría", "Ensaladas"], ["Precio", "$20.000 · precio de referencia de la carta."]], "foto": ""}, "flan-casero": {"cat": "Postres", "nombre": "Flan casero", "bajada": "", "datos": [["Categoría", "Postres"], ["Precio", "$7.500 · precio de referencia de la carta."]], "foto": ""}, "tiramisu": {"cat": "Postres", "nombre": "Tiramisú", "bajada": "", "datos": [["Categoría", "Postres"], ["Precio", "$14.500 · precio de referencia de la carta."]], "foto": ""}, "don-pedro": {"cat": "Postres", "nombre": "Don Pedro", "bajada": "", "datos": [["Categoría", "Postres"], ["Precio", "$15.000 · precio de referencia de la carta."]], "foto": ""}, "copa-bruno": {"cat": "Postres", "nombre": "Copa “Bruno”", "bajada": "", "datos": [["Categoría", "Postres"], ["Precio", "$15.000 · precio de referencia de la carta."]], "foto": ""}};
const fondos = [...document.querySelectorAll('.fondo img')];
const verFondo = k => fondos.forEach(i => i.classList.toggle('on', i.dataset.f === k));
document.querySelectorAll('.plato-b').forEach(b => {
  b.addEventListener('mouseenter', () => verFondo(b.dataset.f));
  b.addEventListener('focus', () => verFondo(b.dataset.f));
});
const ficha = $('#ficha');
let origen = null;
function abrir(id, btn) {
  const d = FICHAS[id]; if (!d) return;
  origen = btn;
  const foto = $('#f-foto'), img = $('#f-img');
  foto.classList.toggle('sinfoto', !d.foto);
  foto.classList.toggle('recorte', d.foto.includes('platos/'));
  img.src = d.foto || 'fotos/escudo-carta.webp';
  img.alt = d.foto ? d.nombre : '';
  $('#f-cat').textContent = d.cat;
  $('#f-nombre').textContent = d.nombre;
  $('#f-baj').textContent = d.bajada; $('#f-baj').hidden = !d.bajada;
  $('#f-datos').replaceChildren(...d.datos.filter(([k]) => k !== 'Categoría').map(([k, v]) => {
    const f = document.createElement('div');
    f.append(Object.assign(document.createElement('dt'), { textContent: k }), Object.assign(document.createElement('dd'), { textContent: v }));
    return f;
  }));
  ficha.showModal();
  document.body.style.overflow = 'hidden';
}
document.querySelectorAll('.plato-b, .plato-b2').forEach(b => b.addEventListener('click', () => abrir(b.dataset.id, b)));
ficha.addEventListener('close', () => { document.body.style.overflow = ''; origen?.focus(); });
ficha.addEventListener('click', e => { if (e.target === ficha || e.target.closest('.cerrar')) ficha.close(); });
ficha.querySelectorAll('.f-acc a').forEach(a => a.addEventListener('click', () => { origen = null; ficha.close(); }));


/* Scroll suave con Lenis */
(function(){
  if(typeof Lenis==='undefined')return;
  if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  var de=document.documentElement;
  var lenis=new Lenis({duration:1.15,easing:function(t){return Math.min(1,1.001-Math.pow(2,-10*t))},smoothWheel:true});
  window.lenis=lenis;
  if(de.classList.contains('cargando'))lenis.stop();
  function raf(t){lenis.raf(t);requestAnimationFrame(raf)}requestAnimationFrame(raf);
  /* enlaces internos: bajan suave y quedan debajo del header fijo */
  document.addEventListener('click',function(e){
    var a=e.target.closest&&e.target.closest('a[href^="#"]');if(!a||e.defaultPrevented)return;
    var h=a.getAttribute('href');
    if(h==='#'||h==='#inicio'){e.preventDefault();lenis.scrollTo(0);return}
    var t;try{t=document.querySelector(h)}catch(_){return}
    if(!t)return;e.preventDefault();lenis.scrollTo(t,{offset:-84});
    if(history.replaceState)history.replaceState(null,'',h);
  });
  /* la ventana de detalle de cada plato frena el scroll de la página */
  var f=document.getElementById('ficha');
  if(f){f.setAttribute('data-lenis-prevent','');
    new MutationObserver(function(){if(f.hasAttribute('open'))lenis.stop();else if(!de.classList.contains('cargando'))lenis.start()}).observe(f,{attributes:true,attributeFilter:['open']});}
})();


/* Hero: zoom out al bajar el scroll, zoom in al subir */
(function(){
  var hero=document.querySelector('.hero');if(!hero)return;
  if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches){hero.style.setProperty('--z',1);return}
  var MAX=1.22,MIN=1,esperando=false;
  function pintar(){
    esperando=false;
    var h=hero.offsetHeight||1,p=Math.min(Math.max((window.scrollY||0)/h,0),1);
    hero.style.setProperty('--z',(MAX-(MAX-MIN)*p).toFixed(4));
  }
  function pedir(){if(!esperando){esperando=true;requestAnimationFrame(pintar)}}
  addEventListener('scroll',pedir,{passive:true});addEventListener('resize',pedir);pintar();
})();
