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

// reseñas: dos carruseles que corren en sentidos opuestos (sin movimiento reducido).
// Cada reseña real aparece una vez; las copias del bucle quedan ocultas para lectores de pantalla.
// Sin JavaScript, o con movimiento reducido, queda la grilla de tarjetas de siempre.
const listaResenas = $('.resenas .tarjetas');
if (listaResenas && !calm) {
  const resenas = [...listaResenas.children];
  resenas.forEach(li => li.classList.remove('sube'));
  const muro = document.createElement('div');
  muro.className = 'muro sube';
  listaResenas.replaceWith(muro);
  const VEL = 30; // px por segundo
  const copia = li => { const c = li.cloneNode(true); c.setAttribute('aria-hidden', 'true'); c.inert = true; return c; };
  const mitad = Math.ceil(resenas.length / 2);
  [resenas.slice(0, mitad), resenas.slice(mitad)].forEach((grupo, i) => {
    const fila = document.createElement('div');
    fila.className = 'muro-fila' + (i ? ' a-la-izquierda' : ' a-la-derecha');
    const pista = document.createElement('ul');
    pista.className = 'tarjetas pista';
    grupo.forEach(li => pista.append(li));
    grupo.forEach(li => pista.append(copia(li))); // segunda vuelta para que el bucle no se corte
    fila.append(pista);
    muro.append(fila);
  });
  const medir = () => muro.querySelectorAll('.pista').forEach(p =>
    p.style.setProperty('--dur', (p.scrollWidth / 2 / VEL).toFixed(1) + 's'));
  requestAnimationFrame(medir);
  document.fonts.ready.then(medir);
  addEventListener('resize', medir);
}

// fatto in casa: los platos se desplazan a distinta velocidad al hacer scroll (paralaje).
// Cada plato tiene su data-vel: positivo baja más rápido que la página, negativo sube.
const mesa = $('.fatto');
if (mesa && !calm) {
  const fms = [...mesa.querySelectorAll('.fm[data-vel]')];
  let visible = false, pedido = false;
  const mover = () => {
    pedido = false;
    const r = mesa.getBoundingClientRect();
    const d = (r.top + r.height / 2) - innerHeight / 2; // distancia del centro de la sección al centro de la pantalla
    fms.forEach(f => {
      const v = +f.dataset.vel;
      f.style.setProperty('--py', (d * v).toFixed(1) + 'px');
      f.style.setProperty('--pr', (d * v * 0.02).toFixed(2) + 'deg');
    });
  };
  const pedir = () => { if (visible && !pedido) { pedido = true; requestAnimationFrame(mover); } };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; pedir(); }, { rootMargin: '20% 0px' }).observe(mesa);
  lenis ? lenis.on('scroll', pedir) : addEventListener('scroll', pedir, { passive: true });
  addEventListener('resize', pedir);
}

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
  document.querySelectorAll('.g-dias li').forEach(li => li.classList.toggle('hoy', li.dataset.d.split(',').includes(String(day))));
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
if (WHATSAPP) $('#form-aviso').textContent = 'Elegí el día y la hora, y confirmás la reserva por WhatsApp.';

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
  $('#resumen').textContent = text + (WHATSAPP ? ' Envianos el mensaje para confirmarla.' : tocable ? ' Llamanos para confirmarla.' : ' Llamanos a cualquiera de estos números para confirmarla.');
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
  $('#listo').hidden = false;
  $('#listo').focus();
};

// platos de la casa: suben en cascada al entrar en pantalla
// Toda la fila aparece junta: los primeros en cascada y los que quedan a la derecha del carrusel
// ya listos (sin demora y con la foto cargada), así las flechas los muestran al instante.
const platos = [...document.querySelectorAll('.platos-casa li')];
const filaPlatos = document.querySelector('.platos-casa ul');
platos.forEach((li, i) => { li.classList.add('espera'); li.style.setProperty('--d', (i < 4 ? i * .12 : 0) + 's'); });
if (filaPlatos) {
  const cascada = new IntersectionObserver(es => {
    if (!es[0].isIntersecting) return;
    cascada.disconnect();
    platos.forEach(li => { li.classList.add('visto'); const img = li.querySelector('img'); if (img) img.loading = 'eager'; });
  }, { threshold: .15 });
  cascada.observe(filaPlatos);
}

