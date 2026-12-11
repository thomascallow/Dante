// Dante: four floors of rooms, a grotesque boss at the bottom of each, and a choice of three at every treasure and every boss.
// Built on Dusk Siege: the same particles (../fx.js, ../air.js), the same spell colours (../spells.js), the same mouse-and-keyboard casting.
import * as THREE from 'three';
import { createAir } from '../air.js';
import { createFx } from '../fx.js';
import { createWizard } from './wizard.js';
import { fleshTime, flash, makeBlob, makeGib, shadowDisc } from './flesh.js';
import { W, H, DOOR, DIRS, OPP, mulberry, genFloor, waves } from './dungeon.js';
import { REALMS } from './realms.js';
import { baseStats, offer, offerFrom, byId, ACTIVES, COL, DEVIL, HEAVEN, SINS, PASSIVES, ALL, recompute, gate } from './items.js';
import { meta, saveMeta, goalMet, goalText, LOCKS, isLocked, SKINS, skinOpen, sphereOpen, sphereGoal, noteSeen, newlyOpen } from './meta.js';
import { createEnemy, createElite, watch } from './enemies.js';
import { preloadModels, attachActor, driveActor, attackNear, leaveCorpse, updateCorpses, clearCorpses, models } from './assets.js';
import { createWizardModel } from './wizardModel.js';
import { FLOOR_BY_ID, ELITE_BY_REALM, BOSSES, floorMonstersFor } from './modelspec.js';
import { makeBoss, hitTest, childDied } from './bosses.js';

