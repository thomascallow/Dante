// The four things at the bottom of each floor. Each has two phases and a few attacks to learn.
//   Gorgemother      The Cellar  a bloated mother: spews, charges, and her young fall out when she hits a wall
//   The Hanged Choir The Caves   three heads, one hymn: spirals, fans and rings with a gap in them, and flies to feed on you
//   Maggot Sovereign The Depths  a crowned worm of fourteen parts that shoots from its sides and sheds maggots
//   The Weeping Mass The Womb    shielded by its own tumours; it weeps, and what it weeps falls on you
import * as THREE from 'three';
import { makeBlob, makeEye, makeMouth, stick, eyeLook, shadowDisc } from './flesh.js';
import { newEnemy } from './enemies.js';

const rnd = (a, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
const rs = (a = 1) => (Math.random() - 0.5) * 2 * a;
const aim = (e, C) => { const dx = C.P.x - e.x, dz = C.P.z - e.z, d = Math.hypot(dx, dz) || 1; return { dx, dz, d, ux: dx / d, uz: dz / d }; };
const BILE = [0.75, 0.95, 0.25], TEAR = [1, 0.3, 0.42], WEEP = [0.5, 0.75, 1];
function rage(e, C) {
  e.rage = true; if (e.actor) e.actor.playOnce('rage', 0.1);
  e.mesh.traverse((o) => { if (o.isMesh && o.material.userData.base) o.material.userData.base.set('#5a0610'); });
  C.shake(1.2); C.sfx.roar(); C.callout('It is angry');
}
function ring(e, C, n, speed, off = 0, col = TEAR, gapAt = null, gap = 0.4) {
  for (let i = 0; i < n; i++) { const a = off + (i / n) * 6.2832; if (gapAt !== null) { let d = Math.atan2(Math.sin(a - gapAt), Math.cos(a - gapAt)); if (Math.abs(d) < gap) continue; } C.shot(e.x, e.z, Math.cos(a) * speed, Math.sin(a) * speed, { col }); }
}
function fan(e, C, n, spread, speed, col = TEAR, from = null) {
  const a = aim(e, C), base = Math.atan2(a.uz, a.ux); for (let i = 0; i < n; i++) { const o = base + (i - (n - 1) / 2) * spread; C.shot((from ? from.x : e.x) + Math.cos(o), (from ? from.z : e.z) + Math.sin(o), Math.cos(o) * speed, Math.sin(o) * speed, { col }); }
}

// a hit-test across whatever a boss is made of: [{x,z,r,mul}], mul<0 swallows the tear without harm
export function hitTest(e, x, z, rr) {
  const ps = e.parts ? e.parts(e) : [{ x: e.x, z: e.z, r: e.r, mul: 1 }];
  for (const p of ps) { const d = p.r + rr; if ((p.x - x) ** 2 + (p.z - z) ** 2 < d * d) return p.mul; } return 0;
}

// ═════════════ Gorgemother ═════════════
function gorge(C) {
  const e = newEnemy('gorge', 0, -3, { hp: 300, r: 2.7, speed: 1.5, dmg: 2, boss: true, name: 'Gorgemother', sub: 'she is always hungry', frz: 0.25, ai: gorgeAI, gib: '#d8b8a0', pts: 10 });
  const g = new THREE.Group(), b = makeBlob(3.1, { color: '#dcbca4', lump: 0.32, seed: 3, sy: 0.88, veinAmt: 0.55, bruise: '#7a5a60' }); b.position.y = 2.5; g.add(b);
  const m = makeMouth(1.7, 1.25, 12); stick(b, m, 0, -0.25, 1, 0.9); e.mouth = m;
  const spots = [[-0.7, 0.55, 0.7, 0.55], [0.6, 0.62, 0.75, 0.42], [0, 0.9, 0.45, 0.62], [-1, 0.2, 0.6, 0.3], [1, 0.25, 0.55, 0.36], [-0.35, 0.8, 0.6, 0.28], [0.3, 0.3, 1, 0.22]];
  e.eyes = spots.map(([x, y, z, r], i) => stick(b, makeEye(r, i % 2 ? '#a02a1a' : '#6a8a20'), x, y, z, 0.92));
  for (const [x, y, z] of [[-1, 0.5, -0.5], [0.9, 0.6, -0.6], [0, 0.9, -0.5], [1, -0.1, -0.7]]) { const t = makeBlob(0.7 + rnd(0.4), { color: '#b8506a', lump: 0.5, detail: 2, seed: rnd(30), vein: '#300010', veinAmt: 0.8 }); stick(b, t, x, y, z, 0.95); }
  e.mesh = g; e.body = b; const s = shadowDisc(4.4); g.add(s); e.state = 'walk'; e.st = 1.5; return e;
}
function gorgeAI(e, dt, C) {
  const a = aim(e, C); e.st -= dt; const hpf = e.hp / e.max; if (hpf < 0.5 && !e.rage) rage(e, C);
  const sp = e.rage ? 1.4 : 1;
  e.body.scale.set(1 + Math.sin(e.t * 2.4) * 0.03, 1 - Math.sin(e.t * 2.4) * 0.03, 1);
  if (Math.random() < dt * 4) C.fx.puff(e.x + a.ux * 2.4, 1.6, e.z + a.uz * 2.4, [0.55, 0.65, 0.2], 0.25, [0.5, 1.4], 1, 0.4);
  switch (e.state) {
    case 'walk': e.x += a.ux * e.speed * sp * dt; e.z += a.uz * e.speed * sp * dt; e.face = Math.atan2(a.ux, a.uz); e.mouth.userData.setOpen(0.3);
      if (e.st <= 0) { const r = Math.random(); if (r < 0.55) { e.state = 'spew'; e.st = 0.5; e.n = e.rage ? 4 : 3; } else { e.state = 'tell'; e.st = 0.85; e.cx = a.ux; e.cz = a.uz; } } break;
    case 'spew': e.face = Math.atan2(a.ux, a.uz); e.mouth.userData.setOpen(1); e.body.scale.z = 1.08;
      if (e.st <= 0) { e.n--; e.st = 0.55; const n = e.rage ? 9 : 7; fan(e, C, n, e.rage ? 0.2 : 0.24, 8.5, BILE); if (e.rage && e.n % 2) ring(e, C, 10, 5.5, rnd(1), BILE); C.sfx.spit(); for (let i = 0; i < 10; i++) C.fx.spark(e.x + a.ux * 2.5, 2, e.z + a.uz * 2.5, a.ux * rnd(4, 9) + rs(2), rnd(1, 4), a.uz * rnd(4, 9) + rs(2), BILE, 0.7, -12);
        if (e.n <= 0) { e.state = 'walk'; e.st = rnd(1.4, 2.2); } } break;
    case 'tell': e.body.position.x = rs(0.12); e.mouth.userData.setOpen(0.8); C.fx.glow(e.x, 2.4, e.z, [1, 0.3, 0.2], 6, 0.06);
      if (e.st <= 0) { e.body.position.x = 0; e.state = 'charge'; e.st = 1.15; e.face = Math.atan2(e.cx, e.cz); C.sfx.roar(); } break;
    case 'charge': e.x += e.cx * 13 * sp * dt; e.z += e.cz * 13 * sp * dt; if (Math.random() < dt * 40) C.fx.puff(e.x, 0.5, e.z, [0.2, 0.15, 0.12], 0.3, [1.5, 3], 0.8, 1);
      if (e.bumped || e.st <= 0) { if (e.bumped) { C.shake(1); C.sfx.slam(); for (let i = 0; i < (e.rage ? 5 : 3); i++) C.spawn(e.rage && i < 2 ? 'fly' : 'maggot', e.x + rs(2), e.z + rs(2)); for (let i = 0; i < 20; i++) C.fx.spark(e.x, 2, e.z, rs(6), rnd(2, 9), rs(6), [0.8, 0.1, 0.12], 0.8, -14); } e.state = 'stun'; e.st = 0.9; } break;
    case 'stun': e.mouth.userData.setOpen(0.9); if (e.st <= 0) { e.state = 'walk'; e.st = 1.2; } break;
  }
}

// ═════════════ The Hanged Choir ═════════════
function choir(C) {
  const e = newEnemy('choir', 0, -2, { hp: 440, r: 2.3, speed: 1.6, dmg: 2, boss: true, fly: true, name: 'The Hanged Choir', sub: 'three mouths, one hymn', frz: 0.25, ai: choirAI, gib: '#b89098', pts: 12, lift: 2.4 });
  const g = new THREE.Group(), torso = makeBlob(1.6, { color: '#b4909a', lump: 0.3, seed: 9, sy: 1.5, veinAmt: 0.6, bruise: '#6a4a7a' }); torso.position.y = 2.6; g.add(torso);
  e.heads = [0, 1, 2].map((i) => {
    const h = new THREE.Group(), face = makeBlob(1.0, { color: ['#d8b0a8', '#c8a0a8', '#d0b8b0'][i], lump: 0.25, seed: 20 + i * 7, veinAmt: 0.5 }); h.add(face);
    const eyes = [-1, 1].map((s) => stick(face, makeEye(0.26 + (i === 1 ? 0.1 : 0), '#e8d040'), s * 0.42, 0.28, 0.85, 0.95)); const mouth = makeMouth(0.55, 0.62, 8); stick(face, mouth, 0, -0.3, 0.9, 0.95);
    for (let k = 0; k < 6; k++) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.26, 4), new THREE.MeshBasicMaterial({ color: '#201018' })); st.position.set(-0.4 + k * 0.16, -0.12, 0.88); st.rotation.x = 0.2; mouth.add(st); } // stitches, across the lips
    const a = (i / 3) * 6.2832 + 0.5; h.position.set(Math.cos(a) * 1.7, 3.8 + (i === 1 ? 0.5 : 0), Math.sin(a) * 1.7); h.userData = { face, mouth, eyes, a, i }; g.add(h); return h;
  });
  e.mesh = g; e.body = torso; e.eyes = []; g.add(shadowDisc(3.6)); e.state = 'drift'; e.st = 2; e.pat = 0; e.ph = 0; e.spin = 0; return e;
}
function choirAI(e, dt, C) {
  const a = aim(e, C); e.st -= dt; e.ph += dt; if (e.hp < e.max * 0.5 && !e.rage) rage(e, C); const rg = e.rage ? 0.7 : 1;
  // drift in a slow figure of eight, leaning toward you
  e.x += (Math.cos(e.ph * 0.5) * 7 - e.x) * dt * 0.5 + a.ux * dt * 0.5; e.z += (-3 + Math.sin(e.ph) * 3 - e.z) * dt * 0.5 + a.uz * dt * 0.3; e.face = 0;
  e.mesh.position.y = Math.sin(e.t * 1.6) * 0.3;
  for (const h of e.heads) { const u = h.userData, ang = u.a + e.ph * 0.5; h.position.x = Math.cos(ang) * 1.9; h.position.z = Math.sin(ang) * 1.9; h.rotation.y = -ang + Math.PI / 2; h.position.y = 3.8 + Math.sin(e.t * 2 + u.i * 2) * 0.25 + (u.i === 1 ? 0.5 : 0); u.mouth.userData.setOpen(0.35 + 0.6 * (e.pat % 3 === u.i && e.state !== 'drift' ? 1 : 0.15)); for (const eye of u.eyes) eyeLook(eye, C.P.x, C.P.z); }
  const sing = (i) => { const h = e.heads[i % 3], w = new THREE.Vector3(); h.getWorldPosition(w); return w; };
  switch (e.state) {
    case 'drift': if (e.st <= 0) { e.pat = (e.pat + 1) % 4; e.state = ['spiral', 'burst', 'rings', 'flies'][e.pat]; e.st = [3.2, 3.0, 3.6, 1.2][e.pat]; e.tick = 0; e.n = 0; C.sfx.sing(); } break;
    case 'spiral': e.tick -= dt; e.spin += dt * (e.rage ? 2.2 : 1.6);
      if (e.tick <= 0) { e.tick = 0.1 * rg; const arms = e.rage ? 5 : 3; for (let k = 0; k < arms; k++) { const an = e.spin + (k / arms) * 6.2832; C.shot(e.x + Math.cos(an) * 1.5, e.z + Math.sin(an) * 1.5, Math.cos(an) * 6.5, Math.sin(an) * 6.5, { col: TEAR }); } }
      if (e.st <= 0) { e.state = 'drift'; e.st = 1.4 * rg; } break;
    case 'burst': e.tick -= dt; if (e.tick <= 0 && e.n < 4) { e.n++; e.tick = 0.75 * rg; const s = sing(e.n); fan({ x: s.x, z: s.z }, C, e.rage ? 7 : 5, 0.2, 9.5, TEAR); C.sfx.spit(); }
      if (e.st <= 0) { e.state = 'drift'; e.st = 1.4 * rg; } break;
    case 'rings': e.tick -= dt; if (e.tick <= 0 && e.n < 3) { e.n++; e.tick = 1.0 * rg; ring(e, C, 20, 6 + e.n, rnd(1), TEAR, Math.atan2(a.uz, a.ux), 0.42); C.shake(0.3); C.sfx.sing(); }
      if (e.st <= 0) { e.state = 'drift'; e.st = 1.4 * rg; } break;
    case 'flies': if (!e.did) { e.did = true; for (let i = 0; i < (e.rage ? 5 : 3); i++) C.spawn('fly', e.x + rs(3), e.z + rs(2)); } if (e.st <= 0) { e.did = false; e.state = 'drift'; e.st = 1.2; } break;
  }
}