// carrusel de platos: las flechas avanzan de a un plato y se esconden en los extremos
(() => {
  const fila = $('.platos-casa .fila'), ul = fila?.querySelector('ul');
  if (!ul) return;
  const antes = fila.querySelector('.fila-flecha.antes'), despues = fila.querySelector('.fila-flecha.despues');
  const paso = () => ul.querySelector('li').offsetWidth + parseFloat(getComputedStyle(ul).columnGap || 0);
  const ver = () => {
    antes.disabled = ul.scrollLeft < 4;
    despues.disabled = ul.scrollLeft + ul.clientWidth > ul.scrollWidth - 4;
  };
  // si se toca varias veces seguidas, cada toque suma un plato más al destino
  let destino = null, quieto;
  const ir = dir => {
    const p = paso(), max = ul.scrollWidth - ul.clientWidth;
    const base = destino ?? Math.round(ul.scrollLeft / p) * p;
    destino = Math.max(0, Math.min(max, base + dir * p));
    ul.scrollTo({ left: destino, behavior: calm ? 'auto' : 'smooth' });
  };
  antes.addEventListener('click', () => ir(-1));
  despues.addEventListener('click', () => ir(1));
  ul.addEventListener('scroll', () => { ver(); clearTimeout(quieto); quieto = setTimeout(() => { destino = null; }, 150); }, { passive: true });
  addEventListener('resize', ver);
  ver();
})();

