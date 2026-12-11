// Cuando el cliente confirme su WhatsApp, ponerlo acá con código de país (ej.: '549341...').
// Mientras esté vacío, la reserva se confirma por teléfono.
const WHATSAPP = '';
const $ = s => document.querySelector(s);

// scroll suave (Lenis). En celular el dedo sigue con el scroll propio del teléfono.
// Si el archivo no carga, la página funciona con el scroll normal.
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
document.documentElement.classList.add('js');
const lenis = window.Lenis && !calm ? new Lenis({ autoRaf: true, lerp: 0.1, anchors: true, stopInertiaOnNavigate: true }) : null;

const barra = $('.barra');

// al pasar la portada, el botón de reservar del encabezado pasa a negro
function onScroll() {
  barra.classList.toggle('solida', scrollY > innerHeight * 0.75);
}
lenis ? lenis.on('scroll', onScroll) : addEventListener('scroll', onScroll, { passive: true });
onScroll();

// marquesinas infinitas: repetir el texto hasta que cada copia sea más ancha que la pantalla
// y ajustar la duración al ancho, para que siempre corran a la misma velocidad
const PX_POR_SEG = 60;
const BASE = new Map();
function llenar() {
  document.querySelectorAll('.marquesina').forEach(m => {
    const [a, b] = m.children;
    if (!BASE.has(m)) BASE.set(m, a.innerHTML);
    const base = BASE.get(m);
    a.innerHTML = base;
    for (let n = 1; a.scrollWidth < innerWidth + 200 && n < 20; n++) a.innerHTML += base;
    b.innerHTML = a.innerHTML;
    m.style.setProperty('--dur', (a.scrollWidth / PX_POR_SEG).toFixed(1) + 's');
  });
}
document.fonts.ready.then(llenar);
let anchoAntes = innerWidth;
addEventListener('resize', () => { if (innerWidth !== anchoAntes) { anchoAntes = innerWidth; llenar(); } });

// los bloques aparecen al entrar en pantalla
const io = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('visto'); io.unobserve(e.target); }
}), { rootMargin: '0px 0px -8% 0px' });
document.querySelectorAll('.sube').forEach(el => io.observe(el));

