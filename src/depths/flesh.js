// The flesh toolkit: lumpy, veined, breathing bodies, eyes that watch you, mouths with teeth.
// Everything in Dante that is meant to look wrong is built from these.
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// ── noise ──
const hash = (x, y, z) => { const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return h - Math.floor(h); };
function vnoise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const l = (a, b, t) => a + (b - a) * t;
  return l(
    l(l(hash(xi, yi, zi), hash(xi + 1, yi, zi), u), l(hash(xi, yi + 1, zi), hash(xi + 1, yi + 1, zi), u), v),
    l(l(hash(xi, yi, zi + 1), hash(xi + 1, yi, zi + 1), u), l(hash(xi, yi + 1, zi + 1), hash(xi + 1, yi + 1, zi + 1), u), v), w);
}
export const fbm = (x, y, z) => vnoise(x, y, z) * 0.6 + vnoise(x * 2.1, y * 2.1, z * 2.1) * 0.3 + vnoise(x * 4.3, y * 4.3, z * 4.3) * 0.1;

// ── the material: breathes (vertex wobble) and takes a hit-flash through its emissive ──
export const fleshTime = { value: 0 };
export function makeFleshMat(emissive = '#1c0008') {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0, emissive, emissiveIntensity: 1 });
  m.userData.base = new THREE.Color(emissive);
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uT = fleshTime;
    sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed += normal * (sin(uT * 2.3 + position.x * 3.1 + position.y * 2.7) * 0.04 + sin(uT * 5.3 + position.z * 4.0 + position.x * 2.0) * 0.018);');
  };
  return m;
}
export function flash(root, k) { // k 0..1: white-hot
  root.traverse((o) => { if (!o.isMesh || !o.material) return; const m = o.material, u = m.userData, b = u && (u.base || u.flashBase); if (b && m.emissive) m.emissive.copy(b).lerp(FLASH, k); });
}
const FLASH = new THREE.Color('#ff9080');

// ── a lump of flesh ──
export function makeBlob(r, { color = '#c88a80', lump = 0.35, freq = 1.4, seed = 0, detail = 3, sx = 1, sy = 1, sz = 1, vein = '#6a1020', veinAmt = 0.55, bruise = '#5a3a70', mat } = {}) {
  let g = new THREE.IcosahedronGeometry(1, detail); g.deleteAttribute('normal'); g.deleteAttribute('uv'); g = mergeVertices(g, 1e-4);
  const p = g.attributes.position, col = new Float32Array(p.count * 3), c0 = new THREE.Color(color), cv = new THREE.Color(vein), cb = new THREE.Color(bruise), t = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = fbm(x * freq + seed, y * freq + seed * 1.7, z * freq + seed * 0.3), k = 1 + lump * (n - 0.5) * 2;
    p.setXYZ(i, x * k * r * sx, y * k * r * sy, z * k * r * sz);
    const v = fbm(x * 3.2 + seed * 2, y * 3.2, z * 3.2 - seed), ridge = 1 - Math.min(1, Math.abs(v - 0.5) * 8);
    t.copy(c0).lerp(cv, ridge * veinAmt); const b = fbm(x * 1.7 + 9 + seed, y * 1.7, z * 1.7); if (b > 0.58) t.lerp(cb, Math.min(1, (b - 0.58) * 3));
    t.multiplyScalar(0.82 + 0.3 * hash(x * 91 + seed, y * 37, z * 53)); col[i * 3] = t.r; col[i * 3 + 1] = t.g; col[i * 3 + 2] = t.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat || makeFleshMat()); m.userData.r = r; m.userData.s = [sx, sy, sz]; return m;
}

