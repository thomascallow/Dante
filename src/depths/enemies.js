// The things that live in the rooms. Each is a body, a few eyes, and one idea about how to hurt you.
// An enemy's ai(e, dt, C) moves it and makes it attack; the game handles walls, rocks, damage, freezing, burning and death.
import * as THREE from 'three';
import { makeBlob, makeEye, makeMouth, stick, eyeLook, shadowDisc } from './flesh.js';

const rnd = (a, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
const rs = (a = 1) => (Math.random() - 0.5) * 2 * a;
const aim = (e, C) => { const dx = C.P.x - e.x, dz = C.P.z - e.z, d = Math.hypot(dx, dz) || 1; return { dx, dz, d, ux: dx / d, uz: dz / d }; };
const TEAR = [1, 0.3, 0.42];

export function newEnemy(type, x, z, o) {
  return Object.assign({ type, x, z, kx: 0, kz: 0, hp: o.hp, max: o.hp, r: o.r, speed: o.speed || 0, dmg: o.dmg ?? 2, fly: false, t: rnd(10), flash: 0, frozen: 0, burn: 0, bdps: 0, dead: false, cd: rnd(0.5, 2), state: '', st: 0, face: 0, eyes: [], frz: 1, pts: 1, boss: false, invuln: false, mesh: null, body: null, bumped: false, mouth: null }, o);
}
function mount(e, g, body, eyes = [], shadow = e.r) { e.mesh = g; e.body = body; e.eyes = eyes; const s = shadowDisc(shadow * 1.5); s.position.y = 0.03 - (e.fly ? e.lift : 0); g.add(s); e.shadow = s; return e; }

// ── builders ──
const BUILD = {
  maggot(e) {
    const g = new THREE.Group(), b = makeBlob(0.6, { color: '#d9d0b6', sy: 0.72, sz: 1.5, lump: 0.22, seed: rnd(40), veinAmt: 0.3 }); b.position.y = 0.45; g.add(b);
    const ey = [-1, 1].map((s) => stick(b, makeEye(0.13, '#4a1a10'), s * 0.35, 0.45, 0.8, 0.95)); return mount(e, g, b, ey);
  },
  fly(e) {
    e.lift = 1.5; const g = new THREE.Group(), b = makeBlob(0.34, { color: '#3a2c34', lump: 0.2, detail: 2, seed: rnd(40), vein: '#80182c', veinAmt: 0.6 }); b.position.y = e.lift; g.add(b);
    const wm = new THREE.MeshBasicMaterial({ color: '#c8d0e8', transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false }), wg = new THREE.PlaneGeometry(0.7, 0.34);
    e.wings = [-1, 1].map((s) => { const w = new THREE.Mesh(wg, wm); w.position.set(s * 0.42, e.lift + 0.22, 0); w.rotation.x = -Math.PI / 2; g.add(w); return w; });
    const ey = [-1, 1].map((s) => stick(b, makeEye(0.12, '#ff3030'), s * 0.5, 0.2, 0.85, 0.95)); return mount(e, g, b, ey, 0.5);
  },
  gaper(e) {
    const g = new THREE.Group(), b = makeBlob(0.82, { color: '#d4a690', lump: 0.3, seed: rnd(40), sy: 1.1 }); b.position.y = 0.95; g.add(b);
    const hole = new THREE.MeshBasicMaterial({ color: '#060204' }), ey = [];
    for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), hole); h.scale.set(1, 1.3, 0.4); stick(b, h, s * 0.42, 0.28, 0.8, 0.97); const p = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 5), new THREE.MeshBasicMaterial({ color: '#ff5030' })); p.position.set(0, 0, 0.1); h.add(p); }
    const m = makeMouth(0.42, 0.34, 6); stick(b, m, 0, -0.35, 0.85, 0.95); m.userData.setOpen(1); e.mouth = m;
    return mount(e, g, b, ey, 0.9);
  },
  pooter(e) {
    e.lift = 1.6; const g = new THREE.Group(), b = makeBlob(0.7, { color: '#9cae70', lump: 0.32, seed: rnd(40), vein: '#4a2a50', veinAmt: 0.5 }); b.position.y = e.lift; g.add(b);
    const eye = stick(b, makeEye(0.34, '#a02020'), 0, 0.15, 0.9, 0.95); const tail = makeBlob(0.3, { color: '#8a9a60', detail: 2, seed: 5 }); tail.position.set(0, e.lift - 0.2, -0.75); g.add(tail);
    return mount(e, g, b, [eye], 0.8);
  },
  host(e) {
    const g = new THREE.Group(), inner = makeBlob(0.8, { color: '#c0405a', lump: 0.3, seed: rnd(40), vein: '#400410', veinAmt: 0.7 }); inner.position.y = 0.8; g.add(inner);
    const m = makeMouth(0.5, 0.4, 7); stick(inner, m, 0, 0.1, 1, 0.95); e.mouth = m;
    const eyes = [-1, 1].map((s) => stick(inner, makeEye(0.17, '#ffd060'), s * 0.55, 0.55, 0.7, 0.95));
    const shell = makeBlob(0.95, { color: '#d8d0c0', lump: 0.18, seed: rnd(40), vein: '#706a60', veinAmt: 0.5, bruise: '#9a9080' }); shell.position.y = 0.75; shell.scale.y = 0.85; g.add(shell); e.shell = shell;
    e.state = 'closed'; e.st = rnd(1.5); e.invuln = true; return mount(e, g, inner, eyes, 1);
  },
  charger(e) {
    const g = new THREE.Group(), b = makeBlob(0.7, { color: '#c8a890', lump: 0.25, seed: rnd(40), sz: 1.6, sy: 0.9 }); b.position.y = 0.75; g.add(b);
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.8, 6), new THREE.MeshStandardMaterial({ color: '#d8ccb0' })); horn.rotation.x = Math.PI / 2; horn.position.set(0, 0.95, 1.1); g.add(horn);
    const eye = stick(b, makeEye(0.26, '#c02020'), 0, 0.4, 1, 0.95); return mount(e, g, b, [eye], 0.9);
  },
  fatty(e) {
    const g = new THREE.Group(), b = makeBlob(1.3, { color: '#e2c2aa', lump: 0.2, seed: rnd(40), sy: 0.95, veinAmt: 0.4 }); b.position.y = 1.2; g.add(b);
    const ey = [-1, 1].map((s) => stick(b, makeEye(0.17, '#3a1010'), s * 0.3, 0.52, 0.8, 0.96)); const m = makeMouth(0.5, 0.2, 8); stick(b, m, 0, 0.05, 1, 0.97); e.mouth = m; m.userData.setOpen(0.4);
    return mount(e, g, b, ey, 1.4);
  },
  tumour(e) {
    const g = new THREE.Group(), b = makeBlob(0.8, { color: '#b8506a', lump: 0.4, seed: rnd(40), vein: '#300010', veinAmt: 0.8 }); b.position.y = 0.9; g.add(b);
    const ey = [stick(b, makeEye(0.28, '#ffe080'), 0, 0.2, 1, 0.95)]; return mount(e, g, b, ey, 0.9);
  },
};

