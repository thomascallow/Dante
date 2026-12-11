// Items. Passives change how you shoot and what shooting does; actives are spells that charge as you clear rooms.
// Treasure rooms and bosses offer three; you take one, and the rest are gone.
import { SPELLS } from '../spells.js';
const SP = Object.fromEntries(SPELLS.map((s) => [s.key, s]));
export const COL = { fire: SP.fire.colour, frost: SP.frost.colour, sing: SP.singularity.colour, boom: SP.explosion.colour, blood: '#e8404a', gold: '#f1d9a4', green: '#8affb0', bone: '#e8dcc0' };

export function baseStats() {
  return {
    sins: [], maxHp: 6, hp: 6, dmg: 3.5, tears: 2.7, range: 0.85, shotSpeed: 20, speed: 8.2, size: 1, multi: 1, spread: 0.13,
    slick: 0, healK: 1, takeExtra: 0, wild: 0, liar: 0, invT: 0.95, chargeExtra: 0, bleed: 0, pierce: 0, homing: 0, chill: 0, burn: 0, bounce: 0, spectral: false, backshot: false, boom: 0, siphon: 0, orbit: 0, shield: 0, thorns: 0, seed: 0, frenzy: 0, chain: 0,
  };
}

// each: id, name, desc, col, sides (the polygon its icon is drawn with), apply(st), rare (offered a little less)
export const PASSIVES = [
  { id: 'heart', name: 'Swollen Heart', desc: '+1 heart. Heals fully.', col: COL.blood, sides: 5, apply: (s) => { s.maxHp += 2; s.hp = s.maxHp; } },
  { id: 'sulfur', name: 'Sulfur Wick', desc: '+1.5 damage.', col: COL.fire, sides: 3, apply: (s) => { s.dmg += 1.5; } },
  { id: 'twin', name: 'Twin Wicks', desc: 'Fire two tears in a fan.', col: COL.fire, sides: 6, apply: (s) => { s.multi += 1; s.dmg *= 0.85; } },
  { id: 'pulse', name: 'Rapid Pulse', desc: 'Shoot much faster.', col: COL.fire, sides: 4, apply: (s) => { s.tears += 1.0; } },
  { id: 'longwick', name: 'Long Wick', desc: 'Tears fly farther and faster.', col: COL.gold, sides: 3, apply: (s) => { s.range += 0.45; s.shotSpeed += 4; } },
  { id: 'boots', name: 'Hex Boots', desc: 'Move faster.', col: COL.gold, sides: 4, apply: (s) => { s.speed += 1.8; } },
  { id: 'needle', name: 'Needle Flame', desc: 'Tears pass through two more enemies.', col: COL.fire, sides: 3, apply: (s) => { s.pierce += 2; } },
  { id: 'seeker', name: 'Hex Sigil', desc: 'Tears curve toward enemies.', col: COL.sing, sides: 7, apply: (s) => { s.homing += 1; } },
  { id: 'marrow', name: 'Frozen Marrow', desc: 'Tears may freeze. Frozen enemies shatter for extra damage.', col: COL.frost, sides: 6, apply: (s) => { s.chill += 0.22; } },
  { id: 'cinder', name: 'Cinder Crown', desc: 'Tears set enemies alight.', col: '#ff9a40', sides: 3, apply: (s) => { s.burn += 1; } },
  { id: 'bounce', name: 'Bone Bounce', desc: 'Tears ricochet off walls twice.', col: COL.bone, sides: 4, apply: (s) => { s.bounce += 2; } },
  { id: 'ghost', name: 'Ghost Wax', desc: 'Tears pass through rocks. Flies a little farther.', col: '#b8c8ff', sides: 6, apply: (s) => { s.spectral = true; s.range += 0.2; } },
  { id: 'eye', name: 'Swollen Eye', desc: 'Huge slow tears that hit much harder.', col: COL.blood, sides: 8, apply: (s) => { s.size *= 1.7; s.dmg += 1.2; s.tears -= 0.55; } },
  { id: 'glance', name: 'Backward Glance', desc: 'Also fire behind you.', col: COL.bone, sides: 5, apply: (s) => { s.backshot = true; } },
  { id: 'gut', name: 'Volatile Gut', desc: 'Enemies burst when they die.', col: COL.boom, sides: 8, apply: (s) => { s.boom += 1; } },
  { id: 'tooth', name: 'Leech Tooth', desc: 'Kills sometimes heal half a heart.', col: COL.green, sides: 3, apply: (s) => { s.siphon += 1; } },
  { id: 'wisps', name: 'Orbiting Wisps', desc: 'Two wisps circle you, burning and blocking tears.', col: '#ffd98a', sides: 6, apply: (s) => { s.orbit += 2; } },
  { id: 'cloak', name: 'Soul Cloak', desc: 'Block one hit in every room.', col: '#b8c8ff', sides: 5, apply: (s) => { s.shield += 1; } },
  { id: 'thorn', name: 'Thorn Halo', desc: 'When hurt, a ring of flame hurts everything near you.', col: '#ff9a40', sides: 7, apply: (s) => { s.thorns += 1; } },
  { id: 'seed', name: 'Black Seed', desc: 'Every sixth tear opens a tiny singularity.', col: COL.sing, sides: 7, apply: (s) => { s.seed += 1; } },
  { id: 'frenzy', name: 'Frenzy', desc: 'Each kill briefly speeds up your shooting.', col: COL.blood, sides: 4, apply: (s) => { s.frenzy += 1; } },
  { id: 'storm', name: 'Storm Tear', desc: 'Tears arc lightning to a second enemy.', col: '#c8e0ff', sides: 3, apply: (s) => { s.chain += 1; } },
  { id: 'martyr', name: "Martyr's Blood", desc: '+2.5 damage, but lose a heart.', col: '#ff6a5a', sides: 5, apply: (s) => { s.dmg += 2.5; s.maxHp = Math.max(2, s.maxHp - 2); s.hp = Math.min(s.hp, s.maxHp); } },
];

