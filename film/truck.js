import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { canvasTex, std, box, cyl, boxes, pbr, rng, clamp, ss, W, H } from './core.js';

export const COPPER = '#9c4c1a', CREAM = '#f1e6d6', INK = '#1c120b';
export const CW = 2.44, CH = 2.9, CL = 12.19, Y0 = 1.2;       // 40ft high-cube, floor height
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/* ---------- painted textures ---------- */
const grime = (g, w, h, n, a, r) => { for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, l = 20 + r() * h * 0.35; const gr = g.createLinearGradient(0, y, 0, y + l); gr.addColorStop(0, `rgba(30,18,10,${a * r()})`); gr.addColorStop(1, 'rgba(30,18,10,0)'); g.fillStyle = gr; g.fillRect(x, y, 1 + r() * 4, l); } };
export const logo = (g, x, y, s, color = CREAM) => {
  g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = color; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.font = '700 100px Unbounded'; g.fillText('R2Y', 0, 0); const w = g.measureText('R2Y').width;
  g.font = '500 24px Unbounded'; g.fillText('®', w + 6, -52);
  g.font = '600 32px "Instrument Sans"'; g.letterSpacing = '22px'; const gw = g.measureText('GLOBAL').width - 22; g.fillText('GLOBAL', (w - gw) / 2, 48); g.restore();
};
const sideTex = () => canvasTex(4096, 1024, (g, w, h) => {
  const r = rng(5); g.fillStyle = COPPER; g.fillRect(0, 0, w, h);
  g.fillStyle = CREAM; g.beginPath(); g.moveTo(w * 0.33, 0); g.lineTo(w * 0.395, 0); g.lineTo(w * 0.255, h); g.lineTo(w * 0.19, h); g.fill();
  g.beginPath(); g.moveTo(w * 0.41, 0); g.lineTo(w * 0.425, 0); g.lineTo(w * 0.285, h); g.lineTo(w * 0.27, h); g.fill();
  logo(g, w * 0.475, h * 0.6, 5.1);
  g.fillStyle = CREAM; g.font = '600 74px "Instrument Sans"'; g.fillText('R2YU  195 052  7', w * 0.8, h * 0.13); g.font = '600 54px "Instrument Sans"'; g.fillText('45G1', w * 0.8, h * 0.2);
  g.font = '500 50px "Instrument Sans"'; g.fillText('Shenzhen, China', w * 0.8, h * 0.9);
  grime(g, w, h, 900, 0.3, r); const b = g.createLinearGradient(0, h * 0.7, 0, h); b.addColorStop(0, 'rgba(70,45,25,0)'); b.addColorStop(1, 'rgba(70,45,25,.4)'); g.fillStyle = b; g.fillRect(0, 0, w, h);
});
const doorTex = (left) => canvasTex(1024, 2400, (g, w, h) => {
  const r = rng(left ? 8 : 9); g.fillStyle = COPPER; g.fillRect(0, 0, w, h); g.fillStyle = CREAM;
  if (left) logo(g, w * 0.285, h * 0.303, 1.85);
  else {
    g.font = '600 84px "Instrument Sans"'; g.font = '600 66px "Instrument Sans"'; g.fillText('R2YU 195 052 7', w * 0.285, h * 0.1); g.font = '600 52px "Instrument Sans"'; g.fillText('45G1', w * 0.285, h * 0.135);
    g.font = '600 32px "Instrument Sans"';
    [['MAX. GROSS', '32,500 KG'], ['TARE', '3,900 KG'], ['PAYLOAD', '28,600 KG'], ['CU. CAP.', '76.4 CU.M']].forEach(([a, b], i) => { g.fillText(a, w * 0.285, h * (0.262 + i * 0.027)); g.fillText(b, w * 0.55, h * (0.262 + i * 0.027)); });
  }
  grime(g, w, h, 260, 0.35, r); const b = g.createLinearGradient(0, h * 0.72, 0, h); b.addColorStop(0, 'rgba(70,45,25,0)'); b.addColorStop(1, 'rgba(70,45,25,.45)'); g.fillStyle = b; g.fillRect(0, 0, w, h);
});
// carton faces: 0 taped with label area, 1 plain with handling marks
const kraft = (g, w, h, r, base = '#b98a58') => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { g.fillStyle = r() > 0.5 ? 'rgba(255,225,180,.05)' : 'rgba(60,30,8,.06)'; g.fillRect(r() * w, r() * h, 1 + r() * 14, 1); } const e = g.createRadialGradient(w / 2, h / 2, w * 0.3, w / 2, h / 2, w * 0.75); e.addColorStop(0, 'rgba(60,30,10,0)'); e.addColorStop(1, 'rgba(60,30,10,.28)'); g.fillStyle = e; g.fillRect(0, 0, w, h); };
const tape = (g, w, h) => { g.fillStyle = 'rgba(214,176,124,.75)'; g.fillRect(w * 0.445, 0, w * 0.11, h); g.fillStyle = 'rgba(90,55,25,.55)'; g.fillRect(w * 0.499, 0, 3, h); g.fillStyle = 'rgba(255,240,215,.22)'; g.fillRect(w * 0.452, 0, 5, h); };
const small = (g, x, y, s) => { g.fillStyle = '#f3efe8'; g.fillRect(x, y, s, s * 0.62); g.fillStyle = '#1b1b1b'; g.font = `700 ${s * 0.16}px Unbounded`; g.fillText('R2Y', x + s * 0.07, y + s * 0.2); for (let i = 0; i < 26; i++) if ((i * 7) % 5 !== 1) g.fillRect(x + s * 0.07 + i * s * 0.033, y + s * 0.28, s * (0.01 + ((i * 13) % 3) * 0.007), s * 0.24); };
const marks = (g, x, y, s) => { g.strokeStyle = g.fillStyle = 'rgba(40,20,8,.72)'; g.lineWidth = s * 0.05; for (const k of [0, 1]) { const X = x + k * s * 0.42; g.beginPath(); g.moveTo(X, y + s * 0.5); g.lineTo(X, y); g.stroke(); g.beginPath(); g.moveTo(X - s * 0.13, y + s * 0.12); g.lineTo(X, y - s * 0.12); g.lineTo(X + s * 0.13, y + s * 0.12); g.fill(); } g.fillRect(x - s * 0.15, y + s * 0.56, s * 0.72, s * 0.05); };
export const labelTex = () => canvasTex(1400, 1000, (g, w, h) => {
  g.fillStyle = '#f6f2ea'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1b130d'; g.lineWidth = 7; g.strokeRect(28, 28, w - 56, h - 56); g.fillStyle = '#1b130d';
  logo(g, 70, 190, 1.35, '#1b130d'); const L = (x1, y1, x2, y2) => { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }; g.lineWidth = 5; L(28, 290, w - 28, 290); L(700, 28, 700, 560); L(28, 560, w - 28, 560);
  const T = (s, x, y, z, f = '500', fam = '"Instrument Sans"') => { g.font = `${f} ${z}px ${fam}`; g.fillText(s, x, y); };
  T('FROM', 735, 90, 32); T('Shenzhen', 735, 165, 74, '600'); T('China', 735, 222, 44);
  T('TO', 70, 345, 32); T('Your door', 70, 425, 78, '600'); T('Door-to-door, customs cleared', 70, 500, 38);
  T('QUALITY CONTROL', 735, 345, 32); T('PASSED', 735, 440, 88, '700', 'Unbounded'); g.lineWidth = 16; g.strokeStyle = COPPER; g.beginPath(); g.moveTo(1235, 405); g.lineTo(1268, 445); g.lineTo(1330, 360); g.stroke(); T('Inspected by R2Y', 735, 505, 38);
  const r = rng(77); let x = 70; while (x < 900) { const b = 4 + Math.floor(r() * 4) * 4; g.fillRect(x, 610, b, 240); x += b + 4 + Math.floor(r() * 3) * 5; } T('R2YU 195 052 7', 70, 915, 48, '600');
  for (let i = 0; i < 17; i++) for (let j = 0; j < 17; j++) { const c = (a, b) => i >= a && i < a + 5 && j >= b && j < b + 5; const fin = c(0, 0) || c(12, 0) || c(0, 12); const inn = (a, b) => (i === a || i === a + 4 || j === b || j === b + 4 || (i === a + 2 && j === b + 2)); if (fin ? (c(0, 0) && inn(0, 0)) || (c(12, 0) && inn(12, 0)) || (c(0, 12) && inn(0, 12)) : r() > 0.5) g.fillRect(990 + i * 19, 605 + j * 19, 19, 19); }
});
let CM;
export function cartonMats() {
  if (CM) return CM;
  const front = canvasTex(512, 512, (g, w, h) => { const r = rng(3); kraft(g, w, h, r); tape(g, w, h); small(g, w * 0.6, h * 0.6, w * 0.3); });
  const side = canvasTex(512, 512, (g, w, h) => { const r = rng(4); kraft(g, w, h, r, '#b38452'); marks(g, w * 0.7, h * 0.2, w * 0.24); });
  const plain = canvasTex(512, 512, (g, w, h) => { const r = rng(6); kraft(g, w, h, r); tape(g, w, h); });
  const m = (t) => new THREE.MeshStandardMaterial({ map: t, roughness: 0.82 });
  return (CM = [m(side), m(side), m(plain), m(side), m(front), m(front)]);
}

