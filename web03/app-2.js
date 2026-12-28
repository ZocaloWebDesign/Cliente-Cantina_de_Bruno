// propuesta 2: misma lógica de app.js (reserva, fichas, horarios) para las secciones nuevas
// Cuando el cliente confirme su WhatsApp, ponerlo acá con código de país (ej.: '549341...').
// Mientras esté vacío, la reserva se confirma por teléfono.
const WHATSAPP = '5493410000000'; // número de EJEMPLO: reemplazar por el de la cantina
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
  document.body.classList.toggle('con-dock', scrollY > innerHeight * 0.6);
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

// la carta: se abre en una ventana al tocar una categoría
const tabs = [...document.querySelectorAll('.tabs button')];
function pick(b) {
  tabs.forEach(t => {
    t.setAttribute('aria-pressed', t === b);
  });
  document.querySelectorAll('.p2-carta .cat, #carta-dlg .cat').forEach(s => { s.hidden = b.dataset.cat !== 'todas' && s.id !== 'cat-' + b.dataset.cat; });
  const bar = b.parentElement;
  bar.scrollTo({ left: b.offsetLeft - (bar.clientWidth - b.offsetWidth) / 2, behavior: 'auto' });
}
tabs.forEach(b => b.onclick = () => pick(b));
pick(tabs.find(t => t.dataset.cat === '0'));
const cartaDlg = $('#carta-dlg');
const abrirCarta = n => {
  cartaDlg.showModal(); // primero se abre: con la ventana cerrada las pestañas miden 0
  pick(tabs.find(t => t.dataset.cat === String(n)) || tabs[1]);
  lenis?.stop();
  document.body.classList.add('sin-scroll');
};
cartaDlg.addEventListener('close', () => { document.body.classList.remove('sin-scroll'); lenis?.start(); });
cartaDlg.addEventListener('click', e => { if (e.target === cartaDlg || e.target.closest('.p2-cerrar')) cartaDlg.close(); });
document.querySelector('.p2-cats .toda').addEventListener('click', () => abrirCarta('todas'));
document.querySelectorAll('.p2-cats-lista button').forEach(b => b.addEventListener('click', () => abrirCarta(Number(b.dataset.cat))));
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
  let txt = 'Abierto ahora';
  if (!open && next) txt = `Hoy abrimos a las ${hhmm(next[0])}`;
  else if (!open) {
    const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
    for (let k = 1; k <= 7; k++) {
      const d = (day + k) % 7;
      if (HOURS[d].length) { txt = `Cerrado ahora · abrimos ${k === 1 ? 'mañana' : 'el ' + DIAS[d]} a las ${hhmm(HOURS[d][0][0])}`; break; }
    }
  }
  el.textContent = txt;
  // el cartel de reservas muestra lo mismo y resalta el día de hoy
  const ce = $('#cartel-estado-txt');
  if (ce) {
    ce.textContent = txt;
    $('#cartel-estado').classList.toggle('si', open);
    document.querySelectorAll('.cartel-dias li').forEach(li => li.classList.toggle('hoy', li.dataset.d.split(',').includes(String(day))));
  }
}
status();
setInterval(status, 60000);