// ═════════════ Maggot Sovereign ═════════════
const SEGS = 13, SP = 1.25;
function worm(C) {
  const e = newEnemy('worm', -8, -3, { hp: 560, r: 1.5, speed: 5.0, dmg: 2, boss: true, fly: true, custom: true, name: 'Maggot Sovereign', sub: 'long may he crawl', frz: 0.3, ai: wormAI, gib: '#dcd0b0', pts: 14 });
  const g = new THREE.Group(), head = new THREE.Group(), face = makeBlob(1.45, { color: '#e0d4b4', lump: 0.22, seed: 41, sz: 1.2, sy: 0.9, veinAmt: 0.35 }); face.position.y = 1.1; head.add(face);
  e.eyes = [[-0.5, 0.35], [0.5, 0.35], [-0.78, -0.08], [0.78, -0.08]].map(([x, y], i) => stick(face, makeEye(i < 2 ? 0.3 : 0.2, '#c02020'), x, y, 0.8, 0.95));
  const m = makeMouth(0.7, 0.5, 8); stick(face, m, 0, -0.38, 0.9, 0.94); e.mouth = m;
  for (let i = 0; i < 9; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.9 + Math.random() * 0.5, 5), new THREE.MeshStandardMaterial({ color: '#d8ccb0' })); const a = -0.9 + i * 0.225; c.position.set(Math.sin(a) * 1.15, 2.1 + Math.cos(a * 2) * 0.1, 0.5 - Math.abs(a) * 0.2); c.rotation.z = -a * 0.7; head.add(c); }   // a crown of bone
  e.head = head; g.add(head); e.headBlob = face;
  e.segs = []; for (let i = 0; i < SEGS; i++) { const k = 1 - i / SEGS, b = makeBlob(1.0 * (0.55 + 0.45 * k), { color: i % 2 ? '#dcd0b0' : '#d0b8a0', lump: 0.18, seed: 50 + i, sz: 1.1, veinAmt: 0.4, detail: 2 }); b.position.y = 0.9; const grp = new THREE.Group(); grp.add(b); g.add(grp); e.segs.push({ x: e.x - (i + 1) * SP, z: e.z, r: 0.95 * (0.55 + 0.45 * k), grp, b }); }
  e.shadows = []; e.mesh = g; e.body = face; e.ang = 0; e.state = 'crawl'; e.st = 2.5; e.sh = 1.5; e.parts = (w) => [{ x: w.x, z: w.z, r: 1.5, mul: 1 }, ...w.segs.map((s) => ({ x: s.x, z: s.z, r: s.r, mul: 0.6 }))]; return e;
}
function wormAI(e, dt, C) {
  const a = aim(e, C); e.st -= dt; e.sh -= dt; if (e.hp < e.max * 0.5 && !e.rage) rage(e, C); const sp = e.speed * (e.rage ? 1.3 : 1) * (e.state === 'rear' ? 0.25 : 1);
  // steer: toward you, with a wriggle; away from the walls
  let want = Math.atan2(a.uz, a.ux) + Math.sin(e.t * 1.9) * 0.9; const wx = C.W / 2 - 3, wz = C.H / 2 - 2.5;
  if (Math.abs(e.x) > wx || Math.abs(e.z) > wz) want = Math.atan2(-e.z, -e.x);
  let d = Math.atan2(Math.sin(want - e.ang), Math.cos(want - e.ang)); e.ang += Math.max(-1, Math.min(1, d)) * dt * 2.1;
  e.x += Math.cos(e.ang) * sp * dt; e.z += Math.sin(e.ang) * sp * dt; e.face = Math.PI / 2 - e.ang;
  let px = e.x, pz = e.z; for (const s of e.segs) { const dx = px - s.x, dz = pz - s.z, dd = Math.hypot(dx, dz) || 1; if (dd > SP) { s.x += (dx / dd) * (dd - SP); s.z += (dz / dd) * (dd - SP); } px = s.x; pz = s.z; }
  e.head.position.set(e.x, e.state === 'rear' ? 1 : 0, e.z); e.head.rotation.y = e.face; e.head.rotation.x = e.state === 'rear' ? -0.5 : 0;
  e.segs.forEach((s, i) => { s.grp.position.set(s.x, Math.abs(Math.sin(e.t * 5 - i * 0.6)) * 0.25, s.z); s.b.scale.set(1, 1 + Math.sin(e.t * 6 - i) * 0.05, 1); });
  e.mesh.position.set(0, 0, 0); e.mouth.userData.setOpen(e.state === 'rear' ? 1 : 0.35);
  if (e.state === 'crawl' && e.st <= 0) { e.state = 'rear'; e.st = 0.9; }
  else if (e.state === 'rear') { C.fx.glow(e.x, 2, e.z, [1, 0.3, 0.3], 4, 0.06); if (e.st <= 0) { fan(e, C, e.rage ? 7 : 5, 0.18, 10, TEAR); C.sfx.spit(); e.state = 'crawl'; e.st = rnd(2.6, 3.6); } }
  if (e.sh <= 0) { e.sh = e.rage ? 0.9 : 1.6; for (let k = 0; k < 2; k++) { const i = 1 + ((Math.random() * (SEGS - 2)) | 0), s = e.segs[i], p = e.segs[i - 1], dx = s.x - p.x, dz = s.z - p.z, l = Math.hypot(dx, dz) || 1, sd = Math.random() < 0.5 ? 1 : -1; C.shot(s.x, s.z, (-dz / l) * sd * 6.5, (dx / l) * sd * 6.5, { col: TEAR }); } }
  if (e.rage) { e.mt = (e.mt ?? 3) - dt; if (e.mt <= 0) { e.mt = 4; const s = e.segs[SEGS - 1]; C.spawn('maggot', s.x, s.z); C.spawn('maggot', s.x + 1, s.z); } }
}

