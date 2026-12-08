// Every authored model the game can use, in one place: its file, the clips it must have, and how the game finds it.
// This is the same list as the art asset specification. The game (assets.js) and the checker (tools/check-models.mjs) both read it.
// Pure data: no imports, so it runs in the browser and in node.

// clips that loop; any other clip plays once
export const LOOPING = new Set(['idle', 'walk', 'crawl', 'fly', 'hover', 'closed', 'open_idle', 'charge', 'stun', 'move', 'trot', 'barrage', 'spin', 'tumble', 'drift', 'weep', 'exposed_idle', 'submerged', 'gnaw', 'flap_loop', 'orbit_fast', 'glide', 'roll']);

// what every model's files are called and where they live, relative to public/models/
const file = (dir, name) => `${dir}/${name}.glb`;

// ── the wizard ──
export const WIZARD = {
  key: 'wizard', kind: 'wizard', file: file('wizard', 'wizard'),
  clips: ['idle', 'walk', 'cast', 'cast_book', 'hurt', 'pickup', 'death'], optional: ['spawn'],
  sockets: ['socket_muzzle', 'socket_hat_top', 'socket_hat_front', 'socket_hat_back', 'socket_hat_left', 'socket_hat_right', 'socket_halo', 'socket_head', 'socket_neck', 'socket_chest', 'socket_back', 'socket_tail', 'socket_belt', 'socket_hand_l', 'socket_hand_r', 'socket_shoulder_l', 'socket_shoulder_r', 'socket_foot_l', 'socket_foot_r'],
  materials: ['tint_main', 'tint_trim'], shapeKeys: ['belly_swell', 'hunch'],
};

// ── the eight basic monsters ──
export const BASIC = {
  maggot: ['idle', 'crawl', 'spawn', 'death'],
  fly: ['fly', 'spawn', 'death'],
  gaper: ['idle', 'walk', 'hurt', 'spawn', 'death'],
  pooter: ['hover', 'shoot', 'spawn', 'death'],
  host: ['closed', 'open', 'open_idle', 'shoot', 'close', 'spawn', 'death'],
  charger: ['idle', 'walk', 'windup', 'charge', 'spawn', 'death'],
  fatty: ['idle', 'walk', 'hurt', 'spawn', 'death'],
  tumour: ['idle', 'hurt', 'regrow', 'death'],
};

// ── floor monsters: 15 in Inferno, 12 in Paradiso ──
// base: the basic monster whose behaviour (and, where it says so, rig) it uses. extra: clips added to that rig. clips: its own set, for a new rig.
const fm = (id, realm, floor, base, extra = [], clips = null) => ({ id, realm, floor, base, extra, clips });
export const FLOOR = [
  fm('limbo_shade', 'inferno', 1, 'pooter'),
  fm('gale_soul', 'inferno', 2, 'fly', ['tumble']),
  fm('mud_wallower', 'inferno', 3, 'host'),
  fm('weight_roller', 'inferno', 4, 'charger'),
  fm('purse_cleric', 'inferno', 4, 'gaper', ['shoot']),
  fm('mud_brawler', 'inferno', 5, 'gaper', ['gnaw']),
  fm('sullen_bubbler', 'inferno', 5, 'host', [], ['submerged', 'rise', 'spit', 'sink', 'death']),
  fm('tomb_heretic', 'inferno', 6, 'host'),
  fm('wall_demon', 'inferno', 6, 'fly', ['dive']),
  fm('centaur_archer', 'inferno', 7, 'pooter', [], ['idle', 'trot', 'draw', 'spawn', 'death']),
  fm('harpy', 'inferno', 7, 'fly', ['swoop']),
  fm('malebranche', 'inferno', 8, 'gaper', ['hook']),
  fm('lead_cloak', 'inferno', 8, 'fatty'),
  fm('ice_head', 'inferno', 9, 'host'),
  fm('frozen_betrayer', 'inferno', 9, 'gaper'),
  fm('faint_face', 'paradiso', 1, 'fly'),
  fm('fame_lantern', 'paradiso', 2, 'fly'),
  fm('dancing_spark', 'paradiso', 3, 'fly', ['spin']),
  fm('garland_spirit', 'paradiso', 4, 'fly'),
  fm('blade_martyr', 'paradiso', 5, 'charger'),
  fm('cross_flare', 'paradiso', 5, 'fly', [], ['spin', 'spawn', 'death']),
  fm('eagle_mote', 'paradiso', 6, 'fly', ['swoop']),
  fm('letter_glyph', 'paradiso', 6, 'pooter'),
  fm('silent_monk', 'paradiso', 7, 'charger'),
  fm('whisper_star', 'paradiso', 8, 'pooter'),
  fm('choir_ring', 'paradiso', 9, 'tumour', ['spin']),
  fm('fallen_cherub', 'paradiso', 9, 'charger', [], ['fall', 'land', 'charge', 'idle', 'spawn', 'death']),
];

