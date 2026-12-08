// The two realms. Inferno is Dante's nine circles, one floor and one guardian each.
// Paradiso is the nine heavenly spheres as they would be if something had gotten in first: bright, wrong, and still hungry.
// boss: which of the four fight-shapes it uses (gorge, choir, worm, mass) and how it is dressed. sin: what hell may leave on you.
const f = (name, sub, floor, wall, accent, fog, hemi, rooms, boss, extra = {}) => ({ name, sub, floor, wall, accent, fog, hemi, rooms, boss, ...extra });

export const INFERNO = [
  f('Limbo', 'the unbaptised wait, and are not unhappy', '#3a3a44', '#202028', '#b8bccc', '#0c0c12', ['#9a9cb0', '#16161e'], 8,
    { key: 'gorge', id: 'charon', name: 'Charon', sub: 'the ferryman wants his coin', tint: [0.78, 0.86, 1.0], hp: 1.0 }, { sin: 'limbo', pool: ['maggot', 'fly', 'gaper'] }),
  f('Lust', 'a black wind that never rests', '#40283e', '#24142a', '#e070c8', '#12060f', ['#c07ab8', '#1c0a1c'], 9,
    { key: 'worm', id: 'minos', name: 'Minos', sub: 'his tail coils once for each circle', tint: [0.85, 0.55, 1.0], hp: 0.95 }, { sin: 'lust', pool: ['fly', 'gaper', 'pooter', 'maggot'] }),
  f('Gluttony', 'cold rain, and the filth it makes', '#2c3a28', '#17200f', '#a8d060', '#080e06', ['#88a870', '#0c140a'], 10,
    { key: 'gorge', id: 'cerberus', name: 'Cerberus', sub: 'three throats, none of them full', tint: [0.75, 1.0, 0.55], hp: 1.3 }, { sin: 'gluttony', pool: ['gaper', 'fatty', 'maggot', 'pooter'] }),
  f('Greed', 'they push their weights for ever', '#4a3c20', '#2a2010', '#ffd060', '#120c04', ['#c8a860', '#1c1408'], 10,
    { key: 'mass', id: 'plutus', name: 'Plutus', sub: 'he weeps coins, and they are hot', tint: [1.0, 0.85, 0.35], hp: 0.9 }, { sin: 'greed', pool: ['gaper', 'charger', 'pooter', 'host'] }),
  f('Wrath', 'the Styx, and what bites in it', '#26303c', '#141a24', '#6a9aff', '#060a12', ['#6888b8', '#0a1018'], 11,
    { key: 'choir', id: 'phlegyas', name: 'Phlegyas', sub: 'the boatman, shouting', tint: [0.55, 0.8, 1.0], hp: 1.0 }, { sin: 'wrath', pool: ['charger', 'gaper', 'pooter', 'fly', 'fatty'] }),
  f('Heresy', 'burning tombs, lids left open', '#4c2418', '#2e100a', '#ff7a40', '#140604', ['#d08060', '#280a06'], 11,
    { key: 'choir', id: 'furies', name: 'The Furies', sub: 'three sisters who know your name', tint: [1.0, 0.55, 0.45], hp: 1.15 }, { sin: 'heresy', pool: ['host', 'charger', 'fatty', 'pooter', 'gaper'] }),
  f('Violence', 'a wood where every branch bleeds', '#3c1c1c', '#220c0c', '#f04848', '#120404', ['#b86060', '#200606'], 12,
    { key: 'gorge', id: 'minotaur', name: 'The Minotaur', sub: 'it is more afraid than you are', tint: [1.0, 0.5, 0.45], hp: 1.45 }, { sin: 'violence', pool: ['charger', 'fatty', 'host', 'pooter', 'gaper'] }),
  f('Fraud', 'ten ditches, and a lie in each', '#38303e', '#1c1622', '#d0c040', '#0c0a10', ['#a8a070', '#16101a'], 12,
    { key: 'worm', id: 'geryon', name: 'Geryon', sub: 'an honest face, and the tail of a serpent', tint: [0.6, 1.0, 0.85], hp: 1.25 }, { sin: 'fraud', pool: ['host', 'fatty', 'charger', 'pooter', 'fly'] }),
  f('Treachery', 'the lake is ice, and so is he', '#34465c', '#1a2636', '#c8e8ff', '#060a12', ['#a0c0e0', '#0c121c'], 13,
    { key: 'mass', id: 'lucifer', name: 'Lucifer', sub: 'wings that make the cold', tint: [0.65, 0.85, 1.3], hp: 1.55 }, { sin: 'treachery', pool: ['host', 'fatty', 'charger', 'pooter', 'gaper', 'fly'] }),
];

