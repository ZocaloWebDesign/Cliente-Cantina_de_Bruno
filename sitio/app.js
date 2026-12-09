// Cuando el cliente confirme su WhatsApp, ponerlo acá con código de país (ej.: '549341...').
// Mientras esté vacío, la reserva se confirma por teléfono.
const WHATSAPP = '';
const $ = s => document.querySelector(s);

// scroll suave (Lenis). En celular el dedo sigue con el scroll propio del teléfono.
// Si el archivo no carga, la página funciona con el scroll normal.
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
document.documentElement.classList.add('js');
const lenis = window.Lenis && !calm ? new Lenis({ autoRaf: true, lerp: 0.1, anchors: true, stopInertiaOnNavigate: true }) : null;

// menú a pantalla completa
const menuBtn = $('.menu-btn'), menu = $('#menu'), barra = $('.barra');
const toggle = open => {
  menu.classList.toggle('abierto', open);
  document.body.classList.toggle('menu-abierto', open);
  menuBtn.setAttribute('aria-expanded', open);
  menuBtn.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
  if (lenis) open ? lenis.stop() : lenis.start();
};
menuBtn.onclick = () => toggle(!menu.classList.contains('abierto'));
menu.onclick = e => { if (e.target.closest('a')) toggle(false); };
$('.dock').onclick = () => toggle(false);
addEventListener('keydown', e => { if (e.key === 'Escape') toggle(false); });

// barra transparente sobre la portada, crema al bajar; el plato del centro gira con el scroll
const plato = $('.plato-centro');
function onScroll() {
  barra.classList.toggle('solida', scrollY > innerHeight * 0.75);
  if (plato && !calm) {
    const r = plato.getBoundingClientRect();
    plato.style.setProperty('--giro', ((r.top - innerHeight / 2) / innerHeight * -40).toFixed(2) + 'deg');
  }
}
lenis ? lenis.on('scroll', onScroll) : addEventListener('scroll', onScroll, { passive: true });
onScroll();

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

// foto de cada plato: en celular se abre al tocar, una por vez
const dishes = [...document.querySelectorAll('.plato')];
dishes.forEach(b => b.onclick = () => {
  const open = b.getAttribute('aria-expanded') !== 'true';
  dishes.forEach(d => d.setAttribute('aria-expanded', d === b && open));
});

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
  el.hidden = false;
  el.classList.toggle('si', open);
  el.textContent = open ? 'Abierto ahora' : next ? `Hoy abrimos a las ${hhmm(next[0])}` : 'Cerrado ahora';
}
status();
setInterval(status, 60000);

// reserva
const day = $('#dia'), hour = $('#hora'), err = $('#error');
const weekday = iso => new Date(iso + 'T12:00:00Z').getUTCDay();
day.min = now().iso;
function slots() {
  const old = hour.value;
  hour.replaceChildren();
  err.textContent = '';
  if (!day.value) { hour.add(new Option('Elegí el día', '')); return; }
  const n = now();
  HOURS[weekday(day.value)].forEach(([a, b]) => {
    // última mesa: una hora antes del cierre
    for (let m = a; m <= b - 60; m += 30) if (day.value > n.iso || (day.value === n.iso && m > n.min)) hour.add(new Option(hhmm(m)));
  });
  if ([...hour.options].some(o => o.value === old)) hour.value = old;
  if (hour.options.length) return;
  hour.add(new Option('Sin horarios', ''));
  err.textContent = day.value < n.iso ? 'Elegí un día de hoy en adelante.'
    : weekday(day.value) === 1 ? 'Los lunes cerramos. Elegí otro día.' : 'No quedan horarios para ese día. Elegí otro.';
}
day.onchange = slots;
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
  if (!day.value) { err.textContent = 'Elegí el día.'; day.focus(); return; }
  if (!Number.isInteger(people) || people < 1 || people > 40) { err.textContent = 'Indicá entre 1 y 40 personas.'; $('#personas').focus(); return; }
  const when = new Date(day.value + 'T12:00:00Z').toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
  const text = `Mesa para ${people} a nombre de ${name}, el ${when} a las ${hour.value}.`;
  const link = (label, href) => Object.assign(document.createElement('a'), { className: 'pill', textContent: label, href });
  $('#resumen').textContent = text + (WHATSAPP ? ' Envianos el mensaje para confirmarla.' : ' Llamanos para confirmarla.');
  $('#acciones').replaceChildren(...(WHATSAPP
    ? [link('Enviar por WhatsApp', `https://wa.me/${WHATSAPP}?text=${encodeURIComponent('Hola, quiero reservar. ' + text)}`)]
    : [link('Llamar al 421-2396', 'tel:+543414212396'), link('Llamar al 447-6547', 'tel:+543414476547')]));
  $('#listo').hidden = false;
  $('#listo').focus();
};