// ── the elites: one per realm. They appear in one random room on a floor and drop a devil item (Inferno) or an angel item (Paradiso) ──
const ELITE_CORE = ['idle', 'hurt', 'rage', 'death', 'spawn'];
export const ELITES = [
  { id: 'malacoda', realm: 'inferno', name: 'Malacoda', sub: 'evil tail, and a ledger of pacts', base: 'gaper', r: 1.5, hp: 7, glow: '#ff3a20', clips: [...ELITE_CORE, 'walk', 'hook', 'fan', 'summon', 'bargain'] },
  { id: 'ophan', realm: 'paradiso', name: 'The Ophan', sub: 'wheels within wheels, every one watching', base: 'pooter', r: 1.6, hp: 7, glow: '#ffe8a0', clips: [...ELITE_CORE, 'roll', 'shoot', 'ring', 'blink_all', 'summon'] },
];

// ── the 18 guardians ──
const CORE = ['idle', 'intro', 'hurt', 'rage', 'death'];
const bs = (id, name, realm, floor, r, mover, clips) => ({ id, name, realm, floor, r, clips: [...CORE, ...(mover ? ['move'] : []), ...clips] });
export const BOSSES = [
  bs('charon', 'Charon', 'inferno', 1, 2.4, true, ['shoot', 'slam', 'summon', 'beat_souls']),
  bs('minos', 'Minos', 'inferno', 2, 2.2, true, ['shoot', 'ring', 'slam', 'summon', 'judge', 'lash']),
  bs('cerberus', 'Cerberus', 'inferno', 3, 2.7, true, ['shoot', 'barrage', 'tell', 'charge', 'stun', 'summon', 'bite']),
  bs('plutus', 'Plutus', 'inferno', 4, 3.0, true, ['shoot', 'barrage', 'slam', 'summon', 'shout']),
  bs('phlegyas', 'Phlegyas', 'inferno', 5, 2.5, true, ['shoot', 'slam', 'summon', 'torch_hurl', 'rant']),
  bs('furies', 'The Furies', 'inferno', 6, 2.6, true, ['shoot', 'ring', 'summon', 'claw', 'medusa']),
  bs('minotaur', 'The Minotaur', 'inferno', 7, 2.6, true, ['tell', 'charge', 'stun', 'slam', 'summon', 'gnaw']),
  bs('geryon', 'Geryon', 'inferno', 8, 2.4, true, ['shoot', 'ring', 'summon', 'dive', 'sting', 'feign']),
  bs('lucifer', 'Lucifer', 'inferno', 9, 4.0, false, ['flap', 'shoot', 'barrage', 'ring', 'slam', 'summon']),
  bs('unkept_vow', 'The Unkept Vow', 'paradiso', 1, 2.6, true, ['shoot', 'ring', 'summon', 'veil_sweep', 'fade']),
  bs('ambitious_seraph', 'The Ambitious Seraph', 'paradiso', 2, 2.2, true, ['shoot', 'barrage', 'ring', 'summon', 'dive', 'preen']),
  bs('loving_hunger', 'The Loving Hunger', 'paradiso', 3, 2.4, true, ['shoot', 'barrage', 'ring', 'summon', 'reach', 'embrace']),
  bs('dimmed_sun', 'The Dimmed Sun', 'paradiso', 4, 3.2, true, ['shoot', 'ring', 'barrage', 'summon', 'flare', 'orbit_fast']),
  bs('cross_of_blades', 'The Cross of Blades', 'paradiso', 5, 2.6, true, ['tell', 'charge', 'stun', 'slam', 'shoot', 'summon', 'sweep', 'cross_flash']),
  bs('eagle_of_judgement', 'The Eagle of Judgement', 'paradiso', 6, 3.0, true, ['shoot', 'barrage', 'ring', 'summon', 'dive', 'judge']),
  bs('ladder', 'The Ladder', 'paradiso', 7, 1.6, true, ['shoot', 'slam', 'summon', 'rear', 'climb']),
  bs('saint_of_whispers', 'The Saint of Whispers', 'paradiso', 8, 2.4, true, ['shoot', 'barrage', 'ring', 'summon', 'examine', 'dazzle']),
  bs('empyrean_wound', 'The Empyrean Wound', 'paradiso', 9, 4.2, false, ['shoot', 'barrage', 'ring', 'summon', 'widen', 'collapse']),
];