// reloj: cuánto falta para abrir (o para cerrar), en hora de Rosario
(() => {
  const txt = $('#reloj-txt'), reloj = $('#reloj');
  if (!txt) return;
  const dd = n => String(n).padStart(2, '0');
  const tic = () => {
    const d = new Date(Date.now() - 3 * 3600e3), dia = d.getUTCDay();
    const ahora = d.getUTCHours() * 60 + d.getUTCMinutes() + d.getUTCSeconds() / 60;
    let abierto = null, proximo = Infinity;
    for (let k = -1; k <= 7; k++) HOURS[(dia + k + 7) % 7].forEach(([a, b]) => {
      const ini = k * 1440 + a, fin = k * 1440 + b;
      if (ahora >= ini && ahora < fin) abierto = fin;
      if (ini > ahora) proximo = Math.min(proximo, ini);
    });
    let s = Math.round(((abierto ?? proximo) - ahora) * 60);
    const D = Math.floor(s / 86400); s %= 86400;
    const t = `${D ? D + 'd : ' : ''}${dd(Math.floor(s / 3600))}h : ${dd(Math.floor(s / 60) % 60)}m : ${dd(s % 60)}s`;
    const corto = `${D ? D + ' d ' : ''}${Math.floor(s / 3600)} h ${Math.floor(s / 60) % 60} min`;
    const abre = HOURS[dia].find(([a]) => a > ahora);
    txt.textContent = abierto ? `Abierto ahora · cierra en ${corto}` : abre ? `Hoy abrimos a las ${hhmm(abre[0])} · en ${corto}` : `Cerrado ahora · abrimos en ${corto}`;
    reloj.classList.toggle('si', !!abierto);
  };
  tic(); setInterval(tic, 1000);
})();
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
// días puntuales sin reservas (feriados, vacaciones). Formato 'AAAA-MM-DD'. Completar con lo que confirme la cantina.
const CERRADO = [];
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
    const cerrado = HOURS[weekday(f)].length === 0 || CERRADO.includes(f), pasado = f < hoy();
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
  marcar('dia', calBtn, '');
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
$('#form').addEventListener('input', e => {
  $('#listo').hidden = true;
  const id = e.target.id === 'nombre' ? 'nombre' : e.target.id === 'personas' ? 'personas' : e.target.name === 'hora' ? 'hora' : '';
  if (id) marcar(id, id === 'hora' ? $('.horas-f') : e.target, '');
});

// cada campo muestra su propio aviso
const marcar = (id, campo, msj) => {
  const p = $('#e-' + id);
  p.textContent = msj; p.hidden = !msj;
  campo.toggleAttribute('aria-invalid', !!msj);
  if (msj) campo.setAttribute('aria-invalid', 'true');
};
if (WHATSAPP) $('#form-aviso').textContent = 'Elegí el día y la hora, y mandanos el pedido por WhatsApp.';

// si el visitante cambia de app o recarga, no pierde lo que cargó
const GUARDA = 'bruno-reserva';
const guardar = () => { try { sessionStorage.setItem(GUARDA, JSON.stringify({ n: $('#nombre').value, d: day.value, h: hourValue(), p: personas.value })); } catch (e) {} };
(() => {
  let g; try { g = JSON.parse(sessionStorage.getItem(GUARDA)); } catch (e) {}
  if (!g) return;
  $('#nombre').value = g.n || '';
  if (g.p) personas.value = g.p;
  if (g.d && g.d >= hoy() && horariosDe(g.d).length) {
    day.value = g.d;
    $('#dia-txt').textContent = new Date(g.d + 'T12:00:00Z').toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
    calBtn.classList.add('lleno');
    slots();
    const h = hourBox.querySelector(`input[value="${g.h}"]`);
    if (h) h.checked = true;
  }
})();
if (!day.value) {
  for (let k = 0; k < 14 && !day.value; k++) {
    const f = new Date(Date.parse(hoy() + 'T12:00:00Z') + k * 864e5).toISOString().slice(0, 10);
    if (HOURS[weekday(f)].length && !CERRADO.includes(f) && horariosDe(f).length) day.value = f;
  }
  if (day.value) {
    $('#dia-txt').textContent = new Date(day.value + 'T12:00:00Z').toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
    calBtn.classList.add('lleno');
    slots();
  }
}
$('#form').addEventListener('input', guardar);
$('#form').addEventListener('change', guardar);
document.querySelectorAll('.contador button').forEach(b => b.addEventListener('click', guardar));

