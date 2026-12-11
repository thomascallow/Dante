// The wizard, from the design sheet: a stitched purple hat with a gold moon, messy hair over the eyes, a star-trimmed poncho, scarf, satchel, potion and a spellbook.
// He walks (legs, arms, cloak and hat all swing), points when he casts, and wears what he has gained: every item adds something you can see.
import * as THREE from 'three';

const PURPLE = new THREE.Color('#3a2760'), TRIM = new THREE.Color('#b89860'), GOLD = '#f0c060';
const M = (col, em = 0, o = {}) => new THREE.MeshStandardMaterial({ color: col, roughness: 0.78, emissive: em ? col : '#000', emissiveIntensity: em, ...o });
const GL = (col, k = 1.8, o = {}) => new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), ...o });
const ADD = { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false };
const mesh = (g, m) => new THREE.Mesh(g, m);
const Bx = (w, h, d, m) => mesh(new THREE.BoxGeometry(w, h, d), m);
const Sp = (r, m, s = 12) => mesh(new THREE.SphereGeometry(r, s, Math.max(4, (s * 0.7) | 0)), m);
const Cy = (rt, rb, h, m, s = 10, open = false) => mesh(new THREE.CylinderGeometry(rt, rb, h, s, 1, open), m);
const Cn = (r, h, m, s = 8) => mesh(new THREE.ConeGeometry(r, h, s), m);
const To = (R, t, m, s = 24, ts = 6) => mesh(new THREE.TorusGeometry(R, t, ts, s), m);
const at = (o, x, y, z, parent) => { o.position.set(x, y, z); parent.add(o); o.userData.gear = true; return o; };
const rs = (a = 1) => (Math.random() - 0.5) * 2 * a;

// the same black-outline trick as a cartoon: a slightly larger back-faced copy
const OUTLINE = new THREE.MeshBasicMaterial({ color: '#12081a', side: THREE.BackSide });
const outline = (m, k = 1.07) => { const o = new THREE.Mesh(m.geometry, OUTLINE); o.scale.setScalar(k); m.add(o); return m; };

const starGeo = (r, ri, n = 4, depth = 0.06) => { const s = new THREE.Shape(); for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * 6.2832 - 1.5708, q = i % 2 ? ri : r; i ? s.lineTo(Math.cos(a) * q, Math.sin(a) * q) : s.moveTo(Math.cos(a) * q, Math.sin(a) * q); } return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }); };
const moonGeo = (r, depth = 0.08) => { const s = new THREE.Shape(); s.absarc(0, 0, r, -2.4, 2.4, false); s.quadraticCurveTo(r * 0.78, 0, Math.cos(-2.4) * r, Math.sin(-2.4) * r); return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }); };
const heartGeo = (k = 1) => { const s = new THREE.Shape(); s.moveTo(0, 0.35); s.bezierCurveTo(0, 0.6, -0.5, 0.65, -0.5, 0.25); s.bezierCurveTo(-0.5, -0.1, -0.1, -0.2, 0, -0.5); s.bezierCurveTo(0.1, -0.2, 0.5, -0.1, 0.5, 0.25); s.bezierCurveTo(0.5, 0.65, 0, 0.6, 0, 0.35); const g = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false }); g.scale(k, k, k); return g; };