// actives: charge is the number of rooms to clear
export const ACTIVES = [
  { id: 'frostnova', name: 'Frost Nova', desc: 'Freeze everything near you.', col: COL.frost, sides: SP.frost.sides, charge: 3, active: true },
  { id: 'void', name: 'The Void', desc: 'A singularity at your cursor: pulls everything in, then collapses.', col: COL.sing, sides: SP.singularity.sides, charge: 4, active: true },
  { id: 'cataclysm', name: 'Cataclysm Sigil', desc: 'A huge delayed blast at your cursor. Worst for the frozen and the gathered.', col: COL.boom, sides: SP.explosion.sides, charge: 6, active: true },
  { id: 'lantern', name: 'Bleeding Lantern', desc: 'Heal a heart and scorch every enemy in the room.', col: COL.blood, sides: 5, charge: 4, active: true },
];

// ── hell's bargains: power with a price. Taking one is a choice; Repentance in Purgatorio gives them back. ──
export const DEVIL = [
  { id: 'pactblood', name: 'Pact of Blood', desc: '+3 damage. Costs a heart.', col: '#ff2a2a', sides: 3, devil: true, apply: (s) => { s.dmg += 3; s.maxHp = Math.max(2, s.maxHp - 2); s.hp = Math.min(s.hp, s.maxHp); } },
  { id: 'infchoir', name: 'Infernal Choir', desc: 'Shoot far faster and farther. Costs a heart.', col: '#ff5a2a', sides: 5, devil: true, apply: (s) => { s.tears += 1.8; s.range += 0.3; s.maxHp = Math.max(2, s.maxHp - 2); s.hp = Math.min(s.hp, s.maxHp); } },
  { id: 'judas', name: "Judas' Kiss", desc: 'Tears home, pierce and burn. You are marked by Treachery.', col: '#c0102a', sides: 4, devil: true, apply: (s) => { s.homing += 1; s.pierce += 2; s.burn += 2; SINS.treachery.apply(s); s.sins.push('treachery'); } },
  { id: 'imps', name: 'Soulbound Imps', desc: 'Three burning imps circle you. Costs a heart.', col: '#ff9a40', sides: 6, devil: true, apply: (s) => { s.orbit += 3; s.maxHp = Math.max(2, s.maxHp - 2); s.hp = Math.min(s.hp, s.maxHp); } },
  { id: 'maw', name: 'Cerberus Maw', desc: 'Fire three tears at once. You are marked by Gluttony.', col: '#a0d040', sides: 7, devil: true, apply: (s) => { s.multi += 2; s.dmg *= 0.9; SINS.gluttony.apply(s); s.sins.push('gluttony'); } },
  { id: 'mephisto', name: "Mephisto's Contract", desc: '+2 damage, faster, quicker. Costs two hearts.', col: '#ff0050', sides: 8, devil: true, apply: (s) => { s.dmg += 2; s.tears += 0.8; s.speed += 1.2; s.maxHp = Math.max(2, s.maxHp - 4); s.hp = Math.min(s.hp, s.maxHp); } },
  { id: 'brand', name: 'Brand of Wrath', desc: 'Tears burn and chain lightning. Your aim goes wild.', col: '#ff6a2a', sides: 5, devil: true, apply: (s) => { s.burn += 2; s.chain += 1; s.dmg += 1; SINS.wrath.apply(s); s.sins.push('wrath'); } },
];