$('#form').onsubmit = e => {
  e.preventDefault();
  $('#listo').hidden = true;
  slots();
  const name = $('#nombre').value.trim(), people = Number($('#personas').value);
  if (err.textContent) return;
  const fallas = [];
  marcar('nombre', $('#nombre'), name ? '' : 'Escribí tu nombre.');
  if (!name) fallas.push($('#nombre'));
  marcar('dia', calBtn, day.value ? '' : 'Elegí el día.');
  if (!day.value) fallas.push(calBtn);
  const sinHora = day.value && !hourValue();
  marcar('hora', $('.horas-f'), sinHora ? 'Elegí la hora.' : '');
  if (sinHora) fallas.push(hourBox.querySelector('input') || calBtn);
  const malas = !Number.isInteger(people) || people < 1 || people > 40;
  marcar('personas', personas, malas ? 'Indicá entre 1 y 40 personas.' : '');
  if (malas) fallas.push(personas);
  if (fallas.length) { err.textContent = fallas.length > 1 ? 'Revisá los campos marcados.' : ''; fallas[0].focus(); return; }
  guardar();
  const when = new Date(day.value + 'T12:00:00Z').toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
  const text = `Mesa para ${people} a nombre de ${name}, el ${when} a las ${hourValue()}.`;
  const link = (label, href) => Object.assign(document.createElement('a'), { className: 'pill', textContent: label, href });
  // en compu el teléfono no se puede tocar: se muestran los números grandes y se pueden copiar los datos
  const tocable = matchMedia('(hover:none) and (pointer:coarse)').matches;
  $('#resumen').textContent = text + (WHATSAPP ? ' La mesa queda confirmada cuando la cantina te responde. Si es para hoy, mejor llamá.' : tocable ? ' Llamanos para confirmarla.' : ' Llamanos a cualquiera de estos números para confirmarla.');
  let acciones;
  if (WHATSAPP) acciones = [link('Enviar por WhatsApp', `https://wa.me/${WHATSAPP}?text=${encodeURIComponent('Hola, quiero reservar. ' + text)}`)];
  else if (tocable) acciones = [link('Llamar al 421-2396', 'tel:+543414212396'), link('Llamar al 447-6547', 'tel:+543414476547')];
  else {
    const nums = Object.assign(document.createElement('p'), { className: 'tel-grande' });
    nums.append(Object.assign(document.createElement('a'), { href: 'tel:+543414212396', textContent: '0341 421-2396' }), Object.assign(document.createElement('a'), { href: 'tel:+543414476547', textContent: '0341 447-6547' }));
    const copiar = Object.assign(document.createElement('button'), { type: 'button', className: 'pill pill-copiar', textContent: 'Copiar los datos de la reserva' });
    copiar.onclick = () => navigator.clipboard?.writeText(text).then(() => { copiar.textContent = 'Copiados'; setTimeout(() => { copiar.textContent = 'Copiar los datos de la reserva'; }, 2000); });
    acciones = [nums, copiar];
  }
  $('#acciones').replaceChildren(...acciones);
  if (WHATSAPP) {
    const nums = Object.assign(document.createElement('p'), { className: 'tel-grande' });
    nums.append(Object.assign(document.createElement('a'), { href: 'tel:+543414212396', textContent: '0341 421-2396' }), Object.assign(document.createElement('a'), { href: 'tel:+543414476547', textContent: '0341 447-6547' }));
    const copiar = Object.assign(document.createElement('button'), { type: 'button', className: 'pill pill-copiar', textContent: 'Copiar los datos de la reserva' });
    copiar.onclick = () => navigator.clipboard?.writeText(text).then(() => { copiar.textContent = 'Copiados'; });
    $('#acciones').append(nums, copiar);
  }
  if (WHATSAPP) window.open(acciones[0].href, '_blank', 'noopener');
  $('#listo').hidden = false;
  $('#listo').focus();
};
// platos: suben en cascada al entrar en pantalla
const platos = [...document.querySelectorAll('.p2-platos li')];
const cascada = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('visto'); cascada.unobserve(e.target); }
}), { threshold: .2 });
platos.forEach((li, i) => { li.classList.add('espera'); li.style.setProperty('--d', i * .12 + 's'); cascada.observe(li); });