// ───────────── what each thing adds. A: anchors on the body. n: how many you hold. ─────────────
const GEAR = {
  // passives
  heart(A) { at(mesh(heartGeo(0.34), M('#e8303c', 0.5)), 0, 1.7, 0.68, A.chest); },
  sulfur(A) { at(mesh(new THREE.OctahedronGeometry(0.17), GL('#ffe040', 1.6)), -0.4, 0.2, 0.82, A.hat); },
  twin(A, n, up) { for (const s of [-1, 1]) { const f = at(Sp(0.17, GL('#ff9a40', 2)), s * 1.15, 2.7, 0.1, A.root); up.push((t) => { f.position.y = 2.7 + Math.sin(t * 3 + s) * 0.12; }); at(Cn(0.12, 0.34, GL('#ffd080', 1.6)), s * 1.15, 2.95, 0.1, A.root); } },
  pulse(A, n, up) { const r = at(To(0.62, 0.05, GL('#ff3040', 1.8)), 0, 1.12, 0, A.root); r.rotation.x = Math.PI / 2; up.push((t) => { r.scale.setScalar(1 + Math.sin(t * 8) * 0.06); }); },
  longwick(A, n, up) { at(Cy(0.07, 0.08, 0.8, M('#f0e8d0')), 0, 0.5, 0, A.tip); const f = at(Cn(0.1, 0.3, GL('#ffb040', 2)), 0, 1.02, 0, A.tip); up.push((t) => { f.scale.y = 1 + Math.sin(t * 17) * 0.2; }); },
  boots(A) { for (const b of [A.bootL, A.bootR]) for (const s of [-1, 1]) { const w = at(Cn(0.12, 0.5, M('#f4f0ff', 0.3), 4), s * 0.3, 0.3, -0.05, b); w.rotation.z = -s * 1.2; } },
  needle(A) { for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.28, c = at(Cn(0.045, 0.6, M('#c8d0e0', 0.2), 5), Math.cos(a) * 0.95, 1.95 + rs(0.1), Math.sin(a) * 0.95, A.root); c.rotation.set(Math.sin(a) * 1.3, 0, -Math.cos(a) * 1.3); } },
  seeker(A, n, up) { const r = at(To(0.65, 0.05, GL('#a070ff', 1.8), 7), 0, 3.2, -1.1, A.root); const r2 = at(To(0.4, 0.04, GL('#a070ff', 1.8), 7), 0, 3.2, -1.1, A.root); up.push((t) => { r.rotation.z = t * 1.2; r2.rotation.z = -t * 1.8; }); },
  marrow(A) { for (let i = 0; i < 4; i++) { const c = at(Cn(0.12 + i * 0.02, 0.5 + i * 0.12, M('#9ad8ff', 0.5, { transparent: true, opacity: 0.8 }), 5), -0.78 + i * 0.1, 2.15 + i * 0.1, 0.05 - i * 0.14, A.root); c.rotation.z = 0.5 + i * 0.12; } },
  cinder(A, n, up) { for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.28, c = at(Cn(0.13, 0.5, GL('#ff8a30', 1.7), 5), Math.cos(a) * 0.95, 0.28, Math.sin(a) * 0.95, A.hat); up.push((t) => { c.scale.y = 1 + Math.sin(t * 9 + i * 2) * 0.35; }); } },
  bounce(A) { for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.28, b = at(Bx(0.15, 0.1, 0.2, M('#efe6d0')), Math.cos(a) * 0.62, 2.0, Math.sin(a) * 0.62, A.root); b.rotation.y = -a; } },
  ghost() { /* the cloak turns see-through: handled in the tint */ },
  eye(A) { at(Sp(0.27, M('#f4f0e8', 0.1)), 0, 0.72, 0.78, A.hat); at(Sp(0.15, M('#c82a1a', 0.6)), 0, 0.72, 0.99, A.hat); at(Sp(0.07, M('#12081a')), 0, 0.72, 1.1, A.hat); },
  glance(A) { at(Sp(0.2, M('#f4f0e8', 0.1)), 0, 0.7, -0.76, A.hat); at(Sp(0.1, M('#c82a1a', 0.6)), 0, 0.7, -0.93, A.hat); },
  gut() { /* belly swells: handled in the pose */ },
  tooth(A) { for (let i = 0; i < 7; i++) { const a = -1.2 + (i / 6) * 2.4, c = at(Cn(0.06, 0.22, M('#f4efe0'), 5), Math.sin(a) * 0.62, 1.88, Math.cos(a) * 0.62, A.root); c.rotation.x = Math.PI - 0.3; } },
  wisps(A, n, up) { const l = at(Cy(0.1, 0.1, 0.22, GL('#ffd070', 1.5), 8), 0.62, 0.95, 0.32, A.root); at(Cn(0.12, 0.1, M('#6a5a40'), 8), 0.62, 1.13, 0.32, A.root); },
  cloak(A) { at(Cy(0.62, 1.32, 1.5, M('#9ab0ff', 0.5, { transparent: true, opacity: 0.3, side: THREE.DoubleSide, ...{} }), 5, true), 0, 1.72, 0, A.root); },
  thorn(A, n, up) { const g = new THREE.Group(); g.add(To(0.78, 0.05, GL('#ff8a30', 1.5), 28)); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.28, c = Cn(0.07, 0.3, GL('#ff8a30', 1.5), 4); c.position.set(Math.cos(a) * 0.78, 0, Math.sin(a) * 0.78); c.rotation.set(Math.sin(a) * 1.5, 0, -Math.cos(a) * 1.5); g.add(c); } g.rotation.x = Math.PI / 2; const h = at(g, 0, 1.55, 0, A.hat); up.push((t) => { h.rotation.z = t; }); },
  seed(A, n, up) { const g = new THREE.Group(); g.add(Sp(0.16, M('#120818', 0.1))); g.add(mesh(new THREE.TorusGeometry(0.22, 0.025, 6, 20), GL('#b070ff', 1.8))); at(g, 0, 0, 0, A.root); up.push((t) => { g.position.set(Math.cos(t * 2) * 0.95, 2.3 + Math.sin(t * 3) * 0.1, Math.sin(t * 2) * 0.95); g.children[1].rotation.x = t * 3; }); },
  frenzy() { /* his eyes go red: handled in the tint */ },
  storm(A, n, up) { const g = new THREE.Group(); for (let i = 0; i < 4; i++) { const b = Bx(0.07, 0.34, 0.07, GL('#c8e0ff', 2)); b.position.set(i % 2 ? 0.1 : -0.1, i * 0.28, 0); b.rotation.z = i % 2 ? 0.5 : -0.5; g.add(b); } at(g, 0, 1.55, 0, A.tip); up.push((t) => { g.visible = Math.sin(t * 22) > -0.4; g.rotation.y = t * 2; }); },
  martyr(A) { for (let i = 0; i < 3; i++) { const s = at(Bx(0.1, 0.9, 0.04, M('#b01020', 0.3)), -0.3 + i * 0.3, 1.58, 0.74 - Math.abs(i - 1) * 0.07, A.root); s.rotation.z = 0.12 - i * 0.12; } at(Bx(0.5, 0.14, 0.2, M('#f0e8e0')), 0.72, 1.7, 0.45, A.root); },
  penance(A) { at(Bx(0.1, 0.34, 0.05, M(GOLD, 0.5)), 0, 1.78, 0.72, A.root); at(Bx(0.26, 0.09, 0.05, M(GOLD, 0.5)), 0, 1.84, 0.72, A.root); },
  // devil pacts: horns, flame, a tail, a brand. Each darkens the cloak and reddens the eyes (the tint does that).
  pactblood(A) { for (const s of [-1, 1]) { const h = at(Cn(0.14, 0.62, M('#c01820', 0.3), 6), s * 0.62, 0.55, 0.1, A.hat); h.rotation.z = -s * 0.5; } },
  infchoir(A, n, up) { for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.28, c = at(Cn(0.11, 0.55, GL(i % 2 ? '#ff4a20' : '#ffa030', 1.8), 5), Math.cos(a) * 1.25, 0.2, Math.sin(a) * 1.25, A.hat); up.push((t) => { c.scale.y = 1 + Math.sin(t * 11 + i) * 0.4; }); } },
  judas(A) { const c = at(Bx(1.55, 1.7, 0.08, M('#2a0810')), 0, 1.45, -0.82, A.root); for (let i = 0; i < 5; i++) at(Cn(0.17, 0.3, M('#2a0810'), 3), -0.62 + i * 0.31, 0.5, -0.82, A.root).rotation.x = Math.PI; at(Sp(0.1, GL('#ff2030', 2)), 0, 1.78, 0.74, A.root); },
  imps(A, n, up) { const g = new THREE.Group(); for (let i = 0; i < 6; i++) { const s = Sp(0.075 - i * 0.004, M('#b81420', 0.2), 6); s.position.set(0, -i * 0.09, -i * 0.2); g.add(s); } const sp = Cn(0.13, 0.3, M('#e02030', 0.4), 3); sp.position.set(0, -0.6, -1.25); sp.rotation.x = -1.2; g.add(sp); at(g, 0, 1.05, -0.5, A.root); up.push((t) => { g.rotation.y = Math.sin(t * 3) * 0.3; }); },
  maw(A) { for (const s of [-1, 1]) { const g = new THREE.Group(); g.add(Sp(0.3, M('#4a5a1c', 0.2))); for (let i = 0; i < 4; i++) { const t = Cn(0.04, 0.14, M('#f4efe0'), 4); t.position.set(-0.1 + i * 0.07, -0.05, 0.28); t.rotation.x = Math.PI; g.add(t); } at(g, s * 0.82, 2.15, 0.05, A.root); } },
  mephisto(A) { for (const s of [-1, 1]) { const h = at(Cn(0.17, 1.1, M('#12060a', 0.2), 6), s * 0.5, 0.95, 0.0, A.hat); h.rotation.z = -s * 0.28; const t = at(Cn(0.1, 0.45, M('#12060a'), 6), s * 0.9, 1.7, 0.0, A.hat); t.rotation.z = s * 0.4; } at(Cn(0.1, 0.34, M('#2a1410'), 5), 0, 2.2, 0.55, A.root).rotation.x = Math.PI; },
  brand(A, n, up) { const r = at(To(0.2, 0.03, GL('#ff3a20', 1.8), 6), 0, 1.45, 0.69, A.root); const s = at(mesh(starGeo(0.17, 0.07, 5, 0.03), GL('#ff3a20', 1.8)), 0, 1.45, 0.69, A.root); up.push((t) => { r.rotation.z = t; s.rotation.z = -t; }); },
  // heaven
  halo(A, n, up) { const h = at(To(0.55, 0.06, GL('#ffe890', 2.2), 28), 0, 2.4, 0, A.hat); h.rotation.x = Math.PI / 2; up.push((t) => { h.position.y = 2.4 + Math.sin(t * 2) * 0.06; }); },
  grace(A, n, up) { const h = at(mesh(heartGeo(0.5), GL('#ffffff', 1.6)), 0, 1.5, 0.8, A.root); const g = at(Sp(1.3, GL('#fff4e0', 1, { ...ADD, opacity: 0.18 })), 0, 1.7, 0, A.root); up.push((t) => { g.scale.setScalar(1 + Math.sin(t * 2) * 0.05); }); },
  beatific(A, n, up) { const g = new THREE.Group(); for (let i = 0; i < 10; i++) { const r = Bx(0.07, 1.4, 0.01, GL('#fff0b0', 1.4, { ...ADD, opacity: 0.55 })); r.position.set(0, 0, 0); r.rotation.z = (i / 10) * 6.28; r.translateY(0.95); g.add(r); } at(g, 0, 2.2, -1.0, A.root); up.push((t) => { g.rotation.z = t * 0.3; }); },
  wings(A, n, up) { for (const s of [-1, 1]) { const w = new THREE.Group(); for (let i = 0; i < 4; i++) { const f = Bx(0.18, 1.2 - i * 0.2, 0.03, M('#f8f4ff', 0.3)); f.position.set(s * (0.18 + i * 0.22), 0.1 - i * 0.12, 0); f.rotation.z = -s * (0.5 + i * 0.12); w.add(f); } at(w, s * 0.35, 1.9, -0.65, A.root); up.push((t, mv) => { w.rotation.y = s * (0.35 + Math.sin(t * 4) * 0.1 * (0.4 + mv)); }); } },
  virtue(A) { const s = at(Bx(0.18, 1.5, 0.05, M(GOLD, 0.4)), 0, 1.65, 0.76, A.root); s.rotation.z = 0.7; at(mesh(starGeo(0.19, 0.08, 5, 0.05), GL(GOLD, 1.7)), 0.28, 1.95, 0.78, A.root); },
  seraph(A, n, up) { for (const [y, k] of [[2.3, 0.9], [1.9, 0.75], [1.5, 0.6]]) for (const s of [-1, 1]) { const w = at(Bx(0.9 * k, 0.12, 0.02, M('#fff0e8', 0.35)), s * 0.75 * k, y, -0.8, A.root); w.rotation.z = s * (0.25 + (2.3 - y) * 0.25); up.push((t) => { w.rotation.z = s * (0.25 + (2.3 - y) * 0.25) + Math.sin(t * 5 + y) * 0.1; }); } },
  mercy(A, n, up) { for (const h of [A.handL, A.handR]) { const g = at(Sp(0.28, GL('#fffbe8', 1.2, { ...ADD, opacity: 0.4 })), 0, -0.05, 0, h); up.push((t) => { g.scale.setScalar(1 + Math.sin(t * 4) * 0.15); }); } },
  // the sins: each one wears on him
  limbo() { /* grey, bowed: handled in the pose and tint */ },
  lust(A, n, up) { for (const s of [-1, 1]) { const r = at(Bx(0.16, 1.5, 0.02, GL('#ff70c8', 1.2, { ...ADD, opacity: 0.7 })), s * 0.55, 0.65, -0.3, A.root); up.push((t) => { r.rotation.z = s * (0.3 + Math.sin(t * 2.4 + s) * 0.25); r.rotation.x = Math.sin(t * 3 + s) * 0.3; }); } },
  gluttony(A, n, up) { const d = at(Sp(0.07, GL('#a8e040', 1.6)), 0.1, 2.0, 0.5, A.root); up.push((t) => { d.position.y = 2.0 - ((t * 0.8) % 1) * 0.5; }); },
  greed(A) { for (let i = 0; i < 9; i++) { const a = -1.4 + (i / 8) * 2.8, c = at(Cy(0.12, 0.12, 0.03, M('#f0c030', 0.5), 12), Math.sin(a) * 0.66, 1.95 - Math.abs(a) * 0.14, Math.cos(a) * 0.66, A.root); c.rotation.set(Math.PI / 2, 0, -a * 0.3); } const bag = at(Sp(0.38, M('#5a3a18')), 0, 1.0, -0.72, A.root); at(Cn(0.14, 0.2, M('#5a3a18'), 6), 0, 1.35, -0.72, A.root); at(Sp(0.07, GL('#ffd040', 1.6)), 0.1, 1.2, -0.43, A.root); },
  wrath(A, n, up) { for (const s of [-1, 1]) { const f = at(Cn(0.2, 0.9, GL('#5a8aff', 1.8), 5), s * 0.85, 2.5, 0, A.root); up.push((t) => { f.scale.y = 1 + Math.sin(t * 13 + s) * 0.3; }); } },
  heresy(A, n, up) { for (let i = 0; i < 6; i++) { const a = -1.4 + i * 0.55, c = at(Bx(0.05, 0.5 + (i % 3) * 0.15, 0.03, GL('#ff7a20', 1.7)), Math.sin(a) * 0.95, 1.35 + (i % 2) * 0.35, Math.cos(a) * 0.95 + 0.02, A.root); c.rotation.set(0, a, rs(0.5)); } const x = new THREE.Group(); x.add(Bx(0.1, 0.9, 0.04, GL('#ff7a20', 1.6))); const b = Bx(0.5, 0.1, 0.04, GL('#ff7a20', 1.6)); b.position.y = -0.1; x.add(b); x.rotation.z = Math.PI; at(x, 0, 2.4, -1.15, A.root); },
  violence(A) { for (let i = 0; i < 3; i++) { const s = at(Bx(0.07, 0.8, 0.03, M('#d01020', 0.6)), -0.4 + i * 0.36, 1.5, 0.77 - Math.abs(i - 1) * 0.04, A.root); s.rotation.z = 0.6; } for (const s of [-1, 1]) at(Cn(0.11, 0.45, M('#8a8a96', 0.1), 5), s * 0.75, 2.4, 0, A.root).rotation.z = -s * 0.5; },
  fraud(A) { const f = at(Sp(0.5, M('#f4f0e8', 0.1)), 0, 0.6, 0.62, A.hat); f.scale.set(1, 1.1, 0.35); for (const s of [-1, 1]) at(Bx(0.18, 0.04, 0.03, M('#12081a')), s * 0.2, 0.72, 0.8, A.hat); const m = at(To(0.15, 0.02, M(GOLD, 0.5), 10), 0, 0.5, 0.8, A.hat); m.rotation.x = Math.PI; },
  treachery(A, n, up) { for (let i = 0; i < 9; i++) { const c = at(Cn(0.09 + (i % 3) * 0.03, 0.34 + (i % 4) * 0.12, M('#c8ecff', 0.6, { transparent: true, opacity: 0.85 }), 5), -0.9 + (i % 5) * 0.45, 2.1 + (i % 3) * 0.15, -0.1 + (i < 5 ? 0.3 : -0.4), A.root); c.rotation.z = rs(0.6); c.rotation.x = rs(0.4); } },
};

