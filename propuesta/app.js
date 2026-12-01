const deck = document.getElementById('deck');
const pages = [...document.querySelectorAll('.page')];
const wide = () => matchMedia('(min-width: 901px)').matches;
let current = 0;

// escala la hoja de 1280x720 al tamaño de la ventana
const fit = () => document.documentElement.style.setProperty('--k', Math.min(innerWidth / 1280, innerHeight / 720));

function show(i) {
  current = Math.max(0, Math.min(pages.length - 1, i));
  document.getElementById('count').textContent = `${current + 1} / ${pages.length}`;
}
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let moving = 0;
function go(i) {
  const from = current;
  show(i);
  if (!wide()) { pages[current].scrollIntoView(); return; }
  // entre hojas vecinas se desliza (se entiende que es la de al lado); los saltos del índice son directos
  const smooth = !calm.matches && Math.abs(current - from) === 1;
  clearTimeout(moving);
  moving = smooth ? setTimeout(() => { moving = 0; }, 700) : 0;
  deck.scrollTo({ left: current * deck.clientWidth, behavior: smooth ? 'smooth' : 'auto' });
}

document.getElementById('index').innerHTML = pages.slice(2)
  .map((p, i) => `<li><a href="#p${i + 3}" data-go="${i + 3}">${p.dataset.t}</a></li>`).join('');
document.addEventListener('click', e => {
  const b = e.target.closest('[data-go]');
  if (b) { e.preventDefault(); go(+b.dataset.go - 1); }
});
document.getElementById('prev').onclick = () => go(current - 1);
document.getElementById('next').onclick = () => go(current + 1);

addEventListener('keydown', e => {
  if (!wide() || e.target.matches('input')) return;
  if (['ArrowRight', 'ArrowDown', 'PageDown'].includes(e.key)) { e.preventDefault(); go(current + 1); }
  if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); go(current - 1); }
});

// la rueda avanza una página hacia la derecha por gesto
let lock = 0;
deck.addEventListener('wheel', e => {
  if (!wide() || e.ctrlKey) return;
  const list = e.target.closest('.list');
  if (list && list.scrollHeight > list.clientHeight) return;
  e.preventDefault();
  const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
  const now = Date.now();
  if (now - lock > 450 && Math.abs(d) > 8) { go(current + Math.sign(d)); lock = now; }
  else if (now - lock <= 450) lock = Math.max(lock, now - 300); // inercia del trackpad
}, { passive: false });
deck.addEventListener('scrollend', () => { clearTimeout(moving); moving = 0; });
deck.addEventListener('scroll', () => { if (wide() && !moving) show(Math.round(deck.scrollLeft / deck.clientWidth)); });

// carta de ejemplo (precios de la destacada "MENÚ")
const menu = {
  'Pastas': [['Tallarines con tuco', 17500], ['Tallarines bolognesa', 20000], ['Ñoquis 4 formaggi', 19000], ['Lasaña con tuco', 22500], ['Canelones con tuco', 22500], ['Salsa “Bruno” (2 personas)', 44000]],
  'Entradas': [['Sopresata “Bruno”', 35000], ['Antipasto “Bruno”', 72000], ['Vitel toné', 28000], ['Rabas', 24000], ['Berenjenas en escabeche', 10000]],
  'Carnes': [['Bife de lomo', 23000], ['Lomo al champignon', 29000], ['Entrecot', 26000], ['Milanesa napolitana', 28000], ['Escalope al Marsala', 27000]],
  'Aves': [['½ pollo a la plancha', 19000], ['½ pollo al Marsala', 23000], ['Suprema napolitana', 25000], ['Suprema Maryland', 33000]],
  'Pescados': [['Rabas fritas', 24000], ['Filete de merluza', 26000], ['Filete de abadejo', 42000]],
  'Cerdo y varios': [['Costeleta a la riojana', 29000], ['Arroz con mariscos', 34000], ['Polenta con albóndigas', 29000]],
  'Ensaladas': [['Mixta', 8000], ['Waldorf', 19000], ['Capresse', 20000]],
  'Postres': [['Flan casero', 7500], ['Tiramisú', 14500], ['Don Pedro', 15000], ['Copa “Bruno”', 15000]]
};
const tabs = document.getElementById('tabs');
function pick(name) {
  tabs.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.textContent === name));
  document.getElementById('dishes').innerHTML = menu[name]
    .map(([n, p]) => `<p class="dish"><span>${n}</span><i>$${p.toLocaleString('es-AR')}</i></p>`).join('');
}
Object.keys(menu).forEach(name => {
  const b = document.createElement('button');
  b.textContent = name;
  b.onclick = () => pick(name);
  tabs.appendChild(b);
});
pick('Pastas');
document.getElementById('all').innerHTML = Object.entries(menu).map(([name, list]) =>
  `<section><h3>${name}</h3>${list.map(([n, p]) => `<p><span>${n}</span><i>$${p.toLocaleString('es-AR')}</i></p>`).join('')}</section>`).join('');

// pie de cada hoja, como el de una carta impresa
pages.slice(1, -1).forEach((p, i) => p.querySelector('.slide').insertAdjacentHTML('beforeend',
  `<p class="folio"><span>La Cantina de Bruno</span> Montevideo 2798, Rosario <b>${i + 2}</b></p>`));

addEventListener('resize', () => { fit(); if (wide()) go(current); });
fit();
show(0);

const params = new URLSearchParams(location.search);
const forPdf = params.has('pdf') || params.has('vertical');
if (forPdf) document.querySelectorAll('img').forEach(i => { i.loading = 'eager'; i.decoding = 'sync'; });

// PDF vertical (para WhatsApp): cada sección es una hoja angosta, con su propio alto
if (params.has('vertical')) {
  document.documentElement.classList.add('pdfv');
  // la hoja angosta usa las mismas reglas que el celular
  [...document.styleSheets].filter(s => s.href && s.href.includes('estilo.css'))
    .flatMap(s => [...s.cssRules])
    .filter(r => r.media && r.media.mediaText.includes('max-width: 900px'))
    .forEach(r => r.media.mediaText = 'all');
  Promise.all([document.fonts.ready, ...[...document.images].map(i => i.decode().catch(() => {}))]).then(() => {
    const css = pages.map(p => `#${p.id}{page:${p.id}}@page ${p.id}{size:430px ${Math.ceil(p.getBoundingClientRect().height) + 2}px;margin:0}`).join('');
    document.head.insertAdjacentHTML('beforeend', `<style>@page{size:430px 932px;margin:0}${css}</style>`);
  });
}

// animaciones: cada hoja espera en el punto de partida y arranca cuando está a la vista
if (!forPdf && !calm.matches) {
  const seen = new IntersectionObserver(list => list.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); }
  }), { threshold: 0.15 });
  document.querySelectorAll('.slide').forEach(s => { s.classList.add('anim'); seen.observe(s); });
}
