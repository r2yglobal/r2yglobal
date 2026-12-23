/* R2Y Global — cinematic homepage: one pre-rendered shot, played frame by frame by the scroll.
   Runs after main.js, which sets up Lenis, ScrollTrigger and the .anim class. */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const film = $('.film');
  if (!film || !document.documentElement.classList.contains('anim')) return;

  const LAST = 343;
  const canvas = $('.film__canvas'), ctx = canvas.getContext('2d', { alpha: false });
  const shade = $('.film__shade'), hint = $('.film__hint');
  const caps = [...document.querySelectorAll('.film .cap')].map((el) => ({ el, a: +el.dataset.in, b: +el.dataset.out }));
  // [scroll progress, frame]: slower where there is something to read
  const PACE = [[0, 0], [0.07, 14], [0.2, 66], [0.27, 90], [0.35, 118], [0.49, 150], [0.61, 182], [0.68, 210], [0.71, 214], [0.76, 230], [0.86, 260], [0.89, 272], [0.96, 326], [1, LAST]];
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const frameAt = (p) => { let i = 0; while (i < PACE.length - 2 && p > PACE[i + 1][0]) i++; const [a, fa] = PACE[i], [b, fb] = PACE[i + 1]; return fa + (fb - fa) * clamp((p - a) / (b - a), 0, 1); };

  /* ---------- frames: a coarse set first, then the gaps ---------- */
  const tall = matchMedia('(max-aspect-ratio: 4/5)');
  const lite = navigator.connection && (navigator.connection.saveData || /2g/.test(navigator.connection.effectiveType || ''));
  let set, frames, run = 0;
  function load() {
    const id = ++run, step = lite ? 4 : tall.matches ? 2 : 1, order = [], seen = new Set();
    set = tall.matches ? 'm' : 'd'; frames = new Array(LAST + 1);
    for (let s = 32; s >= step; s /= 2) for (let f = 0; f <= LAST; f += s) if (!seen.has(f)) { seen.add(f); order.push(f); }
    let next = 0;
    const pull = () => {
      if (id !== run || next >= order.length) return;
      const f = order[next++], im = new Image();
      im.onload = () => { if (id === run) { frames[f] = im; dirty = true; } pull(); };
      im.onerror = pull;
      im.src = `/assets/film/${set}/${String(f).padStart(4, '0')}.webp`;
    };
    for (let i = 0; i < 6; i++) pull();
  }
  const nearest = (f) => { for (let d = 0; d <= LAST; d++) { if (frames[f - d]) return f - d; if (frames[f + d]) return f + d; } return -1; };

  let W = 0, H = 0, dirty = true, top = 0, span = 1;
  function size() {
    const r = canvas.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, (tall.matches ? 1280 : 900) / r.height || 1, 2);
    W = canvas.width = Math.round(r.width * Math.max(k, 1)); H = canvas.height = Math.round(r.height * Math.max(k, 1));
    ctx.imageSmoothingQuality = 'high'; dirty = true;
    top = film.getBoundingClientRect().top + scrollY; span = film.offsetHeight - canvas.parentNode.offsetHeight;
  }
  function draw(f) {
    const im = frames[f], s = Math.max(W / im.naturalWidth, H / im.naturalHeight), w = im.naturalWidth * s, h = im.naturalHeight * s;
    ctx.drawImage(im, (W - w) / 2, (H - h) / 2, w, h);
  }

  let cur = 0, shown = -1, then = performance.now();
  function tick() {
    const now = performance.now(), dt = Math.min(0.25, (now - then) / 1000); then = now;
    const p = clamp((scrollY - top) / span, 0, 1), want = frameAt(p), near = scrollY < top + span + innerHeight;
    document.body.classList.toggle('in-film', scrollY < top + span + innerHeight * 0.9);
    if (!near) return;
    const gap = want - cur; if (Math.abs(gap) < 0.02 && !dirty) return;
    cur = Math.abs(gap) > 90 ? want : cur + gap * (1 - Math.exp(-dt * 9));
    const f = nearest(Math.round(cur));
    if (f >= 0 && (f !== shown || dirty)) {
      draw(f); shown = f;
      const dir = gap >= 0 ? 1 : -1; for (let i = 1; i < 7; i++) { const n = frames[f + dir * i]; if (n && n.decode) n.decode().catch(() => {}); }
    }
    dirty = false;
    let low = 0, end = 0;
    for (const c of caps) {
      const i = smooth(c.a, c.a + 7, cur), o = 1 - smooth(c.b - 7, c.b, cur), v = i * o;
      c.el.classList.toggle('on', v > 0.01); c.el.style.setProperty('--o', v.toFixed(3)); c.el.style.setProperty('--y', `${((1 - i) * 28 - (1 - o) * 28).toFixed(1)}px`);
      c.el.style.pointerEvents = v > 0.5 ? '' : 'none';
      if (c.el.classList.contains('cap--low')) low = Math.max(low, v);
      if (c.el.classList.contains('cap--end')) end = v;
    }
    shade.style.setProperty('--s', low.toFixed(3)); shade.style.setProperty('--e', end.toFixed(3));
    hint.style.opacity = cur < 3 ? 1 : 0;
  }

  load(); size();
  addEventListener('resize', size); addEventListener('load', size); if (document.fonts) document.fonts.ready.then(size);
  tall.addEventListener('change', () => { load(); size(); });
  (function loop() { tick(); requestAnimationFrame(loop); })();

  /* ---------- giant word ---------- */
  const gsap = window.gsap, rtl = () => document.documentElement.dir === 'rtl';
  gsap.fromTo('.bigword', { x: () => (rtl() ? -1 : 1) * innerWidth * 0.25 }, {
    x: () => (rtl() ? 1 : -1) * innerWidth * 0.75, ease: 'none',
    scrollTrigger: { trigger: '.svcband', start: 'top bottom', end: 'bottom top', scrub: 0.6, invalidateOnRefresh: true },
  });
  window.ScrollTrigger.refresh();
})();