// ── what each one is ──
export const TYPES = {
  maggot: { hp: 10, r: 0.6, speed: 2.4, dmg: 2, pts: 1 },
  fly: { hp: 5, r: 0.42, speed: 4.4, dmg: 1, pts: 1, fly: true },
  gaper: { hp: 20, r: 0.85, speed: 3.6, dmg: 2, pts: 2 },
  pooter: { hp: 9, r: 0.75, speed: 2.2, dmg: 2, pts: 2, fly: true },
  host: { hp: 24, r: 0.95, speed: 0, dmg: 2, pts: 3 },
  charger: { hp: 18, r: 0.85, speed: 3.0, dmg: 2, pts: 3 },
  fatty: { hp: 46, r: 1.3, speed: 1.7, dmg: 2, pts: 5, frz: 0.7 },
  tumour: { hp: 32, r: 0.9, speed: 0, dmg: 0, pts: 4, frz: 0.3 },
};

export function createEnemy(type, x, z, hpMul = 1) {
  const T = TYPES[type], e = newEnemy(type, x, z, { ...T, hp: T.hp * hpMul, ai: AI[type], onDeath: DEATH[type] }); BUILD[type](e); return e;
}

// an elite: a basic monster's behaviour grown large and mean, with a glow so you know. Its model, if supplied, is public/models/elites/elite_<id>.glb
export function createElite(def, x, z, hpMul = 1) {
  const e = createEnemy(def.base, x, z, hpMul * def.hp), k = def.r / e.r;
  e.r = def.r; e.vis = k; e.fitBase = def.r; e.name = def.name; e.sub = def.sub; e.elite = def; e.pts = 15; e.frz = 0.4; e.dmg = Math.max(e.dmg, 2);
  const l = new THREE.PointLight(def.glow, 60, 9, 2); l.position.y = 1.8; e.mesh.add(l); return e;
}