// ── heaven: what Purgatorio's top terrace gives you ──
export const HEAVEN = [
  { id: 'halo', name: 'Borrowed Halo', desc: 'Two wisps of light circle you. Block a hit each room.', col: '#fff0b0', sides: 6, heaven: true, apply: (s) => { s.orbit += 2; s.shield += 1; } },
  { id: 'grace', name: 'Grace', desc: '+2 hearts. Heals fully.', col: '#ffe0e0', sides: 5, heaven: true, apply: (s) => { s.maxHp += 4; s.hp = s.maxHp; } },
  { id: 'beatific', name: 'Beatific Light', desc: 'Tears pierce, fly far and hit harder.', col: '#ffffff', sides: 8, heaven: true, apply: (s) => { s.dmg += 2; s.pierce += 3; s.range += 0.35; } },
  { id: 'wings', name: 'Small Wings', desc: 'Move much faster. Tears pass through rocks.', col: '#d8e8ff', sides: 4, heaven: true, apply: (s) => { s.speed += 2.6; s.spectral = true; } },
  { id: 'virtue', name: 'Cardinal Virtue', desc: 'Shoot faster; kills heal more often.', col: '#ffd890', sides: 7, heaven: true, apply: (s) => { s.tears += 1.2; s.siphon += 2; } },
  { id: 'seraph', name: 'Seraph\'s Eye', desc: 'Tears seek enemies and set them alight.', col: '#ffb0a0', sides: 3, heaven: true, apply: (s) => { s.homing += 1; s.burn += 1; s.dmg += 1; } },
  { id: 'mercy', name: 'Mercy', desc: 'Longer grace after being hurt. Thorns of light.', col: '#e8ffe8', sides: 6, heaven: true, apply: (s) => { s.invT += 0.6; s.thorns += 1; } },
];

// ── the sins, one for each circle, that hell may leave on you. Purgatorio washes them off. ──
export const SINS = {
  limbo: { name: 'Limbo', desc: 'Longing: you move slower.', col: '#b8bccc', sides: 4, apply: (s) => { s.speed *= 0.86; } },
  lust: { name: 'Lust', desc: 'You slide, and cannot stop.', col: '#e070c8', sides: 5, apply: (s) => { s.slick = 1; } },
  gluttony: { name: 'Gluttony', desc: 'Healing is halved; shooting is slower.', col: '#a8d060', sides: 7, apply: (s) => { s.healK = 0.5; s.tears *= 0.88; } },
  greed: { name: 'Greed', desc: 'Everything takes a little more from you.', col: '#ffd060', sides: 6, apply: (s) => { s.takeExtra = 1; } },
  wrath: { name: 'Wrath', desc: 'Your tears fly wild.', col: '#6a9aff', sides: 3, apply: (s) => { s.wild = 1; } },
  heresy: { name: 'Heresy', desc: 'Your spells charge more slowly.', col: '#ff7a40', sides: 8, apply: (s) => { s.chargeExtra = 1; } },
  violence: { name: 'Violence', desc: 'Entering a room opens a wound.', col: '#f04848', sides: 5, apply: (s) => { s.bleed = 1; } },
  fraud: { name: 'Fraud', desc: 'Your aim is a liar.', col: '#d0c040', sides: 7, apply: (s) => { s.liar = 1; } },
  treachery: { name: 'Treachery', desc: 'Grace after a hit is far shorter.', col: '#c8e8ff', sides: 4, apply: (s) => { s.invT = Math.min(s.invT, 0.45); } },
};
for (const k in SINS) SINS[k].id = 'sin_' + k;

export const PENANCE = { id: 'penance', name: 'Penance', desc: 'A heart, given back.', col: '#ffe8b0', sides: 5, apply: (s) => { s.maxHp += 2; } };
export const ALL = [...PASSIVES, ...ACTIVES, ...DEVIL, ...HEAVEN, PENANCE];
export const byId = Object.fromEntries(ALL.map((i) => [i.id, i]));

export const gate = { locked: () => false }; // set by the game: items still locked behind a goal are never offered
// three different things you do not own yet (an active you carry counts as owned; passives that stack are still offered once)
export function offer(rng, owned, n = 3, { activeChance = 0.28 } = {}) {
  const have = new Set(owned), out = [];
  const pool = (list) => list.filter((i) => !have.has(i.id) && !out.includes(i) && !gate.locked(i.id));
  while (out.length < n) {
    const wantActive = rng() < activeChance && !out.some((i) => i.active), list = pool(wantActive ? ACTIVES : PASSIVES);
    const src = list.length ? list : pool(ALL); if (!src.length) break;
    out.push(src[(rng() * src.length) | 0]);
  }
  return out;
}

// Build your stats again from what you own and what is on you; hp is kept in proportion where it can be.
export function recompute(ids, sins, old) {
  const st = baseStats(); for (const id of ids) { const it = byId[id]; if (it && !it.active) it.apply(st); }
  const have = new Set(st.sins); for (const k of sins) if (!have.has(k)) { SINS[k].apply(st); st.sins.push(k); have.add(k); }
  st.hp = old ? Math.min(st.maxHp, Math.max(1, old.hp)) : st.hp; return st;
}
export function offerFrom(rng, list, owned, n = 3) { const have = new Set(owned), pool = list.filter((i) => !have.has(i.id) && !gate.locked(i.id)), out = []; while (out.length < n && pool.length) out.push(pool.splice((rng() * pool.length) | 0, 1)[0]); return out; }