// carta por categorías (sin JavaScript se ven todas)
const tabs = [...document.querySelectorAll('.tabs button')];
function pick(b, move) {
  tabs.forEach(t => {
    t.setAttribute('aria-pressed', t === b);
    $('#cat-' + t.dataset.cat).hidden = t !== b;
  });
  if (!move) return;
  const bar = b.parentElement;
  bar.scrollTo({ left: b.offsetLeft - (bar.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' });
  // si la lista ya se pasó de largo, volver al principio de la hoja
  const gap = $('.hoja').getBoundingClientRect().top - bar.getBoundingClientRect().bottom;
  if (gap < 0) lenis ? lenis.scrollTo(scrollY + gap - 12) : scrollBy({ top: gap - 12 });
}
tabs.forEach(b => b.onclick = () => pick(b, true));
pick(tabs[0]);

// destacado: la salsa elegida
const elegida = $('.elegida b');
document.querySelectorAll('.chips input').forEach(i => i.addEventListener('change', () => { elegida.textContent = i.value; }));

// horarios en minutos, por día (0 = domingo). Más de 1440 = pasada la medianoche.
const HOURS = { 0: [[720, 930], [1200, 1440]], 1: [] };
for (let d = 2; d <= 6; d++) HOURS[d] = [[1200, 1470]];
const hhmm = m => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

// ahora en Rosario (UTC-3 todo el año)
const now = () => {
  const d = new Date(Date.now() - 3 * 3600e3);
  return { day: d.getUTCDay(), min: d.getUTCHours() * 60 + d.getUTCMinutes(), iso: d.toISOString().slice(0, 10) };
};
function status() {
  const { day, min } = now(), prev = (day + 6) % 7;
  const open = HOURS[day].some(([a, b]) => min >= a && min < b) || HOURS[prev].some(([, b]) => min + 1440 < b);
  const next = HOURS[day].find(([a]) => a > min);
  const el = $('#estado');
  if (!el) return; // el hero de la muestra no muestra el estado
  el.hidden = false;
  el.classList.toggle('si', open);
  el.textContent = open ? 'Abierto ahora' : next ? `Hoy abrimos a las ${hhmm(next[0])}` : 'Cerrado ahora';
}
status();
setInterval(status, 60000);

// reserva
const day = $('#dia'), hourBox = $('#hora'), err = $('#error');
const weekday = iso => new Date(iso + 'T12:00:00Z').getUTCDay();
const hourValue = () => (hourBox.querySelector('input:checked') || {}).value || '';
// horarios del día elegido (última mesa: una hora antes del cierre)
const horariosDe = iso => {
  const n = now(), out = [];
  HOURS[weekday(iso)].forEach(([a, b]) => {
    for (let m = a; m <= b - 60; m += 30) if (iso > n.iso || (iso === n.iso && m > n.min)) out.push(hhmm(m));
  });
  return out;
};
function slots() {
  const old = hourValue();
  err.textContent = '';
  if (!day.value) { hourBox.innerHTML = '<p class="sin-hora">Primero elegí el día.</p>'; return; }
  const list = horariosDe(day.value);
  if (!list.length) { hourBox.innerHTML = '<p class="sin-hora">No quedan horarios para ese día. Elegí otro.</p>'; return; }
  hourBox.replaceChildren(...list.map(h => {
    const l = document.createElement('label'), i = document.createElement('input');
    Object.assign(i, { type: 'radio', name: 'hora', value: h, checked: h === old });
    l.append(i, h);
    return l;
  }));
}

// calendario propio (el del navegador no se puede adaptar al diseño)
const calBtn = $('#dia-btn'), cal = $('#calendario'), calDias = $('#cal-dias');
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const iso = (y, m, d) => `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
const hoy = () => now().iso;
let vista = (() => { const [y, m] = hoy().split('-').map(Number); return { y, m: m - 1 }; })();
const primerMes = { ...vista };
const MESES_ADELANTE = 3;
function pintar() {
  const { y, m } = vista;
  $('#cal-mes').textContent = `${MESES[m]} ${y}`;
  const offset = (new Date(Date.UTC(y, m, 1)).getUTCDay() + 6) % 7; // empieza en lunes
  const total = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const celdas = [];
  for (let i = 0; i < offset; i++) celdas.push(Object.assign(document.createElement('span'), { className: 'vacio' }));
  for (let d = 1; d <= total; d++) {
    const f = iso(y, m, d), b = document.createElement('button');
    b.type = 'button'; b.textContent = d; b.dataset.f = f;
    const cerrado = HOURS[weekday(f)].length === 0, pasado = f < hoy();
    b.disabled = pasado || cerrado || !horariosDe(f).length;
    b.setAttribute('aria-label', new Date(f + 'T12:00:00Z').toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }) + (cerrado ? ', cerrado' : ''));
    if (f === hoy()) b.classList.add('hoy');
    if (f === day.value) { b.classList.add('elegido'); b.setAttribute('aria-pressed', 'true'); }
    celdas.push(b);
  }
  calDias.replaceChildren(...celdas);
  const meses = (vista.y - primerMes.y) * 12 + vista.m - primerMes.m;
  cal.querySelector('[data-ir="-1"]').disabled = meses <= 0;
  cal.querySelector('[data-ir="1"]').disabled = meses >= MESES_ADELANTE;
}
function abrirCal(abrir) {
  cal.hidden = !abrir;
  calBtn.setAttribute('aria-expanded', abrir);
  if (!abrir) return;
  if (day.value) { const [y, m] = day.value.split('-').map(Number); vista = { y, m: m - 1 }; }
  pintar();
  (calDias.querySelector('.elegido') || calDias.querySelector('button:not(:disabled)') || cal.querySelector('.cal-ir')).focus();
}
calBtn.onclick = () => abrirCal(cal.hidden);
cal.querySelectorAll('.cal-ir').forEach(b => b.onclick = () => {
  vista.m += Number(b.dataset.ir);
  if (vista.m < 0) { vista.m = 11; vista.y--; } else if (vista.m > 11) { vista.m = 0; vista.y++; }
  pintar();
});
calDias.onclick = e => {
  const b = e.target.closest('button');
  if (!b || b.disabled) return;
  day.value = b.dataset.f;
  $('#dia-txt').textContent = new Date(day.value + 'T12:00:00Z').toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
  calBtn.classList.add('lleno');
  abrirCal(false);
  slots();
  $('#listo').hidden = true;
  calBtn.focus();
};
// flechas del teclado para moverse entre días
calDias.addEventListener('keydown', e => {
  const paso = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
  if (!paso) return;
  e.preventDefault();
  const bs = [...calDias.querySelectorAll('button')], i = bs.indexOf(document.activeElement);
  for (let j = i + paso; j >= 0 && j < bs.length; j += paso) if (!bs[j].disabled) { bs[j].focus(); break; }
});
cal.addEventListener('keydown', e => { if (e.key === 'Escape') { abrirCal(false); calBtn.focus(); } });
document.addEventListener('click', e => { if (!cal.hidden && !e.target.closest('.dia-campo')) abrirCal(false); });

// personas: botones − y +
const personas = $('#personas');
document.querySelectorAll('.contador button').forEach(b => b.onclick = () => {
  personas.value = Math.min(40, Math.max(1, (Number(personas.value) || 0) + Number(b.dataset.paso)));
  $('#listo').hidden = true;
});
slots();
// si cambian los datos, el resumen anterior ya no vale
$('#form').addEventListener('input', () => { $('#listo').hidden = true; });

$('#form').onsubmit = e => {
  e.preventDefault();
  $('#listo').hidden = true;
  slots();
  const name = $('#nombre').value.trim(), people = Number($('#personas').value);
  if (err.textContent) return;
  if (!name) { err.textContent = 'Escribí tu nombre.'; $('#nombre').focus(); return; }
  if (!day.value) { err.textContent = 'Elegí el día.'; calBtn.focus(); return; }
  if (!hourValue()) { err.textContent = 'Elegí la hora.'; (hourBox.querySelector('input') || calBtn).focus(); return; }
  if (!Number.isInteger(people) || people < 1 || people > 40) { err.textContent = 'Indicá entre 1 y 40 personas.'; $('#personas').focus(); return; }
  const when = new Date(day.value + 'T12:00:00Z').toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
  const text = `Mesa para ${people} a nombre de ${name}, el ${when} a las ${hourValue()}.`;
  const link = (label, href) => Object.assign(document.createElement('a'), { className: 'pill', textContent: label, href });
  $('#resumen').textContent = text + (WHATSAPP ? ' Envianos el mensaje para confirmarla.' : ' Llamanos para confirmarla.');
  $('#acciones').replaceChildren(...(WHATSAPP
    ? [link('Enviar por WhatsApp', `https://wa.me/${WHATSAPP}?text=${encodeURIComponent('Hola, quiero reservar. ' + text)}`)]
    : [link('Llamar al 421-2396', 'tel:+543414212396'), link('Llamar al 447-6547', 'tel:+543414476547')]));
  $('#listo').hidden = false;
  $('#listo').focus();
};