// ── behaviour ──
const wob = (e, k = 6) => 1 + Math.sin(e.t * k) * 0.06;
const AI = {
  maggot(e, dt, C) { const a = aim(e, C), side = Math.sin(e.t * 3) * 0.9; e.x += (a.ux - a.uz * side) * e.speed * dt; e.z += (a.uz + a.ux * side) * e.speed * dt; e.face = Math.atan2(a.ux - a.uz * side, a.uz + a.ux * side); e.body.scale.set(1, 1, 1 + Math.sin(e.t * 9) * 0.12); },
  fly(e, dt, C) {
    const a = aim(e, C); e.st -= dt; if (e.st <= 0) { e.st = rnd(0.4, 1.0); e.ang = Math.atan2(a.uz, a.ux) + rs(1.2); }
    e.x += Math.cos(e.ang) * e.speed * dt; e.z += Math.sin(e.ang) * e.speed * dt; e.face = e.ang * -1 + Math.PI / 2;
    const f = Math.sin(e.t * 40) * 0.5; for (const w of e.wings) w.rotation.z = f * (w.position.x > 0 ? 1 : -1);
    e.mesh.position.y = Math.sin(e.t * 4) * 0.15;
  },
  gaper(e, dt, C) { const a = aim(e, C); e.x += a.ux * e.speed * dt; e.z += a.uz * e.speed * dt; e.face = Math.atan2(a.ux, a.uz); e.body.rotation.z = Math.sin(e.t * 7) * 0.08; if (e.hp < e.max * 0.5 && Math.random() < dt * 5) C.fx.spark(e.x, 1.4, e.z, rs(1), rnd(1, 3), rs(1), [0.7, 0.05, 0.08], 0.5, -10); },
  pooter(e, dt, C) {
    const a = aim(e, C), want = a.d > 11 ? 1 : a.d < 7 ? -1 : 0, sd = Math.sin(e.t * 0.8 + e.id) * 0.5;
    e.x += (a.ux * want - a.uz * sd) * e.speed * dt; e.z += (a.uz * want + a.ux * sd) * e.speed * dt; e.face = Math.atan2(a.ux, a.uz); e.mesh.position.y = Math.sin(e.t * 2.4) * 0.25;
    e.cd -= dt; e.body.scale.setScalar(e.cd < 0.35 ? 1 + (0.35 - e.cd) * 0.9 : 1); if (e.cd <= 0) { e.cd = 2.2 + rnd(0.6); C.shot(e.x + a.ux, e.z + a.uz, a.ux * 8.5, a.uz * 8.5, { col: TEAR }); }
  },
  host(e, dt, C) {
    const a = aim(e, C); e.st -= dt; e.face = Math.atan2(a.ux, a.uz); e.body.rotation.y = 0;
    if (e.state === 'closed' && e.st <= 0) { e.state = 'open'; e.st = 1.5; e.invuln = false; e.shell.visible = false; e.mouth.userData.setOpen(1); e.shot = false; }
    else if (e.state === 'open') { if (!e.shot && e.st < 1.1) { e.shot = true; for (const o of [-0.28, 0, 0.28]) { const c = Math.cos(o), s = Math.sin(o); C.shot(e.x + a.ux, e.z + a.uz, (a.ux * c - a.uz * s) * 9, (a.uz * c + a.ux * s) * 9, { col: TEAR }); } }
      if (e.st <= 0) { e.state = 'closed'; e.st = rnd(1.4, 2.2); e.invuln = true; e.shell.visible = true; } }
  },
  charger(e, dt, C) {
    const a = aim(e, C); e.st -= dt;
    if (e.state === 'charge') { e.x += e.cx * 15 * dt; e.z += e.cz * 15 * dt; if (e.bumped || e.st <= 0) { e.state = 'stun'; e.st = 1.0; if (e.bumped) C.shake(0.25); } return; }
    if (e.state === 'stun') { if (e.st <= 0) { e.state = ''; e.cd = 1.2; } return; }
    if (e.state === 'tell') { C.fx.glow(e.x, 1.2, e.z, [1, 0.2, 0.2], 1.8, 0.06); e.body.position.x = rs(0.05); if (e.st <= 0) { e.state = 'charge'; e.st = 1.2; e.body.position.x = 0; } return; }
    e.x += a.ux * e.speed * dt; e.z += a.uz * e.speed * dt; e.face = Math.atan2(a.ux, a.uz); e.cd -= dt;
    if (e.cd <= 0 && (Math.abs(a.dx) < 1.1 || Math.abs(a.dz) < 1.1) && a.d > 3) { const horiz = Math.abs(a.dz) < Math.abs(a.dx); e.cx = horiz ? Math.sign(a.dx) : 0; e.cz = horiz ? 0 : Math.sign(a.dz); e.face = Math.atan2(e.cx, e.cz); e.state = 'tell'; e.st = 0.45; }
  },
  fatty(e, dt, C) { const a = aim(e, C); e.x += a.ux * e.speed * dt; e.z += a.uz * e.speed * dt; e.face = Math.atan2(a.ux, a.uz); e.body.scale.set(1 + Math.sin(e.t * 3) * 0.04, 1 - Math.sin(e.t * 3) * 0.04, 1); },
  tumour(e, dt, C) {
    const a = aim(e, C); e.cd -= dt; e.body.scale.setScalar(e.cd < 0.4 ? 1 + (0.4 - e.cd) * 0.8 : wob(e, 3));
    if (e.cd <= 0) { e.cd = rnd(2.6, 4); C.shot(e.x, e.z, a.ux * 7.5, a.uz * 7.5, { col: TEAR }); }
  },
};
const DEATH = {
  fatty(e, C) { for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.2832 + 0.3; C.shot(e.x, e.z, Math.cos(a) * 7.5, Math.sin(a) * 7.5, { col: TEAR }); } },
  gaper(e, C) { if (Math.random() < 0.25) C.spawn('fly', e.x, e.z); },
};

// the little things keep an eye on you
export function watch(e, C) { for (const eye of e.eyes) eyeLook(eye, C.P.x, C.P.z); }