/* ---------- corrugated panel, profile runs along +u, height v ---------- */
function corrugated(len, hgt, pitch, depth) {
  const pos = [], uv = [], idx = [], P = []; const n = Math.round(len / pitch), p = len / n;
  for (let i = 0; i < n; i++) { const a = i * p; P.push([a, 0], [a + p * 0.26, 0], [a + p * 0.5, depth], [a + p * 0.76, depth]); } P.push([len, 0]);
  for (let i = 0; i < P.length - 1; i++) { const [a, d] = P[i], [b, e] = P[i + 1], k = pos.length / 3; pos.push(a, 0, -d, b, 0, -e, b, hgt, -e, a, hgt, -d); uv.push(a / len, 0, b / len, 0, b / len, 1, a / len, 1); idx.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

function wheel(m, dual) {
  const g = new THREE.Group();
  const pr = [[0.29, -0.15], [0.44, -0.155], [0.49, -0.13], [0.505, -0.1], [0.505, 0.1], [0.49, 0.13], [0.44, 0.155], [0.29, 0.15]].map(([r, y]) => new THREE.Vector2(r, y));
  const tg = new THREE.LatheGeometry(pr, 40); tg.rotateZ(Math.PI / 2);
  const rim = new THREE.LatheGeometry([[0.0, 0.03], [0.09, 0.03], [0.1, 0.075], [0.13, 0.075], [0.14, -0.02], [0.235, 0.0], [0.27, 0.12], [0.292, 0.14]].map(([r, y]) => new THREE.Vector2(r, y)), 32); rim.rotateZ(-Math.PI / 2);
  for (const o of dual ? [0, -0.34] : [0]) { const t = new THREE.Mesh(tg, m.tyre); t.position.x = o; t.castShadow = t.receiveShadow = true; g.add(t); }
  const r = new THREE.Mesh(rim, m.rim); r.castShadow = true; g.add(r);
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; cyl(0.014, 0.03, m.steel, 0.085, Math.cos(a) * 0.115, Math.sin(a) * 0.115, 'x', g, 6); }
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * Math.PI * 2; const h = new THREE.Mesh(new THREE.CircleGeometry(0.028, 12), m.black); h.position.set(0.012, Math.cos(a) * 0.19, Math.sin(a) * 0.19); h.rotation.y = Math.PI / 2; g.add(h); }
  for (let i = 0; i < 44; i++) { const a = i / 44 * Math.PI * 2; for (const s of [-1, 1]) { const b = new THREE.Mesh(WB, m.tyre); b.position.set(s * 0.085, Math.cos(a) * 0.507, Math.sin(a) * 0.507); b.rotation.x = a; g.add(b); } }
  return g;
}
const WB = new THREE.BoxGeometry(0.1, 0.014, 0.045);