// ficha de cada plato. Solo datos que ya están en la web; completar con lo que confirme la cantina.
const PRECIO = 'Consultá el valor vigente al reservar.';
const REF = p => `${p}, precio de referencia de la carta.`;
const CASERA = 'Amasada acá, todos los días.';
const FICHAS = {
  'lasana': { cat: 'Pastas', nombre: 'Lasaña con tuco', bajada: 'Una de las que nos hicieron conocidos.', datos: [['Lleva', 'Jamón, queso, huevo, carne y verdura.'], ['Salsa', 'Tuco.'], ['La pasta', CASERA], ['Precio', REF('$22.500')]] },
  'tallarines-bolognesa': { cat: 'Pastas', nombre: 'Tallarines bolognesa', bajada: 'Tallarines al huevo, hechos en casa.', datos: [['La pasta', 'Al huevo. ' + CASERA], ['Salsa', 'Bolognesa.'], ['Otras salsas', 'Hay 22 para elegir.'], ['Precio', REF('$20.000')]] },
  'sorrentinos': { cat: 'Pastas', nombre: 'Sorrentinos', bajada: 'Rellenos de jamón y queso.', datos: [['Relleno', 'Jamón y queso.'], ['Salsa', 'La que elijas: hay 22.'], ['La pasta', CASERA], ['Precio', 'Consultar']] },
  'lomo-champignon': { cat: 'Carnes', nombre: 'Lomo al champignon', bajada: 'Bruno no es solo pasta.', datos: [['Lleva', 'Lomo con salsa y papas.'], ['Categoría', 'Carnes.'], ['Precio', REF('$29.000')]] }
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



// la esquina: el mapa chico abre el mapa grande (se carga recién al abrirlo)
(() => {
  const btn = document.querySelector('.mapa-mini-2'), dlg = document.getElementById('mapa-dialogo');
  if (!btn || !dlg || typeof dlg.showModal !== 'function') return;
  const ifr = dlg.querySelector('iframe');
  btn.addEventListener('click', () => { if (!ifr.src) ifr.src = ifr.dataset.src; dlg.showModal(); });
  const quieto = matchMedia('(prefers-reduced-motion: reduce)');
  const cerrar = () => {
    if (quieto.matches || dlg.classList.contains('cierra')) return dlg.close();
    dlg.classList.add('cierra');
    setTimeout(() => { dlg.classList.remove('cierra'); dlg.close(); }, 160);
  };
  dlg.querySelector('.mapa-cerrar').addEventListener('click', cerrar);
  dlg.addEventListener('click', e => { if (e.target === dlg) cerrar(); });
  dlg.addEventListener('cancel', e => { e.preventDefault(); cerrar(); });
})();
// carta en celular: las pestañas que no entran se asoman con un fundido en el borde
(() => {
  const t = document.querySelector('.tabs');
  if (!t) return;
  const ver = () => {
    t.classList.toggle('hay-mas', t.scrollLeft + t.clientWidth < t.scrollWidth - 4);
    t.classList.toggle('hay-antes', t.scrollLeft > 4);
  };
  t.addEventListener('scroll', ver, { passive: true });
  addEventListener('resize', ver);
  ver();
})();

// hoy, marcado en la lista de horarios
document.querySelector(`.semana [data-d="${now().day}"]`)?.classList.add('es-hoy');
// reseñas: tocar para pausar o seguir
const cintas = document.querySelectorAll('.cinta-res');
cintas.forEach(c => c.addEventListener('click', () => { const q = !c.classList.contains('quieta'); cintas.forEach(x => x.classList.toggle('quieta', q)); }));

// entradas al hacer scroll: los títulos por palabras, el resto en cascada
document.querySelectorAll('.pasos svg *').forEach(x => x.setAttribute('pathLength', '1'));
if (!calm) {
  const obs = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('ver'); obs.unobserve(e.target); }
  }), { rootMargin: '0px 0px -6% 0px' });
  document.querySelectorAll('main > section:not(.hero) h2:not(.sr), .esquina h2').forEach(t => {
    if (t.closest('dialog, .fatto-tarjeta, .form-caja')) return;
    const palabras = t.textContent.trim().split(/\s+/);
    t.replaceChildren(...palabras.flatMap((p, i) => {
      const s = Object.assign(document.createElement('span'), { className: 'pal', textContent: p });
      s.style.setProperty('--d', i * .09 + 's');
      return i ? [' ', s] : [s];
    }));
    t.classList.add('titulo');
    if (t.closest('.p2-fam')) document.fonts.ready.then(() => {
      const lineas = [];
      t.querySelectorAll('.pal').forEach(s => (lineas.at(-1)?.y === s.offsetTop ? lineas.at(-1) : lineas[lineas.push({ y: s.offsetTop, t: [] }) - 1]).t.push(s.textContent));
      t.replaceChildren(...lineas.map((l, i) => {
        const fuera = Object.assign(document.createElement('span'), { className: 'linea' }), dentro = Object.assign(document.createElement('span'), { textContent: l.t.join(' ') });
        dentro.style.setProperty('--d', i * .14 + 's');
        fuera.append(dentro);
        return fuera;
      }));
      obs.observe(t);
    });
    else obs.observe(t);
  });
  ['.p2-cats .p2-chip', '.p2-cats-lista li', '.lado figure', '.p2-cats > .toda', '.fatto-tarjeta', '.p2-cats > .p2-btn-linea', '.pasos li', '.p2-reservar .p2-caja',
   '.p2-fam-cab p', '.pared li', '.sala-foto', '.p2-ig', '.p2-res-nota', '.cinta-res:not(.cinta-res-2)', '.donde-lado', '.donde-dir', '.semana li', '.donde-acc']
    .forEach(sel => document.querySelectorAll(sel).forEach((el, i) => {
      el.classList.add('rev');
      el.style.setProperty('--d', Math.min(i, 8) * .08 + 's');
      obs.observe(el);
    }));
}

