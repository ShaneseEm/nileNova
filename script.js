// ----- Nav: background on scroll + mobile menu -----
const nav = document.querySelector('.nav');
const toggle = document.querySelector('.nav-toggle');
const links = document.querySelector('.nav-links');

const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 30);
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

toggle.addEventListener('click', () => {
  const open = links.classList.toggle('open');
  nav.classList.toggle('menu-open', open);
  toggle.setAttribute('aria-expanded', open);
});
links.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
  links.classList.remove('open');
  nav.classList.remove('menu-open');
  toggle.setAttribute('aria-expanded', false);
}));

// ----- Curriculum tabs -----
document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(t => { t.classList.remove('active'); t.setAttribute('aria-selected', false); });
    document.querySelectorAll('.curriculum').forEach(c => c.classList.remove('active'));
    tab.classList.add('active');
    tab.setAttribute('aria-selected', true);
    document.getElementById('tab-' + tab.dataset.tab).classList.add('active');
  });
});

// ----- Reveal on scroll -----
const io = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('visible'); io.unobserve(e.target); }
  });
}, { threshold: 0.12 });
document.querySelectorAll('.reveal').forEach((el, i) => {
  el.style.transitionDelay = (i % 4) * 80 + 'ms';
  io.observe(el);
});

// ----- Hero counters -----
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!reduceMotion) {
  document.querySelectorAll('[data-count]').forEach(el => {
    const target = +el.dataset.count;
    const start = performance.now();
    const dur = 1400;
    const step = now => {
      const p = Math.min((now - start) / dur, 1);
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    };
    el.textContent = '0';
    setTimeout(() => requestAnimationFrame(step), 300);
  });
}

// ----- Contact form: opens the visitor's email app -----
document.getElementById('contactForm').addEventListener('submit', e => {
  e.preventDefault();
  const f = new FormData(e.target);
  const subject = `Website enquiry: ${f.get('topic')}`;
  const body = `Name: ${f.get('name')}\nContact: ${f.get('reply')}\nInterest: ${f.get('topic')}\n\n${f.get('message')}`;
  window.location.href = `mailto:nilenova@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
});

document.getElementById('year').textContent = new Date().getFullYear();

// ----- Animated circuit-board background -----
(() => {
  const canvas = document.getElementById('circuit');
  const ctx = canvas.getContext('2d');
  let w, h, traces = [], pulses = [], dpr;
  const GRID = 22;

  function buildTrace() {
    // Traces grow upward/downward from edges with 45° bends, like PCB routing.
    let x = Math.round((Math.random() * w) / GRID) * GRID;
    let y = Math.random() < 0.5 ? h + 10 : Math.round((Math.random() * h) / GRID) * GRID;
    const pts = [[x, y]];
    let dir = [0, -1];
    const segs = 3 + Math.floor(Math.random() * 5);
    for (let i = 0; i < segs; i++) {
      const len = GRID * (2 + Math.floor(Math.random() * 7));
      x += dir[0] * len; y += dir[1] * len;
      pts.push([x, y]);
      const r = Math.random();
      if (dir[0] === 0) dir = r < 0.33 ? [1, -1] : r < 0.66 ? [-1, -1] : [0, -1];
      else dir = [0, -1];
      if (dir[0] !== 0) { dir = [dir[0] * 0.7071, dir[1] * 0.7071]; }
    }
    // Precompute segment lengths for pulse travel.
    const lens = []; let total = 0;
    for (let i = 1; i < pts.length; i++) {
      const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      lens.push(l); total += l;
    }
    // Bias brightness toward the right side, where the hero has open space.
    const bias = 0.35 + 0.65 * (pts[0][0] / w);
    return { pts, lens, total, alpha: (0.12 + Math.random() * 0.3) * bias, width: Math.random() < 0.2 ? 2 : 1 };
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.round((w * h) / 9000);
    traces = Array.from({ length: count }, buildTrace);
    pulses = [];
    if (reduceMotion) draw(0);
  }

  function pointAt(t, d) {
    for (let i = 0; i < t.lens.length; i++) {
      if (d <= t.lens[i]) {
        const k = d / t.lens[i], a = t.pts[i], b = t.pts[i + 1];
        return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
      }
      d -= t.lens[i];
    }
    return t.pts[t.pts.length - 1];
  }

  function draw() {
    ctx.clearRect(0, 0, w, h);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const t of traces) {
      ctx.strokeStyle = `rgba(80,150,255,${t.alpha})`;
      ctx.lineWidth = t.width;
      ctx.beginPath();
      ctx.moveTo(t.pts[0][0], t.pts[0][1]);
      for (let i = 1; i < t.pts.length; i++) ctx.lineTo(t.pts[i][0], t.pts[i][1]);
      ctx.stroke();
      const end = t.pts[t.pts.length - 1];
      ctx.fillStyle = `rgba(120,210,255,${t.alpha + 0.2})`;
      ctx.beginPath(); ctx.arc(end[0], end[1], 2.6, 0, Math.PI * 2); ctx.fill();
    }
    for (const p of pulses) {
      const [x, y] = pointAt(p.t, p.d);
      const g = ctx.createRadialGradient(x, y, 0, x, y, 14);
      g.addColorStop(0, 'rgba(180,240,255,0.95)');
      g.addColorStop(1, 'rgba(56,212,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, 14, 0, Math.PI * 2); ctx.fill();
    }
  }

  function tick() {
    if (pulses.length < traces.length / 5 && Math.random() < 0.25) {
      const t = traces[Math.floor(Math.random() * traces.length)];
      pulses.push({ t, d: 0, v: 1.2 + Math.random() * 2.2 });
    }
    pulses = pulses.filter(p => (p.d += p.v) < p.t.total);
    draw();
    requestAnimationFrame(tick);
  }

  let rt;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(resize, 150); });
  resize();
  if (!reduceMotion) requestAnimationFrame(tick);
})();