// platos de la casa: suben en cascada al entrar en pantalla
const platos = [...document.querySelectorAll('.platos-casa li')];
const cascada = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('visto'); cascada.unobserve(e.target); }
}), { threshold: .2 });
platos.forEach((li, i) => { li.classList.add('espera'); li.style.setProperty('--d', i * .12 + 's'); cascada.observe(li); });

// ficha de cada plato. Solo datos que ya están en la web; completar con lo que confirme la cantina.
const PRECIO = 'Consultá el valor vigente al reservar.';
const CASERA = 'Amasada acá, todos los días.';
const FICHAS = {
  'lasana': { cat: 'Pastas', nombre: 'Lasaña con tuco', bajada: 'Una de las que nos hicieron conocidos.', datos: [['Lleva', 'Jamón, queso, huevo, carne y verdura.'], ['Salsa', 'Tuco.'], ['La pasta', CASERA], ['Precio', PRECIO]] },
  'tallarines-bolognesa': { cat: 'Pastas', nombre: 'Tallarines bolognesa', bajada: 'Tallarines al huevo, hechos en casa.', datos: [['La pasta', 'Al huevo. ' + CASERA], ['Salsa', 'Bolognesa.'], ['Otras salsas', 'Hay 22 para elegir.'], ['Precio', PRECIO]] },
  'sorrentinos': { cat: 'Pastas', nombre: 'Sorrentinos', bajada: 'Rellenos de jamón y queso.', datos: [['Relleno', 'Jamón y queso.'], ['Salsa', 'La que elijas: hay 22.'], ['La pasta', CASERA], ['Precio', PRECIO]] },
  'lomo-champignon': { cat: 'Carnes', nombre: 'Lomo al champignon', bajada: 'Bruno no es solo pasta.', datos: [['Lleva', 'Lomo con salsa y papas.'], ['Categoría', 'Carnes.'], ['Precio', PRECIO]] }
};
const ficha = document.getElementById('ficha');
let origen = null;
const abrir = (id, btn) => {
  const d = FICHAS[id]; origen = btn;
  const img = document.getElementById('ficha-img');
  img.src = 'fotos/platos/' + id + '-grande.webp';
  img.alt = btn.querySelector('img').alt;
  document.getElementById('ficha-cat').textContent = d.cat;
  document.getElementById('ficha-nombre').textContent = d.nombre;
  document.getElementById('ficha-bajada').textContent = d.bajada;
  document.getElementById('ficha-datos').replaceChildren(...d.datos.map(([k, v]) => {
    const fila = document.createElement('div');
    fila.append(Object.assign(document.createElement('dt'), { textContent: k }), Object.assign(document.createElement('dd'), { textContent: v }));
    return fila;
  }));
  ficha.classList.remove('cierra');
  ficha.showModal();
  lenis?.stop();
  document.body.classList.add('sin-scroll');
};
const cerrar = () => {
  if (!ficha.open || ficha.classList.contains('cierra')) return;
  const fin = () => { ficha.classList.remove('cierra'); ficha.close(); };
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return fin();
  ficha.classList.add('cierra');
  setTimeout(fin, 240);
};
ficha.addEventListener('close', () => { document.body.classList.remove('sin-scroll'); lenis?.start(); origen?.focus(); });
ficha.addEventListener('cancel', e => { e.preventDefault(); cerrar(); });
ficha.addEventListener('click', e => { if (e.target === ficha || e.target.closest('.cerrar')) cerrar(); });
ficha.querySelectorAll('.acciones a').forEach(a => a.addEventListener('click', () => { origen = null; ficha.close(); }));
document.querySelectorAll('.plato-png[data-plato]').forEach(b => b.addEventListener('click', () => abrir(b.dataset.plato, b)));

// los cuadros se balancean al aparecer y al pasar el mouse
const cuadros = [...document.querySelectorAll('.cuadro-pared')];
const mecer = c => { c.classList.remove('mece'); void c.offsetWidth; c.classList.add('mece'); };
const ojo = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.style.setProperty('--demora', cuadros.indexOf(e.target) * .18 + 's'); mecer(e.target); ojo.unobserve(e.target); }
}), { threshold: .5 });
cuadros.forEach(c => {
  ojo.observe(c);
  c.addEventListener('mouseenter', () => { if (matchMedia('(hover:hover)').matches) { c.style.setProperty('--demora', '0s'); mecer(c); } });
});