// el texto del inicio entra cuando el video ya está andando
(() => {
  const hero = $('.hero'), v = $('#hero-video'), lista = () => hero.classList.add('lista');
  if (!v) return lista();
  v.addEventListener('playing', () => lista(), { once: true });
  setTimeout(lista, 600); // si el video no arranca solo, el texto entra igual
})();


// desde la carta se puede ir derecho a reservar
document.querySelector('.carta-ir')?.addEventListener('click', e => {
  e.preventDefault();
  cartaDlg.close();
  setTimeout(() => { lenis?.start(); document.body.classList.remove('sin-scroll'); lenis ? lenis.scrollTo('#reservar') : $('#reservar').scrollIntoView(); }, 50);
});
// pausa de lo que se mueve solo
document.querySelectorAll('.quieto-btn').forEach(b => b.addEventListener('click', () => {
  const on = document.body.classList.toggle('quieto');
  document.querySelectorAll('.quieto-btn').forEach(x => { x.setAttribute('aria-pressed', on); x.textContent = on ? 'Reanudar movimiento' : 'Pausar movimiento'; });
}));
// grupos grandes: conviene llamar. Y si el día es hoy, se dice
(() => {
  const marcarDatos = () => {
    $('#nota-grupo').hidden = !(Number($('#personas').value) > 10);
    const txt = $('#dia-txt'), base = txt.textContent.replace(/^Hoy · /, '');
    const nuevo = $('#dia').value === now().iso ? 'Hoy · ' + base : base;
    if (txt.textContent !== nuevo) txt.textContent = nuevo;
  };
  $('#form').addEventListener('input', marcarDatos);
  $('#form').addEventListener('click', () => setTimeout(marcarDatos));
  new MutationObserver(marcarDatos).observe($('#dia-txt'), { childList: true, characterData: true, subtree: true });
  marcarDatos();
})();