const $ = (id) => document.getElementById(id);
const rnd = (a, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
const rs = (a = 1) => (Math.random() - 0.5) * 2 * a;
const rgb = (h, k = 1) => { const c = new THREE.Color(h); return [c.r * k, c.g * k, c.b * k]; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ───────────────────────── the world ─────────────────────────
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.35;
$('view').appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color('#120a08'); scene.fog = new THREE.FogExp2('#120a08', 0.012);
const camera = new THREE.PerspectiveCamera(20, 1, 0.5, 500), CAM_PITCH = THREE.MathUtils.degToRad(68), CAM_AT = new THREE.Vector3(0, 0, 0.5);
const air = createAir(), U = air.uniforms;
U.uHaze.value.set(0.06, 0.03, 0.04); U.uHazeSun.value.set(0.12, 0.05, 0.05); U.uSunCol.value.set(0.9, 0.55, 0.45); U.uSkyCol.value.set(0.3, 0.2, 0.3); U.uAirK.value = 0.002; U.uWind.value.set(0.05, 0.02, 0.1, 0);
const fx = createFx(air); scene.add(fx.group);
const hemi = new THREE.HemisphereLight('#a08878', '#20140e', 2.8); scene.add(hemi);
const key = new THREE.DirectionalLight('#ffd8c0', 2.0); key.position.set(-10, 30, 14); scene.add(key);
const corner = [[-13, -6], [13, -6], [-13, 6], [13, 6]].map(([x, z]) => { const l = new THREE.PointLight('#c8a070', 640, 40, 2); l.position.set(x, 5, z); scene.add(l); return l; });

function fitCamera() {
  renderer.setSize(innerWidth, innerHeight); const asp = innerWidth / innerHeight; camera.aspect = asp; camera.updateProjectionMatrix();
  // looking almost straight down: the whole room (32 by 19 plus its walls) always fits, on a wide screen or a phone
  const tv = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), dist = Math.max(25.5 / (2 * tv), 38 / (asp * 2 * tv));
  camBase.set(0, CAM_AT.y + dist * Math.sin(CAM_PITCH), CAM_AT.z + dist * Math.cos(CAM_PITCH)); scene.fog.density = 0.4 / dist;
}
const camBase = new THREE.Vector3(); addEventListener('resize', fitCamera); fitCamera();

// ───────────────────────── textures ─────────────────────────
const floorTex = {};
function floorTexture(F) {
  const n = F.name; if (floorTex[n]) return floorTex[n]; const c = document.createElement('canvas'); c.width = 1024; c.height = 608; const g = c.getContext('2d'), base = new THREE.Color(F.floor);
  g.fillStyle = F.floor; g.fillRect(0, 0, 1024, 608); const T = 64;
  for (let y = 0; y < 608; y += T) for (let x = 0; x < 1024; x += T) { const k = 0.85 + Math.random() * 0.3; g.fillStyle = `rgb(${base.r * 255 * k | 0},${base.g * 255 * k | 0},${base.b * 255 * k | 0})`; g.fillRect(x, y, T, T); }
  g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 3; for (let x = 0; x <= 1024; x += T) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 608); g.stroke(); } for (let y = 0; y <= 608; y += T) { g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke(); }
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${rnd(60) | 0},${rnd(40) | 0},${rnd(40) | 0},${rnd(0.25)})`; const s = rnd(1, 4); g.fillRect(rnd(1024), rnd(608), s, s); }
  for (let i = 0; i < 10; i++) { const x = rnd(1024), y = rnd(608), r = rnd(20, 70), gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(70,6,14,0.55)'); gr.addColorStop(1, 'rgba(70,6,14,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
  g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 2; for (let i = 0; i < 14; i++) { let x = rnd(1024), y = rnd(608); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += rs(30); y += rs(30); g.lineTo(x, y); } g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return (floorTex[n] = t);
}
const splatTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); for (let i = 0; i < 9; i++) { const x = 64 + rs(26), y = 64 + rs(26), r = rnd(10, 30), gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.7, 'rgba(255,255,255,0.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); } const t = new THREE.CanvasTexture(c); return t; })();
const bloodGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const blood = new THREE.InstancedMesh(bloodGeo, new THREE.MeshBasicMaterial({ map: splatTex, transparent: true, depthWrite: false, opacity: 0.88, color: '#ffffff' }), 220);
blood.frustumCulled = false; blood.count = 0; scene.add(blood); blood.setColorAt(0, new THREE.Color());

// ───────────────────────── the wizard ─────────────────────────
try { await preloadModels(); } catch (err) { console.warn('[models]', err); }
const wz = createWizardModel() || createWizard(), wiz = wz.group; scene.add(wiz); wiz.userData.orb = wz.orb; wiz.userData.light = wz.light;
const look = () => wz.setLook({ owned: P.owned, sins: P.st.sins, active: P.active, realm: S.realm, skin: meta.skin !== 'default' && SKINS[meta.skin] && skinOpen(meta.skin) ? SKINS[meta.skin] : null });
const reticle = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.42, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd0a0').multiplyScalar(1.6), transparent: true, opacity: 0.55, depthWrite: false })); reticle.rotation.x = -Math.PI / 2; reticle.position.y = 0.06; scene.add(reticle);

// ───────────────────────── state ─────────────────────────
const S = { sparks: [], beam: null, beamT: Infinity, state: 'title', realm: 'inferno', hard: false, floor: 0, dungeon: null, room: null, enemies: [], bolts: [], eshots: [], holes: [], blasts: [], gibs: [], timers: [], rings: [], spawnT: 0, waves: [], bossPending: false, boss: null, nid: 0, t: 0, kills: 0, tally: {}, killer: null, hbT: 0, tearHit: false, cleared: 0, shake: 0, ts: 1, tsT: 0, hurtT: 0, fade: null, rng: mulberry(Date.now() & 0xffffff), tipFor: null, fireCd: 0, shots: 0, rainFx: [] };
const P = { x: 0, z: 0, vx: 0, vz: 0, inv: 0, st: baseStats(), owned: [], active: null, charge: 0, shieldNow: 0, frenzyT: 0, face: 0, dead: false, orb: new THREE.Color('#ffb060'), wisps: [], sins: [], hacc: 0, moon: 1, moonMax: 3 };
const keys = {}, mouse = { x: innerWidth / 2, y: innerHeight / 2, l: false };
const room = () => S.room;
const depth = () => (S.realm === 'paradiso' ? 9 : 0) + S.floor, need = () => (P.active ? P.active.charge + P.st.chargeExtra : 0);
const PURG = { name: 'Purgatorio', sub: 'a quiet terrace', floor: '#5a6480', wall: '#2c3450', accent: '#fff0c0', fog: '#101624', hemi: ['#e0e6ff', '#283250'] };
const saved = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, save = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } };
S.hard = saved('wd_hard') === '1';
gate.locked = isLocked;
const nameOf = (e) => e.name || (FLOOR_BY_ID[e.fid || e.type] && FLOOR_BY_ID[e.fid || e.type].name) || String(e.type).replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());
function rebuildStats(keepFull) { const old = P.st; P.st = recompute(P.owned, P.sins, old); const gain = P.st.maxHp - old.maxHp; if (keepFull) P.st.hp = P.st.maxHp; else if (gain > 0) P.st.hp = Math.min(P.st.maxHp, old.hp + gain); P.shieldNow = Math.max(P.shieldNow, 0); renderItems(); renderSins(); }
function afflict(k) { if (P.st.sins.includes(k)) return; noteSeen(SINS[k].id); P.sins.push(k); rebuildStats(); callout(`Marked: ${SINS[k].name}`, SINS[k].col); banner(`${SINS[k].name}<small>${SINS[k].desc}</small>`); sfx.roar(); }
let roomGroup = null, doorObjs = {};

// ───────────────────────── sound ─────────────────────────
let ac = null, noiseBuf = null, lastHit = 0;
function audio() { if (!ac) try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = false; } if (ac && ac.state === 'suspended') ac.resume(); return ac; }
function tone(f0, f1, dur, type = 'sine', vol = 0.1) { const c = ac; if (!c) return; const o = c.createOscillator(), g = c.createGain(), t = c.currentTime; o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(f1, 20), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.02); }
let lastTear = 0;
function noise(dur, f0, f1, vol = 0.2) { const c = ac; if (!c) return; if (!noiseBuf) { noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime; s.buffer = noiseBuf; f.type = 'lowpass'; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(f1, 30), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f).connect(g).connect(c.destination); s.start(t, rnd(1)); s.stop(t + dur + 0.02); }
const sfx = {
  shoot() { tone(520 + rnd(120), 190, 0.09, 'sawtooth', 0.03); },
  hit() { const n = performance.now(); if (n - lastHit < 45) return; lastHit = n; tone(150 + rnd(60), 70, 0.06, 'square', 0.035); },
  kill() { noise(0.18, 1800, 200, 0.14); tone(240, 70, 0.14, 'triangle', 0.05); },
  hurt() { tone(150, 45, 0.35, 'sawtooth', 0.14); noise(0.2, 900, 120, 0.12); },
  roar() { noise(0.9, 700, 80, 0.3); tone(80, 38, 0.8, 'sawtooth', 0.16); },
  spit() { noise(0.14, 2400, 500, 0.1); tone(300, 120, 0.1, 'square', 0.03); },
  slam() { noise(0.5, 1200, 60, 0.4); tone(70, 30, 0.4, 'sine', 0.2); },
  sing() { tone(220, 330, 0.9, 'triangle', 0.07); tone(277, 415, 0.9, 'sine', 0.05); tone(330, 392, 0.9, 'sine', 0.04); },
  door() { noise(0.4, 800, 90, 0.2); tone(100, 55, 0.3, 'square', 0.06); },
  pick() { tone(520, 1040, 0.3, 'triangle', 0.09); tone(780, 1560, 0.4, 'sine', 0.06); },
  boom() { noise(1.4, 2800, 50, 0.45); tone(90, 25, 1.1, 'sine', 0.28); },
  frost() { noise(0.6, 9000, 600, 0.12); tone(1400, 400, 0.5, 'sine', 0.05); },
  void() { tone(90, 40, 1.4, 'sawtooth', 0.08); },
  charge() { tone(60, 220, 1.0, 'sine', 0.05); },
  shatter() { noise(0.25, 8000, 1500, 0.18); tone(1800, 600, 0.14, 'triangle', 0.05); },
  descend() { tone(300, 40, 1.4, 'sawtooth', 0.12); noise(1.2, 1500, 60, 0.2); },
  ready() { tone(660, 880, 0.18, 'triangle', 0.06); },
  tear(b) { const n = performance.now(); if (n - lastTear < 55) return; lastTear = n; // what the tear is made of decides how it lands
    if (b.burn) { noise(0.2, 2600, 400, 0.08); tone(300 + rnd(80), 120, 0.14, 'sawtooth', 0.03); } else if (b.chain) { tone(1500 + rnd(300), 260, 0.09, 'square', 0.035); noise(0.07, 7000, 2500, 0.06); } else if (b.chill) { tone(1900, 900, 0.1, 'triangle', 0.04); noise(0.08, 9000, 3000, 0.05); } else { tone(120 + rnd(30), 52, 0.11, 'sine', 0.1); noise(0.05, 500, 150, 0.06); } },
  clear() { tone(523, 784, 0.25, 'triangle', 0.07); setTimeout(() => tone(659, 988, 0.3, 'triangle', 0.06), 110); },
  heal() { tone(880, 1320, 0.25, 'sine', 0.07); setTimeout(() => tone(1100, 1650, 0.3, 'sine', 0.05), 90); },
  moon() { tone(1200, 2400, 0.9, 'sine', 0.05); tone(1800, 900, 1.2, 'sine', 0.03); },
  elite() { tone(130, 60, 0.9, 'sawtooth', 0.12); setTimeout(() => tone(980, 980, 1.2, 'sine', 0.06), 80); noise(0.5, 1400, 100, 0.15); },
  horn() { tone(70, 62, 1.6, 'sawtooth', 0.14); tone(105, 93, 1.6, 'sawtooth', 0.08); noise(1.0, 600, 80, 0.2); },
  lowhp() { tone(70, 45, 0.16, 'sine', 0.18); setTimeout(() => tone(60, 40, 0.18, 'sine', 0.14), 170); },
  tick() { tone(1100, 700, 0.07, 'square', 0.03); },
};

// ───────────────────────── effects ─────────────────────────
const flame = (x, y, z, o = {}) => fx.spawn({ kind: 0, x, y, z, vx: rs(o.s ?? 1), vy: o.vy ?? 2, vz: rs(o.s ?? 1), life: o.life ?? 0.5, size: o.size ?? [0.8, 0.2], colour: o.col ?? [1, 1, 1], drag: 1.2 });
const spark = (x, y, z, vx, vy, vz, col, life = 1, g = -12) => fx.spawn({ kind: 1, x, y, z, vx, vy, vz, life, size: [0.13, 0.03], colour: col, grav: g, drag: 0.4 });
const puff = (x, y, z, col, a = 0.25, size = [1, 3.2], life = 1.2, v = 1) => fx.spawn({ kind: 2, x, y, z, vx: rs(v), vy: 0.5 + rnd(v), vz: rs(v), life, size, colour: col, alpha: a, drag: 1 });
const mote = (x, y, z, col, life = 0.8, vy = 2) => fx.spawn({ kind: 3, x, y, z, vx: rs(1.5), vy, vz: rs(1.5), life, size: [0.26, 0.06], colour: col, drag: 0.8 });
const glow = (x, y, z, col, size, life = 0.12) => fx.spawn({ kind: 6, x, y, z, life, size: [size, size], colour: col, alpha: 0.8 });
const FX = { flame, spark, puff, mote, glow };
const EMIT = { star: (x, y, z) => spark(x, y, z, rs(2), rnd(0.5, 3), rs(2), [1, 0.85, 0.4], 0.6, -3), sparkle: (x, y, z, c) => mote(x, y, z, c, 0.9, 1.5), mote: (x, y, z, col, vy) => mote(x, y, z, rgb(col, 1.8), 1, vy) };
function shake(v) { S.shake = Math.max(S.shake, v); }
let lastCall = { text: '', t: -9 };
function callout(text, colour = '#ffd98a') { if (lastCall.text === text && S.t - lastCall.t < 0.4) return; lastCall = { text, t: S.t }; const d = document.createElement('div'); d.className = 'call'; d.textContent = text; d.style.setProperty('--col', colour); $('calls').appendChild(d); setTimeout(() => d.remove(), 1300); }
function banner(html) { const b = $('banner'); b.innerHTML = html; b.classList.remove('on'); void b.offsetWidth; b.classList.add('on'); }

// sigils on the floor: the spells' own marks
const ringGeo = {};
function sigil(x, z, r, colour, sides, life, { spin = 0.6, grow = 0, from = 1, fade = true, y = 0.09, inner = true } = {}) {
  const g = (ringGeo[sides] ||= new THREE.RingGeometry(0.9, 1, sides, 1, Math.PI / 2)), m = new THREE.MeshBasicMaterial({ color: new THREE.Color(colour).multiplyScalar(2.2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, opacity: 0 });
  const mesh = new THREE.Mesh(g, m); mesh.rotation.x = -Math.PI / 2; mesh.position.set(x, y, z); scene.add(mesh); const o = { mesh, life, t: 0, r, spin, grow, from, fade, kids: [] };
  if (inner) { const k = new THREE.Mesh((ringGeo.c ||= new THREE.RingGeometry(0.62, 0.66, 48)), m.clone()); mesh.add(k); o.kids.push(k); const k2 = new THREE.Mesh((ringGeo[sides + 's'] ||= new THREE.RingGeometry(0.86, 0.9, sides, 1, 0)), m.clone()); k2.rotation.z = Math.PI / sides; mesh.add(k2); o.kids.push(k2); }
  S.rings.push(o); return o;
}
function updateRings(dt) {
  for (let i = S.rings.length - 1; i >= 0; i--) { const o = S.rings[i]; o.t += dt; const u = o.t / o.life;
    if (u >= 1 || o.dead) { scene.remove(o.mesh); o.mesh.material.dispose(); for (const k of o.kids) k.material.dispose(); S.rings.splice(i, 1); continue; }
    o.mesh.scale.setScalar(o.r * (o.from + (1 - o.from) * Math.min(1, u * 3) ** 0.5 + o.grow * u)); o.mesh.rotation.z += o.spin * dt;
    const a = o.fade ? Math.min(1, u * 8) * (1 - u) ** 1.4 : Math.min(1, u * 8); o.mesh.material.opacity = a * 0.9; for (const k of o.kids) k.material.opacity = a * 0.55; }
}
function splat(x, z, s = 1) { const b = S.room.blood; if (b.length >= 210) b.shift(); b.push({ x, z, s, r: rnd(6.28), c: 0.55 + rnd(0.45) }); rebuildBlood(); }
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color(), UPV = new THREE.Vector3(0, 1, 0);
function rebuildBlood() { const b = S.room ? S.room.blood : []; blood.count = b.length; b.forEach((d, i) => { _q.setFromAxisAngle(UPV, d.r); _p.set(d.x, 0.02 + i * 0.0001, d.z); _s.set(d.s * 2.2, 1, d.s * 2.2); _m.compose(_p, _q, _s); blood.setMatrixAt(i, _m); _c.setRGB(0.5 * d.c, 0.03, 0.05 * d.c); blood.setColorAt(i, _c); }); blood.instanceMatrix.needsUpdate = true; if (blood.instanceColor) blood.instanceColor.needsUpdate = true; }

// ───────────────────────── rooms ─────────────────────────
function buildRoom(r) {
  if (roomGroup) { scene.remove(roomGroup); roomGroup.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); }
  roomGroup = new THREE.Group(); scene.add(roomGroup); doorObjs = {}; const F = r.type === 'purgatory' ? PURG : S.dungeon.F, rg = roomGroup;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshStandardMaterial({ map: floorTexture(F), roughness: 0.95 })); floor.rotation.x = -Math.PI / 2; rg.add(floor);
  const outer = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: '#050203' })); outer.rotation.x = -Math.PI / 2; outer.position.y = -0.1; rg.add(outer);
  const wallMat = new THREE.MeshStandardMaterial({ color: F.wall, roughness: 0.95 }), seg = (x0, x1, z0, z1, h = 1.3) => { const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, h, z1 - z0), wallMat); m.position.set((x0 + x1) / 2, h / 2, (z0 + z1) / 2); rg.add(m); };
  const T = 2.4, hw = DOOR / 2;
  for (const [d, door] of [['N', r.doors.N], ['S', r.doors.S]]) { const z0 = d === 'N' ? -H / 2 - T : H / 2, z1 = d === 'N' ? -H / 2 : H / 2 + T; if (door) { seg(-W / 2 - T, -hw, z0, z1); seg(hw, W / 2 + T, z0, z1); } else seg(-W / 2 - T, W / 2 + T, z0, z1); }
  for (const [d, door] of [['W', r.doors.W], ['E', r.doors.E]]) { const x0 = d === 'W' ? -W / 2 - T : W / 2, x1 = d === 'W' ? -W / 2 : W / 2 + T; if (door) { seg(x0, x1, -H / 2, -hw); seg(x0, x1, hw, H / 2); } else seg(x0, x1, -H / 2, H / 2); }
  // growths on the walls, thicker the deeper you go
  for (let i = 0; i < (r.type === 'purgatory' ? 3 : 4 + Math.min(S.floor, 6) * 4); i++) { const side = (Math.random() * 4) | 0, lump = makeBlob(rnd(0.4, 1.1), { color: F.wall, lump: 0.5, detail: 2, seed: rnd(60), vein: F.accent, veinAmt: 0.25 + S.floor * 0.12, bruise: '#3a2030' });
    const a = rnd(-0.45, 0.45); if (side === 0) lump.position.set(a * W, rnd(0.3, 1.1), -H / 2 - 0.1); else if (side === 1) lump.position.set(a * W, rnd(0.3, 1.1), H / 2 + 0.1); else if (side === 2) lump.position.set(-W / 2 - 0.1, rnd(0.3, 1.1), a * H); else lump.position.set(W / 2 + 0.1, rnd(0.3, 1.1), a * H);
    if (Math.abs(a * (side < 2 ? W : H)) < DOOR) continue; lump.scale.set(1, 1, 0.5); if (side > 1) lump.rotation.y = Math.PI / 2; rg.add(lump); }
  // doors
  for (const d of Object.keys(r.doors)) {
    const [dx, dy] = DIRS[d], o = r.doors[d] && S.dungeon.rooms.get(`${r.gx + dx},${r.gy + dy}`), g = new THREE.Group(), special = o && (o.type === 'boss' ? '#ff3a30' : o.type === 'treasure' ? '#ffd060' : o.type === 'devil' ? '#d010a0' : o.type === 'purgatory' ? '#fff0c0' : null);
    const DH = 2.1, stone = new THREE.MeshStandardMaterial({ color: new THREE.Color(F.wall).multiplyScalar(1.6), roughness: 0.9 }), trim = special ? new THREE.MeshBasicMaterial({ color: new THREE.Color(special).multiplyScalar(1.5) }) : null;
    const back = new THREE.Mesh(new THREE.BoxGeometry(DOOR, DH, 0.2), new THREE.MeshBasicMaterial({ color: '#030102' })); back.position.set(0, DH / 2, -0.35); g.add(back); // the dark behind an open door
    for (const sx of [-1, 1]) { const post = new THREE.Mesh(new THREE.BoxGeometry(0.5, DH + 0.2, 1.1), stone); post.position.set(sx * (DOOR / 2 + 0.25), (DH + 0.2) / 2, 0); g.add(post); }
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(DOOR + 1.0, 0.28, 1.1), stone); lintel.position.set(0, DH + 0.06, 0); g.add(lintel);
    if (trim) { const t = new THREE.Mesh(new THREE.BoxGeometry(DOOR + 0.6, 0.08, 0.1), trim); t.position.set(0, DH - 0.08, 0.58); g.add(t); }
    const leafMat = doorMat(special), L = new THREE.Group(), R = new THREE.Group();
    for (const [grp, sx] of [[L, -1], [R, 1]]) { const leaf = new THREE.Mesh(new THREE.BoxGeometry(DOOR / 2, DH, 0.22), leafMat); leaf.position.set(-sx * DOOR / 4, DH / 2, 0); grp.add(leaf); const ring = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.03, 6, 12), new THREE.MeshStandardMaterial({ color: '#b8a070', metalness: 0.7, roughness: 0.4 })); ring.position.set(-sx * 0.22, DH * 0.5, 0.14); grp.add(ring); grp.position.set(sx * DOOR / 2, 0, 0.1); g.add(grp); }
    if (special) { const l = new THREE.PointLight(special, 40, 8, 2); l.position.set(0, 2.2, 1.6); g.add(l); }
    const pos = { N: [0, -H / 2 - 0.5], S: [0, H / 2 + 0.5], W: [-W / 2 - 0.5, 0], E: [W / 2 + 0.5, 0] }[d]; g.position.set(pos[0], 0, pos[1]); g.rotation.y = { N: 0, S: Math.PI, W: Math.PI / 2, E: -Math.PI / 2 }[d]; rg.add(g);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(DOOR, 0.1, 2.4), new THREE.MeshStandardMaterial({ color: '#0c0608' })); pad.position.set(pos[0] * (d === 'N' || d === 'S' ? 0 : 1.04), -0.02, pos[1] * (d === 'N' || d === 'S' ? 1.04 : 0)); if (d === 'W' || d === 'E') pad.rotation.y = Math.PI / 2; rg.add(pad);
    doorObjs[d] = { g, L, R, t: 0 };
  }
  // rocks
  const rockBase = new THREE.Color(F.wall).lerp(new THREE.Color('#8a8078'), 0.3).multiplyScalar(0.62);
  for (const k of r.rocks) { const m = makeRock(k.r * 1.1, k.seed, rockBase); m.position.set(k.x, 0, k.z); m.rotation.y = k.seed * 3; rg.add(m); const sd = shadowDisc(k.r * 1.5); sd.position.set(k.x, 0.03, k.z); rg.add(sd); }
  if (r.secret && !r.secret.open) {
    const k = r.secret, m = new THREE.Mesh(new THREE.BoxGeometry(DOOR + 0.4, 1.3, 0.06), wallMat);
    const pos = { N: [0, -H / 2 + 0.031], S: [0, H / 2 - 0.031], W: [-W / 2 + 0.031, 0], E: [W / 2 - 0.031, 0] }[k.side]; m.position.set(pos[0], 0.65, pos[1]); if (k.side === 'W' || k.side === 'E') m.rotation.y = Math.PI / 2; rg.add(m); k.mesh = m;
  }
  for (const p of r.pedestals) makePedestal(p);
  if (r.trap) makeTrap(r);
  if (S.floor === 1 && r === S.dungeon.start && meta.runs < 3) floorHints(rg);
  // the lights of the floor
  scene.background.set(F.fog); scene.fog.color.set(F.fog); hemi.color.set(F.hemi[0]); hemi.groundColor.set(F.hemi[1]); corner.forEach((l) => l.color.set(F.accent)); rebuildBlood();
}
// a weathered boulder: a noisy, slightly squashed sphere with a flat bed, mossy stains low down, and a few pebbles at its foot
const rockMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 });
function hash3(x, y, z) { const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return h - Math.floor(h); }
function vnoise(x, y, z) { const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf), L = (a, b, t) => a + (b - a) * t;
  return L(L(L(hash3(xi, yi, zi), hash3(xi + 1, yi, zi), u), L(hash3(xi, yi + 1, zi), hash3(xi + 1, yi + 1, zi), u), v), L(L(hash3(xi, yi, zi + 1), hash3(xi + 1, yi, zi + 1), u), L(hash3(xi, yi + 1, zi + 1), hash3(xi + 1, yi + 1, zi + 1), u), v), w); }
function rockGeo(rad, seed, base, sq) {
  const g = new THREE.IcosahedronGeometry(rad, 4), pos = g.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color(), v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); const n = v.clone().normalize(), f = 1.1;
    const d = 0.55 * vnoise(n.x * 1.3 + seed, n.y * 1.3 + seed, n.z * 1.3) + 0.3 * vnoise(n.x * 3.1 + seed, n.y * 3.1, n.z * 3.1 + seed) + 0.15 * vnoise(n.x * 7 + seed, n.y * 7 + seed, n.z * 7);
    const ridge = 1 - Math.abs(vnoise(n.x * 2.4 + seed, n.y * 2.4, n.z * 2.4 + seed) * 2 - 1); // sharp-ish edges
    v.copy(n).multiplyScalar(rad * (0.62 + d * 0.6 + ridge * 0.12) * f); v.y *= sq; if (v.y < 0.05 * rad) v.y = 0.05 * rad + (v.y - 0.05 * rad) * 0.1; pos.setXYZ(i, v.x, v.y, v.z);
    const sh = 0.72 + vnoise(v.x * 2.2 + seed, v.y * 2.2, v.z * 2.2) * 0.45, moss = Math.max(0, 1 - v.y / (rad * 0.5)) * 0.25; c.copy(base).multiplyScalar(sh).lerp(new THREE.Color('#2e3a28'), moss); col.set([c.r, c.g, c.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
}
function makeRock(rad, seed, base) {
  const grp = new THREE.Group(), body = new THREE.Mesh(rockGeo(rad, seed, base, 0.78 + (seed % 1) * 0.25), rockMat); grp.add(body);
  for (let i = 0; i < 3; i++) { const a = seed * 5 + i * 2.1, pr = rad * (0.18 + 0.12 * hash3(seed, i, 1)), pb = new THREE.Mesh(rockGeo(pr, seed + i * 7, base, 0.7), rockMat); pb.position.set(Math.cos(a) * rad * 1.05, 0, Math.sin(a) * rad * 1.05); grp.add(pb); }
  return grp;
}
// greyed instructions painted on the floor of the very first room: the keys on a computer, the pads on a phone
function floorHints(rg) {
  const touch = document.body.classList.contains('touch'), c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'); g.fillStyle = 'rgba(205,195,175,0.30)'; g.strokeStyle = 'rgba(205,195,175,0.30)'; g.lineWidth = 5; g.textAlign = 'center'; g.font = 'bold 34px Georgia, serif';
  const key = (x, y, t, w = 64) => { g.strokeRect(x - w / 2, y - 32, w, 64); g.font = 'bold 30px Georgia, serif'; g.fillText(t, x, y + 11); };
  const label = (x, y, t) => { g.font = 'bold 30px Georgia, serif'; g.fillText(t.toUpperCase(), x, y); };
  const pad = (x, y, t) => { g.beginPath(); g.arc(x, y, 92, 0, 7); g.stroke(); g.beginPath(); g.arc(x, y, 30, 0, 7); g.fill(); for (const [dx, dy, ch] of [[0, -62, '▲'], [0, 74, '▼'], [-66, 11, '◀'], [66, 11, '▶']]) { g.font = '26px sans-serif'; g.fillText(ch, x + dx, y + dy); } label(x, y + 140, t); };
  if (touch) { pad(200, 170, 'Move'); pad(824, 170, 'Shoot'); const btn = (x, y, t) => { g.beginPath(); g.arc(x, y, 52, 0, 7); g.stroke(); g.font = 'bold 24px Georgia, serif'; g.fillText(t, x, y + 8); }; btn(450, 170, 'SPELL'); btn(574, 170, 'MOON'); label(512, 290, 'Spell: your charged power'); label(512, 335, 'Moon: breaks cracked walls'); label(512, 395, 'Clear the room, then use a door'); }
  else { key(200, 130, 'W'); key(130, 202, 'A'); key(200, 202, 'S'); key(270, 202, 'D'); label(200, 290, 'Move'); key(824, 130, '↑'); key(754, 202, '←'); key(824, 202, '↓'); key(894, 202, '→'); label(824, 290, 'Shoot'); g.font = 'bold 30px Georgia, serif'; g.beginPath(); g.roundRect(480, 100, 64, 100, 30); g.stroke(); g.beginPath(); g.moveTo(480, 150); g.lineTo(544, 150); g.moveTo(512, 100); g.lineTo(512, 150); g.stroke(); label(512, 240, 'Aim with the mouse'); label(512, 280, 'Hold the left button'); key(330, 380, 'SPACE', 150); label(330, 450, 'Spell'); key(700, 380, 'Q', 64); label(700, 450, 'Moon sparkle'); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(24, 12), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(0, 0.04, -2.6); rg.add(m);
}
function doorMat(special) { // wooden planks with iron bands, and a glowing sigil on the special doors
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#7a4a2a'; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#6a3e22' : '#8a5630'; g.fillRect(i * 32, 0, 31, 128); g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(i * 32 + 31, 0, 1, 128); }
  g.fillStyle = '#26222a'; g.fillRect(0, 22, 128, 12); g.fillRect(0, 94, 128, 12); g.fillStyle = '#7a7480'; for (const y of [28, 100]) for (let x = 8; x < 128; x += 24) g.fillRect(x, y - 1, 3, 3);
  if (special) { g.strokeStyle = special; g.lineWidth = 4; g.beginPath(); g.arc(64, 64, 14, 0, 7); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, emissive: special || '#000', emissiveMap: special ? t : null, emissiveIntensity: special ? 0.25 : 0 });
}
function makePedestal(p) {
  noteSeen(p.item.id);
  const g = new THREE.Group(), it = p.item, base = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.1, 0.7, 10), new THREE.MeshStandardMaterial({ color: '#5a4a48', roughness: 0.8 })); base.position.y = 0.35; g.add(base);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.07, 6, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(it.col).multiplyScalar(1.8) })); rim.rotation.x = Math.PI / 2; rim.position.y = 0.72; g.add(rim);
  const gem = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.16, it.sides), new THREE.MeshStandardMaterial({ color: it.col, emissive: it.col, emissiveIntensity: 1.1, roughness: 0.3, metalness: 0.2 })); gem.rotation.x = Math.PI / 2; gem.position.y = 1.9; g.add(gem);
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.2, it.sides), new THREE.MeshBasicMaterial({ color: '#100608' })); inner.rotation.x = Math.PI / 2; inner.position.y = 1.9; g.add(inner);
  const l = new THREE.PointLight(it.col, 90, 9, 2); l.position.y = 2.2; g.add(l); g.position.set(p.x, 0, p.z); roomGroup.add(g); p.mesh = g; p.gem = gem; p.inner = inner; p.arm = S.t + 1.2;
}
function makeTrap(r) {
  const g = new THREE.Group(), hole = new THREE.Mesh(new THREE.CircleGeometry(1.5, 28), new THREE.MeshBasicMaterial({ color: '#000' })); hole.rotation.x = -Math.PI / 2; hole.position.y = 0.05; g.add(hole);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.12, 6, 28), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff5a40').multiplyScalar(1.6) })); rim.rotation.x = Math.PI / 2; rim.position.y = 0.08; g.add(rim);
  g.position.set(r.trap.x, 0, r.trap.z); roomGroup.add(g); r.trap.mesh = g;
}

// ───────────────────────── floors ─────────────────────────
function loadFloor(n, snap) {
  S.floor = n; if (n > meta.best[S.realm]) meta.best[S.realm] = n; { const f = newlyOpen(byId); if (f.length) setTimeout(() => callout(`Unlocked: ${f.join(' · ')}`, '#8affb0'), 1200); } saveMeta();
  S.floorSeed = snap ? snap.seed : (Math.random() * 2147483647) | 0;
  S.dungeon = genFloor(n, mulberry(S.floorSeed), S.realm); const F = S.dungeon.F; document.body.dataset.realm = S.realm;
  $('flname').textContent = F.name; $('flsub').textContent = F.sub;
  if (snap) { applyRooms(snap); S.restore = snap; enterRoom(roomByKey(snap.cur) || S.dungeon.start, null); S.restore = null; }
  else { banner(`${F.name}<small>${F.sub}</small>`); enterRoom(S.dungeon.start, null); }
  saveRun();
}
// ── saving and restoring the exact moment: layout seed, every room's state, the enemies alive, where you stand
const rkey = (r) => (r.type === 'purgatory' ? 'p' : '') + r.gx + ',' + r.gy;
const roomByKey = (k) => S.dungeon.list.find((r) => rkey(r) === k);
const pedOut = (q) => { const it = q.item, o = { x: q.x, z: q.z, taken: q.taken }; if (byId[it.id]) o.id = it.id; else { o.alt = { ...it, pick: undefined }; if (it.pick) o.pick = it.pick.id; } return o; };
const pedIn = (o) => ({ item: o.id ? byId[o.id] : { ...o.alt, pick: o.pick ? byId[o.pick] : undefined }, x: o.x, z: o.z, taken: o.taken });
function snapRooms() {
  return S.dungeon.list.filter((r) => r.visited || r.seen || r.rewarded || (r.secret && r.secret.open)).map((r) => ({ k: rkey(r), v: !!r.visited, s: !!r.seen, cl: !!r.cleared, rw: !!r.rewarded, st: r.state, sec: r.secret ? { open: r.secret.open, hp: r.secret.hp } : null,
    ped: (r.pedestals || []).map(pedOut), rocks: r.rocks.map((k) => ({ x: k.x, z: k.z, r: k.r, seed: k.seed })), pk: r.pickups.map((q) => ({ kind: q.kind, x: q.x, z: q.z, half: q.half })), trap: r.trap ? { x: r.trap.x, z: r.trap.z } : null }));
}
function applyRooms(snap) {
  const rs_ = snap.rooms.slice().sort((a, b) => (a.k[0] === 'p') - (b.k[0] === 'p')), cur = snap.cur;
  for (const o of rs_) {
    let r = roomByKey(o.k); if (!r && o.k[0] === 'p') { const par = S.dungeon.list.find((q) => q.secret && q.secret.open); r = par && par.purg; } if (!r) continue;
    r.visited = o.v; r.seen = o.s; r.cleared = o.cl; r.rewarded = o.rw; r.state = o.st; r.rocks = o.rocks;
    if (o.sec && r.secret) { r.secret.open = o.sec.open; r.secret.hp = o.sec.hp; if (o.sec.open) { r.doors[r.secret.side] = true; r.purg = r.purg || makePurg(r); } }
    r.pedestals = o.ped.map(pedIn); if (r.type === 'treasure') r.pedGroup = r.pedestals; if (o.trap) r.trap = { x: o.trap.x, z: o.trap.z };
    const keep = S.room; S.room = r; r.pickups = []; for (const q of o.pk) { if (q.kind === 'ember') dropEmber(q.x, q.z); else dropHeart(q.x, q.z, q.half); } S.room = keep; if (o.k !== cur) for (const q of r.pickups) scene.remove(q.mesh);
  }
}
function snapshot() {
  if (!S.floor || P.dead || !S.dungeon || !S.room || S.timers.length || (S.state !== 'play' && S.state !== 'pause')) return null;
  return { v: 2, realm: S.realm, hard: S.hard, floor: S.floor, seed: S.floorSeed, cur: rkey(S.room), rooms: snapRooms(), px: P.x, pz: P.z,
    hp: P.st.hp, owned: P.owned, active: P.active && P.active.id, charge: P.charge, sins: P.sins, moon: P.moon, kills: S.kills, cleared: S.cleared, tally: S.tally,
    enemies: S.enemies.filter((e) => !e.dead).map((e) => ({ key: e.boss ? '@boss' : e.elite ? '@elite' : e.fid || e.type, x: e.x, z: e.z, hp: e.hp })), waves: S.waves, spawnT: S.spawnT, bossPending: S.bossPending };
}
function neighbour(r, d) {
  if (r.type === 'purgatory') return d in r.doors ? r.parent : null;
  if (r.secret && r.secret.open && d === r.secret.side) return r.purg;
  const [dx, dy] = DIRS[d]; return S.dungeon.rooms.get(`${r.gx + dx},${r.gy + dy}`);
}
function clearTransients() {
  if (S.room) for (const p of S.room.pickups) scene.remove(p.mesh);
  for (const e of S.enemies) scene.remove(e.mesh); clearCorpses(scene); S.enemies.length = 0; S.bolts.length = 0; S.eshots.length = 0; S.holes.length = 0; S.blasts.length = 0; fx.attract = null;
  endBeam(); for (const q of S.sparks) { scene.remove(q.m); q.ring.dead = true; } S.sparks.length = 0; for (const g of S.gibs) scene.remove(g.mesh); S.gibs.length = 0; for (const o of S.rings) o.dead = true; S.timers.length = 0; S.boss = null; S.bossPending = false;
}
// the basic monsters a floor draws from, plus the creatures of that circle or sphere (each listed twice, so they turn up often)
function poolHere() { const F = S.dungeon.F, extra = floorMonstersFor(S.realm, S.floor); return [...F.pool, ...extra, ...extra]; }
function enterRoom(r, from) {
  clearTransients(); S.saveT = 0.2; S.room = r; r.visited = true; r.seen = true; for (const d of Object.keys(r.doors)) { const o = neighbour(r, d); if (o) o.seen = true; }
  // offerings are made the first time you walk in
  if (r.type === 'treasure' && !r.rewarded) { r.rewarded = true; offerItems(r, 0); }
  if (r.type === 'devil' && !r.rewarded) { r.rewarded = true; offerDevil(r); }
  if (r.type === 'purgatory' && !r.rewarded) { r.rewarded = true; offerAltars(r); }
  buildRoom(r); for (const p of r.pickups) scene.add(p.mesh);
  { const hf = r.type === 'purgatory' ? PURG : S.dungeon.F; $('flname').textContent = hf.name; $('flsub').textContent = hf.sub; }
  S.beamT = r.type !== 'boss' && r.type !== 'purgatory' && Math.random() < 0.1 ? rnd(6, 18) : Infinity; // moonlight is rare: about one room in ten
  const pos = { N: [0, -H / 2 + 1.9], S: [0, H / 2 - 1.9], W: [-W / 2 + 1.9, 0], E: [W / 2 - 1.9, 0] }; // `from` is the door you came in by: arrive just inside it (leave by N, appear at the next room's S door)
  const at = S.restore ? [S.restore.px, S.restore.pz] : from ? pos[from] : [0, 2]; P.x = at[0]; P.z = at[1]; P.vx = P.vz = 0; P.shieldNow = P.st.shield;
  if ((r.type === 'combat' || r.type === 'boss') && !r.cleared) {
    r.state = 'fight'; S.waves = r.type === 'boss' ? [] : waves(depth(), S.rng, poolHere()); S.spawnT = r.type === 'boss' ? 2.2 : 0.7; S.bossPending = r.type === 'boss';
    if (r.elite && S.waves.length) S.waves[S.waves.length - 1].unshift('@elite');
    if (S.restore) { const q = S.restore; S.waves = q.waves || []; S.spawnT = q.spawnT || 0.5; S.bossPending = !!q.bossPending; for (const o of q.enemies) { const e = spawnEnemy(o.key, o.x, o.z); e.x = o.x; e.z = o.z; e.hp = o.hp; } }
    else if (r.type === 'boss') { const F = S.dungeon.F; banner(`${F.boss.name}<small>${F.boss.sub}</small>`); sfx.horn(); setTimeout(sfx.roar, 500); }
    if (P.st.bleed && P.st.hp > 2 && !S.restore) { P.st.hp -= 1; S.hurtT = 0.4; callout('The wound opens', SINS.violence.col); }
  } else r.state = 'clear';
  drawMap();
}
function offerItems(r, row = 0) {
  const have = [...P.owned, P.active ? P.active.id : ''], xs = [-6.5, 0, 6.5];
  const items = S.realm === 'paradiso' ? [...offer(S.rng, have, 2), ...offerFrom(S.rng, HEAVEN, have, 1)] : offer(S.rng, have, 3);
  r.pedestals = items.map((it, i) => ({ item: it, x: xs[i], z: row, taken: false })); r.pedGroup = r.pedestals;
}

function offerDevil(r) {
  const items = offerFrom(S.rng, DEVIL, P.owned, 2), xs = [-4.5, 4.5]; r.pedestals = items.map((it, i) => ({ item: it, x: xs[i], z: 0, taken: false }));
}
function offerAltars(r) {
  const devils = P.owned.filter((id) => byId[id].devil), heav = offerFrom(S.rng, HEAVEN, P.owned, 1)[0] || HEAVEN[1];
  const dim = '#6a6a78', list = [
    { id: 'altar_purify', altar: 'purify', name: 'Purify', col: P.sins.length ? '#bfe8ff' : dim, sides: 6, disabled: !P.sins.length, desc: P.sins.length ? `Wash away what hell put on you: ${P.sins.map((k) => SINS[k].name).join(', ')}.` : 'You carry nothing that hell put on you.' },
    { id: 'altar_repent', altar: 'repent', name: 'Repent', col: devils.length ? '#ffe8b0' : dim, sides: 5, disabled: !devils.length, desc: devils.length ? `Give back ${devils.map((id) => byId[id].name).join(', ')}. Each returns as a heart.` : 'You have made no bargains.' },
    { id: 'altar_ascend', altar: 'ascend', name: `Ascend: ${heav.name}`, col: heav.col, sides: heav.sides, pick: heav, desc: heav.desc },
  ], xs = [-6.5, 0, 6.5]; r.pedestals = list.map((it, i) => ({ item: it, x: xs[i], z: -1, taken: false }));
}
function makePurg(r) {
  const [dx, dy] = DIRS[r.secret.side], p = { gx: r.gx + dx, gy: r.gy + dy, type: 'purgatory', doors: { [OPP[r.secret.side]]: true }, visited: false, seen: true, cleared: true, state: 'clear', rocks: [], blood: [], pickups: [], pedestals: [], parent: r, dist: 99 };
  S.dungeon.list.push(p); return p;
}
function hitSecret(x, z, rad, dmg) {
  const r = S.room, k = r && r.secret; if (!k || k.open) return false; const c = { N: [0, -H / 2], S: [0, H / 2], W: [-W / 2, 0], E: [W / 2, 0] }[k.side];
  if (Math.hypot(x - c[0], z - c[1]) > rad + 1.9) return false; k.hp -= dmg; k.flash = 0.15; for (let i = 0; i < 6; i++) spark(c[0] + rs(1.5), 1.2 + rnd(1.5), c[1] + rs(1.5), rs(4), rnd(1, 5), rs(4), [0.8, 0.75, 0.7], 0.5, -12);
  if (k.hp <= 0) { k.open = true; r.doors[k.side] = true; r.purg = r.purg || makePurg(r); shake(0.8); sfx.slam(); callout('A way opens', '#fff0c0'); for (let i = 0; i < 50; i++) spark(c[0] + rs(2), 0.5 + rnd(2.5), c[1] + rs(2), rs(8), rnd(2, 9), rs(8), [0.7, 0.65, 0.6], 1, -16); for (let i = 0; i < 20; i++) mote(c[0] + rs(2), 1 + rnd(2), c[1] + rs(2), rgb('#fff0c0', 2), 1.2, 1.5); buildRoom(r); drawMap(); }
  return true;
}

// ───────────────────────── damage, death ─────────────────────────
const C = { P, S, W, H, scene, fx: FX, sfx, shot: eshot, spawn: spawnEnemy, shake, callout, splash };
function spawnEnemy(type, x, z) {
  const boss = type === '@boss', elite = type === '@elite', fm = FLOOR_BY_ID[type], Fd = S.dungeon.F, hpMul = (1 + 0.2 * (depth() - 1)) * (S.hard ? 1.45 : 1);
  const e = boss ? makeBoss(Fd.boss, C, S.hard ? 1.35 : 1) : elite ? createElite(ELITE_BY_REALM[S.realm], x, z, hpMul) : createEnemy(fm ? fm.base : type, x, z, hpMul);
  if (fm) { e.fid = fm.id; if (!e.name) e.name = fm.name; }
  if (elite && !S.restore) { callout(`${e.name} stirs`, e.elite.glow); banner(`${e.name}<small>an elite: it will drop a ${S.realm === 'paradiso' ? 'blessing' : 'bargain'}</small>`); sfx.elite(); }
  if (!boss && !elite && !fm && Fd.tint) { const t = new THREE.Color(...Fd.tint); e.mesh.traverse((o) => { if (o.isMesh && o.material.userData.base && o.material.color) o.material.color.multiply(t); }); }
  if (!boss) { e.x = x; e.z = z; for (let i = 0; i < 12; i++) { if (!S.room.rocks.some((k) => Math.hypot(e.x - k.x, e.z - k.z) < k.r + e.r)) break; e.x = rnd(-W / 2 + 2, W / 2 - 2); e.z = rnd(-H / 2 + 2, H / 2 - 2); } }
  // an authored model, if one was supplied, replaces the placeholder body
  { const key = boss ? `boss_${Fd.boss.id}` : elite ? `elite_${e.elite.id}` : fm ? `floor_${fm.id}` : `monster_${type}`, a = (boss && (e.fitBase = (BOSSES.find((b) => b.id === Fd.boss.id) || {}).r || e.r), attachActor(e, key, { fit: boss || elite ? e.r : 0 }));
    if (a && !boss && !elite && !fm && Fd.tint) a.setTint(Fd.tint); }
  e.id = ++S.nid; e.sp = boss ? 1.2 : 0.55; scene.add(e.mesh); S.enemies.push(e); if (!e.custom) { e.mesh.position.x = e.x; e.mesh.position.z = e.z; }
  for (let i = 0; i < 10; i++) spark(e.x, 0.3, e.z, rs(4), rnd(1, 5), rs(4), [0.5, 0.05, 0.12], 0.6, -10); puff(e.x, 0.6, e.z, [0.2, 0.04, 0.08], 0.3, [1, 3], 0.9, 1);
  if (boss) { S.boss = e; e.sp = 1.2; } if (elite && !S.restore) { callout(e.name, e.elite.glow); sfx.roar(); } return e;
}
function eshot(x, z, vx, vz, o = {}) { attackNear(S.enemies, x, z); let by = 'the dark', bd = 1e9; for (const q of S.enemies) { if (q.dead) continue; const d = (q.x - x) ** 2 + (q.z - z) ** 2; if (d < bd) { bd = d; by = nameOf(q); } } if (S.hard) { vx *= 1.12; vz *= 1.12; } S.eshots.push({ by, x, z, vx, vz, life: o.life ?? 5, dmg: o.dmg ?? 2, r: o.r ?? 0.42, col: o.col ?? [1, 0.3, 0.42] }); }
function splash(x, z, r, dmg) { for (let i = 0; i < 18; i++) spark(x, 0.4, z, rs(5), rnd(2, 8), rs(5), [0.5, 0.75, 1], 0.7, -16); puff(x, 0.5, z, [0.4, 0.6, 0.9], 0.3, [1, 2.6], 0.7, 1); sigil(x, z, r * 1.2, '#78b0ff', 6, 0.35, { spin: 3, from: 0.3, inner: false }); if (Math.hypot(P.x - x, P.z - z) < r + 0.5) hurtPlayer(dmg); }

function hurtPlayer(d, by) {
  if (P.inv > 0 || P.dead || S.state !== 'play') return; P.inv = P.st.invT; shake(0.5); S.hurtT = 0.5; if (wz.hurt) wz.hurt(); d += P.st.takeExtra;
  if (P.shieldNow > 0) { P.shieldNow--; callout('Blocked', '#b8c8ff'); sfx.pick(); for (let i = 0; i < 16; i++) mote(P.x + rs(0.8), 1 + rnd(2), P.z + rs(0.8), rgb('#b8c8ff', 1.8), 0.7, 1); return; }
  P.st.hp -= d; if (by) S.killer = by; sfx.hurt(); for (let i = 0; i < 16; i++) spark(P.x, 1.6, P.z, rs(8), rnd(2, 8), rs(8), [1, 0.15, 0.15], 0.6, -12);
  if (P.st.thorns) { sigil(P.x, P.z, 6, '#ff9a40', 7, 0.5, { spin: 2, from: 0.3 }); for (const e of S.enemies) if (!e.dead && Math.hypot(e.x - P.x, e.z - P.z) < 6 + e.r) damageEnemy(e, 10 * P.st.thorns); for (let i = 0; i < 30; i++) flame(P.x + rs(5), 0.4, P.z + rs(5), { size: [0.9, 0.3], life: 0.5, vy: 3 }); }
  if (P.st.hp <= 0) die();
}
function itemIcons(el, ids) { el.innerHTML = ''; for (const id of ids) { const it = byId[id]; el.appendChild(icon(it)); } }
function die() {
  P.dead = true; S.state = 'dead'; wiz.visible = false; reticle.visible = false; sfx.roar(); clearRun(); meta.runs++;
  for (let i = 0; i < 60; i++) spark(P.x, 1.6, P.z, rs(10), rnd(2, 12), rs(10), [1, 0.15, 0.15], 1, -14); for (let i = 0; i < 12; i++) gib(P.x, 1.5, P.z, '#d8c0a0', 8); for (let i = 0; i < 6; i++) splat(P.x + rs(2), P.z + rs(2), rnd(1, 2));
  const para = S.realm === 'paradiso', ids = P.owned.concat(P.active ? [P.active.id] : []);
  $('sum').innerHTML = `Slain by <b>${S.killer || 'the dark'}</b><br>${S.dungeon.F.name}, ${para ? 'sphere' : 'circle'} ${S.floor} of 9 &nbsp;·&nbsp; ${S.cleared} rooms cleared &nbsp;·&nbsp; ${S.kills} slain`;
  itemIcons($('sumitems'), ids);
  const tally = Object.entries(S.tally).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([n, c]) => `${n} ×${c}`).join(' · '), sins = P.st.sins.map((k) => SINS[k].name).join(', ');
  $('sumdet').innerHTML = `<b>Build</b> ${ids.length ? ids.map((id) => byId[id].name).join(', ') : 'nothing'}${sins ? `<br><b>Marked</b> ${sins}` : ''}<br><b>Slain</b> ${tally || 'nothing'}<br><b>Best</b> ${para ? 'sphere' : 'circle'} ${meta.best[S.realm]}`;
  const fresh = newlyOpen(byId); $('sumnew').innerHTML = fresh.length ? `Unlocked: ${fresh.join(' · ')}` : ''; saveMeta();
  setTimeout(() => $('dead').classList.add('on'), 350);
}
function win() {
  S.state = 'win'; const para = S.realm === 'paradiso', hardInf = !para && S.hard; clearRun(); meta.runs++; if (para) meta.wins.paradiso++; else { meta.wins.inferno++; if (S.hard) meta.wins.hard++; } { const f = newlyOpen(byId); if (f.length) setTimeout(() => callout(`Unlocked: ${f.join(' · ')}`, '#8affb0'), 600); } saveMeta(); if (hardInf) save('wd_paradiso', '1');
  $('wintitle').textContent = para ? 'The light is out' : 'You have walked all nine circles';
  $('wintext').textContent = para ? 'The last sphere is empty, and the empty is quiet. Something that was singing has stopped. You were not sure it was a song.' : hardInf ? 'The ice holds. Behind the one who kept it there, a stair goes up, and it is not the one you came down. Something above is awake, and it is warm.' : 'You stand at the bottom, and the cold is quiet. Beat it on Hard, and the stair behind it will open.';
  $('sum2').innerHTML = `${S.cleared} rooms cleared &nbsp;·&nbsp; ${S.kills} slain`; itemIcons($('sumitems2'), P.owned.concat(P.active ? [P.active.id] : [])); $('ascend').style.display = hardInf ? '' : 'none'; $('win').classList.add('on');
}
function ascend() { if (S.state !== 'win') return; $('win').classList.remove('on'); S.realm = 'paradiso'; P.sins = []; rebuildStats(); S.state = 'play'; loadFloor(1); }

function damageEnemy(e, amt) {
  if (e.dead || e.sp > 0) return false;
  if (e.invuln) { for (let i = 0; i < 4; i++) spark(e.x, 1, e.z, rs(4), rnd(1, 4), rs(4), [0.8, 0.8, 0.9], 0.3, -10); return false; }
  if (e.dmgMul) amt *= e.dmgMul(e); e.hp -= amt; e.flash = 0.12; if (!S.tearHit) sfx.hit();
  if (e.boss && Math.random() < 0.3) { splat(e.x + rs(e.r), e.z + rs(e.r), rnd(0.4, 0.9)); spark(e.x + rs(e.r), 2, e.z + rs(e.r), rs(5), rnd(2, 7), rs(5), [0.7, 0.05, 0.1], 0.6, -14); }
  if (e.hp <= 0) kill(e); return true;
}
function ignite(e, dps) { if (e.boss) dps *= 0.6; e.burn = 3; e.bdps = Math.max(e.bdps, dps); }
function freeze(e, t) { e.frozen = Math.max(e.frozen, t * e.frz); if (e.frozen > 0 && !e.ice) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: '#bfe6ff', emissive: '#4a90d0', emissiveIntensity: 0.8, transparent: true, opacity: 0.5, roughness: 0.1, flatShading: true })); m.scale.setScalar(e.r * 1.25); m.position.y = e.fly ? (e.lift || 1.5) : e.r * 0.9; e.mesh.add(m); e.ice = m; } }
function gib(x, y, z, color, speed = 7) { if (S.gibs.length > 70) { const o = S.gibs.shift(); scene.remove(o.mesh); } const m = makeGib(color); m.position.set(x, y, z); scene.add(m); const a = rnd(6.283), s = rnd(2, speed); S.gibs.push({ mesh: m, vx: Math.cos(a) * s, vy: rnd(4, 11), vz: Math.sin(a) * s, t: 0, landed: false, spin: [rs(8), rs(8), rs(8)] }); }

function kill(e, quiet = false) {
  if (e.dead) return; e.dead = true; S.kills++; meta.kills++; { const nm = nameOf(e); S.tally[nm] = (S.tally[nm] || 0) + 1; } if (!leaveCorpse(e)) scene.remove(e.mesh); const big = e.boss ? 6 : e.r > 1.1 ? 2 : 1, col = e.gib || '#c88a80';
  for (let i = 0; i < 14 * big; i++) { const a = rnd(6.283), s = rnd(3, 11) * (e.boss ? 1.5 : 1); spark(e.x, 0.8 + rnd(e.r), e.z, Math.cos(a) * s, rnd(2, 10), Math.sin(a) * s, [0.7, 0.04, 0.09], rnd(0.5, 1.1), -14); }
  for (let i = 0; i < 3 * big; i++) gib(e.x + rs(e.r * 0.5), 0.8 + rnd(e.r), e.z + rs(e.r * 0.5), col, e.boss ? 13 : 8);
  for (let i = 0; i < 1 + big; i++) splat(e.x + rs(e.r), e.z + rs(e.r), rnd(0.5, 1.2) * (e.boss ? 1.8 : 1)); puff(e.x, 1, e.z, [0.25, 0.04, 0.08], 0.32, [e.r, e.r * 3], 1, 1); sfx.kill();
  if (!quiet) {
    if (e.onDeath) e.onDeath(e, C);
    if (e.elite) eliteDrop(e);
    if (P.st.siphon && Math.random() < 0.09 * P.st.siphon) heal(1);
    if (P.st.frenzy) P.frenzyT = 2.2;
    if (P.st.boom && !e.boss) boom(e.x, e.z, 3.4 + e.r * 0.5, 6 + P.st.dmg * 1.5, true);
    if (!e.boss && Math.random() < (S.hard ? 0.025 : 0.05)) dropHeart(e.x, e.z, true);
  }
  if (e.owner) childDied(e.owner, e);
  if (e.boss) bossDied(e);
}
// the elite's reward: one devil item in hell, one angel's in heaven, on a pedestal where it fell
function eliteDrop(e) {
  const r = S.room, pool = S.realm === 'paradiso' ? HEAVEN : DEVIL, it = offerFrom(S.rng, pool, P.owned, 1)[0]; if (!it || !r) return;
  const p = { item: it, x: clamp(e.x, -W / 2 + 3, W / 2 - 3), z: clamp(e.z, -H / 2 + 3, H / 2 - 3), taken: false }; r.pedestals.push(p); makePedestal(p);
  callout(`${e.name} falls`, e.elite.glow); sfx.pick(); shake(0.8);
}
function boom(x, z, r, dmg, small = false) { sigil(x, z, r, COL.boom, 8, 0.45, { spin: 3, from: 0.3, inner: false }); for (let i = 0; i < (small ? 18 : 60); i++) { const a = rnd(6.283), s = rnd(2, r * 3); spark(x, 1, z, Math.cos(a) * s, rnd(2, 10), Math.sin(a) * s, rgb(COL.boom, 1.6), rnd(0.4, 0.9), -14); } for (let i = 0; i < (small ? 6 : 24); i++) flame(x + rs(r * 0.5), 0.5, z + rs(r * 0.5), { size: [1.2, 0.3], life: 0.5, vy: 5, s: 4 }); glow(x, 1.5, z, rgb(COL.boom, 1.4), r * 1.2, 0.2); hitSecret(x, z, r, 40); for (const e of [...S.enemies]) if (!e.dead && Math.hypot(e.x - x, e.z - z) < r + e.r) damageEnemy(e, dmg); }
function heal(h) { const a = h * P.st.healK + P.hacc, w = Math.floor(a); P.hacc = a - w; P.st.hp = Math.min(P.st.maxHp, P.st.hp + w); for (let i = 0; i < 10; i++) mote(P.x + rs(0.8), 1 + rnd(2), P.z + rs(0.8), rgb('#ff8a8a', 1.8), 0.8, 2); }
const heartGeo = (() => { const s = new THREE.Shape(); s.moveTo(0, 0.35); s.bezierCurveTo(0, 0.6, -0.5, 0.65, -0.5, 0.25); s.bezierCurveTo(-0.5, -0.1, -0.1, -0.2, 0, -0.5); s.bezierCurveTo(0.1, -0.2, 0.5, -0.1, 0.5, 0.25); s.bezierCurveTo(0.5, 0.65, 0, 0.6, 0, 0.35); return new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }); })();
function dropHeart(x, z, half) { const r = S.room; const m = new THREE.Mesh(heartGeo, new THREE.MeshStandardMaterial({ color: '#e8303c', emissive: '#a01020', emissiveIntensity: 0.9, roughness: 0.3 })); m.scale.setScalar(half ? 0.9 : 1.3); m.position.set(x, 0.9, z); m.rotation.x = -0.5; scene.add(m); r.pickups.push({ x, z, half, mesh: m, t: 0 }); }
function dropEmber(x, z) { const r = S.room, m = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), new THREE.MeshStandardMaterial({ color: P.active.col, emissive: P.active.col, emissiveIntensity: 1.4, roughness: 0.3 })); m.position.set(x, 0.9, z); scene.add(m); r.pickups.push({ x, z, kind: 'ember', mesh: m, t: 0 }); }
function bossDied(e) {
  meta.bosses++; saveMeta(); S.ts = 0.3; S.tsT = 1.1; shake(2); sfx.boom(); sfx.roar(); callout(e.name + ' dies', '#ffd98a');
  for (const o of [...S.enemies]) if (o !== e && !o.dead) kill(o, true);
  boom(e.x, e.z, e.r * 2.2, 0, true); for (let i = 0; i < 90; i++) { const a = rnd(6.283), s = rnd(4, 18); spark(e.x, 1 + rnd(3), e.z, Math.cos(a) * s, rnd(3, 18), Math.sin(a) * s, [0.75, 0.04, 0.08], rnd(0.8, 1.8), -16); }
  S.timers.push({ t: 1.6, fn() { const r = S.room; clearRoom(true); offerItems(r, 2.5); buildRoomPedestalsOnly(r); sfx.pick(); const F = S.dungeon.F; if (S.realm === 'inferno' && F.sin && Math.random() < (S.hard ? 0.7 : 0.45)) afflict(F.sin); } });
}
function buildRoomPedestalsOnly(r) { for (const p of r.pedestals) if (!p.mesh) makePedestal(p); }
function clearRoom(boss = false) {
  const r = S.room; r.cleared = true; r.state = 'clear'; S.cleared++; sfx.clear();
  if (P.active) { P.charge = Math.min(need(), P.charge + (boss ? 2 : 1)); if (P.charge >= need()) { sfx.ready(); callout(P.active.name + ' ready', P.active.col); } }
  if (!boss && Math.random() < (S.hard ? 0.18 : 0.3)) { if (P.st.hp < P.st.maxHp || !P.active || P.charge >= need()) dropHeart(rnd(-3, 3), rnd(-2, 2), Math.random() < 0.7); else dropEmber(rnd(-3, 3), rnd(-2, 2)); }
  else if (!boss && P.active && P.charge < need() && Math.random() < 0.18) dropEmber(rnd(-3, 3), rnd(-2, 2));
  drawMap();
}

// ───────────────────────── items and spells ─────────────────────────
function takeItem(p) {
  const it = p.item, r = S.room; sfx.pick(); if (wz.pickup) wz.pickup(); let full = false;
  if (it.altar) {
    if (it.altar === 'purify') { P.sins = []; rebuildStats(); callout('Purified', '#bfe8ff'); sigil(P.x, P.z, 7, '#bfe8ff', 6, 1.2, { spin: 0.8, from: 0.3 }); }
    else if (it.altar === 'repent') { const n = P.owned.filter((id) => byId[id].devil).length; P.owned = P.owned.filter((id) => !byId[id].devil); for (let i = 0; i < n; i++) P.owned.push('penance'); rebuildStats(); P.st.hp = Math.min(P.st.maxHp, P.st.hp + 2 * n); callout('Repentance', '#ffe8b0'); sigil(P.x, P.z, 7, '#ffe8b0', 5, 1.2, { spin: -0.8, from: 0.3 }); }
    else { const h = it.pick; P.owned.push(h.id); rebuildStats(h.id === 'grace'); sigil(P.x, P.z, 7, '#ffffff', h.sides, 1.2, { spin: 0.8, from: 0.3 }); }
    for (let i = 0; i < 70; i++) mote(P.x + rs(1.4), 0.5 + rnd(3.5), P.z + rs(1.4), rgb(it.col, 2), rnd(0.8, 1.8), rnd(1, 4));
  } else {
    if (it.active) { P.active = it; P.charge = it.charge + P.st.chargeExtra; } else { P.owned.push(it.id); full = it.id === 'heart' || it.id === 'grace'; rebuildStats(full); }
  }
  banner(`${it.name}<small>${it.desc}</small>`);
  for (let i = 0; i < 40; i++) mote(p.x + rs(1), 1 + rnd(2), p.z + rs(1), rgb(it.col, 2), rnd(0.6, 1.3), rnd(1, 4));
  for (const q of r.pedestals) { if (q.mesh) { roomGroup.remove(q.mesh); if (q !== p) for (let i = 0; i < 16; i++) spark(q.x, 1.5, q.z, rs(5), rnd(1, 6), rs(5), rgb(q.item.col, 1.6), 0.7, -10); } }
  r.pedestals = []; S.tipFor = null; $('tip').classList.remove('on');
  if (r.type === 'boss') { if (S.floor >= REALMS[S.realm].length) S.timers.push({ t: 2.2, fn: win }); else { r.trap = { x: 0, z: -5.5 }; makeTrap(r); for (let i = 0; i < 30; i++) spark(0, 0.3, -5.5, rs(4), rnd(2, 8), rs(2), [1, 0.4, 0.2], 0.8, -10); sfx.door(); } }
  renderItems(); renderActive();
}
function useActive() {
  if (S.state !== 'play' || !P.active || P.charge < need()) return; const a = P.active; P.charge = 0; renderActive(); if (wz.castBook) wz.castBook();
  if (a.id === 'frostnova') {
    const r = 10; sfx.frost(); shake(0.3); sigil(P.x, P.z, r, COL.frost, 6, 0.9, { spin: -1.2, from: 0.15 }); const c = rgb(COL.frost, 1.6);
    for (let i = 0; i < 80; i++) { const an = rnd(6.283), s = rnd(r * 0.5, r * 1.5); fx.spawn({ kind: 3, x: P.x, y: 0.8 + rnd(1.5), z: P.z, vx: Math.cos(an) * s, vy: rnd(0.5, 3), vz: Math.sin(an) * s, life: rnd(0.6, 1.1), size: [0.3, 0.08], colour: c, drag: 2.2 }); }
    for (let i = 0; i < 20; i++) { const an = rnd(6.283), s = rnd(r * 0.4, r * 1.2); fx.spawn({ kind: 2, x: P.x, y: 0.6, z: P.z, vx: Math.cos(an) * s, vy: 0.4, vz: Math.sin(an) * s, life: 1.0, size: [1, 3.4], colour: [0.62, 0.8, 1], alpha: 0.3, drag: 2.4 }); }
    for (const e of S.enemies) { if (e.dead || e.sp > 0) continue; const d = Math.hypot(e.x - P.x, e.z - P.z) - e.r; if (d > r) continue; damageEnemy(e, 6); if (!e.dead) freeze(e, 3.2); }
    for (let i = S.eshots.length - 1; i >= 0; i--) if (Math.hypot(S.eshots[i].x - P.x, S.eshots[i].z - P.z) < r) { for (let k = 0; k < 4; k++) mote(S.eshots[i].x, 1, S.eshots[i].z, c, 0.5, 1); S.eshots.splice(i, 1); }
  } else if (a.id === 'void') { const [x, z] = aimPoint(); S.holes.push({ x, z, r: 8.5, t: 0, dur: 2.5, big: true }); sfx.void(); }
  else if (a.id === 'cataclysm') { const [x, z] = aimPoint(), r = 7; const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(COL.boom).multiplyScalar(1.4), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); disc.rotation.x = -Math.PI / 2; disc.position.set(x, 0.07, z); disc.scale.setScalar(r); scene.add(disc); S.blasts.push({ x, z, r, t: 0, delay: 1.1, disc, ring: sigil(x, z, r, COL.boom, 8, 1.1, { spin: 2.4, from: 1.25, fade: false }) }); sfx.charge(); }
  else if (a.id === 'lantern') { heal(2); sfx.boom(); shake(0.5); sigil(P.x, P.z, 14, COL.blood, 5, 0.8, { spin: 1, from: 0.2 }); for (let i = 0; i < 80; i++) flame(P.x + rs(10), 0.4, P.z + rs(7), { size: [1, 0.3], life: 0.6, vy: 4, s: 4 }); for (const e of [...S.enemies]) if (!e.dead && e.sp <= 0) { damageEnemy(e, 14); if (!e.dead) ignite(e, 4); } }
  P.orb.set(a.col);
}

// ───────────────────────── aiming and shooting ─────────────────────────
const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.4), aimV = new THREE.Vector3(), ndc = new THREE.Vector2(); let aimOverride = null;
function aimPoint() { if (aimOverride) return aimOverride; ndc.set((mouse.x / innerWidth) * 2 - 1, -(mouse.y / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera); if (!ray.ray.intersectPlane(plane, aimV)) aimV.set(P.x, 0, P.z + 3); return [clamp(aimV.x, -W / 2 + 1, W / 2 - 1), clamp(aimV.z, -H / 2 + 1, H / 2 - 1)]; }
function fire(dx, dz) {
  const st = P.st, n = st.multi, base = Math.atan2(dz, dx) + (st.wild ? rs(0.3) : 0); S.shots++;
  const mk = (a, back) => { const c = Math.cos(a), s = Math.sin(a), seed = st.seed && S.shots % 6 === 0; S.bolts.push({ x: P.x + c * 1.0, z: P.z + s * 1.0, vx: c * st.shotSpeed, vz: s * st.shotSpeed, life: st.range * (back ? 0.9 : 1), dmg: st.dmg, r: 0.42 * st.size, pierce: st.pierce, hit: new Set(), bounce: st.bounce, homing: st.homing, spectral: st.spectral, chill: st.chill, burn: st.burn, chain: st.chain, seed, size: st.size }); };
  for (let i = 0; i < n; i++) mk(base + (i - (n - 1) / 2) * st.spread + rs(0.02)); if (st.backshot) mk(base + Math.PI);
  P.orb.set(COL.fire); wz.cast(); sfx.shoot(); for (let i = 0; i < 3; i++) flame(P.x + dx, 2.8, P.z + dz, { size: [0.5, 0.15], life: 0.25, vy: 1, s: 1.4 });
}
function shatterFx(e) { const c = rgb(COL.frost, 1.8); for (let k = 0; k < 28; k++) { const a = rnd(6.283), s = rnd(4, 12); spark(e.x, 1 + rnd(e.r), e.z, Math.cos(a) * s, rnd(1, 9), Math.sin(a) * s, c, rnd(0.5, 1), -14); } sigil(e.x, e.z, 3.4, COL.frost, 6, 0.4, { spin: 3, from: 0.2, inner: false }); sfx.shatter(); callout('Shatter', COL.frost); if (e.ice) { e.mesh.remove(e.ice); e.ice = null; } e.frozen = 0; for (const o of S.enemies) if (!o.dead && o !== e && Math.hypot(o.x - e.x, o.z - e.z) < 3.4) damageEnemy(o, 3 + P.st.dmg * 0.5); }
function updateBolts(dt) {
  for (let i = S.bolts.length - 1; i >= 0; i--) {
    const b = S.bolts[i]; let gone = false;
    if (b.homing) { let best = null, bd = 144; for (const e of S.enemies) { if (e.dead || e.sp > 0) continue; const d = (e.x - b.x) ** 2 + (e.z - b.z) ** 2; if (d < bd) { bd = d; best = e; } } if (best) { const sp = Math.hypot(b.vx, b.vz), cur = Math.atan2(b.vz, b.vx), want = Math.atan2(best.z - b.z, best.x - b.x), d = Math.atan2(Math.sin(want - cur), Math.cos(want - cur)), na = cur + clamp(d, -b.homing * 3.2 * dt, b.homing * 3.2 * dt); b.vx = Math.cos(na) * sp; b.vz = Math.sin(na) * sp; } }
    b.x += b.vx * dt; b.z += b.vz * dt; b.life -= dt;
    const col = b.chill ? [0.55, 0.8, 1] : [1, 1, 1];
    flame(b.x, 1.6, b.z, { size: [0.6 * b.size, 0.15], life: 0.25, vy: 0.4, s: 0.4, col }); glow(b.x, 1.6, b.z, b.chill ? [0.3, 0.55, 1] : [1, 0.5, 0.2], 1.4 * b.size, 0.06); if (Math.random() < 0.4) spark(b.x, 1.6, b.z, rs(2), rnd(0.5, 3), rs(2), b.chill ? [0.5, 0.8, 1] : [1, 0.6, 0.2], 0.4, -6);
    if (b.life <= 0) gone = true;
    if (Math.abs(b.x) > W / 2 - 0.3 || Math.abs(b.z) > H / 2 - 0.3) { if (b.bounce > 0) { if (Math.abs(b.x) > W / 2 - 0.3) { b.vx *= -1; b.x = clamp(b.x, -W / 2 + 0.3, W / 2 - 0.3); } if (Math.abs(b.z) > H / 2 - 0.3) { b.vz *= -1; b.z = clamp(b.z, -H / 2 + 0.3, H / 2 - 0.3); } b.bounce--; b.hit.clear(); } else gone = true; }
    if (!gone && hitSecret(b.x, b.z, 0.3, b.dmg)) gone = true;
    if (!gone && !b.spectral) for (const k of S.room.rocks) if ((k.x - b.x) ** 2 + (k.z - b.z) ** 2 < (k.r + b.r * 0.6) ** 2) { gone = true; for (let n = 0; n < 5; n++) spark(b.x, 1.4, b.z, rs(4), rnd(1, 4), rs(4), [0.6, 0.55, 0.5], 0.4, -10); break; }
    if (!gone) for (const e of S.enemies) {
      if (e.dead || e.sp > 0 || b.hit.has(e.id)) continue; const m = hitTest(e, b.x, b.z, b.r); if (!m) continue; b.hit.add(e.id);
      if (m < 0) { gone = true; for (let n = 0; n < 6; n++) spark(b.x, 1.5, b.z, rs(4), rnd(1, 4), rs(4), [0.8, 0.8, 0.9], 0.4, -10); break; }
      let amt = b.dmg * m; if (e.frozen > 0) { amt *= 1.7; shatterFx(e); }
      S.tearHit = true; damageEnemy(e, amt); S.tearHit = false; sfx.tear(b); if (!e.dead) { if (b.burn) ignite(e, 3 * b.burn); if (b.chill && Math.random() < b.chill) freeze(e, 1.6); if (!e.boss) { e.kx += (b.vx / P.st.shotSpeed) * 4.4; e.kz += (b.vz / P.st.shotSpeed) * 4.4; } }
      if (b.chain) { let o = null, od = 49; for (const q of S.enemies) { if (q === e || q.dead || q.sp > 0) continue; const d = (q.x - e.x) ** 2 + (q.z - e.z) ** 2; if (d < od) { od = d; o = q; } } if (o) { for (let n = 0; n < 10; n++) { const u = n / 10; spark(e.x + (o.x - e.x) * u + rs(0.3), 1.5, e.z + (o.z - e.z) * u + rs(0.3), 0, 0.5, 0, [0.7, 0.85, 1], 0.25, 0); } damageEnemy(o, b.dmg * 0.5 * b.chain); } }
      for (let k = 0; k < 5; k++) spark(b.x, 1.5, b.z, rs(7), rnd(1, 6), rs(7), [1, 0.62, 0.2], rnd(0.3, 0.6), -14); flame(b.x, 1.4, b.z, { size: [0.9, 0.25], life: 0.3 });
      if (b.pierce-- <= 0) { gone = true; break; }
    }
    if (gone) { if (b.seed) S.holes.push({ x: b.x, z: b.z, r: 4.5, t: 0, dur: 1.4, big: false }); S.bolts.splice(i, 1); }
  }
}

// ───────────────────────── enemies ─────────────────────────
function resolveRocks(ent, rad) { let hit = false; for (const k of S.room.rocks) { const dx = ent.x - k.x, dz = ent.z - k.z, m = rad + k.r * 0.92, d2 = dx * dx + dz * dz; if (d2 < m * m && d2 > 1e-6) { const d = Math.sqrt(d2); ent.x = k.x + (dx / d) * m; ent.z = k.z + (dz / d) * m; hit = true; } } return hit; }
const IDLE = new Set(['', 'walk', 'drift', 'crawl', 'weep', 'closed', 'hover', 'float', 'idle']);
function telegraph(e) { // the last half second before it strikes: a red glow gathers, and a ring marks the floor
  if (e.dead || e.frozen > 0) { e.tgOn = false; return; }
  const w = e.cd !== undefined && e.cd > 0 && e.cd < 0.5 ? e.cd : e.st !== undefined && e.st > 0 && e.st < 0.5 && IDLE.has(e.state || '') ? e.st : -1;
  if (w < 0) { e.tgOn = false; return; } const k = 1 - w / 0.5;
  glow(e.x, 0.3, e.z, [1, 0.25, 0.18], e.r * (1.6 + k * 1.4), 0.05 + k * 0.03);
  if (!e.tgOn) { e.tgOn = true; sigil(e.x, e.z, e.r * 1.7, '#ff5040', 6, 0.5, { spin: 4, from: 0.4, inner: false }); sfx.tick(); }
}
function updateEnemies(dt) {
  const r = S.room;
  for (const e of S.enemies) {
    if (e.dead) continue; e.t += dt;
    if (e.sp > 0) {
      e.sp -= dt; const v = e.vis || 1;
      if (e.actor) { if (!e.spawnPlayed) { e.spawnPlayed = true; e.actor.playOnce(e.boss ? (e.actor.has('intro') ? 'intro' : 'spawn') : 'spawn'); } e.mesh.scale.setScalar(v); driveActor(e, dt, false, P); }
      else if (!e.custom) { e.mesh.scale.setScalar(v * (0.3 + 0.7 * clamp(1 - e.sp / (e.boss ? 1.2 : 0.55), 0, 1))); if (e.sp <= 0) e.mesh.scale.setScalar(v); }
      continue;
    }
    if (e.flash > 0) { e.flash -= dt; flash(e.mesh, Math.max(0, e.flash) * 8); if (e.flash <= 0) flash(e.mesh, 0); }
    if (e.burn > 0) { e.burn -= dt; e.hp -= e.bdps * dt; if (Math.random() < dt * 9) flame(e.x + rs(e.r * 0.5), 0.6 + rnd(e.r), e.z + rs(e.r * 0.5), { size: [0.5, 0.15], life: 0.4, vy: 2.5 }); if (e.hp <= 0) { kill(e); continue; } }
    if (e.frozen > 0) { e.frozen -= dt; if (e.frozen <= 0 && e.ice) { e.mesh.remove(e.ice); e.ice = null; } }
    else { e.bumped = false; e.ai(e, dt, C); watch(e, C); if (e.boss || e.elite) telegraph(e); }
    if (!e.boss || e.type === 'gorge') { e.x += e.kx * dt; e.z += e.kz * dt; } e.kx *= Math.exp(-6 * dt); e.kz *= Math.exp(-6 * dt);
    if (!e.custom) {
      const lx = W / 2 - e.r * 0.8, lz = H / 2 - e.r * 0.8; if (Math.abs(e.x) > lx) { e.x = clamp(e.x, -lx, lx); e.bumped = true; } if (Math.abs(e.z) > lz) { e.z = clamp(e.z, -lz, lz); e.bumped = true; }
      if (!e.fly && r.rocks.length && resolveRocks(e, e.r)) e.bumped = true;
      e.mesh.position.x = e.x; e.mesh.position.z = e.z; e.mesh.rotation.y = e.face;
    }
    if (e.actor) driveActor(e, dt, e.frozen > 0, P);
    if (e.dmg && e.frozen <= 0 && P.inv <= 0 && hitTest(e, P.x, P.z, 0.55) !== 0) { hurtPlayer(e.dmg, nameOf(e)); const dx = P.x - e.x, dz = P.z - e.z, d = Math.hypot(dx, dz) || 1; P.vx += (dx / d) * 8; P.vz += (dz / d) * 8; }
  }
  // (they keep from standing in one another)
  const n = S.enemies.length;
  for (let i = 0; i < n; i++) { const a = S.enemies[i]; if (a.dead || a.boss || a.custom || a.sp > 0 || !a.speed) continue; for (let j = i + 1; j < n; j++) { const b = S.enemies[j]; if (b.dead || b.boss || b.custom || b.sp > 0 || !b.speed || a.fly !== b.fly) continue; const dx = b.x - a.x, dz = b.z - a.z, m = (a.r + b.r) * 0.8, d2 = dx * dx + dz * dz; if (d2 < m * m && d2 > 1e-6) { const d = Math.sqrt(d2), p = (m - d) / d * 0.5; a.x -= dx * p; a.z -= dz * p; b.x += dx * p; b.z += dz * p; } } }
  for (let i = S.enemies.length - 1; i >= 0; i--) if (S.enemies[i].dead) S.enemies.splice(i, 1);
}
function updateEShots(dt) {
  for (let i = S.eshots.length - 1; i >= 0; i--) {
    const s = S.eshots[i]; s.x += s.vx * dt; s.z += s.vz * dt; s.life -= dt; let gone = s.life <= 0 || Math.abs(s.x) > W / 2 + 0.5 || Math.abs(s.z) > H / 2 + 0.5;
    flame(s.x, 1.5, s.z, { size: [0.55, 0.15], life: 0.25, vy: 0.3, s: 0.3, col: s.col }); glow(s.x, 1.5, s.z, s.col, 1.5, 0.06);
    if (!gone) for (const k of S.room.rocks) if ((k.x - s.x) ** 2 + (k.z - s.z) ** 2 < (k.r * 0.9) ** 2) { gone = true; break; }
    if (!gone && P.inv <= 0 && (P.x - s.x) ** 2 + (P.z - s.z) ** 2 < (0.55 + s.r) ** 2) { hurtPlayer(s.dmg, s.by); gone = true; }
    if (!gone) for (const w of P.wisps) if ((w.x - s.x) ** 2 + (w.z - s.z) ** 2 < 0.8 ** 2) { gone = true; for (let k = 0; k < 6; k++) spark(s.x, 1.5, s.z, rs(5), rnd(1, 4), rs(5), [1, 0.8, 0.4], 0.4, -8); break; }
    if (gone) { if (s.life > 0) for (let k = 0; k < 4; k++) spark(s.x, 1.3, s.z, rs(3), rnd(0.5, 3), rs(3), s.col, 0.35, -8); S.eshots.splice(i, 1); }
  }
}
function updateHoles(dt) {
  for (let i = S.holes.length - 1; i >= 0; i--) {
    const h = S.holes[i]; h.t += dt; const first = S.holes[0] === h; if (first) fx.attract = { x: h.x, y: 1.5, z: h.z, pull: h.big ? 120 : 60, swirl: 0.55, kill: 0.9, range: h.r * 1.2 };
    if (!h.ring) h.ring = sigil(h.x, h.z, h.r, COL.sing, 7, h.dur, { spin: 1.4, from: 1, fade: false });
    glow(h.x, 1.6, h.z, [0.5, 0.25, 0.9], h.big ? 3.4 : 1.8, 0.1); for (let k = 0; k < (h.big ? 4 : 2); k++) { const a = rnd(6.283), rr = h.r * rnd(0.6, 1.1); fx.spawn({ kind: 3, x: h.x + Math.cos(a) * rr, y: 0.4 + rnd(2.5), z: h.z + Math.sin(a) * rr, life: 0.8, size: [0.28, 0.1], colour: rgb(COL.sing, 1.8), drag: 0 }); }
    for (const e of S.enemies) { if (e.dead || e.sp > 0) continue; const dx = h.x - e.x, dz = h.z - e.z, d = Math.hypot(dx, dz); if (d > h.r + e.r) continue; const w = e.boss ? 0.1 : e.r > 1.2 ? 0.5 : 1, pull = (13 + 10 * (1 - d / h.r)) * w; if (d > 0.9 && !e.custom) { e.x += (dx / d) * pull * dt; e.z += (dz / d) * pull * dt; } e.gather = 1.6; if (!e.boss || h.big) e.hp -= 8 * dt * (e.boss ? 0.4 : 1); if (e.hp <= 0) kill(e); }
    if (h.t >= h.dur) { const r = h.big ? 5.5 : 3, dmg = h.big ? 40 : 10; hitSecret(h.x, h.z, r, h.big ? 99 : 12); for (const e of [...S.enemies]) { if (e.dead || e.sp > 0) continue; const d = Math.hypot(e.x - h.x, e.z - h.z) - e.r; if (d > r) continue; let amt = dmg; if (e.frozen > 0) { amt *= 1.6; shatterFx(e); } damageEnemy(e, amt); if (!e.dead && !e.boss) { const dd = Math.hypot(e.x - h.x, e.z - h.z) || 1; e.kx += ((e.x - h.x) / dd) * 16; e.kz += ((e.z - h.z) / dd) * 16; } }
      const c = rgb(COL.sing, 1.8); for (let k = 0; k < (h.big ? 140 : 40); k++) { const a = rnd(6.283), s = rnd(6, 26); spark(h.x, 1.6, h.z, Math.cos(a) * s, rnd(-2, 12), Math.sin(a) * s, c, rnd(0.5, 1.3), -8); }
      sigil(h.x, h.z, r, COL.sing, 7, 0.6, { spin: -2, from: 0.2 }); glow(h.x, 1.6, h.z, [0.7, 0.4, 1], r * 1.4, 0.3); shake(h.big ? 0.7 : 0.2); if (h.big) sfx.boom(); S.holes.splice(i, 1); if (!S.holes.length) fx.attract = null; }
  }
}
function updateBlasts(dt) {
  for (let i = S.blasts.length - 1; i >= 0; i--) { const b = S.blasts[i]; b.t += dt; const u = b.t / b.delay;
    b.disc.material.opacity = 0.05 + 0.2 * u * u + 0.05 * Math.sin(S.t * 30) * u; b.disc.scale.setScalar(b.r * (0.2 + 0.8 * Math.min(1, u * 2)));
    if (Math.random() < dt * (30 + 120 * u)) { const a = rnd(6.283), rr = b.r * Math.sqrt(Math.random()); spark(b.x + Math.cos(a) * rr, 0.2, b.z + Math.sin(a) * rr, rs(1), rnd(5, 14) * (0.5 + u), rs(1), rgb(COL.boom, 2), rnd(0.5, 1), 2); }
    if (b.t >= b.delay) { scene.remove(b.disc); b.disc.material.dispose(); S.blasts.splice(i, 1);
      hitSecret(b.x, b.z, b.r, 99); let shat = 0, gath = 0; for (const e of [...S.enemies]) { if (e.dead || e.sp > 0) continue; const d = Math.hypot(e.x - b.x, e.z - b.z) - e.r; if (d > b.r) continue; let m = 1 - 0.4 * Math.max(0, d) / b.r; if (e.frozen > 0) { m *= 1.6; shat++; shatterFx(e); } if (e.gather > 0) { m *= 1.5; gath++; } damageEnemy(e, 90 * m); if (!e.dead) { ignite(e, 6); if (!e.boss) { const dd = Math.hypot(e.x - b.x, e.z - b.z) || 1; e.kx += ((e.x - b.x) / dd) * 12; e.kz += ((e.z - b.z) / dd) * 12; } } }
      for (let k = 0; k < 120; k++) flame(b.x + rs(b.r * 0.4), 0.5, b.z + rs(b.r * 0.4), { size: [rnd(1.2, 2.4), 0.3], life: rnd(0.5, 1.1), vy: rnd(4, 14), s: 8 }); for (let k = 0; k < 240; k++) { const a = rnd(6.283), s = rnd(8, b.r * 3.5); spark(b.x, 1, b.z, Math.cos(a) * s, rnd(6, 28), Math.sin(a) * s, rgb(COL.boom, 1.4), rnd(0.7, 1.8), -16); }
      glow(b.x, 2, b.z, rgb(COL.boom, 1.4), b.r * 1.1, 0.3); sigil(b.x, b.z, b.r, COL.boom, 8, 0.8, { spin: -1.5, from: 0.3 }); shake(1.2); sfx.boom(); if (shat && gath) callout('Cataclysm', '#ffffff'); }
  }
}
function updateWisps(dt) {
  const n = P.st.orbit; while (P.wisps.length < n) P.wisps.push({ x: P.x, z: P.z, cd: new Map() }); P.wisps.length = n;
  P.wisps.forEach((w, i) => { const a = S.t * 3.2 + (i / n) * 6.2832; w.x = P.x + Math.cos(a) * 2.5; w.z = P.z + Math.sin(a) * 2.5; glow(w.x, 1.6, w.z, [1, 0.75, 0.3], 1.5, 0.06); if (Math.random() < dt * 30) mote(w.x, 1.6, w.z, rgb('#ffd98a', 1.8), 0.5, 0.3); flame(w.x, 1.5, w.z, { size: [0.35, 0.1], life: 0.2, vy: 0.5, s: 0.2 });
    for (const e of S.enemies) { if (e.dead || e.sp > 0) continue; if (hitTest(e, w.x, w.z, 0.4) > 0 && (w.cd.get(e.id) || 0) < S.t) { w.cd.set(e.id, S.t + 0.35); damageEnemy(e, 3); } } });
}

// ───────────────────────── player ─────────────────────────
function limits() {
  const r = S.room, hw = DOOR / 2 - 0.45, open = r.state !== 'fight' && S.state === 'play'; let x0 = -W / 2 + 0.9, x1 = W / 2 - 0.9, z0 = -H / 2 + 0.9, z1 = H / 2 - 0.9;
  return { open, hw, x0, x1, z0, z1 };
}
function updatePlayer(dt) {
  const st = P.st, r = S.room; let mx = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0), mz = (keys.KeyS ? 1 : 0) - (keys.KeyW ? 1 : 0); const l = Math.hypot(mx, mz); if (l) { mx /= l; mz /= l; }
  const k = Math.min(1, dt * (st.slick ? 2.4 : 12)); P.vx += (mx * st.speed - P.vx) * k; P.vz += (mz * st.speed - P.vz) * k; P.x += P.vx * dt; P.z += P.vz * dt;
  resolveRocks(P, 0.62);
  const { open, hw, x0, x1, z0, z1 } = limits(); let go = null;
  // (walls, and the doorways through them)
  const inN = open && r.doors.N && Math.abs(P.x) < hw, inS = open && r.doors.S && Math.abs(P.x) < hw, inW = open && r.doors.W && Math.abs(P.z) < hw, inE = open && r.doors.E && Math.abs(P.z) < hw;
  if (P.z < z0) { if (inN) P.x = clamp(P.x, -hw, hw); else P.z = z0; } if (P.z > z1) { if (inS) P.x = clamp(P.x, -hw, hw); else P.z = z1; }
  if (P.x < x0) { if (inW) P.z = clamp(P.z, -hw, hw); else P.x = x0; } if (P.x > x1) { if (inE) P.z = clamp(P.z, -hw, hw); else P.x = x1; }
  if (P.z < -H / 2 - 0.4 && inN) go = 'N'; else if (P.z > H / 2 + 0.4 && inS) go = 'S'; else if (P.x < -W / 2 - 0.4 && inW) go = 'W'; else if (P.x > W / 2 + 0.4 && inE) go = 'E';
  P.z = clamp(P.z, -H / 2 - 1.4, H / 2 + 1.4); P.x = clamp(P.x, -W / 2 - 1.4, W / 2 + 1.4);
  if (go) { const o = neighbour(r, go); if (o) { S.fade = { t: 0, dur: 0.34, o, from: OPP[go], done: false }; S.state = 'fade'; sfx.door(); return; } }
  // timers
  P.inv = Math.max(0, P.inv - dt); P.frenzyT = Math.max(0, P.frenzyT - dt); S.fireCd -= dt;
  // shooting: arrow keys first, else the mouse button
  const [ax, az] = aimPoint(); let fx_ = 0, fz_ = 0; if (keys.ArrowUp) fz_ -= 1; if (keys.ArrowDown) fz_ += 1; if (keys.ArrowLeft) fx_ -= 1; if (keys.ArrowRight) fx_ += 1;
  let dx = ax - P.x, dz = az - P.z, d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d; let shooting = mouse.l;
  if (st.liar) { const q = Math.sin(S.t * 0.9) * 0.32, c = Math.cos(q), sn = Math.sin(q), tx = dx; dx = dx * c - dz * sn; dz = tx * sn + dz * c; }
  if (fx_ || fz_) { const q = Math.hypot(fx_, fz_); dx = fx_ / q; dz = fz_ / q; shooting = true; }
  if (shooting && S.fireCd <= 0 && S.state === 'play') { fire(dx, dz); S.fireCd = 1 / (st.tears * (P.frenzyT > 0 ? 1.45 : 1)); }
  let df = Math.atan2(dx, dz) - P.face; df = Math.atan2(Math.sin(df), Math.cos(df)); P.face += df * Math.min(1, dt * 18);
  wiz.position.set(P.x, 0, P.z); wiz.rotation.y = P.face; wiz.visible = P.inv > 0 ? Math.floor(S.t * 20) % 2 === 0 || P.inv < 0.2 : true;
  reticle.visible = !document.body.classList.contains('touch'); reticle.position.set(ax, 0.06, az); reticle.scale.setScalar(1 + Math.sin(S.t * 6) * 0.08);
  P.orb.lerp(_c.set('#ffb060'), dt * 0.5); wiz.userData.orb.material.color.copy(P.orb).multiplyScalar(2.4); wiz.userData.light.color.copy(P.orb); wiz.userData.light.intensity = 80 + Math.sin(S.t * 11) * 14;
  look(); wz.update(dt, { speed: Math.hypot(P.vx, P.vz), t: S.t, face: P.face, ready: !!P.active && P.charge >= need(), charge: P.active ? Math.min(1, P.charge / need()) : 0, activeCol: P.active ? rgb(P.active.col, 1.8) : [1, 1, 1], emit: EMIT });
}

// ───────────────────────── pickups, pedestals, doors ─────────────────────────
function updateWorld(dt) {
  const r = S.room;
  for (const d in doorObjs) { const o = doorObjs[d], want = r.state === 'fight' ? 0 : 1; o.t += (want - o.t) * Math.min(1, dt * 5); const sw = o.t * o.t * (3 - 2 * o.t) * 1.5; o.L.rotation.y = sw; o.R.rotation.y = -sw; }
  for (let i = r.pickups.length - 1; i >= 0; i--) { const p = r.pickups[i]; p.t += dt; p.mesh.position.y = 0.9 + Math.sin(p.t * 3) * 0.12; p.mesh.rotation.y += dt * 1.5; if (p.kind === 'ember') { if (P.active && P.charge < need() && Math.hypot(P.x - p.x, P.z - p.z) < 1.3) { P.charge = Math.min(need(), P.charge + 1); renderActive(); scene.remove(p.mesh); r.pickups.splice(i, 1); sfx.heal(); callout('+1 charge', P.active.col); if (P.charge >= need()) { sfx.ready(); callout(P.active.name + ' ready', P.active.col); } } } else if (P.st.hp < P.st.maxHp && Math.hypot(P.x - p.x, P.z - p.z) < 1.3) { heal(p.half ? 1 : 2); scene.remove(p.mesh); r.pickups.splice(i, 1); sfx.heal(); } }
  let near = null; for (const p of r.pedestals) { if (!p.mesh) continue; p.gem.rotation.z += dt * 1.6; p.gem.position.y = 1.9 + Math.sin(S.t * 2.4 + p.x) * 0.14; p.inner.position.y = p.gem.position.y; const d = Math.hypot(P.x - p.x, P.z - p.z); if (d < 3.2 && S.t > p.arm - 0.6 && (!near || d < near.d)) near = { p, d }; if (d < 1.15 && S.t > p.arm && !p.item.disabled) { takeItem(p); near = null; break; } if (Math.random() < dt * 8) mote(p.x + rs(0.6), 1 + rnd(1.5), p.z + rs(0.6), rgb(p.item.col, 1.8), 0.9, 1.2); }
  if (r.secret && !r.secret.open) { const k = r.secret; if (k.flash > 0) { k.flash -= dt; k.mesh.position.x += rs(0.04); } }
  const tip = $('tip'); if (near) { if (S.tipFor !== near.p) { S.tipFor = near.p; tip.querySelector('b').textContent = near.p.item.name; tip.querySelector('span').textContent = near.p.item.desc; tip.style.setProperty('--col', near.p.item.col); } tip.classList.add('on'); } else { S.tipFor = null; tip.classList.remove('on'); }
  if (r.trap && Math.hypot(P.x - r.trap.x, P.z - r.trap.z) < 1.25 && S.state === 'play') { S.state = 'fade'; S.fade = { t: 0, dur: 0.9, floorNext: true, done: false }; sfx.descend(); }
  if (r.trap && Math.random() < dt * 20) spark(r.trap.x + rs(1.3), 0.2, r.trap.z + rs(1.3), 0, rnd(2, 5), 0, [1, 0.4, 0.2], 0.7, -2);
}
function updateGibs(dt) {
  for (let i = S.gibs.length - 1; i >= 0; i--) { const g = S.gibs[i]; if (!g.landed) { g.t += dt; g.vy -= 26 * dt; g.mesh.position.x += g.vx * dt; g.mesh.position.y += g.vy * dt; g.mesh.position.z += g.vz * dt; g.mesh.rotation.x += g.spin[0] * dt; g.mesh.rotation.z += g.spin[1] * dt; g.mesh.position.x = clamp(g.mesh.position.x, -W / 2 + 0.4, W / 2 - 0.4); g.mesh.position.z = clamp(g.mesh.position.z, -H / 2 + 0.4, H / 2 - 0.4);
      if (g.mesh.position.y < 0.2) { g.mesh.position.y = 0.2; if (Math.abs(g.vy) > 5) { g.vy *= -0.35; g.vx *= 0.6; g.vz *= 0.6; if (Math.random() < 0.6) splat(g.mesh.position.x, g.mesh.position.z, rnd(0.3, 0.7)); } else { g.landed = true; g.t = 0; splat(g.mesh.position.x, g.mesh.position.z, rnd(0.4, 0.9)); } } }
    else { g.t += dt; if (g.t > 3.5) { g.mesh.scale.multiplyScalar(1 - dt * 3); if (g.mesh.scale.x < 0.05) { scene.remove(g.mesh); S.gibs.splice(i, 1); } } } }
}
function updateFlow(dt) {
  const r = S.room; for (let i = S.timers.length - 1; i >= 0; i--) { const t = S.timers[i]; t.t -= dt; if (t.t <= 0) { S.timers.splice(i, 1); t.fn(); } }
  if (r.state !== 'fight') return; S.spawnT -= dt; if (S.spawnT > 0) return;
  if (S.bossPending) { S.bossPending = false; spawnEnemy('@boss', 0, 0); return; }
  if (S.enemies.length === 0) {
    if (S.waves.length) { const list = S.waves.shift(), at = (n) => { for (let t = 0; t < 20; t++) { const x = rnd(-W / 2 + 2.5, W / 2 - 2.5), z = rnd(-H / 2 + 2.5, H / 2 - 2.5); if (Math.hypot(x - P.x, z - P.z) > 7) return [x, z]; } return [rnd(-8, 8), -5]; }; for (const t of list) { const [x, z] = at(); spawnEnemy(t, x, z); } S.spawnT = 0.5; }
    else if (!r.boss && r.type !== 'boss') clearRoom();
  }
}

// ───────────────────────── moonlight and the sparkle ─────────────────────────
// A shaft of moonlight falls through a hole in the ceiling now and then. Stand in it to take one charge; the ceiling then gives way and closes it.
// Press Q or F to leave a sparkle at your feet: after a moment it bursts, breaking cracked walls and rocks, and hurting what stands near. It never hurts you.
const beamGeo = new THREE.CylinderGeometry(1.5, 1.95, 14, 28, 1, true).translate(0, 7, 0), moonCol = new THREE.Color('#bcd4ff'), CHARGE_T = 2.2, SPARK_R = 4.8;
const sparkGeo = (() => { const sh = new THREE.Shape(); for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.2832 - 1.5708, q = i % 2 ? 0.34 : 1; i ? sh.lineTo(Math.cos(a) * q, Math.sin(a) * q) : sh.moveTo(Math.cos(a) * q, Math.sin(a) * q); } return new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: false }); })();
function spawnBeam() {
  const r = S.room; if (S.beam || P.moon >= P.moonMax) return; let x = 0, z = 0;
  for (let t = 0; t < 30; t++) { x = rnd(-W / 2 + 4, W / 2 - 4); z = rnd(-H / 2 + 3, H / 2 - 3); if (!r.rocks.some((k) => Math.hypot(x - k.x, z - k.z) < k.r + 2.4) && Math.hypot(x - P.x, z - P.z) > 5) break; }
  const mat = () => new THREE.MeshBasicMaterial({ color: moonCol.clone().multiplyScalar(1.4), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const g = new THREE.Group(), shaft = new THREE.Mesh(beamGeo, mat()), disc = new THREE.Mesh(new THREE.CircleGeometry(1.95, 32), mat()), lt = new THREE.PointLight('#bcd4ff', 0, 22, 2); disc.rotation.x = -Math.PI / 2; disc.position.y = 0.08; lt.position.y = 4; g.add(shaft, disc, lt); g.position.set(x, 0, z); scene.add(g);
  S.beam = { x, z, r: 1.95, t: 0, charge: 0, life: 26, g, shaft, disc, lt, ring: sigil(x, z, 1.95, '#cfe0ff', 8, 26, { spin: 0.4, from: 1, fade: false, inner: false }) }; callout('Moonlight', '#bcd4ff'); banner('Moonlight<small>stand in the light to charge a sparkle</small>'); sfx.moon();
}
function endBeam() { const b = S.beam; if (!b) return; scene.remove(b.g); b.shaft.material.dispose(); b.disc.material.dispose(); b.lt.dispose(); b.ring.dead = true; S.beam = null; }
function updateMoon(dt) {
  const r = S.room;
  if (!S.beam) { S.beamT -= dt; if (S.beamT <= 0) { S.beamT = Infinity; spawnBeam(); } return; }
  const b = S.beam; b.t += dt; b.life -= dt; const k = Math.min(1, b.t * 1.5) * Math.min(1, b.life / 1.5), inside = Math.hypot(P.x - b.x, P.z - b.z) < b.r;
  b.shaft.material.opacity = 0.2 * k * (1 + b.charge * 0.3); b.disc.material.opacity = 0.45 * k; b.lt.intensity = 170 * k * (1 + b.charge * 0.4);
  if (Math.random() < dt * 16) mote(b.x + rs(1.5), 9, b.z + rs(1.5), rgb('#cfe0ff', 2), 1.8, -4.5);
  if (inside) { b.charge += dt; if (Math.random() < dt * 50) mote(b.x + rs(1.2), 0.3, b.z + rs(1.2), rgb('#ffffff', 2.4), 0.7, 3 + b.charge * 2); } else b.charge = Math.max(0, b.charge - dt * 0.5);
  if (b.charge >= CHARGE_T) {
    const x = b.x, z = b.z; P.moon = Math.min(P.moonMax, P.moon + 1); callout('Moon charged', '#cfe0ff'); sfx.pick(); sfx.slam(); shake(0.9);
    for (let i = 0; i < 14; i++) { gib(x + rs(1.6), 8 + rnd(3), z + rs(1.6), '#6a6270', 2); const q = S.gibs[S.gibs.length - 1]; q.vy = -rnd(4, 10); q.vx *= 0.3; q.vz *= 0.3; }
    for (let i = 0; i < 60; i++) spark(x + rs(1.8), 4 + rnd(6), z + rs(1.8), rs(2), -rnd(4, 14), rs(2), [0.65, 0.62, 0.7], rnd(0.5, 1.1), -4); puff(x, 0.8, z, [0.5, 0.5, 0.56], 0.45, [2, 5.5], 1.6, 2.4); sigil(x, z, 3, '#cfe0ff', 8, 0.7, { spin: -2, from: 0.3, inner: false });
    endBeam(); S.beamT = P.moon < P.moonMax && r.type !== 'boss' && Math.random() < 0.08 ? rnd(18, 36) : Infinity; return;
  }
  if (b.life <= 0) { endBeam(); S.beamT = rnd(12, 24); }
}
function sparkle() {
  if (S.state !== 'play' || P.moon < 1) return; P.moon--; wz.cast(); sfx.ready();
  const m = new THREE.Mesh(sparkGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffe9a8').multiplyScalar(2.2), transparent: true, opacity: 0.95 })); m.rotation.x = -Math.PI / 2; m.position.set(P.x, 0.5, P.z); scene.add(m);
  S.sparks.push({ x: P.x, z: P.z, t: 0, fuse: 1.15, m, ring: sigil(P.x, P.z, SPARK_R, '#ffe9a8', 4, 1.15, { spin: 2, from: 0.35, fade: false, inner: false }) });
}
function updateSparks(dt) {
  for (let i = S.sparks.length - 1; i >= 0; i--) {
    const s = S.sparks[i]; s.t += dt; const u = s.t / s.fuse; s.m.scale.setScalar(0.7 + u * 0.9 + Math.sin(s.t * 22) * 0.1 * u); s.m.rotation.z += dt * (2 + u * 12); s.m.position.y = 0.5 + Math.sin(s.t * 6) * 0.1;
    if (Math.random() < dt * (30 + 90 * u)) spark(s.x + rs(0.8), 0.6, s.z + rs(0.8), rs(2.5), rnd(2, 7), rs(2.5), [1, 0.88, 0.45], 0.6, -8); glow(s.x, 0.8, s.z, [1, 0.85, 0.4], 2 + u * 2, 0.06);
    if (u < 1) continue; S.sparks.splice(i, 1); scene.remove(s.m); const r = S.room;
    hitSecret(s.x, s.z, SPARK_R, 99); const n0 = r.rocks.length; r.rocks = r.rocks.filter((k) => Math.hypot(k.x - s.x, k.z - s.z) > SPARK_R + k.r * 0.5); if (r.rocks.length !== n0) { buildRoom(r); callout('Rubble', '#d8d0c8'); }
    for (const e of [...S.enemies]) { if (e.dead || e.sp > 0) continue; const d = Math.hypot(e.x - s.x, e.z - s.z) - e.r; if (d > SPARK_R) continue; damageEnemy(e, e.boss ? 18 : 32); if (!e.dead && !e.boss) { const dd = Math.hypot(e.x - s.x, e.z - s.z) || 1; e.kx += ((e.x - s.x) / dd) * 14; e.kz += ((e.z - s.z) / dd) * 14; } }
    for (let k = 0; k < 110; k++) { const a = rnd(6.283), v = rnd(4, SPARK_R * 3.4); spark(s.x, 1, s.z, Math.cos(a) * v, rnd(2, 12), Math.sin(a) * v, rnd(1) < 0.5 ? [1, 0.9, 0.5] : [1, 1, 1], rnd(0.5, 1.2), -12); }
    for (let k = 0; k < 24; k++) { const a = rnd(6.283), v = rnd(2, 8); fx.spawn({ kind: 3, x: s.x, y: 1, z: s.z, vx: Math.cos(a) * v, vy: rnd(1, 5), vz: Math.sin(a) * v, life: rnd(0.6, 1.2), size: [0.3, 0.08], colour: rgb('#fff0b0', 2), drag: 1.5 }); }
    glow(s.x, 1.5, s.z, [1, 0.9, 0.5], SPARK_R * 1.1, 0.25); sigil(s.x, s.z, SPARK_R, '#fff0b0', 4, 0.6, { spin: -3, from: 0.2, inner: false }); shake(0.8); sfx.boom();
  }
}
let moonKey = '';
function renderMoon() { const prog = S.beam ? Math.min(1, S.beam.charge / CHARGE_T) : 0, key = `${P.moon}/${P.moonMax}/${(prog * 20) | 0}`; if (key === moonKey) return; moonKey = key; let h = ''; for (let i = 0; i < P.moonMax; i++) h += i < P.moon ? '<span class="on">☾</span>' : i === P.moon && prog > 0 ? `<span class="part" style="--p:${(prog * 100).toFixed(0)}%">☾</span>` : '<span>☾</span>'; $('moon').innerHTML = h; }

// ───────────────────────── interface ─────────────────────────
const polyPath = (n) => `polygon(${Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.2832 - 1.5708; return `${(50 + 50 * Math.cos(a)).toFixed(1)}% ${(50 + 50 * Math.sin(a)).toFixed(1)}%`; }).join(',')})`;
function icon(it) { const d = document.createElement('div'); d.className = 'ic'; d.style.setProperty('--col', it.col); d.style.clipPath = polyPath(it.sides); d.title = `${it.name}: ${it.desc}`; d.innerHTML = `<b>${it.name.split(' ').map((w) => w[0]).join('').slice(0, 2)}</b>`; return d; }
let heartsKey = '', itemsKey = '', mapKey = '';
function renderSins() { const el = $('sins'); el.innerHTML = ''; for (const k of P.st.sins) { const sn = SINS[k], d = icon({ name: sn.name, desc: sn.desc, col: sn.col, sides: sn.sides }); d.title = `${sn.name}: ${sn.desc}`; el.appendChild(d); } }
function renderHearts() { const st = P.st, k = `${st.hp}/${st.maxHp}/${P.shieldNow}`; if (k === heartsKey) return; heartsKey = k; let h = ''; for (let i = 0; i < st.maxHp / 2; i++) { const v = st.hp - i * 2; h += `<span class="h ${v >= 2 ? 'full' : v === 1 ? 'half' : ''}">♥</span>`; } for (let i = 0; i < P.shieldNow; i++) h += '<span class="h soul">♥</span>'; $('hearts').innerHTML = h; }
function renderItems() { itemsKey = ''; const el = $('items'); el.innerHTML = ''; for (const id of P.owned) el.appendChild(icon(byId[id])); const st = P.st; $('stats').innerHTML = `Dmg ${st.dmg.toFixed(1)} · Tears ${st.tears.toFixed(1)}<br>Speed ${st.speed.toFixed(1)} · Range ${(st.range * st.shotSpeed / 2).toFixed(1)}`; }
function renderActive() { const a = P.active, box = $('act'); if (!a) { box.classList.remove('on'); return; } box.classList.add('on'); box.style.setProperty('--col', a.col); const ic = $('acticon'); ic.style.setProperty('--col', a.col); ic.style.clipPath = polyPath(a.sides); ic.querySelector('b').textContent = a.name.split(' ').map((w) => w[0]).join('').slice(0, 2); $('actname').textContent = a.name; const cg = $('actcg'); cg.innerHTML = ''; for (let i = 0; i < need(); i++) { const s = document.createElement('span'); if (i < P.charge) s.className = 'on'; cg.appendChild(s); } box.classList.toggle('ready', P.charge >= need()); }
const mm = $('mmc').getContext('2d');
function drawMap() {
  const d = S.dungeon, cur = S.room; if (!d) return; const k = `${cur.gx},${cur.gy},${d.list.filter((r) => r.visited).length},${d.list.filter((r) => r.cleared).length}`; if (k === mapKey) return; mapKey = k; mm.clearRect(0, 0, 200, 200); const cs = 28, ox = 100 - cur.gx * cs - cs / 2, oy = 100 - cur.gy * cs - cs / 2;
  for (const r of d.list) { if (!r.visited && !r.seen) continue; const x = ox + r.gx * cs, y = oy + r.gy * cs; mm.fillStyle = r.visited ? (r.cleared || r.type === 'start' || r.type === 'treasure' || r.type === 'devil' ? '#6a5a6a' : '#7a3030') : '#1a1018'; mm.fillRect(x + 2, y + 2, cs - 4, cs - 4); mm.strokeStyle = r === cur ? '#f1d9a4' : '#4a3a4a'; mm.lineWidth = r === cur ? 3 : 1.5; mm.strokeRect(x + 2, y + 2, cs - 4, cs - 4);
    const cx = x + cs / 2, cy = y + cs / 2; if (r.type === 'boss') { mm.strokeStyle = '#ff4a3a'; mm.lineWidth = 3; mm.beginPath(); mm.moveTo(cx - 6, cy - 6); mm.lineTo(cx + 6, cy + 6); mm.moveTo(cx + 6, cy - 6); mm.lineTo(cx - 6, cy + 6); mm.stroke(); } else if (r.type === 'treasure') { mm.fillStyle = '#ffd060'; mm.beginPath(); mm.moveTo(cx, cy - 7); mm.lineTo(cx + 6, cy); mm.lineTo(cx, cy + 7); mm.lineTo(cx - 6, cy); mm.fill(); } else if (r.type === 'devil') { mm.fillStyle = '#d010a0'; mm.beginPath(); mm.moveTo(cx, cy - 7); mm.lineTo(cx + 6, cy + 5); mm.lineTo(cx - 6, cy + 5); mm.fill(); } else if (r.type === 'purgatory') { mm.strokeStyle = '#fff0c0'; mm.lineWidth = 2.5; mm.beginPath(); mm.moveTo(cx, cy - 7); mm.lineTo(cx, cy + 7); mm.moveTo(cx - 5, cy - 2); mm.lineTo(cx + 5, cy - 2); mm.stroke(); } else if (r.type === 'start') { mm.fillStyle = '#c0b0c0'; mm.beginPath(); mm.arc(cx, cy, 3, 0, 6.3); mm.fill(); } }
}
function hud() {
  renderHearts(); renderMoon(); const b = S.boss && !S.boss.dead ? S.boss : null; $('boss').classList.toggle('on', !!b); if (b) { $('bossname').textContent = b.name; $('bosshp').style.width = `${Math.max(0, (b.hp / b.max) * 100)}%`; $('bosshp').classList.toggle('shield', !!(b.dmgMul && b.dmgMul(b) < 1)); }
  $('hurt').classList.toggle('on', S.hurtT > 0 || (P.st.hp <= 2 && S.state === 'play' && Math.sin(S.t * 5) > 0.3)); const a = P.active; if (a) { const ready = P.charge >= need(); if ($('act').classList.contains('ready') !== ready) renderActive(); }
}
function addCharge() { renderActive(); }

// ───────────────────────── flow ─────────────────────────
function keyPress(code) {
  if (S.state === 'dead' && $('dead').classList.contains('on')) { if (code === 'Enter' || code === 'Space' || code === 'KeyR') restart(); return; }
  if (code === 'KeyQ' || code === 'KeyF') { sparkle(); return; }
  if (code === 'Space' || code === 'KeyE') { useActive(); if (code === 'Space') return; }
  if (code === 'KeyP' || code === 'Escape') { if (S.state === 'play') { S.state = 'pause'; $('pause').classList.add('on'); } else if (S.state === 'pause') { S.state = 'play'; $('pause').classList.remove('on'); } }
}
addEventListener('keydown', (e) => { if (e.repeat) return; keys[e.code] = true; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); keyPress(e.code); });
addEventListener('keyup', (e) => { keys[e.code] = false; });
addEventListener('mousemove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; });
addEventListener('mousedown', (e) => { if (e.target === renderer.domElement && e.button === 0) mouse.l = true; }); addEventListener('mouseup', (e) => { if (e.button === 0) mouse.l = false; });
document.addEventListener('visibilitychange', () => { if (document.hidden) pauseNow(); }); addEventListener('pagehide', pauseNow);
function pauseNow() { if (S.state === 'play') { S.state = 'pause'; $('pause').classList.add('on'); } saveRun(); }
addEventListener('contextmenu', (e) => e.preventDefault()); addEventListener('blur', () => { pauseNow(); mouse.l = false; for (const k in keys) keys[k] = false; });
// the run is saved each time you reach a floor, so a closed tab or a phone call costs a few rooms, not the run
const RUN = 'dante_run';
function saveRun() { const sn = snapshot(); if (sn) save(RUN, JSON.stringify(sn)); }
function clearRun() { try { localStorage.removeItem(RUN); } catch (e) { /* private mode */ } }
function readRun() { try { const r = JSON.parse(saved(RUN)); return r && r.floor && byId[r.active || 'frostnova'] ? r : null; } catch (e) { return null; } }
function begin(opt = {}) {
  if (S.floor) return; audio(); S.realm = opt.realm || 'inferno'; document.body.classList.remove('menu'); $('title').classList.remove('on'); $('meta').classList.remove('on'); P.active = ACTIVES[0]; P.charge = ACTIVES[0].charge; S.state = 'play';
  let start = 1; const run = opt.resume ? readRun() : null;
  if (run) { S.realm = run.realm; S.hard = !!run.hard; P.owned = run.owned.filter((id) => byId[id]); P.active = byId[run.active] || ACTIVES[0]; P.charge = run.charge || 0; P.sins = run.sins || []; P.moon = run.moon ?? 1; S.kills = run.kills || 0; S.cleared = run.cleared || 0; S.tally = run.tally || {}; start = run.floor; rebuildStats(); P.st.hp = Math.min(P.st.maxHp, Math.max(1, run.hp)); S.resuming = run.rooms ? run : null; }
  else if (S.realm === 'paradiso' && meta.sphere > 1 && sphereOpen(meta.sphere)) { // starting deeper: take a boon for every sphere you skip
    start = meta.sphere; const pool = PASSIVES.filter((i) => !i.devil && !isLocked(i.id)); for (let i = 1; i < start && pool.length; i++) P.owned.push(pool.splice((Math.random() * pool.length) | 0, 1)[0].id); rebuildStats(true);
  }
  $('mode').textContent = S.hard ? 'Hard' : ''; if (S.realm === 'paradiso') $('mode').textContent = (S.hard ? 'Hard · ' : '') + 'Paradiso'; renderItems(); renderActive(); renderSins(); loadFloor(start, S.resuming);
  if (S.resuming) { S.resuming = null; S.state = 'pause'; $('pause').classList.add('on'); callout('Run resumed', '#8affb0'); }
}
const unlocked = () => saved('wd_paradiso') === '1', setMode = (h) => { S.hard = h; save('wd_hard', h ? '1' : '0'); $('hardbtn').classList.toggle('on', h); $('normal').classList.toggle('on', !h); };
setMode(S.hard); if (unlocked()) { $('paradisobtn').style.display = ''; paraLabel(); } if (readRun()) $('contbtn').style.display = '';
function paraLabel() { $('paradisobtn').textContent = meta.sphere > 1 ? `Paradiso · sphere ${meta.sphere}` : 'Paradiso'; }
for (const [id, fn] of [['normal', () => setMode(false)], ['hardbtn', () => setMode(true)], ['paradisobtn', () => begin({ realm: 'paradiso' })], ['contbtn', () => begin({ resume: true })], ['logbtn', () => openMeta('log')], ['unlbtn', () => openMeta('unl')]]) $(id).onclick = (e) => { e.stopPropagation(); fn(); };
$('begin').onclick = (e) => { e.stopPropagation(); begin(); }; $('title').onclick = () => begin(); $('ascend').onclick = ascend;
function restart() { if (restart.done) return; restart.done = true; $('dead').style.opacity = 0.6; location.hash = S.realm === 'paradiso' ? '#gop' : '#go'; location.reload(); }
$('again').onclick = $('again2').onclick = restart; $('dead').addEventListener('pointerdown', (e) => { if (e.target.closest('#again')) return; restart(); });
$('resume').onclick = () => { if (S.state === 'pause') { S.state = 'play'; $('pause').classList.remove('on'); } };
// ── the log and the unlocks ──
$('metaclose').onclick = (e) => { e.stopPropagation(); $('meta').classList.remove('on'); }; $('tablog').onclick = () => openMeta('log'); $('tabunl').onclick = () => openMeta('unl'); $('meta').onclick = (e) => e.stopPropagation();
function logCard(it, seen, lock, extra = '') { const d = document.createElement('div'), ic = icon(it); d.className = 'lc' + (lock ? ' locked' : seen ? '' : ' unseen'); d.appendChild(ic); const t = document.createElement('div'); t.innerHTML = lock ? `${it.name}<small>Locked: ${lock}</small>` : seen ? `${it.name}<small>${it.desc}${extra}</small>` : '???<small>not yet seen</small>'; d.appendChild(t); return d; }
function openMeta(tab) {
  $('meta').classList.add('on'); $('tablog').classList.toggle('on', tab === 'log'); $('tabunl').classList.toggle('on', tab === 'unl'); const body = $('metabody'); body.innerHTML = '';
  const head = (t) => { const h = document.createElement('h3'); h.textContent = t; body.appendChild(h); }, grid = () => { const g = document.createElement('div'); g.className = 'lg'; body.appendChild(g); return g; };
  if (tab === 'log') {
    const groups = [['Passives', PASSIVES], ['Spells', ACTIVES], ['Hell\'s bargains', DEVIL], ['Heaven\'s gifts', HEAVEN]]; let seen = 0, all = 0;
    for (const [n, list] of groups) { for (const it of list) { all++; if (meta.seen[it.id]) seen++; } }
    for (const k in SINS) { all++; if (meta.seen[SINS[k].id]) seen++; }
    head(`Discovered ${seen} of ${all}`);
    for (const [n, list] of groups) { head(n); const g = grid(); for (const it of list) g.appendChild(logCard(it, !!meta.seen[it.id], isLocked(it.id) ? goalText(LOCKS[it.id]) : null, it.devil ? ' (a bargain)' : '')); }
    head('Sins'); const g = grid(); for (const k in SINS) g.appendChild(logCard(SINS[k], !!meta.seen[SINS[k].id], null));
    head('Slain'); const t = Object.entries(meta.tally).sort((a, b) => b[1] - a[1]); const p = document.createElement('div'); p.style.fontSize = '1.5vh'; p.style.lineHeight = '1.8'; p.textContent = t.length ? t.map(([n, c]) => `${n} ×${c}`).join(' · ') : 'Nothing yet.'; body.appendChild(p);
  } else {
    head(`Runs ${meta.runs} · Best circle ${meta.best.inferno} · Best sphere ${meta.best.paradiso} · Guardians ${meta.bosses} · Slain ${meta.kills}`);
    head('Wizard looks'); const g = grid(); for (const k in SKINS) { const sk = SKINS[k], open = skinOpen(k), d = document.createElement('div'); d.className = 'lc skin' + (open ? '' : ' locked') + (meta.skin === k ? ' on' : ''); d.innerHTML = `<div class="sw" style="background:${sk.cloak};border-color:${sk.trim}"></div><div>${sk.name}<small>${open ? (meta.skin === k ? 'Worn' : 'Tap to wear') : 'Locked: ' + goalText(sk.goal)}</small></div>`; if (open) d.onclick = () => { meta.skin = k; saveMeta(); look(); openMeta('unl'); }; g.appendChild(d); }
    head('Locked items'); const g2 = grid(); for (const id in LOCKS) { const it = byId[id]; if (it) g2.appendChild(logCard(it, true, isLocked(id) ? goalText(LOCKS[id]) : null, ' (open)')); }
    head('Paradiso spheres'); const p = document.createElement('div'); p.id = 'sphpick'; body.appendChild(p);
    if (!unlocked()) { p.innerHTML = '<div class="chip lock">Locked: Beat Inferno on Hard</div>'; } else for (let n = 1; n <= 9; n++) { const c = document.createElement('span'), open = sphereOpen(n); c.className = 'chip' + (open ? '' : ' lock') + (meta.sphere === n ? ' on' : ''); c.textContent = open ? `Sphere ${n}` : `Sphere ${n} · ${sphereGoal(n)}`; if (open) c.onclick = () => { meta.sphere = n; saveMeta(); paraLabel(); openMeta('unl'); }; p.appendChild(c); }
    const note = document.createElement('div'); note.style.cssText = 'font-size:1.3vh;opacity:.7;margin-top:1vh'; note.textContent = 'Starting at a deeper sphere gives you one boon for every sphere you skip.'; body.appendChild(note);
  }
}
// ── touch: on a phone or tablet the two pads and the buttons drive the same inputs as the keyboard ──
const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
function touchControls() {
  document.body.classList.add('touch'); $('begin').textContent = 'Tap to descend'; $('resume').textContent = 'Tap to continue'; $('again').textContent = 'Tap to descend again';
  const pad = (el, codes) => { // codes: up, down, left, right
    let id = null; const knob = el.querySelector('.knob'), cur = new Set();
    const set = (up, down, left, right) => { for (const [c, on] of [[codes[0], up], [codes[1], down], [codes[2], left], [codes[3], right]]) keys[c] = on; };
    const read = (e) => { const r = el.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), m = Math.hypot(dx, dy), R = r.width / 2;
      if (m < R * 0.22) { set(false, false, false, false); knob.style.transform = 'translate(0,0)'; return; }
      const a = Math.atan2(dy, dx), x = Math.cos(a), y = Math.sin(a), t = 0.38; set(y < -t, y > t, x < -t, x > t); const k = Math.min(m, R * 0.55); knob.style.transform = `translate(${x * k}px,${y * k}px)`; };
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); if (id !== null) return; id = e.pointerId; try { el.setPointerCapture(id); } catch (_) {} el.classList.add('down'); read(e); });
    el.addEventListener('pointermove', (e) => { if (e.pointerId === id) { e.preventDefault(); read(e); } });
    const end = (e) => { if (e.pointerId !== id) return; id = null; el.classList.remove('down'); set(false, false, false, false); knob.style.transform = 'translate(0,0)'; };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  };
  pad($('padL'), ['KeyW', 'KeyS', 'KeyA', 'KeyD']); pad($('padR'), ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);
  for (const [id, code] of [['tbAct', 'KeyE'], ['tbMoon', 'KeyQ'], ['tbPause', 'KeyP']]) $(id).addEventListener('pointerdown', (e) => { e.preventDefault(); if (S.state === 'play' || code === 'KeyP') keyPress(code); });
  addEventListener('blur', () => { for (const c of ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']) keys[c] = false; });
}
if (isTouch) touchControls(); else addEventListener('touchstart', () => { if (!document.body.classList.contains('touch')) touchControls(); }, { once: true, passive: true });
$('begin').textContent = isTouch ? 'Tap to descend' : 'Click to descend'; window.__danteBoot = true; document.getElementById('bootfail').style.display = 'none';
if (location.hash === '#go') setTimeout(begin, 50); if (location.hash === '#gop') setTimeout(() => begin({ realm: 'paradiso' }), 50);

function simulate(dt) {
  S.t += dt; fleshTime.value = S.t; U.uNow.value = S.t; S.saveT = (S.saveT || 0) - dt; if (S.saveT <= 0) { S.saveT = 1.5; saveRun(); } if (S.state === 'play' && P.st.hp <= 2) { S.hbT -= dt; if (S.hbT <= 0) { S.hbT = 1.15; sfx.lowhp(); } }
  if (S.state === 'play') { updatePlayer(dt); if (S.state !== 'play') return; updateBolts(dt); updateEnemies(dt); updateCorpses(dt, scene); updateEShots(dt); updateHoles(dt); updateBlasts(dt); updateWisps(dt); updateMoon(dt); updateSparks(dt); updateWorld(dt); updateFlow(dt); updateGibs(dt); S.hurtT = Math.max(0, S.hurtT - dt); }
  else if (S.state === 'fade') { const f = S.fade; f.t += dt; const u = f.t / f.dur; $('fade').style.opacity = u < 0.5 ? u * 2 : (1 - u) * 2;
    if (u >= 0.5 && !f.done) { f.done = true; if (f.floorNext) loadFloor(S.floor + 1); else enterRoom(f.o, f.from); }
    if (u >= 1) { S.state = 'play'; S.fade = null; $('fade').style.opacity = 0; } }
  else if (S.state === 'dead') { updateEShots(dt * 0.2); updateGibs(dt); S.timers.forEach((t) => { t.t -= dt; }); }
  else if (S.state === 'win') updateGibs(dt);
  S.tsT -= dt; if (S.tsT <= 0) S.ts = 1;
}
function frame(now) {
  const rdt = Math.min(0.05, (now - (frame.last || now)) / 1000); frame.last = now; const dt = rdt * S.ts;
  if (S.state !== 'pause' && S.state !== 'title') simulate(dt); else { fleshTime.value += rdt * 0.2; }
  if (S.state === 'title') { fleshTime.value += rdt; U.uNow.value += rdt; }
  if (S.state !== 'pause') { updateRings(dt); fx.update(dt); }
  hud(); S.shake = Math.max(0, S.shake - rdt * 2.4); const s = S.shake ** 1.5;
  camera.position.set(camBase.x + rs(s) * 0.7, camBase.y + rs(s) * 0.4, camBase.z + rs(s) * 0.7); if (S.closeup) { const c = S.closeup; camera.position.set(P.x + Math.sin(c.az) * c.d, c.h, P.z + Math.cos(c.az) * c.d); camera.lookAt(P.x, c.y ?? 2.3, P.z); } else camera.lookAt(CAM_AT); if (S.dungeon && S.dungeon.F.warp && S.room && S.room.type !== 'purgatory') camera.rotation.z += Math.sin(S.t * 0.35) * 0.03; renderer.render(scene, camera);
}
renderer.setAnimationLoop(frame);

// (for the checks in tools)
window.__depths = {
  models, S, P, keys, mouse, C, damageEnemy, kill, takeItem, offerItems, enterRoom, loadFloor, spawnEnemy, clearRoom, useActive, hurtPlayer, buildRoom, renderItems, renderActive,
  setAim(x, z) { aimOverride = x === null ? null : [x, z]; },
  give(id) { const it = byId[id]; if (it.active) { P.active = it; P.charge = it.charge; } else { P.owned.push(id); rebuildStats(); } renderItems(); renderActive(); },
  closeup(az, d = 9, h = 4, y) { S.closeup = az === null ? null : { az, d, h, y }; },
  wz, sparkle, spawnBeam, endBeam, afflict, rebuildStats, hitSecret, ascend, win, setMode, takeItem, SINS,
  warp(floor, type, realm) { if (!S.floor) begin({ realm }); if (realm && S.realm !== realm) { S.realm = realm; S.floor = 0; } S.state = 'play'; $('fade').style.opacity = 0; S.fade = null; if (S.floor !== floor) loadFloor(floor); const r = S.dungeon.list.find((q) => q.type === type) || S.dungeon.start; enterRoom(r, null); },
  step(dt, n = 1) { for (let i = 0; i < n; i++) { simulate(dt); updateRings(dt); fx.update(dt); } },
};