export function buildTruck() {
  const T = new THREE.Group(), wheels = [];
  const m = { tyre: std('#0d0c0c', 0.88), rim: std('#c9ccd0', 0.32, 0.9), steel: std('#b9bcc0', 0.38, 0.9), black: std('#0c0b0b', 0.6), frame: std('#15120f', 0.55, 0.3), rubber: std('#0a0a0a', 0.9),
    paint: std(COPPER, 0.48, 0.05), cream: std('#ddd0bd', 0.3, 0.05), glass: new THREE.MeshStandardMaterial({ color: '#0a1014', roughness: 0.05, metalness: 0.6 }),
    red: std('#7a0a06', 0.25, 0, { emissive: '#ff1a08', emissiveIntensity: 1.6 }), amber: std('#8a4a05', 0.25, 0, { emissive: '#ff8a10', emissiveIntensity: 0.8 }), white: std('#e8e4da', 0.4) };
  /* container shell */
  const C = new THREE.Group(); C.position.y = Y0; T.add(C);
  const side = sideTex(), sm = new THREE.MeshStandardMaterial({ map: side, roughness: 0.46, metalness: 0.05, side: THREE.DoubleSide });
  const R = new THREE.Mesh(corrugated(CL - 0.3, CH - 0.32, 0.278, 0.036), sm); R.rotation.y = Math.PI / 2; R.position.set(CW / 2 - 0.012, 0.18, -0.15);
  const Lh = R.clone(); Lh.rotation.y = -Math.PI / 2; Lh.position.set(-CW / 2 + 0.012, 0.18, -CL + 0.15);
  for (const p of [R, Lh]) { p.castShadow = p.receiveShadow = true; C.add(p); }
  for (const sx of [-1, 1]) {
    box(0.1, 0.18, CL - 0.3, m.paint, sx * (CW / 2 - 0.05), 0.09, -CL / 2, C); box(0.08, 0.14, CL - 0.3, m.paint, sx * (CW / 2 - 0.04), CH - 0.07, -CL / 2, C);
    for (const z of [-0.09, -CL + 0.09]) { box(0.17, CH - 0.24, 0.18, m.paint, sx * (CW / 2 - 0.085), CH / 2, z, C); for (const y of [0.06, CH - 0.06]) { box(0.18, 0.12, 0.19, m.frame, sx * (CW / 2 - 0.085), y, z, C); box(0.02, 0.055, 0.09, m.black, sx * (CW / 2 + 0.004), y, z, C); if (z > -1) box(0.075, 0.06, 0.02, m.black, sx * (CW / 2 - 0.085), y, 0.004, C); } }
  }
  box(CW - 0.1, 0.045, CL, m.paint, 0, CH - 0.03, -CL / 2, C); box(CW - 0.1, CH - 0.2, 0.05, m.paint, 0, CH / 2, -CL + 0.05, C);
  box(CW - 0.3, 0.16, 0.13, m.paint, 0, 0.08, -0.08, C); box(CW - 0.3, 0.12, 0.13, m.paint, 0, CH - 0.06, -0.08, C);
  /* doors */
  const doors = [-1, 1].map((s) => {
    const D = new THREE.Group(); D.position.set(s * (CW / 2 - 0.17), 0, 0); C.add(D);
    const w = CW / 2 - 0.175, dh = CH - 0.28, map = doorTex(s < 0), x0 = s < 0 ? 0 : -w;
    const dm = new THREE.MeshStandardMaterial({ map, roughness: 0.46, metalness: 0.05 }), leaf = new THREE.Group(); leaf.position.set(x0, 0.16, 0); D.add(leaf);
    const face = (y, h, z) => { const g = new THREE.PlaneGeometry(w, h); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setY(i, (y + u.getY(i) * h) / dh); const p = new THREE.Mesh(g, dm); p.position.set(w / 2, y + h / 2, z); p.receiveShadow = true; leaf.add(p); };
    box(w, dh, 0.035, m.paint, w / 2, dh / 2, -0.02, leaf); // slab
    const nb = 5, bh = dh / nb; for (let i = 0; i < nb; i++) { face(i * bh + 0.07, bh - 0.14, 0.004); const e = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, 0.03), m.paint); e.position.set(w / 2, i * bh, 0.012); e.castShadow = e.receiveShadow = true; if (i) leaf.add(e); }
    box(w, 0.07, 0.034, m.paint, w / 2, 0.035, 0.01, leaf); box(w, 0.07, 0.034, m.paint, w / 2, dh - 0.035, 0.01, leaf);
    for (const x of [0.03, w - 0.03]) { box(0.06, dh, 0.034, m.paint, x, dh / 2, 0.011, leaf); }
    box(0.02, dh + 0.02, 0.05, m.rubber, s < 0 ? w : 0, dh / 2, -0.005, leaf);
    for (const f of [0.2, 0.82]) {
      const x = f * w; cyl(0.019, dh + 0.12, m.steel, x, dh / 2, 0.075, 'y', leaf, 12);
      for (const y of [0.1, 0.62, 1.25, 1.95, dh - 0.1]) { box(0.11, 0.07, 0.03, m.steel, x, y, 0.045, leaf); box(0.05, 0.05, 0.075, m.steel, x, y, 0.07, leaf); }
      for (const y of [-0.05, dh + 0.05]) box(0.08, 0.07, 0.06, m.steel, x + 0.01, y, 0.075, leaf);
      const hx = x + (f < 0.5 ? 0.2 : -0.2); const hd = box(0.44, 0.035, 0.022, m.steel, hx, 1.0, 0.105, leaf); hd.rotation.z = f < 0.5 ? -0.05 : 0.05; box(0.07, 0.12, 0.05, m.steel, x + (f < 0.5 ? 0.36 : -0.36), 1.0, 0.07, leaf); box(0.05, 0.1, 0.05, m.steel, x, 1.0, 0.085, leaf);
    }
    for (const y of [0.18, 0.85, 1.55, 2.3]) { box(0.13, 0.1, 0.045, m.steel, s < 0 ? 0.01 : w - 0.01, y, 0.035, leaf); cyl(0.02, 0.15, m.steel, s < 0 ? -0.045 : w + 0.045, y, 0.04, 'y', leaf, 10); }
    return { D, s };
  });
  /* chassis */
  for (const sx of [-1, 1]) { box(0.14, 0.32, CL - 1.4, m.frame, sx * 0.48, Y0 - 0.2, -CL / 2 + 0.55, T); box(0.12, 0.2, 3.2, m.frame, sx * 0.48, Y0 - 0.12, -CL + 1.4, T);
    box(0.035, 0.42, 3.4, m.white, sx * 1.2, 0.68, -7.45, T); for (const z of [-6.0, -7.4, -8.9]) box(0.06, 0.5, 0.06, m.frame, sx * 1.14, 0.95, z, T); box(0.1, 0.75, 0.1, m.steel, sx * 0.85, 0.72, -9.55, T); box(0.24, 0.04, 0.24, m.steel, sx * 0.85, 0.34, -9.55, T); }
  for (let z = -0.4; z > -CL; z -= 1.45) box(CW - 0.1, 0.12, 0.1, m.frame, 0, Y0 - 0.06, z, T);
  box(CW - 0.04, 0.16, 0.12, m.frame, 0, 0.99, -0.02, T); box(CW - 0.1, 0.12, 0.08, m.frame, 0, 0.55, 0.0, T);
  for (const sx of [-1, 1]) { box(0.08, 0.5, 0.1, m.frame, sx * 0.55, 0.77, -0.05, T); box(0.52, 0.17, 0.07, m.black, sx * 0.93, 0.8, 0.02, T); box(0.13, 0.12, 0.02, m.red, sx * 1.1, 0.8, 0.062, T); box(0.13, 0.12, 0.02, m.red, sx * 0.95, 0.8, 0.062, T); box(0.13, 0.12, 0.02, m.amber, sx * 0.79, 0.8, 0.062, T); box(0.58, 0.55, 0.015, m.rubber, sx * 0.92, 0.42, -0.95, T); }
  for (let i = 0; i < 12; i++) box((CW - 0.12) / 12, 0.075, 0.012, i % 2 ? m.white : std('#8f130b', 0.4), -CW / 2 + 0.06 + (i + 0.5) * (CW - 0.12) / 12, 0.55, 0.045, T);
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.13), new THREE.MeshStandardMaterial({ map: canvasTex(460, 130, (g, w, h) => { g.fillStyle = '#e9b72b'; g.fillRect(0, 0, w, h); g.strokeStyle = g.fillStyle = '#16110a'; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16); g.font = '700 84px "Instrument Sans"'; g.textAlign = 'center'; g.fillText('R2Y 001', w / 2, 95); }), roughness: 0.5 })); pl.position.set(0, 0.8, 0.045); T.add(pl);
  box(0.5, 0.17, 0.04, m.black, 0, 0.8, 0.02, T);
  const addW = (z, x, dual) => { for (const s of [-1, 1]) { const w = wheel(m, dual); w.position.set(s * x, 0.51, z); if (s < 0) w.rotation.y = Math.PI; const h = new THREE.Group(); h.add(w); T.add(h); wheels.push({ w, s }); } cyl(0.08, x * 2, m.frame, 0, 0.51, z, 'x', T); };
  [-1.75, -3.06, -4.37].forEach((z) => { addW(z, 1.07); for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.34, 24, 1, true, -0.95, 1.9), new THREE.MeshStandardMaterial({ color: '#0f0e0d', roughness: 0.75, side: THREE.DoubleSide })); f.rotation.set(0, 0, Math.PI / 2); f.rotation.order = 'XYZ'; f.position.set(s * 1.05, 0.52, z); f.geometry = f.geometry.clone(); f.castShadow = true; f.visible = false; T.add(f); } });
  addW(-11.35, 1.08, true); addW(-14.75, 1.07);
  /* tractor */
  box(0.9, 0.24, 5.8, m.frame, 0, 0.82, -13.1, T); box(1.1, 0.1, 1.0, m.steel, 0, 1.08, -11.35, T);
  for (const s of [-1, 1]) { cyl(0.3, 1.1, m.steel, s * 0.85, 0.78, -12.75, 'z', T, 28); for (const z of [-12.5, -13.0]) cyl(0.31, 0.05, m.black, s * 0.85, 0.78, z, 'z', T, 28); }
  const K = new THREE.Group(); K.position.set(0, 0, -13.35); T.add(K); // cab: local +x of the profile = forward
  const ex = (pts, w, mat, bev = 0.06) => { const sh = new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b))); const g = new THREE.ExtrudeGeometry(sh, { depth: w - 2 * bev, bevelEnabled: bev > 0, bevelSize: bev, bevelThickness: bev, bevelSegments: 4, curveSegments: 8 }); g.translate(0, 0, -(w - 2 * bev) / 2); g.rotateY(Math.PI / 2); const o = new THREE.Mesh(g, mat); o.castShadow = o.receiveShadow = true; K.add(o); return o; };
  const cr = (pts) => pts;
  ex(cr([[0.02, 1.15], [0.02, 3.7], [0.12, 3.86], [0.9, 3.93], [1.45, 3.84], [1.74, 3.56], [1.93, 3.02], [2.1, 2.05], [2.16, 1.72], [2.18, 1.15]]), 2.44, m.cream, 0.1);
  ex([[2.12, 0.36], [2.3, 0.44], [2.32, 1.16], [1.92, 1.16], [1.86, 0.98], [1.74, 0.84], [1.74, 0.36]], 2.46, m.cream, 0.05); ex([[0.02, 0.36], [0.62, 0.36], [0.62, 0.84], [0.74, 1.16], [0.02, 1.16]], 2.42, m.cream, 0.05);
  ex([[1.5, 3.66], [1.93, 3.02], [2.14, 1.98], [2.225, 1.98], [2.05, 3.04], [1.62, 3.72]], 2.16, m.glass, 0.0);
  for (const s of [-1, 1]) { const e = box(0.05, 2.6, 0.62, m.cream, s * 1.2, 2.5, 0.22, K); e.rotation.y = s * -0.06; box(0.05, 0.62, 1.32, m.cream, s * 1.2, 0.78, 0.7, K); box(0.052, 0.05, 1.32, m.paint, s * 1.202, 1.0, 0.7, K); }
  for (const s of [-1, 1]) {
    const gl = new THREE.MeshStandardMaterial({ color: '#0a1014', roughness: 0.05, metalness: 0.6, side: THREE.DoubleSide }), shp = (pts, mat, x) => { const g = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b)))), mat); g.rotation.y = Math.PI / 2; g.position.x = s * x; g.receiveShadow = true; K.add(g); };
    const blk = std('#0c0b0b', 0.5, 0, { side: THREE.DoubleSide }); shp([[0.94, 2.0], [0.94, 3.06], [1.62, 3.06], [1.84, 2.56], [1.98, 2.0]], blk, 1.2215); shp([[0.98, 2.05], [0.98, 3.0], [1.58, 3.0], [1.79, 2.54], [1.92, 2.05]], gl, 1.224); shp([[0.3, 2.35], [0.3, 2.9], [0.76, 2.9], [0.76, 2.35]], gl, 1.2235);
    const ln = (x, y, w, h, mat = m.black) => box(0.006, h, w, mat, s * 1.221, y, -x, K); ln(0.88, 2.15, 0.012, 1.95); ln(2.02, 1.55, 0.012, 0.8); ln(1.45, 1.17, 1.15, 0.012); ln(1.05, 1.8, 0.2, 0.05); ln(1.1, 1.32, 2.0, 0.1, m.paint);
    const lg = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.36), new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.4, map: canvasTex(620, 360, (g) => logo(g, 90, 180, 1.75, '#7d3b12')) })); lg.position.set(s * 1.2245, 1.62, -1.5); lg.rotation.y = s * Math.PI / 2; K.add(lg);
    for (const y of [0.5, 0.82]) box(0.05, 0.05, 0.5, m.steel, s * 1.24, y, -0.32, K);
    box(0.2, 0.62, 0.14, m.cream, s * 1.44, 2.62, -2.0, K); box(0.17, 0.56, 0.01, m.glass, s * 1.44, 2.62, -1.925, K); box(0.2, 0.05, 0.06, m.black, s * 1.3, 2.9, -1.94, K); box(0.2, 0.05, 0.06, m.black, s * 1.3, 2.34, -1.98, K);
    box(0.4, 0.2, 0.05, std('#e9eef0', 0.1, 0.2, { emissive: '#fff3d8', emissiveIntensity: 1.2 }), s * 0.92, 0.88, -2.36, K); box(0.3, 0.05, 0.6, m.steel, s * 1.12, 0.75, -1.2, K);
    const fend = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.36, 28, 1, true, 0, Math.PI), new THREE.MeshStandardMaterial({ color: '#16120e', roughness: 0.7, side: THREE.DoubleSide })); fend.rotation.z = Math.PI / 2; fend.rotation.y = 0; fend.position.set(s * 1.05, 0.56, -1.4); fend.castShadow = true; K.add(fend);
  }
  for (let i = 0; i < 5; i++) box(1.7, 0.05, 0.03, m.black, 0, 1.25 + i * 0.12, -2.2, K); box(2.2, 0.05, 0.34, m.black, 0, 3.72, -1.86, K).rotation.x = -0.3;

  /* ---------- interior: real, and its X-ray twin ---------- */
  const near = new THREE.Plane(V(0, 0, 1), 0), farP = new THREE.Plane(V(0, 0, -1), 0), grow = new THREE.Plane(V(0, -1, 0), 0);
  const inn = new THREE.Group(), xr = new THREE.Group(), iw = CW / 2 - 0.1, ih = CH - 0.21, i0 = Y0 + 0.1; T.add(inn, xr);
  const clipR = (o) => { o.traverse((c) => { if (c.isMesh) (Array.isArray(c.material) ? c.material : [c.material]).forEach((q) => { q.clippingPlanes = [near]; q.clipShadows = false; }); }); return o; };
  const wallM = std('#c9c1b3', 0.55, 0.05, { side: THREE.DoubleSide }), ply = pbr('plywood', 2, 9, { color: '#a88a68' });
  const wg = corrugated(CL - 0.2, ih, 0.278, 0.036);
  for (const s of [-1, 1]) { const w = new THREE.Mesh(wg, wallM); w.rotation.y = -s * Math.PI / 2; w.position.set(s * iw, i0, s > 0 ? -CL + 0.1 : -0.1); w.receiveShadow = w.castShadow = true; inn.add(w); for (const y of [0.35, 1.25, 2.2]) box(0.025, 0.05, CL - 0.3, std('#8d8a84', 0.4, 0.7), s * (iw - 0.02), i0 + y, -CL / 2, inn); }
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(iw * 2, CL - 0.1), ply); fl.rotation.x = -Math.PI / 2; fl.position.set(0, i0 + 0.002, -CL / 2); fl.receiveShadow = true; inn.add(fl);
  box(iw * 2, 0.02, CL - 0.2, wallM, 0, i0 + ih + 0.02, -CL / 2, inn); for (const s of [-1, 1]) box(0.09, 0.09, CL - 0.2, wallM, s * (iw + 0.005), i0 + ih - 0.02, -CL / 2, inn); { const rb = []; for (let z = -0.3; z > -CL + 0.3; z -= 0.42) rb.push({ x: 0, y: i0 + ih, z, w: iw * 2, h: 0.03, d: 0.12 }); boxes(rb, wallM, inn); }
  box(iw * 2, ih, 0.03, std('#bdb5a7', 0.55), 0, i0 + ih / 2, -CL + 0.12, inn);
  const led = std('#fff', 0.5, 0, { emissive: '#ffe6c2', emissiveIntensity: 9 }); for (const s of [-1, 1]) box(0.05, 0.02, CL - 0.6, led, s * 0.62, i0 + ih - 0.05, -CL / 2, inn).castShadow = false;

  /* cargo */
  const r = rng(12), cart = [], wood = [], solids = [];
  const pallet = (x, z, w, d) => { for (let i = 0; i < 6; i++) wood.push({ x, y: i0 + 0.13, z: z - d / 2 + (i + 0.5) * d / 6, w, h: 0.022, d: d / 7.4, color: '#a98558' }); for (const a of [-1, 0, 1]) { wood.push({ x: x + a * (w / 2 - 0.05), y: i0 + 0.065, z, w: 0.09, h: 0.1, d: d, color: '#8f6d44' }); } solids.push({ x, y: i0 + 0.075, z, w, h: 0.15, d, p: 1 }); };
  const stack = (x, z, w, d, nx, ny, nz, bh, jig = 0.012) => { for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) { const b = { x: x + ((i + 0.5) / nx - 0.5) * w + (r() - 0.5) * jig, y: i0 + 0.15 + (j + 0.5) * bh, z: z + ((k + 0.5) / nz - 0.5) * d + (r() - 0.5) * jig, w: w / nx - 0.008, h: bh - 0.006, d: d / nz - 0.008, ry: (r() - 0.5) * 0.02, color: new THREE.Color().setHSL(0.08, 0.25, 0.42 + r() * 0.13) }; cart.push(b); solids.push(b); } };
  const wrapM = new THREE.MeshPhysicalMaterial({ color: '#e8eef2', roughness: 0.16, transparent: true, opacity: 0.2, metalness: 0, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false, normalMap: canvasTex(256, 256, (g, w, h) => { const q = rng(31); g.fillStyle = 'rgb(128,128,255)'; g.fillRect(0, 0, w, h); for (let i = 0; i < 240; i++) { g.strokeStyle = `rgba(${90 + q() * 80 | 0},${90 + q() * 80 | 0},255,.7)`; g.lineWidth = 1 + q() * 3; g.beginPath(); const y = q() * h; g.moveTo(0, y); g.bezierCurveTo(80, y + q() * 40 - 20, 170, y + q() * 40 - 20, w, y + q() * 30 - 15); g.stroke(); } }, false) });
  const strap = std('#c8641e', 0.6);
  const rows = [[0, 3, 0.36, 1], [1, 2, 0.5, 2], [2, 4, 0.33, 0], [0, 3, 0.44, 1], [2, 5, 0.31, 0], [1, 3, 0.45, 2], [0, 5, 0.33, 1]];
  for (const s of [-1, 1]) rows.forEach((q0, i) => {
    const q = s > 0 ? rows[(i + 3) % 7] : q0, x = s * 0.75, z = -1.75 - i * 1.4, w = 0.76, d = 1.16; pallet(x, z, w, d); const nh = q[1], bh = q[2]; stack(x, z, w - 0.03, d - 0.04, q[0] === 1 ? 1 : 2, nh, q[0] === 2 ? 3 : 2, bh, q[3] === 0 ? 0.02 : 0.008); const top = nh * bh;
    if (q[3] === 0) { const wr = new THREE.Mesh(new THREE.BoxGeometry(w + 0.012, top + 0.1, d + 0.012, 3, 6, 3), wrapM); wr.position.set(x, i0 + 0.12 + top / 2, z); inn.add(wr); }
    else for (const o of q[3] === 1 ? [-0.3, 0.3] : [0]) { box(w + 0.02, 0.006, 0.05, strap, x, i0 + 0.155 + top, z + o, inn); for (const a of [-1, 1]) box(0.006, top + 0.1, 0.05, strap, x + a * (w / 2 + 0.004), i0 + 0.12 + top / 2, z + o, inn); }
  });
  stack(0, -11.5, 0.7, 0.6, 1, 5, 1, 0.42);
  const heroC = { x: 0, y: i0 + 0.27, z: -4.2, w: 0.62, h: 0.54, d: 0.56 }; solids.push(heroC);
  inn.add(boxes(cart, cartonMats().map((x) => x.clone()))); boxes(wood, std('#ffffff', 0.85), inn);
  const hero = heroCarton(); hero.position.set(heroC.x, heroC.y, heroC.z); inn.add(hero); clipR(inn);

  /* X-ray lines */
  const lines = (seg, w, col, op, planes) => { const g = new LineSegmentsGeometry(); g.setPositions(seg); const mt = new LineMaterial({ color: col, linewidth: w, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, clippingPlanes: planes, clipping: true }); mt.color.multiplyScalar(3); mt.resolution.set(W, H); const l = new LineSegments2(g, mt); l.frustumCulled = false; xr.add(l); return mt; };
  const sh = [], S = (a, b, c, d, e, f) => sh.push(a, b, c, d, e, f), y1 = i0 + ih, ze = -CL + 0.12, fine = [];
  for (const s of [-1, 1]) { for (const y of [i0, i0 + 0.05, i0 + 0.35, i0 + 0.4, i0 + 1.25, i0 + 1.3, y1]) S(s * iw, y, 0, s * iw, y, ze); for (let z = 0; z > ze; z -= 0.278) fine.push(s * iw, i0, z, s * iw, y1, z); }
  for (let z = 0; z > ze; z -= 0.42) fine.push(-iw, y1, z, iw, y1, z); for (let x = -1.05; x < 1.1; x += 0.3) fine.push(x, i0, 0, x, i0, ze); for (let z = -0.6; z > ze; z -= 1.2) fine.push(-iw, i0, z, iw, i0, z);
  for (const [a, b, c, d] of [[-iw, i0, iw, y1], [-1.0, i0 + 0.1, -0.02, y1 - 0.12], [0.02, i0 + 0.1, 1.0, y1 - 0.12]]) { S(a, b, ze, c, b, ze); S(c, b, ze, c, d, ze); S(c, d, ze, a, d, ze); S(a, d, ze, a, b, ze); } for (const x of [-0.7, -0.3, 0.3, 0.7]) S(x, i0 + 0.05, ze, x, y1 - 0.06, ze); for (const s of [-1, 1]) for (const y of [0.4, 0.95, 1.6, 2.2]) { S(s * 0.95, i0 + y, ze, s * 1.1, i0 + y, ze); S(s * 0.3, i0 + 1, ze, s * 0.6, i0 + 1, ze); }
  const cg = [], ce2 = [];
  for (const b of solids) {
    const c = Math.cos(b.ry || 0), sn = Math.sin(b.ry || 0), P = (u, v, w) => { const x = u * b.w / 2, z = w * b.d / 2; return [b.x + x * c + z * sn, b.y + v * b.h / 2, b.z - x * sn + z * c]; }, E = (o, p, k) => o.push(...P(...p), ...P(...k));
    for (const a of [-1, 1]) for (const d of [-1, 1]) { E(ce2, [-1, a, d], [1, a, d]); E(ce2, [a, -1, d], [a, 1, d]); E(ce2, [a, d, -1], [a, d, 1]); }
    if (!b.p) { const n = 5; for (let i = 1; i < n; i++) { const t = i / n * 2 - 1; for (const a of [-1, 1]) { E(cg, [t, -1, 1], [t, 1, 1]); E(cg, [-1, t, 1], [1, t, 1]); E(cg, [a, -1, t], [a, 1, t]); E(cg, [a, t, -1], [a, t, 1]); } E(cg, [t, 1, -1], [t, 1, 1]); E(cg, [-1, 1, t], [1, 1, t]); } }
  }
  const BL = '#1f8fff', CY = '#6fd0ff', mats = [lines(sh, 2.2, CY, 0.85, [farP]), lines(fine, 1.1, BL, 0.3, [farP]), lines(ce2, 1.9, CY, 0.8, [farP, grow]), lines(cg, 0.9, BL, 0.32, [farP, grow])];
  const dark = new THREE.MeshBasicMaterial({ color: new THREE.Color('#020814'), side: THREE.BackSide, clippingPlanes: [farP] }); const db = new THREE.Mesh(new THREE.BoxGeometry(iw * 2 + 0.02, ih + 0.02, CL - 0.1), dark); db.position.set(0, i0 + ih / 2, -CL / 2 + 0.05); xr.add(db);
  const body = new THREE.MeshBasicMaterial({ color: new THREE.Color('#03142b'), clippingPlanes: [farP, grow] }); boxes(solids.filter((b) => !b.p).map((b) => ({ ...b, w: b.w * 0.985, h: b.h * 0.985, d: b.d * 0.985 })), body, xr).castShadow = false;
  // scanning frame that sweeps the wireframe away
  const sc = new THREE.Group(), sm2 = new THREE.MeshBasicMaterial({ color: new THREE.Color('#8fdcff').multiplyScalar(5) }); for (const [w, h, x, y] of [[iw * 2, 0.018, 0, i0 + 0.01], [iw * 2, 0.018, 0, y1 - 0.02], [0.018, ih, -iw + 0.02, i0 + ih / 2], [0.018, ih, iw - 0.02, i0 + ih / 2]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.02), sm2); b.position.set(x, y, 0); sc.add(b); }
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(iw * 2, ih), new THREE.MeshBasicMaterial({ color: '#2f9dff', transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); sheet.position.y = i0 + ih / 2; sc.add(sheet); T.add(sc);
  const lamps = [-1.6, -4.6, -7.6, -10.6].map((z) => { const l = new THREE.PointLight('#fff0dc', 0, 9, 1.6); l.position.set(0, i0 + ih - 0.7, z); T.add(l); return l; });
  const hemi = new THREE.HemisphereLight('#fff4e6', '#a07a55', 0), key = new THREE.PointLight('#fff2e0', 0, 14, 1.2); T.add(hemi, key);

  return { T, hero, heroC,
    set({ door, xray, sweep, rise, roll, cam }) {
      doors.forEach(({ D, s }) => { D.rotation.y = s * door * 4.35; });
      wheels.forEach(({ w, s }) => { w.children.forEach((c) => c); w.rotation.x = s > 0 ? -roll : roll; });
      const p = sweep > 0 ? 0.4 - sweep * (CL + 0.6) : 0.4; near.constant = -p; farP.constant = p; // real shows at z > p
      grow.normal.set(0, -1, 0.34).normalize(); grow.constant = (i0 - 4.2 * 0 + rise * 7.2) * 0.947 - 0.05; inn.visible = sweep > 0; xr.visible = sweep < 1 && door > 0.001; sc.visible = sweep > 0.01 && sweep < 0.99; sc.position.z = p;
      const o = [0.85, 0.3, 0.8, 0.32]; mats.forEach((q, i) => { q.opacity = o[i] * xray; }); lamps.forEach((l, i) => { l.intensity = 5 * ss(0, 0.5, sweep * 1.5 - i * 0.15); }); hemi.intensity = 1.1 * ss(0, 0.35, sweep); key.intensity = 5 * ss(0, 0.3, sweep); if (cam) key.position.set(cam.position.x + 0.5, cam.position.y + 0.5, cam.position.z + 0.3);
    } };
}
export function heroCarton() {
  const g = new THREE.Group(); const k = (sd, tp, mk) => new THREE.MeshStandardMaterial({ roughness: 0.8, map: canvasTex(1024, 1024, (c, w, h) => { const r = rng(sd); kraft(c, w, h, r); kraft(c, w, h, r); if (tp) tape(c, w, h); if (mk) marks(c, w * 0.7, h * 0.2, w * 0.22); }) });
  const b = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.54, 0.56), [k(41, 0, 1), k(42, 0, 1), k(43, 1), k(44, 0), k(45, 1), k(46, 1)]); b.castShadow = b.receiveShadow = true; g.add(b);
  const l = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.2), new THREE.MeshStandardMaterial({ map: labelTex(), roughness: 0.45 })); l.position.set(0, 0.02, 0.2815); l.receiveShadow = true; g.add(l); return g;
}
