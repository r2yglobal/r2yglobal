import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { renderer, lights, path, pbr, std, rng, ss, lerp, clamp, look, jobs, box, cyl, q } from './core.js';
import { buildTruck } from './truck.js';
const P = 80; // the landscape repeats every 80 m
export function road(cam) {
  const scene = new THREE.Scene(), L = lights(scene, 20, 60), { T, set, hero, heroC } = buildTruck(); scene.add(T);
  /* photographed sky and mountains, mirrored so the sun sits behind the camera's right shoulder */
  const skyM = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { t: { value: null }, r: { value: 0 }, gain: { value: 1 } }, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform sampler2D t; uniform float r,gain; varying vec3 d; void main(){ vec3 n=normalize(d); n.y+=.012; n=normalize(n); vec2 u=vec2(fract(atan(n.z,n.x)/6.2831853+.5+r), asin(clamp(n.y,-1.,1.))/3.14159265+.5); vec4 c=textureGrad(t,u,vec2(.0002,0.),vec2(0.,.0004)); gl_FragColor=vec4(min(c.rgb,vec3(30.))*gain,1.); }' });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(900, 64, 32), skyM); dome.renderOrder = -1; dome.frustumCulled = false; scene.add(dome);
  jobs.push(new RGBELoader().loadAsync('https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/4k/goegap_road_4k.hdr').then((t) => {
    const { data, width: w, height: h } = t.image, n = data.length / (w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w / 2; x++) for (let c = 0; c < n; c++) { const a = (y * w + x) * n + c, b = (y * w + w - 1 - x) * n + c, v = data[a]; data[a] = data[b]; data[b] = v; }
    t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true; skyM.uniforms.t.value = t; skyM.uniforms.r.value = +(q.get('r') || -0.22);
    const e = new THREE.Scene(), dm = new THREE.Mesh(dome.geometry, skyM); e.add(dm); const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(e, 0, 1, 2000).texture; scene.environmentIntensity = 0.55;
  }));
  /* moving ground */
  const G = new THREE.Group(); scene.add(G); const fade = (m, a, b) => { m.transparent = true; m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <dithering_fragment>', `#include <dithering_fragment>\ngl_FragColor.a*=1.-smoothstep(${a}.,${b}.,length(vW.xz-vec2(0.,-6.)));`); }; return m; };
  const noise = (x, z) => { const w = Math.PI * 2 / P; return Math.sin(z * w * 2 + x * 0.21) * 0.35 + Math.sin(z * w * 5 + x * 0.5 + 1.3) * 0.16 + Math.sin(z * w * 11 - x * 0.9) * 0.07 + Math.sin(x * 0.37 + 2 + Math.sin(z * w * 3)) * 0.3; };
  const height = (x, z) => { const d = x > 0 ? x - 2.9 : -6.7 - x; return d < 0 ? -0.05 : -0.05 - 0.22 * ss(0, 2.2, d) + ss(2, 16, d) * (0.25 + noise(x, z) * 0.75); };
  const tg = new THREE.PlaneGeometry(240, P * 4, 240, 256); tg.rotateX(-Math.PI / 2); { const p = tg.attributes.position, u = tg.attributes.uv; for (let i = 0; i < p.count; i++) { let x = p.getX(i); x = Math.sign(x) * Math.pow(Math.abs(x) / 120, 1.6) * 120 - 2; const z = p.getZ(i); p.setXYZ(i, x, height(x, z), z); u.setXY(i, x / 5, z / 5); } tg.computeVertexNormals(); }
  const gm = fade(pbr('dry_ground_rocks', 1, 1, { color: new THREE.Color(1.5, 1.72, 1.75) }), 75, 135), ter = new THREE.Mesh(tg, gm); ter.receiveShadow = true; G.add(ter);
  const rg = new THREE.PlaneGeometry(9.4, P * 4, 1, 1); rg.rotateX(-Math.PI / 2); { const u = rg.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 2, u.getY(i) * P * 4 / 5); }
  const am = fade(pbr('asphalt_02', 1, 1, { color: new THREE.Color(1.9, 1.85, 1.8) }), 95, 150), rd = new THREE.Mesh(rg, am); rd.position.set(-1.9, 0.0, 0); rd.receiveShadow = true; G.add(rd);
  const wl = fade(std('#d8d2c4', 0.7), 95, 150), yl = fade(std('#d79a2a', 0.7), 95, 150); const strip = (x, w, m, z0, l) => { const s = new THREE.Mesh(new THREE.PlaneGeometry(w, l), m); s.rotation.x = -Math.PI / 2; s.position.set(x, 0.012, z0); s.receiveShadow = true; G.add(s); };
  strip(1.95, 0.15, wl, 0, P * 4); strip(-5.75, 0.15, wl, 0, P * 4); for (let z = -P * 2; z < P * 2; z += 10) strip(-1.9, 0.14, yl, z, 4.4);
  /* dry grass and brush */
  const blade = (n, hgt, spread, sd, lean) => { const r = rng(sd), p = [], nr = [], c = [], ix = []; for (let i = 0; i < n; i++) { const a = r() * 6.283, ro = r() * spread * 0.4, h = hgt * (0.5 + r() * 0.6), w = 0.008 + r() * 0.01, dx = Math.cos(a) * lean * (0.4 + r()), dz = Math.sin(a) * lean * (0.4 + r()), x = Math.cos(a) * ro, z = Math.sin(a) * ro, tx = -Math.sin(a) * w, tz = Math.cos(a) * w, k = p.length / 3; p.push(x - tx, 0, z - tz, x + tx, 0, z + tz, x + dx * 0.4 - tx * 0.8, h * 0.6, z + dz * 0.4 - tz * 0.8, x + dx * 0.4 + tx * 0.8, h * 0.6, z + dz * 0.4 + tz * 0.8, x + dx, h, z + dz); for (let j = 0; j < 5; j++) { nr.push(dx * 0.5, 1, dz * 0.5); const s = [0.35, 0.35, 0.8, 0.8, 1.15][j]; c.push(s, s, s); } ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2, k + 2, k + 3, k + 4); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nr, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); return g; };
  const scatter = (geo, n, cols, sd, minD, sc, m) => { const r = rng(sd), it = [], o = new THREE.Object3D(); for (let i = 0; i < n; i++) { const s = r() > 0.38 ? 1 : -1, d = minD + Math.pow(r(), 1.7) * 62, x = s > 0 ? 2.9 + d : -6.7 - d, z = r() * P; it.push([x, z, sc[0] + r() * (sc[1] - sc[0]), r() * 6.28, cols[r() * cols.length | 0], 0.75 + r() * 0.5]); }
    const im = new THREE.InstancedMesh(geo, m, n * 3), c = new THREE.Color(); let k = 0; for (const t of [-2, -1, 0]) for (const [x, z, s, a, col, b] of it) { const Z = z + t * P + P * 0.5; o.position.set(x, height(x, Z) - 0.02, Z); o.rotation.y = a; o.scale.setScalar(s); o.updateMatrix(); im.setMatrixAt(k, o.matrix); im.setColorAt(k++, c.set(col).multiplyScalar(b * 0.95)); } im.castShadow = im.receiveShadow = true; im.frustumCulled = false; G.add(im); };
  const vm = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide });
  scatter(blade(46, 0.42, 0.42, 21, 0.22), 2600, ['#b98f4e', '#a57c40', '#c7a263', '#8d7440'], 22, 0.6, [0.6, 1.5], vm()); scatter(blade(150, 0.62, 1.1, 23, 0.55), 420, ['#8f9058', '#a39a5c', '#7b8048', '#b09c5e'], 24, 2.4, [0.6, 1.5], vm());
  const post = std('#cfc8ba', 0.6), refl = std('#a11', 0.3); for (let t = -2; t < 2; t++) for (let i = 0; i < 4; i++) for (const x of [2.75, -6.5]) { box(0.1, 0.9, 0.04, post, x, 0.4, t * P + i * 20, G); box(0.102, 0.12, 0.045, refl, x, 0.72, t * P + i * 20, G); }

  const cp = path([[0, 23, 1.45, -2.2, 0, 3.75, -4.5, 39], [22, 18.5, 1.45, -2.2, 0, 3.0, -5.4, 38], [48, 10.5, 1.7, 5.5, 0, 2.3, -4.4, 38], [70, 4.2, 2.35, 9.6, 0.05, 2.35, -1.5, 38], [88, 0, 2.62, 8.6, 0, 2.6, 0, 38], [106, 0, 2.66, 5.6, 0, 2.62, -2, 40], [124, 0, 2.68, 1.6, 0, 2.55, -6, 46], [146, 0, 2.66, 0.1, 0, 2.42, -7, 50], [172, 0, 2.58, -0.5, 0, 2.3, -7, 50], [188, 0, 2.2, -1.9, 0, 1.75, -5, 46], [204, 0, 1.62, -3.42, 0, 1.6, -4.2, 38], [212, 0, 1.592, -3.62, 0, 1.592, -4.2, 33]]);
  const w = { tall: (f) => [lerp(lerp(2.0, 1.75, ss(40, 80, f)), 1.5, ss(150, 200, f)) + 1.2 * ss(196, 212, f), 3.2 * (1 - ss(14, 50, f)), 0], scene, L, focus: new THREE.Vector3(0, 1.5, -6), sun: { dir: new THREE.Vector3(0.74, 0.36, 0.6).normalize(), color: new THREE.Color('#ffd0a0'), i: 6.2, spread: 0.05 }, sky: { color: new THREE.Color('#a9c4ea'), i: 1.5, floor: 0.12 },
    update(f, c) {
      const s = f * 0.62; G.position.z = ((s % P) + P) % P - P * 0.25; c.near = 0.05; c.far = 2000; cp(f, c); dome.position.copy(c.position); T.position.y = Math.sin(f * 0.9) * 0.004 * (f < 100);
      const inside = ss(112, 126, f), sweep = clamp((f - 150) / 26);
      set({ door: ss(94, 118, f), xray: ss(96, 108, f), sweep, rise: ss(112, 150, f), roll: s / 0.505, cam: c });
      w.sun.i = 6.2 * (1 - inside); w.sky.i = 1.5 * (1 - inside * 0.93); scene.environmentIntensity = lerp(0.55, 0.035, inside);
      look.exposure = lerp(1.12, 0.95, ss(112, 170, f)); look.bloom = lerp(0.05, 0.42, ss(100, 118, f)) * lerp(1, 0.12, sweep); look.th = 0.9; look.warm = 0.35; look.vig = 0.3; look.white = 0;
    } };
  return w;
}