// ficha de cada plato. Solo datos que ya están en la web; completar con lo que confirme la cantina.
const PRECIO = 'Consultá el valor vigente al reservar.';
const REF = p => `${p}, precio de referencia de la carta.`;
const CASERA = 'Amasada acá, todos los días.';
const FICHAS = {
  'lasana': { cat: 'Pastas', nombre: 'Lasaña con tuco', bajada: 'Una de las que nos hicieron conocidos.', datos: [['Lleva', 'Jamón, queso, huevo, carne y verdura.'], ['Salsa', 'Tuco.'], ['La pasta', CASERA], ['Precio', REF('$22.500')]] },
  'tallarines-bolognesa': { cat: 'Pastas', nombre: 'Tallarines bolognesa', bajada: 'Tallarines al huevo, hechos en casa.', datos: [['La pasta', 'Al huevo. ' + CASERA], ['Salsa', 'Bolognesa.'], ['Otras salsas', 'Hay 22 para elegir.'], ['Precio', REF('$20.000')]] },
  'sorrentinos': { cat: 'Pastas', nombre: 'Sorrentinos', bajada: 'Rellenos de jamón y queso.', datos: [['Relleno', 'Jamón y queso.'], ['Salsa', 'La que elijas: hay 22.'], ['La pasta', CASERA], ['Precio', PRECIO]] },
  'lomo-champignon': { cat: 'Carnes', nombre: 'Lomo al champignon', bajada: 'Bruno no es solo pasta.', datos: [['Lleva', 'Lomo con salsa y papas.'], ['Categoría', 'Carnes.'], ['Precio', REF('$29.000')]] },
  // CONFIRMAR con la cantina el nombre de estos tres platos (las fotos no traían nombre)
  'filetto': { cat: 'Pastas', nombre: 'Tallarines al filetto', bajada: 'Tallarines al huevo con salsa filetto.', datos: [['La pasta', 'Al huevo. ' + CASERA], ['Salsa', 'Filetto.'], ['Otras salsas', 'Hay 22 para elegir.'], ['Precio', PRECIO]] },
  'guiso': { cat: 'Cerdo y varios', nombre: 'Costeleta a la riojana', bajada: 'Con morrones y papas.', datos: [['Lleva', 'Costeleta con morrones, papas y salsa.'], ['Categoría', 'Cerdo y varios.'], ['Precio', REF('$29.000')]] },
  'cazuela': { cat: 'Pescados', nombre: 'Cazuela de mariscos', bajada: 'Bruno también es mar.', datos: [['Lleva', 'Langostinos, papas y tomate.'], ['Categoría', 'Pescados.'], ['Precio', PRECIO]] }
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

// los cuadros solo se balancean cuando los tocás o pasás el mouse
const cuadros = [...document.querySelectorAll('.cuadro-pared')];
const mecer = c => { c.classList.remove('mece'); void c.offsetWidth; c.classList.add('mece'); };
cuadros.forEach(c => {
  c.addEventListener('mouseenter', () => { if (matchMedia('(hover:hover)').matches) mecer(c); });
  c.addEventListener('click', () => mecer(c));
});

// portada 3D: cada parte de la foto se desplaza según su profundidad (mouse, scroll o vaivén suave en celular)
(() => {
  const hero = document.querySelector('.hero'), img = hero.querySelector('img'), cv = hero.querySelector('canvas');
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const gl = cv.getContext('webgl', { alpha: false, antialias: false });
  if (!gl) return;
  const sh = (t, src) => { const o = gl.createShader(t); gl.shaderSource(o, src); gl.compileShader(o); return o; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;v.y=1.-v.y;gl_Position=vec4(p,0,1);}'));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, `precision mediump float;varying vec2 v;uniform sampler2D foto,prof;uniform vec2 esc,mov;
    void main(){vec2 uv=(v-.5)*esc*.965+.5;float d=texture2D(prof,uv).r;
    for(int i=0;i<3;i++){d=texture2D(prof,uv+mov*(d-.38)).r;}
    gl_FragColor=texture2D(foto,clamp(uv+mov*(d-.38),0.,1.));}`));
  gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,1,1]), gl.STATIC_DRAW);
  const ap = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(ap); gl.vertexAttribPointer(ap, 2, gl.FLOAT, false, 0, 0);
  const uEsc = gl.getUniformLocation(pr, 'esc'), uMov = gl.getUniformLocation(pr, 'mov');
  const tex = (unidad, im) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unidad); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); };
  const cargar = src => new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = src; });
  const fino = matchMedia('(pointer:fine)').matches;
  let ancho = 1, alto = 1, ia = 16 / 9, meta = [0, 0], act = [0, 0], visible = true, corriendo = false;
  const medir = () => { const dpr = Math.min(devicePixelRatio || 1, 2); ancho = cv.width = Math.round(cv.clientWidth * dpr); alto = cv.height = Math.round(cv.clientHeight * dpr);
    gl.viewport(0, 0, ancho, alto); const ca = ancho / alto; gl.uniform2f(uEsc, ca > ia ? 1 : ca / ia, ca > ia ? ia / ca : 1); };
  if (fino) addEventListener('pointermove', e => { meta = [(e.clientX / innerWidth - .5) * 2, (e.clientY / innerHeight - .5) * 2]; }, { passive: true });
  const cuadro = t => {
    if (!visible) { corriendo = false; return; }
    const sc = Math.min(scrollY / innerHeight, 1);
    const m = fino ? meta : [Math.sin(t / 2300) * .7, Math.cos(t / 3100) * .5];
    act[0] += (m[0] - act[0]) * .06; act[1] += (m[1] - act[1]) * .06;
    gl.uniform2f(uMov, -act[0] * .022, -act[1] * .022 + sc * .03);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    requestAnimationFrame(cuadro);
  };
  const arrancar = () => { if (!corriendo && visible) { corriendo = true; requestAnimationFrame(cuadro); } };
  Promise.all([cargar(img.currentSrc || img.src), cargar('fotos/portada-prof.jpg')]).then(([f, p]) => {
    ia = f.naturalWidth / f.naturalHeight;
    const uf = gl.getUniformLocation(pr, 'foto'), up = gl.getUniformLocation(pr, 'prof');
    tex(0, f); gl.uniform1i(uf, 0); tex(1, p); gl.uniform1i(up, 1);
    medir(); addEventListener('resize', medir);
    new IntersectionObserver(es => { visible = es[0].isIntersecting; arrancar(); }).observe(hero);
    hero.classList.add('con-3d'); arrancar();
  }).catch(() => {});
})();

// la esquina: el mapa chico abre el mapa grande (se carga recién al abrirlo)
(() => {
  const btn = document.querySelector('.mapa-mini'), dlg = document.getElementById('mapa-dialogo');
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

// la esquina: la casona enciende las luces al entrar en pantalla (una sola vez)
(() => {
  const sec = document.getElementById('reservar');
  if (!sec || !('IntersectionObserver' in window)) { sec && sec.classList.add('encendida'); return; }
  const ojo = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    ojo.disconnect();
    // esperar a que la foto esté cargada: si no, las luces se "encienden" sobre un cuadro vacío
    const img = sec.querySelector('.casa-foto img'), prender = () => requestAnimationFrame(() => sec.classList.add('encendida'));
    if (img.complete && img.naturalWidth) prender();
    else { img.addEventListener('load', prender, { once: true }); img.addEventListener('error', prender, { once: true }); }
  }), { threshold: .35 });
  ojo.observe(sec);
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
