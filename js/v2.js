/* R2Y Global — cinematic homepage: one pre-rendered shot, played frame by frame by the scroll.
   Runs after main.js, which sets up Lenis, ScrollTrigger and the .anim class. */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const film = $('.film');
  if (!film || !document.documentElement.classList.contains('anim')) return;

  const LAST = 343;
  const canvas = $('.film__canvas'), ctx = canvas.getContext('2d', { alpha: false });
  const shades = [...document.querySelectorAll('.film__shade i')], hint = $('.film__hint');
  const caps = [...document.querySelectorAll('.film .cap')].map((el) => ({ el, a: +el.dataset.in, b: +el.dataset.out, low: el.classList.contains('cap--low'), end: el.classList.contains('cap--end') }));
  // [scroll progress, frame]: slower where there is something to read
  const PACE = [[0, 0], [0.07, 14], [0.2, 66], [0.27, 90], [0.35, 118], [0.49, 150], [0.61, 182], [0.68, 210], [0.71, 214], [0.76, 230], [0.86, 260], [0.89, 272], [0.96, 326], [1, LAST]];
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const frameAt = (p) => { let i = 0; while (i < PACE.length - 2 && p > PACE[i + 1][0]) i++; const [a, fa] = PACE[i], [b, fb] = PACE[i + 1]; return fa + (fb - fa) * clamp((p - a) / (b - a), 0, 1); };

  /* ---------- download: a few packs, coarse frames first, usable while they stream in ---------- */
  const tall = matchMedia('(max-aspect-ratio: 4/5)');
  const lite = navigator.connection && (navigator.connection.saveData || /2g/.test(navigator.connection.effectiveType || ''));
  let blobs = new Map(), run = 0;
  async function pack(url, id) {
    const res = await fetch(url); if (!res.ok) throw new Error(url + ' ' + res.status);
    const rd = res.body.getReader(); let buf = new Uint8Array(1 << 20), have = 0, at = 0, list = null, i = 0;
    for (;;) {
      const { done, value } = await rd.read();
      if (id !== run) { rd.cancel(); return; }
      if (value) {
        if (have + value.length > buf.length) { const b = new Uint8Array(Math.max((have - at + value.length) * 2, 1 << 20)); b.set(buf.subarray(at, have)); buf = b; have -= at; at = 0; }
        buf.set(value, have); have += value.length;
      }
      if (!list && have >= 4) { const n = new DataView(buf.buffer).getUint32(0, true); if (have >= 4 + n) { list = JSON.parse(new TextDecoder().decode(buf.subarray(4, 4 + n))); at = 4 + n; } }
      while (list && i < list.length && have - at >= list[i][1]) { const [f, n] = list[i++]; blobs.set(f, new Blob([buf.slice(at, at + n)], { type: 'image/webp' })); at += n; }
      if (done) return;
    }
  }
  async function load() {
    const id = ++run, k = tall.matches ? 'm' : 'd', n = lite ? 2 : tall.matches ? 3 : 4;
    blobs = new Map(); for (const b of ready.values()) b.close(); ready.clear(); busy.clear(); shown = '';
    const get = (i) => pack(`/assets/film/${k}${i}.bin?v=2`, id).catch(() => new Promise((r) => setTimeout(r, 1500)).then(() => id === run && pack(`/assets/film/${k}${i}.bin?v=2`, id)).catch(() => {}));
    const lane = async (list) => { for (const i of list) if (i < n) await get(i); };
    lane([0, 2]); lane([1, 3]);
  }

  /* ---------- decode: off the main thread, a little ahead of the scroll ---------- */
  const ready = new Map(), busy = new Set(), AHEAD = 22, BEHIND = 8;
  const code = 'onmessage=async(e)=>{const[f,b,r]=e.data;try{const m=await createImageBitmap(b);postMessage([f,m,r],[m])}catch(x){postMessage([f,null,r])}}';
  let crew = [];
  try { const u = URL.createObjectURL(new Blob([code], { type: 'text/javascript' })); for (let i = 0; i < ((navigator.hardwareConcurrency || 4) > 4 ? 3 : 2); i++) { const w = new Worker(u); w.jobs = 0; w.onmessage = (e) => { w.jobs--; got(...e.data); }; crew.push(w); } } catch (e) { crew = []; }
  if (!crew.length) crew = [{ jobs: 0, postMessage([f, b, r]) { createImageBitmap(b).then((m) => m, () => null).then((m) => { this.jobs--; got(f, m, r); }); } }];
  function got(f, bmp, id) {
    if (id !== run) { if (bmp) bmp.close(); return; }
    busy.delete(f); if (bmp) { ready.set(f, bmp); if (Math.abs(f - cur) < 9) dirty = true; } else blobs.delete(f);
    feed();
  }
  let dir = 1;
  function feed() {
    const c = Math.round(cur), lo = c - (dir > 0 ? BEHIND : AHEAD), hi = c + (dir > 0 ? AHEAD : BEHIND);
    for (const [f, b] of ready) if (f < lo - 4 || f > hi + 4) { b.close(); ready.delete(f); }
    for (let d = 0; d <= AHEAD; d++) for (const f of d ? [c + dir * d, c - dir * d] : [c]) {
      if (f < lo || f > hi || ready.has(f) || busy.has(f) || !blobs.has(f)) continue;
      const w = crew.reduce((a, b) => (b.jobs < a.jobs ? b : a)); if (w.jobs >= 2) return;
      w.jobs++; busy.add(f); w.postMessage([f, blobs.get(f), run]);
    }
  }

  /* ---------- draw: only frames that are already decoded, blended for in-between positions ---------- */
  let dirty = true, top = 0, span = 1, shown = '', cur = 0, then = performance.now(), lastY = -1, still = 0;
  const size = () => { top = film.getBoundingClientRect().top + scrollY; span = film.offsetHeight - canvas.parentNode.offsetHeight; dirty = true; };
  const put = (b, a) => { ctx.globalAlpha = a; ctx.drawImage(b, 0, 0); };
  function draw() {
    let a = Math.floor(cur), b = a + 1; const lim = 9;
    while (a >= 0 && !ready.has(a) && cur - a < lim) a--; while (b <= LAST && !ready.has(b) && b - cur < lim) b++;
    const A = ready.get(a), B = ready.get(b); if (!A && !B) return;
    let mix = A && B ? (cur - a) / (b - a) : A ? 0 : 1;
    if (b - a > 2 || mix < 0.04 || mix > 0.96) mix = Math.round(mix);
    const key = `${mix < 1 ? a : b}:${mix > 0 && mix < 1 ? mix.toFixed(2) : ''}`; if (key === shown) return; shown = key;
    const one = mix < 1 ? A : B;
    if (canvas.width !== one.width || canvas.height !== one.height) { canvas.width = one.width; canvas.height = one.height; }
    put(one, 1); if (mix > 0 && mix < 1) put(B, mix);
    canvas.style.visibility = 'visible';
  }
  const set = (c, k, v) => { if (c[k] !== v) { c[k] = v; return true; } return false; };
  let low = 0, end = 0, inFilm = true;
  function tick() {
    const now = performance.now(), dt = Math.min(0.1, (now - then) / 1000), y = scrollY; then = now;
    const on = y < top + span + 2; /* once the picture scrolls away the menu needs its own background */ if (on !== inFilm) { inFilm = on; document.body.classList.toggle('in-film', on); }
    if (y > top + span + innerHeight) return;
    if (Math.abs(y - lastY) > 0.5) { still = 0; lastY = y; } else still += dt;
    const p = frameAt(clamp((y - top) / span, 0, 1)), want = still > 0.12 ? Math.round(p) : p, gap = want - cur; // rest on a whole, sharp frame
    if (Math.abs(gap) < 0.01 && !dirty) { if (!ready.has(Math.round(cur))) feed(); return; }
    if (Math.abs(gap) > 0.05) dir = gap > 0 ? 1 : -1;
    cur = Math.abs(gap) < 0.01 || Math.abs(gap) > 70 ? want : cur + gap * (1 - Math.exp(-dt * 20));
    dirty = false; feed(); draw();
    let l = 0, e = 0;
    for (const c of caps) {
      const i = smooth(c.a, c.a + 7, cur), o = 1 - smooth(c.b - 7, c.b, cur), v = +(i * o).toFixed(3);
      if (set(c, 'v', v)) { c.el.classList.toggle('on', v > 0.01); c.el.style.opacity = v; c.el.style.pointerEvents = v > 0.5 ? '' : 'none'; c.el.style.transform = `translate3d(0,${((1 - i) * 28 - (1 - o) * 28).toFixed(1)}px,0)`; }
      if (c.low) l = Math.max(l, v); if (c.end) e = v;
    }
    if (l !== low) { low = l; shades[0].style.opacity = l; } if (e !== end) { end = e; shades[1].style.opacity = e; }
    const h = cur < 3 ? 1 : 0; if (set(hint, '_o', h)) hint.style.opacity = h;
  }

  load(); size();
  addEventListener('resize', size); addEventListener('load', size); if (document.fonts) document.fonts.ready.then(size);
  tall.addEventListener('change', () => { load(); size(); });
  window.gsap.ticker.add(tick); // same clock as the smooth scroll, so the picture never trails it

  /* ---------- giant word ---------- */
  const gsap = window.gsap, rtl = () => document.documentElement.dir === 'rtl';
  gsap.fromTo('.bigword', { x: () => (rtl() ? -1 : 1) * innerWidth * 0.25 }, {
    x: () => (rtl() ? 1 : -1) * innerWidth * 0.75, ease: 'none',
    scrollTrigger: { trigger: '.svcband', start: 'top bottom', end: 'bottom top', scrub: 0.6, invalidateOnRefresh: true },
  });
  window.ScrollTrigger.refresh();
})();