// the colours of the sins and of grace, for the auras
export const AURA = { devil: '#ff3a2a', heaven: '#ffe8a0', limbo: '#b8bccc', lust: '#ff70c8', gluttony: '#a8e040', greed: '#ffd040', wrath: '#5a8aff', heresy: '#ff7a20', violence: '#f04848', fraud: '#d0c040', treachery: '#c8e8ff' };

export function createWizard() {
  const root = new THREE.Group(), bob = new THREE.Group(); root.add(bob);
  const mats = { cloak: M('#3a2760', 0.12), trim: M('#b89860', 0.1), hat: M('#3a2760', 0.12), tunic: M('#48403c', 0.1), pants: M('#241c1c', 0.1), boot: M('#3a2418', 0.1), hair: M('#24140c', 0.15), skin: M('#caa27c', 0.05), leather: M('#6a4220', 0.12), scarf: M('#2e1e4c', 0.12) };
  const A = { root: bob }; const cloakG = new THREE.Group(); bob.add(cloakG); A.cloak = cloakG;

  // legs and boots
  const legs = [-1, 1].map((s) => { const p = new THREE.Group(); p.position.set(s * 0.28, 0.98, 0); bob.add(p); const l = Cy(0.19, 0.21, 0.7, mats.pants, 8); l.position.y = -0.3; p.add(l); const b = new THREE.Group(); b.position.y = -0.75; p.add(b); const boot = outline(Bx(0.44, 0.34, 0.6, mats.boot), 1.1); boot.position.set(0, -0.0, 0.06); b.add(boot); const cuff = Bx(0.5, 0.09, 0.5, M('#d9a040', 0.1)); cuff.position.y = 0.2; b.add(cuff); (s < 0 ? (A.bootL = b) : (A.bootR = b)); return p; });
  // torso, belt, strap, satchel, potion
  const tunic = outline(Cy(0.55, 0.68, 0.95, mats.tunic, 10), 1.06); tunic.position.y = 1.5; bob.add(tunic); A.tunic = tunic;
  const belt = Cy(0.6, 0.6, 0.12, M('#3a2418'), 12); belt.position.y = 1.18; bob.add(belt); const buckle = Bx(0.18, 0.15, 0.04, M('#d9a040', 0.3)); buckle.position.set(0, 1.18, 0.6); bob.add(buckle);
  const strap = Bx(0.11, 1.1, 0.05, mats.leather); strap.position.set(0.06, 1.55, 0.58); strap.rotation.z = 0.7; bob.add(strap);
  const sat = Bx(0.34, 0.3, 0.22, mats.leather); sat.position.set(0.7, 1.0, 0.1); bob.add(sat); const sb = Bx(0.1, 0.1, 0.03, M('#d9a040', 0.3)); sb.position.set(0.7, 1.05, 0.22); bob.add(sb);
  const pot = new THREE.Group(); pot.position.set(-0.68, 1.0, 0.25); bob.add(pot); pot.add(Sp(0.15, M('#9a4adf', 0.7, { transparent: true, opacity: 0.9 }))); const cork = Cy(0.04, 0.05, 0.12, M('#a07a50'), 6); cork.position.y = 0.2; pot.add(cork);
  // the poncho and its trim and stars
  const cloak = outline(Cy(0.5, 1.12, 1.15, mats.cloak, 5), 1.05); cloak.position.y = 1.62; cloak.rotation.y = Math.PI / 5; cloakG.add(cloak);
  const trim = Cy(1.16, 1.2, 0.1, mats.trim, 5); trim.position.y = 1.07; trim.rotation.y = Math.PI / 5; cloakG.add(trim);
  const starM = M('#f0d090', 0.4); for (const [x, y, z, k, ry] of [[0.0, 1.45, 0.88, 1, 0], [0.0, 1.45, -0.9, 1.2, Math.PI]]) { const s = mesh(starGeo(0.2 * k, 0.07 * k, 4, 0.04), starM); s.position.set(x, y, z); s.rotation.y = ry; cloakG.add(s); } for (const s of [-1, 1]) { const st = mesh(starGeo(0.12, 0.045, 4, 0.04), starM); st.position.set(s * 0.8, 1.38, 0.35); st.rotation.y = s * 1.2; cloakG.add(st); }
  // scarf
  const scarf = outline(To(0.5, 0.2, mats.scarf, 14, 8), 1.1); scarf.rotation.x = Math.PI / 2; scarf.position.y = 2.03; bob.add(scarf); const tail = Bx(0.3, 0.62, 0.1, mats.scarf); tail.position.set(0.3, 1.8, 0.5); tail.rotation.z = -0.15; bob.add(tail);
  // arms: right points, left holds the book
  const arm = (s) => { const p = new THREE.Group(); p.position.set(s * 0.78, 1.98, 0.05); bob.add(p); const sl = outline(Cy(0.19, 0.25, 0.7, mats.cloak, 6), 1.1); sl.position.y = -0.28; p.add(sl); const hand = new THREE.Group(); hand.position.y = -0.7; p.add(hand); hand.add(Sp(0.16, mats.skin, 8)); return { p, hand }; };
  const aR = arm(1), aL = arm(-1); A.handR = aR.hand; A.handL = aL.hand;
  const finger = Cy(0.04, 0.05, 0.22, mats.skin, 5); finger.position.set(0, -0.06, 0.16); finger.rotation.x = Math.PI / 2; aR.hand.add(finger);
  // the book
  const book = new THREE.Group(); book.position.set(0.0, -0.1, 0.34); book.rotation.set(-0.5, 0, 0); aL.hand.add(book);
  const cover = Bx(0.52, 0.12, 0.7, M('#6a3a1e')); book.add(cover); const pages = Bx(0.46, 0.1, 0.64, M('#f0e4c8', 0)); pages.position.y = 0.01; pages.scale.set(1, 1.08, 1); book.add(pages); const bs = mesh(starGeo(0.14, 0.05, 4, 0.02), M('#f0c060', 0.6)); bs.rotation.x = -Math.PI / 2; bs.position.set(0, 0.075, 0); book.add(bs);
  const bookGlow = Sp(0.5, GL('#8ac8ff', 1, { ...ADD, opacity: 0 })); bookGlow.position.set(0, 0.1, 0); book.add(bookGlow);
  // head, hair, face
  const headG = new THREE.Group(); headG.position.y = 2.5; bob.add(headG); A.head = headG;
  const head = outline(Sp(0.52, mats.skin, 16), 1.06); headG.add(head);
  const hair = outline(Sp(0.58, mats.hair, 12), 1.05); hair.scale.set(1, 0.96, 1); hair.position.set(0, 0.07, -0.1); headG.add(hair);
  for (const [x, y, z, r] of [[-0.3, 0.22, 0.38, 0.22], [0.0, 0.28, 0.45, 0.24], [0.3, 0.22, 0.38, 0.22], [-0.52, -0.05, 0.1, 0.2], [0.52, -0.05, 0.1, 0.2], [-0.4, -0.25, -0.25, 0.22], [0.4, -0.25, -0.25, 0.22], [0, -0.3, -0.4, 0.26]]) { const c = Sp(r, mats.hair, 8); c.position.set(x, y, z); headG.add(c); }
  const eyes = [-1, 1].map((s) => { const e = Sp(0.075, M('#12081a'), 6); e.position.set(s * 0.17, -0.06, 0.47); headG.add(e); return e; });
  const nose = Sp(0.035, M('#d9a888'), 6); nose.position.set(0, -0.15, 0.51); headG.add(nose);
  // the hat: wide brim, a cone with a bent tip, a band, a stitch, and the gold moon
  const hatG = new THREE.Group(); hatG.position.set(0, 0.34, -0.1); headG.add(hatG); A.hat = hatG;
  const brim = outline(Cy(1.12, 1.12, 0.09, mats.hat, 28), 1.03); brim.rotation.set(0.1, 0, 0.06); hatG.add(brim);
  const cone = outline(Cn(0.82, 1.35, mats.hat, 18), 1.05); cone.position.set(0, 0.7, -0.05); hatG.add(cone);
  const tipG = new THREE.Group(); tipG.position.set(0, 1.25, -0.08); hatG.add(tipG); const tip = outline(Cn(0.34, 0.95, mats.hat, 12), 1.07); tip.position.set(0.0, 0.3, 0); tip.rotation.z = -0.6; tipG.add(tip); const tipEnd = new THREE.Group(); tipEnd.position.set(0.28, 0.72, 0); tipG.add(tipEnd); A.tip = tipEnd;
  const band = To(0.78, 0.06, mats.trim, 24); band.rotation.x = Math.PI / 2; band.position.set(0, 0.16, 0); hatG.add(band);
  const stitch = Bx(0.5, 0.025, 0.02, M('#2a1c3a')); stitch.position.set(-0.1, 0.8, 0.5); stitch.rotation.z = 0.5; hatG.add(stitch);
  const moon = mesh(moonGeo(0.2, 0.06), M(GOLD, 0.7)); moon.position.set(0.18, 0.5, 0.7); moon.rotation.y = 0.35; moon.rotation.z = 0.3; hatG.add(moon);
  A.chest = bob;

  // orb: where tears leave from, and a light that takes the colour of the spell just cast
  const orb = Sp(0.1, GL('#ffb060', 2.4), 8); aR.hand.add(orb); orb.position.set(0, -0.02, 0.3); const light = new THREE.PointLight('#ffa050', 70, 22, 2); light.position.set(1.2, 2.8, 1.2); bob.add(light);
  const shadow = mesh(new THREE.CircleGeometry(1.5, 24), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.4, depthWrite: false })); shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.03; root.add(shadow);
  root.scale.setScalar(0.88);

  const W = { group: root, orb, light, mats, phase: 0, castT: 0, lookKey: '', ups: [], pose: { belly: 1, bow: 0, ghost: false, red: false, tint: null }, emitAcc: 0, auras: [] };
  W.cast = () => { W.castT = 0.28; };

  // ── what he wears ──
  function clearGear() { for (const k in A) { const a = A[k]; if (!a || !a.children) continue; for (let i = a.children.length - 1; i >= 0; i--) if (a.children[i].userData.gear) a.remove(a.children[i]); } for (const b of [A.bootL, A.bootR, A.handL, A.handR]) for (let i = b.children.length - 1; i >= 0; i--) if (b.children[i].userData.gear) b.remove(b.children[i]); }
  W.setLook = ({ owned = [], sins = [], active = null, realm = 'inferno', skin = null }) => {
    const key = owned.join() + '|' + sins.join() + '|' + (active ? active.id : '') + '|' + realm + '|' + (skin ? skin.cloak : ''); if (key === W.lookKey) return; W.lookKey = key;
    clearGear(); W.ups = []; const counts = {}; for (const id of owned) counts[id] = (counts[id] || 0) + 1;
    for (const id in counts) if (GEAR[id]) GEAR[id](A, counts[id], W.ups);
    for (const s of sins) if (GEAR[s]) GEAR[s](A, 1, W.ups);
    const dev = owned.filter((id) => ['pactblood', 'infchoir', 'judas', 'imps', 'maw', 'mephisto', 'brand'].includes(id)).length + sins.filter((s) => ['wrath', 'violence', 'heresy', 'lust'].includes(s)).length * 0.5;
    const hv = owned.filter((id) => ['halo', 'grace', 'beatific', 'wings', 'virtue', 'seraph', 'mercy'].includes(id)).length + (realm === 'paradiso' ? 1 : 0);
    // the cloak and trim take on what he is becoming
    const cloakC = skin ? new THREE.Color(skin.cloak) : PURPLE.clone(), trimC = skin ? new THREE.Color(skin.trim) : TRIM.clone(), hatC = cloakC.clone();
    if (hv) { cloakC.lerp(new THREE.Color('#8a78c4'), Math.min(0.7, hv * 0.25)); hatC.copy(cloakC); trimC.lerp(new THREE.Color('#fff4d0'), Math.min(1, hv * 0.4)); }
    if (dev) { cloakC.lerp(new THREE.Color('#3a0a18'), Math.min(0.85, dev * 0.28)); hatC.lerp(new THREE.Color('#2a0612'), Math.min(0.85, dev * 0.28)); trimC.lerp(new THREE.Color('#d02030'), Math.min(0.8, dev * 0.3)); }
    const tints = { limbo: '#3e3e4c', gluttony: '#34441c', violence: '#4a0810', treachery: '#2c5078', lust: '#601e4c', greed: '#4a3a0c' };
    for (const s of sins) if (tints[s]) { const t = new THREE.Color(tints[s]); cloakC.lerp(t, 0.55); hatC.lerp(t, 0.5); }
    mats.cloak.color.copy(cloakC); mats.hat.color.copy(hatC); mats.trim.color.copy(trimC); mats.cloak.emissive.copy(cloakC); mats.hat.emissive.copy(hatC); mats.trim.emissive.copy(trimC); mats.trim.emissiveIntensity = hv ? 0.6 : 0.1; mats.cloak.emissiveIntensity = mats.hat.emissiveIntensity = 0.12;
    const ghost = !!counts.ghost; mats.cloak.transparent = ghost; mats.cloak.opacity = ghost ? 0.62 : 1; mats.hat.transparent = ghost; mats.hat.opacity = ghost ? 0.75 : 1;
    const red = dev >= 1 || !!counts.frenzy || sins.includes('wrath'); for (const e of eyes) { e.material.color.set(red ? '#ff2a2a' : '#12081a'); e.material.emissive.set(red ? '#ff2a2a' : '#000'); e.material.emissiveIntensity = red ? 1.4 : 0; }
    W.pose.belly = counts.gut ? 1.28 : sins.includes('gluttony') ? 1.3 : 1; W.pose.bow = sins.includes('limbo') ? 0.16 : 0; W.pose.slow = sins.includes('limbo') ? 0.7 : 1;
    W.auras = []; if (dev) W.auras.push([AURA.devil, Math.min(10, 3 + dev * 3)]); if (hv) W.auras.push([AURA.heaven, Math.min(10, 3 + hv * 2.5)]); for (const s of sins) W.auras.push([AURA[s], 4]);
    // the book takes the colour of his spell
    W.bookCol = active ? new THREE.Color(active.col) : new THREE.Color('#8ac8ff'); cover.material.color.set(active ? new THREE.Color(active.col).multiplyScalar(0.45) : '#6a3a1e'); bs.material.color.set(active ? active.col : '#f0c060'); bs.material.emissive.set(active ? active.col : '#f0c060');
  };

  // ── every frame ──
  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  W.update = (dt, c) => {
    const sp = c.speed, mv = clamp01(sp / 6.5) * (W.pose.slow || 1); W.phase += dt * sp * 1.25; const s = Math.sin(W.phase), t = c.t;
    legs[0].rotation.x = s * 0.9 * mv; legs[1].rotation.x = -s * 0.9 * mv; A.bootL.position.y = -0.75 + Math.max(0, -s) * 0.1 * mv; A.bootR.position.y = -0.75 + Math.max(0, s) * 0.1 * mv;
    bob.position.y = Math.abs(Math.sin(W.phase)) * 0.15 * mv + Math.sin(t * 2.2) * 0.02 * (1 - mv); bob.rotation.x = 0.1 * mv + W.pose.bow; bob.rotation.y = s * 0.09 * mv; bob.rotation.z = s * 0.035 * mv;
    cloakG.rotation.z = Math.sin(W.phase * 0.5 + 1) * 0.06 * mv + Math.sin(t * 1.6) * 0.012; cloakG.rotation.x = -0.07 * mv; cloakG.position.y = -Math.abs(Math.sin(W.phase)) * 0.04 * mv;
    tunic.scale.set(W.pose.belly, 1, W.pose.belly); tail.rotation.z = -0.15 - 0.25 * mv + Math.sin(t * 3 + W.phase) * 0.12 * mv; tail.rotation.x = 0.1 * mv;
    hatG.rotation.z = -s * 0.05 * mv + Math.sin(t * 1.7) * 0.025; hatG.rotation.x = -0.3 - 0.04 * mv + Math.cos(W.phase * 2) * 0.02 * mv; tipG.rotation.z = Math.sin(t * 2.3 + 1) * 0.12 - 0.05 * mv * Math.sin(W.phase * 2); tipG.rotation.x = Math.cos(t * 1.9) * 0.1;
    W.castT = Math.max(0, W.castT - dt); const k = W.castT / 0.28;
    aR.p.rotation.x = -s * 0.55 * mv * (1 - k) - 1.35 * k; aR.p.rotation.z = -0.12 * (1 - k); aL.p.rotation.x = s * 0.3 * mv - 0.9; aL.p.rotation.z = 0.1; head.parent.rotation.x = 0.06 * mv - 0.04 * k;
    for (const u of W.ups) u(t, mv);
    // the book glows when the spell is charged
    const ready = c.ready ? 0.5 + Math.sin(t * 6) * 0.2 : c.charge * 0.18; bookGlow.material.opacity = ready * 0.55; bookGlow.material.color.copy(W.bookCol || new THREE.Color('#8ac8ff')).multiplyScalar(1.6); pages.material.emissive.copy(W.bookCol || new THREE.Color('#fff')); pages.material.emissiveIntensity = ready * 0.9;
    // sparkles: when he casts, when the book is ready, and what he has become
    const emit = c.emit, p = root.position;
    if (emit) {
      if (k > 0.2 && Math.random() < dt * 60) emit.star(p.x + (Math.sin(c.face) * 1.1), 2.0 + rs(0.3), p.z + (Math.cos(c.face) * 1.1));
      if (c.ready && Math.random() < dt * 14) emit.sparkle(p.x + rs(0.7), 1.5 + rs(0.8), p.z + rs(0.7), c.activeCol);
      for (const [col, rate] of W.auras) if (Math.random() < dt * rate * 0.28) emit.mote(p.x + rs(0.9), 0.6 + Math.random() * 2.8, p.z + rs(0.9), col, col === AURA.devil || col === AURA.wrath || col === AURA.heresy || col === AURA.violence ? 2.4 : 0.8);
    }
  };
  W.setLook({});
  return W;
}
