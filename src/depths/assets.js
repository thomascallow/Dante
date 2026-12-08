// Authored models. Drop .glb files into public/models/ (see public/models/README.md for names) and the game uses them in place of the
// code-built placeholders; any model that is not there yet simply keeps its placeholder.
//   preloadModels()      once, at start: finds and parses every file that exists
//   makeActor(key)       a ready-to-use clone of a model with its animations, or null if that model was not supplied
//   attachActor(e, key)  puts a model on an enemy, hiding the placeholder body
//   driveActor(e, dt)    each frame: picks the clip from what the enemy is doing
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { ALL, BY_KEY, LOOPING } from './modelspec.js';

const store = new Map();
export const models = { loaded: [], missing: [], failed: [], off: false };
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

export async function preloadModels() {
  models.off = new URLSearchParams(location.search).has('nomodels');
  if (models.off) return models;
  const base = new URL('models/', document.baseURI).href;
  // the build and the dev server publish a list of the files present; without one, every name is tried
  let present = null; try { const m = await fetch(base + 'manifest.json'); if (m.ok) present = new Set(await m.json()); } catch { /* no list: probe */ }
  await Promise.all(ALL.map(async (s) => {
    try {
      if (present && !present.has(s.file)) { models.missing.push(s.key); return; }
      const res = await fetch(base + s.file); if (!res.ok) { models.missing.push(s.key); return; }
      const buf = await res.arrayBuffer();
      if (new TextDecoder().decode(new Uint8Array(buf, 0, 4)) !== 'glTF') { models.missing.push(s.key); return; } // a server that answers 200 with a page
      const gltf = await loader.parseAsync(buf, base + s.file.slice(0, s.file.lastIndexOf('/') + 1));
      store.set(s.key, gltf); models.loaded.push(s.key);
    } catch (err) { models.failed.push([s.key, String(err && err.message || err)]); console.warn(`[models] ${s.key} could not be loaded:`, err); }
  }));
  console.info(`[models] ${models.loaded.length} loaded, ${models.missing.length} not supplied yet (placeholders used)${models.failed.length ? `, ${models.failed.length} FAILED` : ''}`);
  return models;
}
export const hasModel = (key) => store.has(key);

// a clone of a model that can be tinted, flashed and animated on its own
export function makeActor(key) {
  const g = store.get(key); if (!g) return null;
  const root = SkeletonUtils.clone(g.scene);
  root.traverse((o) => {
    if (!o.isMesh && !o.isSkinnedMesh) return;
    o.frustumCulled = false;
    const own = (m) => { const c = m.clone(); c.userData = { ...m.userData, orig: m.color ? m.color.clone() : null, flashBase: m.emissive ? m.emissive.clone() : null, glowBase: m.emissive ? m.emissive.clone() : null, glowK: m.emissiveIntensity ?? 1 }; return c; };
    o.material = Array.isArray(o.material) ? o.material.map(own) : own(o.material);
  });
  return new Actor(key, root, g.animations);
}

export class Actor {
  constructor(key, root, clips) {
    this.key = key; this.root = root; this.mixer = new THREE.AnimationMixer(root); this.actions = {}; this.cur = null; this.curName = ''; this.hold = 0; this.eyes = []; this.sockets = {}; this.mats = {}; this.morphs = [];
    for (const c of clips) { const a = this.mixer.clipAction(c); const loop = LOOPING.has(c.name); a.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity); a.clampWhenFinished = !loop; this.actions[c.name] = a; }
    root.traverse((o) => {
      if (/^socket_/.test(o.name)) this.sockets[o.name] = o;
      if (/^eye_\d+$/.test(o.name)) this.eyes.push(o);
      if (o.morphTargetDictionary) this.morphs.push(o);
      const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      for (const m of ms) if (m.name) (this.mats[m.name] ||= []).push(m);
    });
    this.play(this.first(['idle', 'hover', 'fly', 'closed', 'weep', 'drift', 'move']) || Object.keys(this.actions)[0], 0);
  }
  has(n) { return !!this.actions[n]; }
  first(list) { for (const n of list) if (this.actions[n]) return n; return null; }
  length(n) { return this.actions[n] ? this.actions[n].getClip().duration : 0; }
  socket(n) { return this.sockets[n.startsWith('socket_') ? n : `socket_${n}`] || null; }
  // switch the main clip with a cross-fade; looping or once according to the clip's kind
  play(n, fade = 0.15, ts = 1) {
    const a = this.actions[n]; if (!a) return false;
    if (a === this.cur) { a.setEffectiveTimeScale(ts); return true; }
    a.reset().setEffectiveTimeScale(ts).setEffectiveWeight(1); if (this.cur) a.crossFadeFrom(this.cur, fade, false); a.play(); this.cur = a; this.curName = n; return true;
  }
  // a one-shot that the driver leaves alone until it has finished
  playOnce(n, fade = 0.1) { if (!this.actions[n]) return 0; this.hold = this.length(n); this.curName = ''; this.cur = this.cur === this.actions[n] ? null : this.cur; this.play(n, fade); return this.hold; }
  // a clip laid over whatever is playing (a flinch, a cast) without taking over
  layer(n, w = 0.7) { const a = this.actions[n]; if (!a || a === this.cur) return false; a.reset().setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = false; a.setEffectiveWeight(w).fadeIn(0.05).play(); return true; }
  update(dt) { if (this.hold > 0) this.hold -= dt; this.mixer.update(dt); }
  // the player's position, for the eyes that follow
  watch(x, y, z) { if (!this.eyes.length) return; _v.set(x, y, z); for (const e of this.eyes) e.lookAt(_v); }
  // paint: tint_main and tint_trim are painted pale and multiplied here
  setTint(main, trim = null) {
    const apply = (list, c) => { if (!list || !c) return; const col = Array.isArray(c) ? _c.setRGB(...c) : _c.set(c); for (const m of list) if (m.userData.orig) m.color.copy(m.userData.orig).multiply(col); };
    apply(this.mats.tint_main, main); apply(this.mats.tint_trim, trim ?? main);
  }
  setEyes(color) { for (const m of this.mats.eye_glow || []) { m.emissive.set(color); m.emissiveIntensity = 1.6; } }
  // every material called glow: pulse it
  setGlow(k) { for (const m of this.mats.glow || []) m.emissiveIntensity = (m.userData.glowK || 1) * k; }
  morph(name, v) { for (const o of this.morphs) { const i = o.morphTargetDictionary[name]; if (i !== undefined) o.morphTargetInfluences[i] = v; } }
  dispose() { this.mixer.stopAllAction(); this.root.traverse((o) => { const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms) m.dispose(); }); }
}
const _v = new THREE.Vector3(), _c = new THREE.Color();

