// Offline-quality rasteriser: many jittered sub-frames are averaged, which gives
// anti-aliasing, motion blur, a soft sun and true sky occlusion.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

export const q = new URLSearchParams(location.search);
export const W = +(q.get('w') || 1600), H = +(q.get('h') || 900);
export const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.localClippingEnabled = true; renderer.toneMapping = THREE.NoToneMapping;
renderer.info.autoReset = false;
document.body.prepend(renderer.domElement);

const F = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
const rt = new THREE.WebGLRenderTarget(W, H, { ...F, depthBuffer: true });
const acc = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
const vs = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }';
const mk = (fs, u, extra = {}) => new FullScreenQuad(new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: 'varying vec2 v;' + fs, uniforms: u, depthTest: false, depthWrite: false, ...extra }));
const add = mk('uniform sampler2D t; uniform float k; void main(){ vec3 c=texture2D(t,v).rgb; c=min(max(c,0.),vec3(14.)); gl_FragColor=vec4(c*k,1.); }', { t: { value: rt.texture }, k: { value: 1 } }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true });
const lv = [2, 4, 8, 16, 32].map((d) => [0, 1].map(() => new THREE.WebGLRenderTarget(W / d | 0, H / d | 0, { ...F, depthBuffer: false })));
const blur = mk('uniform sampler2D t; uniform vec2 d; uniform float th; void main(){ vec3 s=vec3(0.); float w=0.; for(int i=-5;i<=5;i++){ float g=exp(-float(i*i)/9.); vec3 c=texture2D(t,v+d*float(i)).rgb; float l=max(c.r,max(c.g,c.b)); c*=th>0.? smoothstep(th,th*2.2,l):1.; s+=c*g; w+=g; } gl_FragColor=vec4(s/w,1.); }', { t: { value: null }, d: { value: new THREE.Vector2() }, th: { value: 0 } });
export const look = { exposure: 1, bloom: 0.1, th: 1.6, warm: 0, vig: 0.28, fade: 0, white: 0 };
const fin = mk(`uniform sampler2D t,b0,b1,b2,b3,b4; uniform float e,bl,vig,warm,fade,white,seed;
  vec3 aces(vec3 x){ const mat3 A=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777); const mat3 B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);
    x=A*x; x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081); return clamp(B*x,0.,1.); }
  float r(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233))+seed)*43758.5453); }
  void main(){ vec3 c=texture2D(t,v).rgb; vec3 g=texture2D(b0,v).rgb*.35+texture2D(b1,v).rgb*.3+texture2D(b2,v).rgb*.25+texture2D(b3,v).rgb*.2+texture2D(b4,v).rgb*.15;
    c+=g*bl; c*=e; c*=mix(vec3(1.),vec3(1.06,1.,.9),warm); c=aces(c);
    c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));
    vec2 p=(v-.5)*vec2(1.25,1.); c*=1.-vig*smoothstep(.25,.95,length(p)*1.25); c*=1.-fade; c=mix(c,vec3(1.,.985,.96),white); c+=(r(v*1000.)-.5)*.012; gl_FragColor=vec4(c,1.); }`,
  { t: { value: acc.texture }, b0: { value: null }, b1: { value: null }, b2: { value: null }, b3: { value: null }, b4: { value: null }, e: { value: 1 }, bl: { value: 0 }, vig: { value: 0 }, warm: { value: 0 }, fade: { value: 0 }, white: { value: 0 }, seed: { value: 0 } });

const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };

