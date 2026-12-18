const $ = s => document.querySelector(s);

// el encabezado se oscurece al bajar
const barra = $('.barra');
const alBajar = () => barra.classList.toggle('solida', scrollY > 40);
addEventListener('scroll', alBajar, { passive: true });
alBajar();

// horarios en minutos, por día (0 = domingo). Más de 1440 = pasada la medianoche.
const HORAS = { 0: [[720, 930], [1200, 1440]], 1: [] };
for (let d = 2; d <= 6; d++) HORAS[d] = [[1200, 1470]];
const hhmm = m => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
// ahora en Rosario (UTC-3 todo el año)
const ahora = () => {
  const d = new Date(Date.now() - 3 * 3600e3);
  return { dia: d.getUTCDay(), min: d.getUTCHours() * 60 + d.getUTCMinutes(), iso: d.toISOString().slice(0, 10) };
};
const diaSemana = iso => new Date(iso + 'T12:00:00Z').getUTCDay();

function estado() {
  const { dia, min } = ahora(), ayer = (dia + 6) % 7;
  const abierto = HORAS[dia].some(([a, b]) => min >= a && min < b) || HORAS[ayer].some(([, b]) => min + 1440 < b);
  const luego = HORAS[dia].find(([a]) => a > min);
  const el = $('#estado');
  el.textContent = abierto ? 'Abierto ahora' : luego ? `Hoy abrimos a las ${hhmm(luego[0])}` : 'Cerrado ahora · martes a domingo';
  el.classList.toggle('si', abierto);
  el.hidden = false;
}
estado();
setInterval(estado, 60000);

// reseñas: de a una
const voces = [...document.querySelectorAll('#voces li')];
let actual = 0;
const ver = n => {
  actual = (n + voces.length) % voces.length;
  voces.forEach((li, i) => { li.hidden = i !== actual; });
  $('#voces-n').textContent = `${actual + 1} / ${voces.length}`;
};
$('.voces-nav').hidden = false;
document.querySelectorAll('.voces-nav button').forEach(b => b.onclick = () => ver(actual + Number(b.dataset.ir)));
ver(0);

// reserva: no hay envío, se confirma por teléfono
const form = $('#form'), { nombre, dia, hora, personas } = form.elements;
dia.min = ahora().iso;
dia.max = new Date(Date.now() + 90 * 864e5).toISOString().slice(0, 10);

// última mesa: una hora antes del cierre
const horariosDe = iso => {
  const n = ahora(), lista = [];
  HORAS[diaSemana(iso)].forEach(([a, b]) => {
    for (let m = a; m <= b - 60; m += 30) if (iso > n.iso || (iso === n.iso && m > n.min)) lista.push(hhmm(m));
  });
  return lista;
};
function cargarHoras() {
  const antes = hora.value, lista = dia.value ? horariosDe(dia.value) : [];
  const aviso = !dia.value ? 'Elegí el día primero' : lista.length ? 'Elegí la hora' : diaSemana(dia.value) === 1 ? 'Los lunes cerramos' : 'No quedan horarios';
  hora.replaceChildren(new Option(aviso, ''), ...lista.map(h => new Option(h, h)));
  if (lista.includes(antes)) hora.value = antes;
}
dia.addEventListener('change', cargarHoras);
form.addEventListener('input', e => {
  $('#listo').hidden = true;
  $('#error').textContent = '';
  e.target.removeAttribute('aria-invalid');
});

form.addEventListener('submit', e => {
  e.preventDefault();
  cargarHoras();
  const cuantos = Number(personas.value);
  const fallas = [
    [nombre, !nombre.value.trim(), 'Escribí tu nombre.'],
    [dia, !dia.value || dia.value < dia.min || dia.value > dia.max, 'Elegí un día dentro de los próximos tres meses.'],
    [hora, !hora.value, dia.value && diaSemana(dia.value) === 1 ? 'Los lunes cerramos. Elegí otro día.' : 'Elegí la hora.'],
    [personas, !Number.isInteger(cuantos) || cuantos < 1 || cuantos > 40, 'Indicá entre 1 y 40 personas.']
  ];
  fallas.forEach(([c, mal]) => c.toggleAttribute('aria-invalid', mal));
  const primera = fallas.find(f => f[1]);
  $('#error').textContent = primera ? primera[2] : '';
  $('#listo').hidden = !!primera;
  if (primera) return primera[0].focus();
  const cuando = new Date(dia.value + 'T12:00:00Z').toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
  $('#resumen').textContent = `Mesa para ${cuantos} a nombre de ${nombre.value.trim()}, el ${cuando} a las ${hora.value}. Llamanos para confirmarla:`;
  $('#listo').focus();
});
