import * as THREE from 'three';
import { renderFrame, renderer, jobs, look, q } from './core.js';
const cam = new THREE.PerspectiveCamera(40, 16 / 9, 0.05, 2000), made = {}, log = document.getElementById('log');
await Promise.all(['700 40px Unbounded', '500 40px Unbounded', '600 40px "Instrument Sans"', '500 40px "Instrument Sans"'].map((f) => document.fonts.load(f, 'R2Y®')));
const make = async (n) => { if (!made[n]) { const m = await import(`./${n}.js`); made[n] = m[n](cam); await Promise.all(jobs); } return made[n]; };
export const CUTS = [['road', 0, 212], ['hall', 212, 268], ['port', 268, 344]];
const which = (f) => CUTS.find((c) => f < c[2]) || CUTS[CUTS.length - 1];
window.shot = async (f, n = 16, name) => {
  const w = await make(which(f)[0]); const g = () => w; g.cam = cam; const t = performance.now(); renderFrame(g, f, n);
  const b = await new Promise((r) => renderer.domElement.toBlob(r, 'image/jpeg', 0.95)); await fetch(`/out/${name || (renderer.domElement.height > renderer.domElement.width ? 'm' : 'f') + String(f).padStart(4, '0')}.jpg`, { method: 'POST', body: b });
  log.textContent = `frame ${f}`; return Math.round(performance.now() - t);
};
window.run = async (a, b, step = 1, n = 16) => { window.state = { a, b, f: a, ms: 0 }; for (let f = a; f < b; f += step) { if (window.halt) break; state.ms = await shot(f, n); state.f = f; await new Promise((r) => setTimeout(r, 0)); } state.done = true; };
await make(q.get('s') || 'road'); log.textContent = 'ready'; window.ready = true;
