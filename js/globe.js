/* R2Y Global — dotted globe with live trade lanes from Shenzhen.
   Echoes the dotted sphere in the brand logo. Pure canvas, no libraries. */
(function () {
  'use strict';
  const host = document.querySelector('[data-globe]');
  if (!host) return;

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  host.prepend(canvas);
  const ctx = canvas.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const D = Math.PI / 180;
  const HOME = { lat: 22.54, lon: 114.06 };
  const DEST = [
    [25.2, 55.27], [24.71, 46.68], [21.49, 39.19], [33.57, -7.59], [36.75, 3.06], [36.81, 10.18],
    [30.04, 31.24], [48.86, 2.35], [14.72, -17.47], [6.52, 3.38], [41.0, 28.97], [45.5, -73.57],
    [-33.87, 151.21], [-23.55, -46.63], [51.5, -0.12], [1.35, 103.82],
  ];

  const vec = (lat, lon) => [Math.cos(lat * D) * Math.sin(lon * D), Math.sin(lat * D), Math.cos(lat * D) * Math.cos(lon * D)];

  // Even dot distribution on the sphere (Fibonacci lattice)
  const N = 2600;
  const dots = [];
  const ga = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    dots.push([Math.cos(ga * i) * r, y, Math.sin(ga * i) * r, Math.random()]);
  }

  // Pre-computed great-circle arcs, lifted above the surface
  const home = vec(HOME.lat, HOME.lon);
  const arcs = DEST.map(([lat, lon], i) => {
    const b = vec(lat, lon);
    const dot = Math.min(1, Math.max(-1, home[0] * b[0] + home[1] * b[1] + home[2] * b[2]));
    const w = Math.acos(dot);
    const s = Math.sin(w) || 1;
    const lift = 0.06 + 0.32 * (w / Math.PI);
    const pts = [];
    const n = 64;
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      const a1 = Math.sin((1 - t) * w) / s, a2 = Math.sin(t * w) / s;
      const h = 1 + lift * Math.sin(Math.PI * t);
      pts.push([(a1 * home[0] + a2 * b[0]) * h, (a1 * home[1] + a2 * b[1]) * h, (a1 * home[2] + a2 * b[2]) * h]);
    }
    return { pts, end: b, offset: (i * 0.37) % 1, speed: 0.11 + (i % 4) * 0.018 };
  });

  let W = 0, H = 0, R = 0, cx = 0, cy = 0, dpr = 1;
  let centerLon = 72, tilt = 0.32, velLon = 0, velTilt = 0;
  let dragging = false, lastX = 0, lastY = 0, visible = true, raf = 0;
  let label = host.dataset.label || 'Shenzhen';

  function resize() {
    const rect = host.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(10, rect.width); H = Math.max(10, rect.height);
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    R = Math.min(W, H) * 0.38; cx = W / 2; cy = H / 2;
  }

  function project(p) {
    const c = centerLon * D, ct = Math.cos(c), st = Math.sin(c);
    const x = p[0] * ct - p[2] * st;
    const z0 = p[0] * st + p[2] * ct;
    const y = p[1] * Math.cos(tilt) - z0 * Math.sin(tilt);
    const z = p[1] * Math.sin(tilt) + z0 * Math.cos(tilt);
    return [cx + x * R, cy - y * R, z, x, y];
  }
  const hidden = (q) => q[2] < 0 && q[3] * q[3] + q[4] * q[4] < 1;

  function draw(time) {
    ctx.clearRect(0, 0, W, H);

    // Halo and lit rim, like the logo's sphere
    const halo = ctx.createRadialGradient(cx, cy, R * 0.9, cx, cy, R * 1.3);
    halo.addColorStop(0, 'rgba(242,191,133,0.20)');
    halo.addColorStop(1, 'rgba(242,191,133,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(cx, cy, R * 1.3, 0, Math.PI * 2); ctx.fill();

    const body = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R);
    body.addColorStop(0, '#3a2314'); body.addColorStop(0.7, '#1d1109'); body.addColorStop(1, '#2b180c');
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();

    ctx.save();
    ctx.shadowColor = 'rgba(242,191,133,0.85)'; ctx.shadowBlur = 24;
    ctx.strokeStyle = 'rgba(242,191,133,0.55)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(cx, cy, R, Math.PI * 0.95, Math.PI * 1.85); ctx.stroke();
    ctx.restore();

    // Dots: brighter toward the upper-left lit edge
    const L = [-0.55, 0.62, 0.55];
    for (let i = 0; i < N; i++) {
      const d = dots[i];
      const q = project(d);
      if (q[2] <= 0.02) continue;
      const lit = Math.max(0, q[3] * L[0] + q[4] * L[1] + q[2] * L[2]);
      const rim = Math.pow(1 - q[2], 2.2);
      const tw = 0.75 + 0.25 * Math.sin(time * 0.0016 + d[3] * 20);
      const a = Math.min(1, (0.1 + 0.55 * lit + 0.6 * rim * lit + 0.12 * rim) * tw);
      const s = (0.7 + 1.1 * q[2] * 0.6 + rim * 0.5) * (R / 260);
      ctx.fillStyle = `rgba(244,${200 + Math.round(30 * lit)},${150 + Math.round(40 * lit)},${a.toFixed(3)})`;
      ctx.fillRect(q[0] - s / 2, q[1] - s / 2, s, s);
    }

    // Trade lanes
    ctx.lineCap = 'round';
    const tsec = time / 1000;
    arcs.forEach((arc) => {
      const P = arc.pts.map(project);
      ctx.strokeStyle = 'rgba(201,139,79,0.28)'; ctx.lineWidth = 1;
      ctx.beginPath();
      let pen = false;
      P.forEach((q) => { if (hidden(q)) { pen = false; return; } if (!pen) { ctx.moveTo(q[0], q[1]); pen = true; } else ctx.lineTo(q[0], q[1]); });
      ctx.stroke();

      const ph = ((tsec * arc.speed + arc.offset) % 1.35);
      const head = Math.min(1, ph), tail = Math.max(0, ph - 0.28);
      const i0 = Math.floor(tail * (P.length - 1)), i1 = Math.floor(head * (P.length - 1));
      for (let k = i0; k < i1; k++) {
        const a = P[k], b = P[k + 1];
        if (hidden(a) || hidden(b)) continue;
        const f = (k - i0) / Math.max(1, i1 - i0);
        ctx.strokeStyle = `rgba(255,214,160,${(0.1 + 0.9 * f).toFixed(3)})`;
        ctx.lineWidth = 1 + 1.6 * f;
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      }
      const e = project(arc.end);
      if (!hidden(e) && e[2] > 0) {
        const arrive = ph >= 1 ? 1 - (ph - 1) / 0.35 : 0;
        ctx.fillStyle = 'rgba(242,191,133,0.9)';
        ctx.beginPath(); ctx.arc(e[0], e[1], 2.2, 0, Math.PI * 2); ctx.fill();
        if (arrive > 0) {
          ctx.strokeStyle = `rgba(242,191,133,${arrive.toFixed(3)})`; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.arc(e[0], e[1], 2 + (1 - arrive) * 14, 0, Math.PI * 2); ctx.stroke();
        }
      }
    });

    // Shenzhen marker
    const h = project(home);
    if (h[2] > 0) {
      const pulse = (tsec % 2) / 2;
      ctx.strokeStyle = `rgba(255,224,180,${(1 - pulse).toFixed(3)})`; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(h[0], h[1], 4 + pulse * 22, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#ffe0b4';
      ctx.shadowColor = '#f2bf85'; ctx.shadowBlur = 16;
      ctx.beginPath(); ctx.arc(h[0], h[1], 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
      const fs = Math.max(11, R / 18);
      ctx.font = `500 ${fs}px ${getComputedStyle(document.body).fontFamily}`;
      const rtl = document.documentElement.dir === 'rtl';
      ctx.textAlign = 'left';
      const tw = ctx.measureText(label).width;
      const lx = h[0] + 14, ly = h[1] - 14;
      ctx.fillStyle = 'rgba(21,12,6,0.72)';
      roundRect(lx - 8, ly - fs, tw + 16, fs * 1.6, fs * 0.8); ctx.fill();
      ctx.fillStyle = '#f4eadd';
      ctx.direction = rtl ? 'rtl' : 'ltr';
      ctx.textAlign = rtl ? 'right' : 'left';
      ctx.fillText(label, rtl ? lx + tw : lx, ly + fs * 0.12);
      ctx.direction = 'ltr';
    }
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  function frame(time) {
    if (!dragging) {
      centerLon += velLon; tilt += velTilt;
      velLon *= 0.94; velTilt *= 0.9;
      if (!reduce && Math.abs(velLon) < 0.02) centerLon += 0.045;
    }
    tilt = Math.max(-0.15, Math.min(0.75, tilt));
    draw(time);
    raf = visible ? requestAnimationFrame(frame) : 0;
  }

  host.addEventListener('pointerdown', (e) => {
    dragging = true; lastX = e.clientX; lastY = e.clientY; velLon = velTilt = 0;
    host.setPointerCapture(e.pointerId);
  });
  host.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    lastX = e.clientX; lastY = e.clientY;
    velLon = -dx * 0.25; velTilt = dy * 0.004;
    centerLon += velLon; tilt += velTilt;
  });
  const end = () => { dragging = false; };
  host.addEventListener('pointerup', end);
  host.addEventListener('pointercancel', end);

  new ResizeObserver(() => { resize(); if (!raf) draw(performance.now()); }).observe(host);
  new IntersectionObserver(([en]) => {
    visible = en.isIntersecting;
    if (visible && !raf) raf = requestAnimationFrame(frame);
  }).observe(host);

  document.addEventListener('r2y:lang', () => { label = window.R2Y ? window.R2Y.t('lanes.from') : label; });
  document.addEventListener('r2y:ready', () => { label = window.R2Y ? window.R2Y.t('lanes.from') : label; });
  if (window.R2Y) label = window.R2Y.t('lanes.from');

  resize();
  raf = requestAnimationFrame(frame);
})();