// ═════════════ The Weeping Mass ═════════════
function mass(C) {
  const e = newEnemy('mass', 0, -4.2, { hp: 900, r: 3.4, speed: 0, dmg: 2, boss: true, name: 'The Weeping Mass', sub: 'it has been waiting to be born', frz: 0.2, ai: massAI, gib: '#d89098', pts: 20 });
  const g = new THREE.Group(), b = makeBlob(3.6, { color: '#e0a0a8', lump: 0.3, seed: 77, sx: 1.45, sy: 0.9, veinAmt: 0.7, bruise: '#7a3a60' }); b.position.y = 2.9; g.add(b);
  const m = makeMouth(2.4, 1.0, 14); stick(b, m, 0, -0.45, 1, 0.9); e.mouth = m;
  e.eyes = []; for (let i = 0; i < 11; i++) { const a = (i / 11) * 3.0 + 0.1, r = 0.22 + Math.random() * 0.3; e.eyes.push(stick(b, makeEye(r, i % 3 ? '#4a7ac0' : '#a02a1a'), Math.cos(a) * 1.2 - 0.6, 0.3 + Math.random() * 0.6, 0.7 + Math.random() * 0.3, 0.93)); }
  e.flies = []; const fm = new THREE.MeshStandardMaterial({ color: '#2a1c24', roughness: 0.6 }); for (let i = 0; i < 8; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), fm); f.add(new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.32), new THREE.MeshBasicMaterial({ color: '#c8d0e8', transparent: true, opacity: 0.5, side: THREE.DoubleSide }))); f.children[0].rotation.x = -Math.PI / 2; f.children[0].position.y = 0.2; g.add(f); e.flies.push(f); }
  e.mesh = g; e.body = b; g.add(shadowDisc(5.4)); e.state = 'weep'; e.st = 2; e.n = 0; e.rain = []; e.tum = []; e.regrow = []; e.fn = 6;
  e.parts = (w) => [{ x: w.x, z: w.z, r: 3.4, mul: 1 }, ...w.flies.map((f, i) => (i < w.fn ? { x: w.x + f.position.x, z: w.z + f.position.z, r: 0.5, mul: -1 } : { x: 999, z: 999, r: 0, mul: 0 }))];
  e.dmgMul = (w) => (w.tum.some((t) => !t.dead) ? 0.3 : 1);
  return e;
}
function massAI(e, dt, C) {
  const a = aim(e, C); e.st -= dt; if (e.hp < e.max * 0.5 && !e.rage) { rage(e, C); e.fn = 8; }
  if (!e.started) { e.started = true; for (let i = 0; i < 4; i++) { const t = C.spawn('tumour', 0, 0); t.owner = e; t.slot = i; e.tum.push(t); } }
  e.tum.forEach((t) => { if (t.dead) return; const an = (t.slot / 4) * 6.2832 + e.t * 0.35 + 0.8; t.x = e.x + Math.cos(an) * 5.4; t.z = e.z + Math.sin(an) * 3.6 + 1.5; t.x = Math.max(-C.W / 2 + 1.5, Math.min(C.W / 2 - 1.5, t.x)); t.z = Math.max(-C.H / 2 + 1.5, Math.min(C.H / 2 - 1.5, t.z)); });
  e.regrow = e.regrow.filter((r) => { r.t -= dt; if (r.t <= 0) { const t = C.spawn('tumour', e.x, e.z); t.owner = e; t.slot = r.slot; e.tum[r.slot] = t; return false; } return true; });
  e.flies.forEach((f, i) => { f.visible = i < e.fn; const an = e.t * (e.rage ? 1.7 : 1.1) + (i / e.fn) * 6.2832; f.position.set(Math.cos(an) * 6.3, 1.6 + Math.sin(e.t * 5 + i) * 0.3, Math.sin(an) * 4.4 + 1); });
  e.body.scale.set(1 + Math.sin(e.t * 1.7) * 0.025, 1 + Math.sin(e.t * 1.7 + 1) * 0.04, 1);
  // it weeps
  if (Math.random() < dt * 14) { const eye = e.eyes[(Math.random() * e.eyes.length) | 0], w = new THREE.Vector3(); eye.getWorldPosition(w); C.fx.spark(w.x, w.y, w.z, rs(0.3), 0.2, rs(0.3), WEEP, 0.9, -9); }
  e.rain = e.rain.filter((r) => { r.t += dt; C.fx.glow(r.x, 0.2, r.z, [1, 0.3, 0.35], 2.4 * (0.4 + r.t), 0.06);
    if (r.t > 0.95) { C.splash(r.x, r.z, 1.2, 2); return false; } return true; });
  switch (e.state) {
    case 'weep': e.mouth.userData.setOpen(0.3 + Math.sin(e.t * 3) * 0.1); if (e.st <= 0) { const r = ['rain', 'ring', 'rain', 'summon'][e.n++ % 4]; e.state = r; e.st = r === 'rain' ? 2.4 : 1.8; e.did = false; } break;
    case 'rain': e.mouth.userData.setOpen(0.9); if (!e.did) { e.did = true; const n = e.rage ? 22 : 15; for (let i = 0; i < n; i++) e.rain.push({ x: (Math.random() - 0.5) * (C.W - 5), z: (Math.random() - 0.5) * (C.H - 3), t: -Math.random() * 0.9 }); e.rain.push({ x: C.P.x, z: C.P.z, t: -0.1 }); C.sfx.roar(); } if (e.st <= 0) { e.state = 'weep'; e.st = rnd(1.4, 2.2); } break;
    case 'ring': e.mouth.userData.setOpen(1); if (!e.did) { e.did = true; C.shake(0.5); C.sfx.roar(); ring(e, C, 22, 6.5, rnd(1), WEEP, Math.atan2(a.uz, a.ux), 0.42); e.tk = 0.75; } else if (e.tk !== undefined) { e.tk -= dt; if (e.tk <= 0) { ring(e, C, 22, 6.5, rnd(1), WEEP, Math.atan2(a.uz, a.ux), 0.42); e.tk = undefined; } } if (e.st <= 0) { e.state = 'weep'; e.st = 1.6; } break;
    case 'summon': e.mouth.userData.setOpen(0.8); if (!e.did) { e.did = true; if (e.rage) { C.spawn('gaper', e.x - 3, e.z + 4); C.spawn('gaper', e.x + 3, e.z + 4); } else { C.spawn('fly', e.x - 3, e.z + 3); C.spawn('fly', e.x + 3, e.z + 3); C.spawn('fly', e.x, e.z + 4); } } if (e.st <= 0) { e.state = 'weep'; e.st = 1.6; } break;
  }
}
// when a tumour dies it grows back
export function childDied(owner, child) { if (owner.dead) return; owner.regrow.push({ t: 9, slot: child.slot }); }

const SHAPES = { gorge, choir, worm, mass };
// the same four fight-shapes, dressed as nine guardians of hell and nine distorted angels
export function makeBoss(v, C, hpScale = 1) {
  const e = SHAPES[v.key](C); e.hp = e.max = Math.round(e.hp * (v.hp || 1) * hpScale); e.name = v.name; e.sub = v.sub; e.variant = v.key; e.guardian = v.id; e.fitBase = e.r;
  if (v.tint) { const t = new THREE.Color().setRGB(...v.tint); e.mesh.traverse((o) => { if (o.isMesh && o.material.userData.base && o.material.color) o.material.color.multiply(t); }); }
  if (v.halo && v.key !== 'worm') { const h = new THREE.Mesh(new THREE.TorusGeometry(e.r * 0.8, 0.12, 8, 36), new THREE.MeshBasicMaterial({ color: new THREE.Color(...(v.tint || [1, 1, 1])).multiplyScalar(2.2) })); h.rotation.x = Math.PI / 2; h.position.y = e.r * 2 + 3.2; h.userData.halo = true; e.mesh.add(h); e.halo = h; }
  return e;
}
export const BOSS_KEYS = Object.keys(SHAPES);