// a static piece (gear, props): a clone sharing the loaded geometry
export function makePiece(key) { const a = makeActor(key); return a; }

// ── enemies ──
const MOVE = ['walk', 'crawl', 'fly', 'hover', 'move', 'trot', 'glide', 'drift', 'roll', 'closed'];
const REST = ['idle', 'hover', 'fly', 'closed', 'weep', 'drift', 'move', 'submerged'];
const STATE = { tell: ['tell', 'windup'], windup: ['windup', 'tell'], charge: ['charge'], stun: ['stun'], open: ['open_idle', 'open'], closed: ['closed', 'idle'], crawl: ['crawl', 'move'], walk: ['walk', 'move'], rear: ['rear'], spit: ['spit'] };
const ATTACK = ['shoot', 'spit', 'spew', 'burst', 'draw', 'fan', 'rain', 'spiral'];

// Put a model on an enemy: hide the placeholder body (keeping shadows and the shield tumours), and remember the actor.
export function attachActor(e, key, { fit = 0, tint = null } = {}) {
  const a = makeActor(key); if (!a) return null;
  for (const c of e.mesh.children) if (!c.userData.shadow && !(e.flies && e.flies.includes(c)) && !c.isLight && !c.userData.halo) c.visible = false;
  if (e.shadows) for (const s of e.shadows) s.visible = true;
  if (fit) a.root.scale.setScalar(fit / (e.fitBase || e.r));
  e.mesh.add(a.root); e.actor = a; e.vis = 1; e.px = e.x; e.pz = e.z; e.hurtPrev = 0; e.spawnPlayed = false;
  if (tint) a.setTint(tint);
  e.mesh.traverse((o) => { if (o.userData.shadow) o.visible = true; });
  return a;
}

// each frame: what is this enemy doing? pick the clip, scale the walk to its speed, flinch when hit
export function driveActor(e, dt, frozen = false, P = null) {
  const a = e.actor; if (!a) return;
  const mv = dt > 0 ? Math.hypot(e.x - e.px, e.z - e.pz) / dt : 0; e.px = e.x; e.pz = e.z;
  if (e.flash > (e.hurtPrev || 0) && !frozen) a.layer('hurt', 0.6); e.hurtPrev = e.flash;
  if (a.hold <= 0) {
    let want = null, ts = 1;
    const st = e.state && STATE[e.state] ? a.first(STATE[e.state]) : null;
    if (st) want = st;
    else if (mv > 0.6 && a.first(MOVE)) { want = a.first(MOVE); ts = e.speed ? Math.min(2, Math.max(0.5, mv / e.speed)) : 1; }
    else want = a.first(REST) || a.first(MOVE);
    if (want) a.play(want, 0.15, frozen ? 0 : ts);
  }
  a.mixer.timeScale = frozen ? 0 : 1; a.update(dt); a.watch(P ? P.x : e.px, 1.5, P ? P.z : e.pz);
  if (e.custom) { a.root.position.set(e.x, 0, e.z); if (e.ang !== undefined) a.root.rotation.y = Math.PI / 2 - e.ang; }
}
// a shot was fired near this enemy: play its attack clip
export function attackNear(enemies, x, z) {
  let best = null, bd = 1e9; for (const e of enemies) { if (!e.actor || e.dead) continue; const d = Math.hypot(e.x - x, e.z - z) - e.r; if (d < 2.6 && d < bd) { bd = d; best = e; } }
  if (best && best.actor.hold <= 0) { const n = best.actor.first(ATTACK); if (n) best.actor.playOnce(n, 0.08); }
}

// ── bodies: the death clip plays on a corpse that outlives the enemy ──
const corpses = [];
export function leaveCorpse(e, scene) {
  const a = e.actor; if (!a || !a.has('death')) return false;
  const len = a.playOnce('death', 0.1); corpses.push({ e, a, t: len + 2.5 }); // the enemy's mesh stays where it fell
  e.corpse = true; return true;
}
export function updateCorpses(dt, scene) {
  for (let i = corpses.length - 1; i >= 0; i--) { const c = corpses[i]; c.a.update(dt); c.t -= dt; if (c.t < 0.8) c.e.mesh.traverse((o) => { if (o.material) for (const m of Array.isArray(o.material) ? o.material : [o.material]) { m.transparent = true; m.opacity = Math.max(0, c.t / 0.8); } }); if (c.t <= 0) { scene.remove(c.e.mesh); c.a.dispose(); corpses.splice(i, 1); } }
}
export function clearCorpses(scene) { for (const c of corpses) { scene.remove(c.e.mesh); c.a.dispose(); } corpses.length = 0; }

export const modelInfo = (key) => BY_KEY[key];