export const PARADISO = [
  f('The Hollow Moon', 'vows kept loosely, light borrowed', '#8a90a8', '#4c5068', '#f0f4ff', '#1e2030', ['#e8ecff', '#38405c'], 9,
    { key: 'gorge', id: 'unkept_vow', name: 'The Unkept Vow', sub: 'she promised, once', tint: [1.4, 1.4, 1.5], hp: 1.5, halo: true }, { pool: ['maggot', 'fly', 'gaper', 'pooter'], warp: true, tint: [1.3, 1.3, 1.45] }),
  f('Mercury', 'ambition, polished to a shine', '#9a8f78', '#58503c', '#ffe8a8', '#221e14', ['#fff0c8', '#443c28'], 10,
    { key: 'choir', id: 'ambitious_seraph', name: 'The Ambitious Seraph', sub: 'six wings, and none of them his', tint: [1.5, 1.35, 0.9], hp: 1.55, halo: true }, { pool: ['gaper', 'pooter', 'charger', 'fly'], warp: true, tint: [1.4, 1.3, 0.9] }),
  f('Venus', 'love, and the appetite behind it', '#a07888', '#5c3c4a', '#ffb0d0', '#241218', ['#ffd0e4', '#442433'], 10,
    { key: 'worm', id: 'loving_hunger', name: 'The Loving Hunger', sub: 'it only wants to be close', tint: [1.5, 1.1, 1.3], hp: 1.55, halo: true }, { pool: ['fly', 'gaper', 'fatty', 'charger'], warp: true, tint: [1.4, 1.1, 1.3] }),
  f('The Sun', 'twelve lights, one of them dimmed', '#b09a58', '#665828', '#fff0a0', '#241e0c', ['#fff4b8', '#4c3e18'], 11,
    { key: 'mass', id: 'dimmed_sun', name: 'The Dimmed Sun', sub: 'it would like to be remembered', tint: [1.6, 1.4, 0.7], hp: 1.45, halo: true }, { pool: ['host', 'charger', 'pooter', 'fatty'], warp: true, tint: [1.5, 1.35, 0.8] }),
  f('Mars', 'a cross of fighters, and the fighting', '#8a5a58', '#4e2c2c', '#ffd0a0', '#201010', ['#ffd0b8', '#3c1c1c'], 11,
    { key: 'gorge', id: 'cross_of_blades', name: 'The Cross of Blades', sub: 'martyrs, but with edges', tint: [1.6, 1.1, 0.9], hp: 1.85, halo: true }, { pool: ['charger', 'host', 'fatty', 'pooter'], warp: true, tint: [1.5, 1.1, 0.95] }),
  f('Jupiter', 'justice, with its eyes open', '#7888a8', '#3c4868', '#d0e0ff', '#121828', ['#d8e4ff', '#2c3858'], 12,
    { key: 'choir', id: 'eagle_of_judgement', name: 'The Eagle of Judgement', sub: 'it has been counting', tint: [1.2, 1.35, 1.7], hp: 1.85, halo: true }, { pool: ['host', 'charger', 'fatty', 'fly', 'pooter'], warp: true, tint: [1.2, 1.3, 1.6] }),
  f('Saturn', 'a ladder of silence, going up', '#9a9a90', '#58584c', '#fff8e0', '#1c1c18', ['#fffce8', '#383830'], 12,
    { key: 'worm', id: 'ladder', name: 'The Ladder', sub: 'every rung is a held breath', tint: [1.45, 1.45, 1.3], hp: 1.9, halo: true }, { pool: ['host', 'fatty', 'charger', 'gaper', 'pooter'], warp: true, tint: [1.4, 1.4, 1.3] }),
  f('The Fixed Stars', 'the heavens, rehearsing their hymn', '#706898', '#38305c', '#c8b8ff', '#0e0a1c', ['#c8c0ff', '#241c44'], 13,
    { key: 'mass', id: 'saint_of_whispers', name: 'The Saint of Whispers', sub: 'what it says, it says to you', tint: [1.3, 1.1, 1.8], hp: 1.9, halo: true }, { pool: ['host', 'fatty', 'charger', 'fly', 'pooter', 'gaper'], warp: true, tint: [1.3, 1.1, 1.7] }),
  f('The Primum Mobile', 'the edge of everything, and something at it', '#d8d0c0', '#807860', '#ffffff', '#2c2a24', ['#ffffff', '#50483c'], 14,
    { key: 'mass', id: 'empyrean_wound', name: 'The Empyrean Wound', sub: 'it is where the light comes out', tint: [1.9, 1.8, 1.5], hp: 2.4, halo: true }, { pool: ['host', 'fatty', 'charger', 'fly', 'pooter', 'gaper'], warp: true, tint: [1.7, 1.6, 1.4] }),
];

export const REALMS = { inferno: INFERNO, paradiso: PARADISO };
export const realmFloor = (realm, n) => REALMS[realm][n - 1];
