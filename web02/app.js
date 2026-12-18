// Cuando la cantina confirme su WhatsApp, ponerlo acá con código de país (ej.: '549341...').
const WHATSAPP = '';
const $ = s => document.querySelector(s);

// apertura: la imagen se abre al bajar y la barra pasa a papel al salir de ella
const apertura = $('.apertura'), barra = $('.barra');
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
function alBajar() {
  const r = apertura.getBoundingClientRect();
  if (!quieto) apertura.style.setProperty('--p', Math.min(1, Math.max(0, -r.top / (innerHeight * .9))).toFixed(3));
  barra.classList.toggle('papel', r.bottom < 80);
}
addEventListener('scroll', alBajar, { passive: true });
addEventListener('resize', alBajar);
alBajar();

// las fotos de la apertura se van pasando (hasta que haya video)
const cuadros = [...document.querySelectorAll('.pelicula img')];
let cual = 0;
if (!quieto) setInterval(() => {
  cuadros[cual].classList.remove('activa');
  cual = (cual + 1) % cuadros.length;
  cuadros[cual].classList.add('activa');
}, 4500);

// las secciones aparecen al entrar en pantalla
const ojo = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('visto'); ojo.unobserve(e.target); }
}));
document.querySelectorAll('.sube').forEach(el => ojo.observe(el));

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