// ── eyes ──
const sphereCache = new Map();
const sph = (r, w = 12, h = 9) => { const k = `${r.toFixed(3)}/${w}`; if (!sphereCache.has(k)) sphereCache.set(k, new THREE.SphereGeometry(r, w, h)); return sphereCache.get(k); };
const WHITE = new THREE.MeshStandardMaterial({ color: '#e8dcc8', roughness: 0.3, emissive: '#2a1a14' }), BLACK = new THREE.MeshBasicMaterial({ color: '#050204' });
const irisMats = {};
export function makeEye(r = 0.3, iris = '#8a2a1a') {
  const g = new THREE.Group(), im = (irisMats[iris] ||= new THREE.MeshStandardMaterial({ color: iris, roughness: 0.4, emissive: iris, emissiveIntensity: 0.35 }));
  g.add(new THREE.Mesh(sph(r), WHITE));
  const ir = new THREE.Mesh(sph(r * 0.58), im); ir.position.z = r * 0.55; ir.scale.z = 0.45; g.add(ir);
  const pu = new THREE.Mesh(sph(r * 0.3, 8, 6), BLACK); pu.position.z = r * 0.86; pu.scale.z = 0.3; g.add(pu);
  g.userData = { ir, pu, r }; return g;
}
const _v = new THREE.Vector3();
export function eyeLook(eye, wx, wz) { // the pupil drifts toward a world point
  const { ir, pu, r } = eye.userData; _v.set(wx, 1.5, wz); eye.worldToLocal(_v);
  const l = Math.hypot(_v.x, _v.y) || 1, k = Math.min(1, l / 3) * r * 0.32; ir.position.x = (_v.x / l) * k; ir.position.y = (_v.y / l) * k; pu.position.x = (_v.x / l) * k * 1.45; pu.position.y = (_v.y / l) * k * 1.45;
}
// put a thing on the skin of a blob, facing out
export function stick(blob, thing, dx, dy, dz, sink = 0.92) {
  const d = new THREE.Vector3(dx, dy, dz).normalize(), r = blob.userData.r;
  const q = blob.userData.s || [1, 1, 1]; thing.position.set(d.x * r * q[0] * blob.scale.x * sink, d.y * r * q[1] * blob.scale.y * sink, d.z * r * q[2] * blob.scale.z * sink);
  thing.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d); blob.add(thing); return thing;
}

// ── mouths ──
const TOOTH = new THREE.MeshStandardMaterial({ color: '#d8ccb0', roughness: 0.4 }), MAW = new THREE.MeshStandardMaterial({ color: '#2a0410', roughness: 0.8, emissive: '#3a0010' });
const toothGeo = new THREE.ConeGeometry(1, 3, 5);
export function makeMouth(w = 1, h = 0.5, teeth = 9) {
  const g = new THREE.Group(), maw = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), MAW); maw.scale.set(w, h, w * 0.25); g.add(maw);
  const row = (sign) => { for (let i = 0; i < teeth; i++) { const u = (i + 0.5) / teeth - 0.5, t = new THREE.Mesh(toothGeo, TOOTH), s = w * (0.07 + Math.random() * 0.05); t.scale.set(s, s * (0.8 + Math.random() * 0.8), s); t.position.set(u * w * 1.7, sign * h * (0.78 - Math.abs(u) * 0.6), w * 0.2); t.rotation.z = sign > 0 ? Math.PI : 0; t.rotation.x = 0.2 * sign; g.add(t); } };
  row(1); row(-1); g.userData = { maw, w, h, open: 1 };
  g.userData.setOpen = (o) => { g.userData.open = o; maw.scale.y = h * (0.12 + 0.88 * o); g.children.forEach((c, i) => { if (i > 0) c.visible = o > 0.25; }); };
  return g;
}

// ── things that fly apart ──
export function makeGib(color = '#b86a64') {
  const m = makeBlob(0.16 + Math.random() * 0.2, { color, lump: 0.6, detail: 1, seed: Math.random() * 50, vein: '#600818', veinAmt: 0.7 }); return m;
}

// ── a soft round shadow ──
let shadowTex = null;
export function shadowDisc(r = 1) {
  if (!shadowTex) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,0.65)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); shadowTex = new THREE.CanvasTexture(c); }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = 0.03; m.scale.setScalar(r); m.userData.shadow = true; return m;
}
