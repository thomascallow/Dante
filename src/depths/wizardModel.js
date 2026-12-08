// The wizard as an authored model (public/models/wizard/wizard.glb). It answers to the same calls as the code-built wizard in wizard.js,
// so the game does not care which it has: createWizardModel() returns null when the file was not supplied.
import * as THREE from 'three';
import { makeActor } from './assets.js';
import { GEAR, hasGear } from './gearmap.js';
import { shadowDisc } from './flesh.js';
import { AURA } from './wizard.js';

const PURPLE = new THREE.Color('#9a78e0'), TRIM = new THREE.Color('#e8c878');
const rs = (a = 1) => (Math.random() - 0.5) * 2 * a;
const DEVIL_IDS = ['pactblood', 'infchoir', 'judas', 'imps', 'maw', 'mephisto', 'brand'], HEAVEN_IDS = ['halo', 'grace', 'beatific', 'wings', 'virtue', 'seraph', 'mercy'];

export function createWizardModel() {
  const a = makeActor('wizard'); if (!a) return null;
  const root = new THREE.Group(); root.add(a.root);
  const muzzle = a.socket('muzzle') || a.root;
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffb060' })); muzzle.add(orb);
  const light = new THREE.PointLight('#ffa050', 70, 22, 2); light.position.set(1.2, 2.8, 1.2); root.add(light);
  root.add(shadowDisc(1.5));
  const W = { group: root, orb, light, actor: a, lookKey: '', gear: [], auras: [], phase: 0, pose: { belly: 0, hunch: 0 }, ups: [] };
  W.cast = () => { a.layer('cast', 0.9); };
  W.castBook = () => { a.playOnce('cast_book'); };
  W.hurt = () => { a.layer('hurt', 0.9); };
  W.pickup = () => { a.playOnce('pickup'); };

  W.setLook = ({ owned = [], sins = [], active = null, realm = 'inferno' }) => {
    const key = owned.join() + '|' + sins.join() + '|' + (active ? active.id : '') + '|' + realm; if (key === W.lookKey) return; W.lookKey = key;
    // gear: every piece we have a model for, on its socket
    for (const g of W.gear) { g.parent && g.parent.remove(g); } W.gear = [];
    const have = new Set([...owned, ...sins]);
    for (const g of GEAR) {
      if (!g.uses.some((u) => have.has(u)) || !hasGear(g.name)) continue;
      for (const sn of g.socket) { const s = a.socket(sn), p = makeActor(`gear_${g.name}`); if (!s || !p) continue; s.add(p.root); W.gear.push(p.root); }
    }
    const dev = owned.filter((id) => DEVIL_IDS.includes(id)).length + sins.filter((s) => ['wrath', 'violence', 'heresy', 'lust'].includes(s)).length * 0.5;
    const hv = owned.filter((id) => HEAVEN_IDS.includes(id)).length + (realm === 'paradiso' ? 1 : 0);
    const main = PURPLE.clone(), trim = TRIM.clone();
    if (hv) { main.lerp(new THREE.Color('#c8b8ff'), Math.min(0.7, hv * 0.25)); trim.lerp(new THREE.Color('#ffffff'), Math.min(1, hv * 0.4)); }
    if (dev) { main.lerp(new THREE.Color('#7a1830'), Math.min(0.85, dev * 0.28)); trim.lerp(new THREE.Color('#ff4050'), Math.min(0.8, dev * 0.3)); }
    const tints = { limbo: '#8a8a9c', gluttony: '#78904a', violence: '#8a2a30', treachery: '#6a9ac8', lust: '#b0507a', greed: '#b09040' };
    for (const s of sins) if (tints[s]) main.lerp(new THREE.Color(tints[s]), 0.5);
    a.setTint(main, trim);
    const red = dev >= 1 || owned.includes('frenzy') || sins.includes('wrath'); a.setEyes(red ? '#ff2a2a' : '#000000');
    const counts = {}; for (const id of owned) counts[id] = (counts[id] || 0) + 1;
    W.pose.belly = counts.gut || sins.includes('gluttony') ? 1 : 0; W.pose.hunch = sins.includes('limbo') ? 1 : 0; W.pose.slow = sins.includes('limbo') ? 0.7 : 1;
    a.morph('belly_swell', W.pose.belly); a.morph('hunch', W.pose.hunch);
    W.bookCol = active ? new THREE.Color(active.col) : new THREE.Color('#8ac8ff');
    W.auras = []; if (dev) W.auras.push([AURA.devil, Math.min(10, 3 + dev * 3)]); if (hv) W.auras.push([AURA.heaven, Math.min(10, 3 + hv * 2.5)]); for (const s of sins) W.auras.push([AURA[s], 4]);
  };

  W.update = (dt, c) => {
    const sp = c.speed, walking = sp > 0.6;
    if (a.hold <= 0) { if (walking) a.play('walk', 0.12, Math.min(2.2, sp / 8) * (W.pose.slow || 1)); else a.play('idle', 0.2); }
    a.update(dt);
    const ready = c.ready ? 0.5 + Math.sin(c.t * 6) * 0.25 : c.charge * 0.2; a.setGlow(0.6 + ready * 2);
    const emit = c.emit, p = root.position;
    if (emit) {
      if (c.ready && Math.random() < dt * 14) emit.sparkle(p.x + rs(0.7), 1.5 + rs(0.8), p.z + rs(0.7), c.activeCol);
      for (const [col, rate] of W.auras) if (Math.random() < dt * rate * 0.28) emit.mote(p.x + rs(0.9), 0.6 + Math.random() * 2.8, p.z + rs(0.9), col, [AURA.devil, AURA.wrath, AURA.heresy, AURA.violence].includes(col) ? 2.4 : 0.8);
    }
  };
  W.setLook({});
  return W;
}