/* world: { scene, update(f, cam), sun:{dir,color,i,spread,target,size}, sky:{color,i,floor} } */
export function lights(scene, size = 26, far = 120) {
  const mkL = (res) => { const l = new THREE.DirectionalLight(0xffffff, 1); l.castShadow = true; l.shadow.mapSize.set(res, res); const c = l.shadow.camera; c.left = c.bottom = -size; c.right = c.top = size; c.near = 1; c.far = far * 2; l.shadow.bias = -0.0004; l.shadow.normalBias = 0.03; scene.add(l, l.target); return l; };
  return { sun: mkL(2048), sky: mkL(1024), far };
}
export function renderFrame(getWorld, f, n = 16, shutter = 0.36) {
  renderer.setRenderTarget(acc); renderer.setClearColor(0, 1); renderer.clear();
  const cam = getWorld.cam; let world;
  for (let k = 0; k < n; k++) {
    const a = halton(k + 1, 2), b = halton(k + 1, 3), c = halton(k + 1, 5), d = halton(k + 1, 7);
    world = getWorld(f); // one world per frame, chosen by the integer frame
    world.update(f + (n > 1 ? (k / n - 0.5) * shutter : 0), cam);
    if (H > W) { const [k, dx, dy] = world.tall(f); cam.fov = 2 * Math.atan(Math.tan(cam.fov * Math.PI / 360) * k) * 180 / Math.PI; cam.translateX(dx); cam.translateY(dy); } cam.aspect = W / H; cam.setViewOffset(W, H, a - 0.5, b - 0.5, W, H); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const L = world.L, S = world.sun, K = world.sky;
    const dir = S.dir.clone().add(new THREE.Vector3(c - 0.5, d - 0.5, a - 0.5).multiplyScalar(S.spread)).normalize();
    L.sun.color.copy(S.color); L.sun.intensity = S.i; L.sun.target.position.copy(world.focus); L.sun.position.copy(world.focus).addScaledVector(dir, L.far);
    const y = K.floor + (1 - K.floor) * c, ph = d * Math.PI * 2, rr = Math.sqrt(1 - y * y);
    L.sky.color.copy(K.color); L.sky.intensity = K.i; L.sky.target.position.copy(world.focus); L.sky.position.copy(world.focus).addScaledVector(new THREE.Vector3(Math.cos(ph) * rr, y, Math.sin(ph) * rr), L.far);
    renderer.setRenderTarget(rt); renderer.setClearColor(0, 1); renderer.clear(); renderer.render(world.scene, cam);
    const ac = renderer.autoClear; renderer.autoClear = false;
    add.material.uniforms.k.value = 1 / n; renderer.setRenderTarget(acc); add.render(renderer); renderer.autoClear = ac;
  }
  let src = acc.texture;
  lv.forEach(([x, y], i) => {
    const u = blur.material.uniforms; u.t.value = src; u.th.value = i ? 0 : look.th; u.d.value.set(1 / x.width, 0); renderer.setRenderTarget(x); blur.render(renderer);
    u.t.value = x.texture; u.th.value = 0; u.d.value.set(0, 1 / x.height); renderer.setRenderTarget(y); blur.render(renderer); src = y.texture; fin.material.uniforms['b' + i].value = y.texture;
  });
  const u = fin.material.uniforms; u.e.value = look.exposure; u.bl.value = look.bloom; u.vig.value = look.vig; u.warm.value = look.warm; u.fade.value = look.fade; u.white.value = look.white; u.seed.value = f % 97;
  renderer.setRenderTarget(null); fin.render(renderer);
}

/* ---------- helpers ---------- */
export const rng = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const lerp = (a, b, t) => a + (b - a) * t;
// camera keys: [frame, px,py,pz, tx,ty,tz, fov], smooth through every key
export function path(keys) {
  return (f, cam) => {
    let i = 0; while (i < keys.length - 2 && f > keys[i + 1][0]) i++;
    const a = keys[i], b = keys[i + 1], p = keys[i - 1] || a, n = keys[i + 2] || b, h = b[0] - a[0], t = clamp((f - a[0]) / h), v = [];
    for (let k = 1; k < 8; k++) {
      const m0 = p === a ? 0 : (b[k] - p[k]) / (b[0] - p[0]) * h, m1 = n === b ? 0 : (n[k] - a[k]) / (n[0] - a[0]) * h, t2 = t * t, t3 = t2 * t;
      v.push((2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * b[k] + (t3 - t2) * m1);
    }
    cam.position.set(v[0], v[1], v[2]); cam.lookAt(v[3], v[4], v[5]); cam.fov = v[6];
  };
}
const TL = new THREE.TextureLoader();
export const jobs = [];
const load = (u, srgb) => { const t = TL.load(u, () => ok()); let ok; jobs.push(new Promise((r) => { ok = r; })); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
export function pbr(name, rx = 1, ry = 1, opt = {}) {
  const u = (k) => `https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/${name}/${name}_${k}_2k.jpg`;
  const m = new THREE.MeshStandardMaterial({ map: load(u('diff'), true), normalMap: load(u('nor_gl')), roughnessMap: load(u('rough')), ...opt });
  [m.map, m.normalMap, m.roughnessMap].forEach((t) => t.repeat.set(rx, ry)); return m;
}
export function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}
export const std = (color, rough = 0.6, metal = 0, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...o });
export function box(w, h, d, m, x = 0, y = 0, z = 0, parent) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; parent && parent.add(b); return b; }
export function cyl(r, l, m, x, y, z, axis, parent, seg = 16) { const b = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, seg), m); if (axis === 'x') b.rotation.z = Math.PI / 2; if (axis === 'z') b.rotation.x = Math.PI / 2; b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; parent && parent.add(b); return b; }
// many boxes in one draw call: list of {x,y,z,w,h,d,ry,color}
export function boxes(list, mat, parent) {
  const g = new THREE.BoxGeometry(1, 1, 1), m = new THREE.InstancedMesh(g, mat, list.length), o = new THREE.Object3D(), c = new THREE.Color();
  list.forEach((b, i) => { o.position.set(b.x, b.y, b.z); o.rotation.set(b.rx || 0, b.ry || 0, b.rz || 0); o.scale.set(b.w, b.h, b.d); o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (b.color !== undefined) m.setColorAt(i, c.set(b.color)); });
  m.castShadow = m.receiveShadow = true; m.frustumCulled = false; parent && parent.add(m); return m;
}