// ── wizard gear: what item (or sin) shows which piece, and where it sits ──
export const GEAR = [
  { name: 'halo', socket: ['socket_halo'], uses: ['halo'] },
  { name: 'wings_small', socket: ['socket_back'], uses: ['wings'] },
  { name: 'wings_six', socket: ['socket_back'], uses: ['seraph'] },
  { name: 'horns_small', socket: ['socket_head'], uses: ['pactblood'] },
  { name: 'horns_large', socket: ['socket_head'], uses: ['mephisto'] },
  { name: 'tail_devil', socket: ['socket_tail'], uses: ['imps'] },
  { name: 'eye_hat_front', socket: ['socket_hat_front'], uses: ['eye'] },
  { name: 'eye_hat_back', socket: ['socket_hat_back'], uses: ['glance'] },
  { name: 'flame_crown', socket: ['socket_halo'], uses: ['cinder', 'infchoir'] },
  { name: 'thorn_ring', socket: ['socket_halo'], uses: ['thorn'] },
  { name: 'ice_crystals', socket: ['socket_shoulder_l'], uses: ['marrow', 'treachery'] },
  { name: 'bone_collar', socket: ['socket_neck'], uses: ['bounce', 'tooth'] },
  { name: 'coin_necklace', socket: ['socket_neck'], uses: ['greed'] },
  { name: 'coin_sack', socket: ['socket_back'], uses: ['greed'] },
  { name: 'mask_half', socket: ['socket_hat_front'], uses: ['fraud'] },
  { name: 'candle', socket: ['socket_hat_top'], uses: ['longwick'] },
  { name: 'boot_wings', socket: ['socket_foot_l', 'socket_foot_r'], uses: ['boots'] },
  { name: 'cape_torn', socket: ['socket_back'], uses: ['judas'] },
  { name: 'lantern', socket: ['socket_belt'], uses: ['wisps'] },
];
export const PROPS = [
  { name: 'heart_full', clips: ['idle'] }, { name: 'heart_half', clips: ['idle'] }, { name: 'pedestal', clips: [] },
];

// ── the flat list, with the budgets the checker holds each file to ──
const BUDGET = { wizard: { tris: 10000, mb: 8 }, basic: { tris: 4000, mb: 2 }, floor: { tris: 5000, mb: 2 }, elite: { tris: 12000, mb: 4 }, boss: { tris: 40000, mb: 8 }, gear: { tris: 1000, mb: 1 }, prop: { tris: 500, mb: 1 } };
const monsterClips = (m) => m.clips || [...BASIC[m.base], ...m.extra];
export const ALL = [
  { ...WIZARD, budget: BUDGET.wizard },
  ...Object.entries(BASIC).map(([id, clips]) => ({ key: `monster_${id}`, kind: 'basic', file: file('monsters', `monster_${id}`), clips, budget: BUDGET.basic })),
  ...FLOOR.map((m) => ({ key: `floor_${m.id}`, kind: 'floor', file: file('floor', `floor_${m.id}`), clips: monsterClips(m), budget: BUDGET.floor })),
  ...ELITES.map((m) => ({ key: `elite_${m.id}`, kind: 'elite', file: file('elites', `elite_${m.id}`), clips: m.clips, budget: BUDGET.elite })),
  ...BOSSES.map((b) => ({ key: `boss_${b.id}`, kind: 'boss', file: file('bosses', `boss_${b.id}`), clips: b.clips, budget: BUDGET.boss })),
  ...GEAR.map((g) => ({ key: `gear_${g.name}`, kind: 'gear', file: file('gear', `gear_${g.name}`), clips: [], budget: BUDGET.gear })),
  ...PROPS.map((p) => ({ key: p.name, kind: 'prop', file: file('props', p.name), clips: p.clips, budget: BUDGET.prop })),
];
export const BY_KEY = Object.fromEntries(ALL.map((s) => [s.key, s]));

// lookups the game uses
export const FLOOR_BY_ID = Object.fromEntries(FLOOR.map((m) => [m.id, m]));
export const ELITE_BY_REALM = Object.fromEntries(ELITES.map((m) => [m.realm, m]));
export const BOSS_BY_NAME = Object.fromEntries(BOSSES.map((b) => [b.name, b]));
export const floorMonstersFor = (realm, n) => FLOOR.filter((m) => m.realm === realm && m.floor === n).map((m) => m.id);