// "reservar para hoy": deja puesto el día de hoy en el formulario. Si hoy ya no hay mesas, el botón dice "Reservar mesa"
(() => {
  const b = $('.donde-hoy');
  if (!b) return;
  if (CERRADO.includes(hoy()) || !horariosDe(hoy()).length) { b.textContent = 'Reservar mesa'; return; }
  b.addEventListener('click', () => {
    day.value = hoy();
    $('#dia-txt').textContent = new Date(day.value + 'T12:00:00Z').toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
    calBtn.classList.add('lleno');
    slots();
    guardar();
  });
})();

// pie: ocupa justo una pantalla, con el plato más ancho que la ventana para que cubra los costados
(() => {
  const plato = $('.pie-plato');
  if (!plato) return;
  const medir = () => {
    const W = document.documentElement.clientWidth;
    if (W <= 1100) { plato.style.removeProperty('--D'); plato.style.removeProperty('--H'); plato.parentElement.style.minHeight = ''; return; }
    const cabecera = barra.offsetHeight;
    const H = Math.max(520, innerHeight - cabecera - 36); // alto del plato: deja una franja de la foto arriba
    plato.parentElement.style.minHeight = (innerHeight - cabecera) + 'px';
    plato.style.setProperty('--H', H + 'px');
    plato.style.setProperty('--D', Math.max(W * 1.14, H * 2) + 'px');
  };
  medir();
  addEventListener('resize', medir);
})();

// fatto in casa: cuando la mesa entra en pantalla, se sirven los platos
(() => {
  const mesa = $('.p2-fatto');
  if (!mesa) return;
  new IntersectionObserver((es, o) => es.forEach(e => {
    if (e.isIntersecting) { mesa.classList.add('servido'); o.disconnect(); }
  }), { rootMargin: '0px 0px -30% 0px' }).observe(mesa);
})();

/* la barra de accesos del celular se esconde al reservar o en el pie */
(() => {
  const zonas = [document.querySelector('#reservar'), document.querySelector('.pie-marco')].filter(Boolean);
  if (!zonas.length || !('IntersectionObserver' in window)) return;
  const vistas = new Set();
  const io = new IntersectionObserver(es => {
    es.forEach(e => e.isIntersecting ? vistas.add(e.target) : vistas.delete(e.target));
    document.body.classList.toggle('sin-dock', vistas.size > 0);
  }, { threshold: 0.25 });
  zonas.forEach(z => io.observe(z));
})();

// el cartel de reservas se balancea una vez al aparecer
(() => {
  const c = document.querySelector('.cartel');
  if (!c || !('IntersectionObserver' in window)) return;
  new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting) { c.classList.add('cuelga'); o.disconnect(); } }), { threshold: .35 }).observe(c);
})();

/* rendimiento: frena las cintas fuera de pantalla y deja listas las imágenes antes de llegar */
(() => {
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('fuera', !e.isIntersecting)), { rootMargin: '120px' });
    document.querySelectorAll('.marquesina, .cinta-res-mueve').forEach(el => io.observe(el));
  }
  if (navigator.connection && navigator.connection.saveData) return;
  const urls = new Set();
  document.querySelectorAll('img[loading="lazy"]').forEach(i => i.currentSrc || i.src ? urls.add(i.currentSrc || i.src) : 0);
  ['fotos/texturas/mantel-blanco.jpg','fotos/plato-pie-hd.jpg?v=2','fotos/plato-pie-hd-base.png','fotos/esquina-noche.webp','fotos/salon-noche.webp',
   'fotos/bordado/titulo.png','fotos/cuadros/marco-1.png','fotos/cuadros/marco-2.png','fotos/cuadros/marco-3.png','fotos/cuadros/marco-4.png'].forEach(u => urls.add(u));
  const cola = [...urls];
  const idle = window.requestIdleCallback || (f => setTimeout(f, 200));
  const sig = () => {
    const u = cola.shift();
    if (!u) return;
    const im = new Image();
    im.decoding = 'async';
    im.src = u;
    (im.decode ? im.decode() : Promise.resolve()).catch(() => {}).then(() => idle(sig, { timeout: 2500 }));
  };
  addEventListener('load', () => setTimeout(() => idle(sig, { timeout: 2500 }), 1200), { once: true });
})();
