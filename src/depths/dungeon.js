// The floors: a grid of rooms in a tree with a few loops, one treasure room and one boss room at dead ends.
export const W = 32, H = 19, DOOR = 3.8; // the room's inside, and a doorway's width
import { realmFloor } from './realms.js';
export const FLOORS = null; // (see realms.js)
export const DIRS = { N: [0, -1], S: [0, 1], W: [-1, 0], E: [1, 0] };
export const OPP = { N: 'S', S: 'N', W: 'E', E: 'W' };

export function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const key = (x, y) => `${x},${y}`;
export function genFloor(n, rng, realm = 'inferno') {
  const F = realmFloor(realm, n), cells = new Map(), mk = (x, y) => { const r = { gx: x, gy: y, type: 'combat', doors: {}, visited: false, seen: false, cleared: false, rocks: [], blood: [], pickups: [], pedestals: [], dist: 0, wavesLeft: 0 }; cells.set(key(x, y), r); return r; };
  const start = mk(4, 4); start.type = 'start'; const list = [start], deg = (x, y) => Object.values(DIRS).filter(([dx, dy]) => cells.has(key(x + dx, y + dy))).length;
  let guard = 0;
  while (list.length < F.rooms && guard++ < 500) {
    const from = list[(rng() * list.length) | 0], [dx, dy] = Object.values(DIRS)[(rng() * 4) | 0], x = from.gx + dx, y = from.gy + dy;
    if (x < 0 || y < 0 || x > 8 || y > 8 || cells.has(key(x, y)) || deg(x, y) > 1) continue; list.push(mk(x, y));
  }
  for (const r of list) for (const [d, [dx, dy]] of Object.entries(DIRS)) if (cells.has(key(r.gx + dx, r.gy + dy))) r.doors[d] = true;
  // how far each is from the start
  const q = [start], seen = new Set([start]); while (q.length) { const r = q.shift(); for (const [d, [dx, dy]] of Object.entries(DIRS)) { const o = r.doors[d] && cells.get(key(r.gx + dx, r.gy + dy)); if (o && !seen.has(o)) { seen.add(o); o.dist = r.dist + 1; q.push(o); } } }
  const ends = list.filter((r) => r !== start && Object.keys(r.doors).length === 1).sort((a, b) => b.dist - a.dist);
  const boss = ends[0], treasure = ends[1] || ends[0]; boss.type = 'boss'; if (treasure !== boss) treasure.type = 'treasure';
  else { // a floor so small it has one dead end: hang a treasure room off the room before the boss
    const o = list.find((r) => r.type === 'combat'); o.type = 'treasure';
  }
  // a devil's room in hell: another dead end, from the second circle down
  if (realm === 'inferno' && n >= 2 && rng() < 0.75) { const d = ends.find((r) => r.type === 'combat'); if (d) d.type = 'devil'; }
  for (const r of list) layout(r, rng);
  // walls that are not quite walls: a crack in a side with no door, hiding a way into Purgatorio
  if (realm === 'inferno') {
    const cand = list.filter((r) => r.type === 'combat' || r.type === 'start'), sides = (r) => Object.keys(DIRS).filter((d) => !r.doors[d]);
    for (const r of cand) if (rng() < 0.22) { const s = sides(r); if (s.length) r.secret = { side: s[(rng() * s.length) | 0], hp: 30, open: false }; }
    if (!list.some((r) => r.secret) && cand.length) { const r = cand[(rng() * cand.length) | 0], s = sides(r); if (s.length) r.secret = { side: s[(rng() * s.length) | 0], hp: 30, open: false }; }
  }
  // one elite a floor, in a combat room of its own: it drops a devil item in hell and an angel's in heaven
  for (const r of list) if (r.type === 'combat' && r.dist > 1 && rng() < 0.075) r.elite = true; // a rare encounter: one combat room in twenty, never beside the start
  return { rooms: cells, list, start, boss, F, realm };
}

// the rocks in a room: handcrafted shapes, mirrored, kept off the doorways and the middle
const SHAPES = [
  [], [],
  [[-8, -4], [8, -4], [-8, 4], [8, 4]],
  [[-5, -3], [5, -3], [-5, 3], [5, 3], [-7, 0], [7, 0]],
  [[-9, -5], [-7, -5], [9, -5], [7, -5], [-9, 5], [-7, 5], [9, 5], [7, 5]],
  [[-6, -2], [-6, 0], [-6, 2], [6, -2], [6, 0], [6, 2]],
  [[0, -4.4], [0, 4.4], [-10, 0], [10, 0], [-4, 0], [4, 0]],
  [[-3, -3], [3, -3], [-3, 3], [3, 3], [-11, -6], [11, 6]],
  [[-8, -2], [-8, 2], [8, -2], [8, 2], [-4, -5], [4, 5]],
];
function layout(r, rng) {
  if (r.type !== 'combat') return;
  const s = SHAPES[(rng() * SHAPES.length) | 0]; r.rocks = s.map(([x, z]) => ({ x, z, r: 1.05 + rng() * 0.2, seed: rng() * 99 }));
}

// what a combat room holds: [type, count] per wave, scaled by floor
export function waves(floor, rng, pool, depth = floor) {
  const n = depth >= 3 && rng() < 0.55 ? 2 : 1, out = []; floor = Math.min(depth, 5);
  for (let w = 0; w < n; w++) {
    const count = 2 + floor + ((rng() * 3) | 0) - (n > 1 ? 1 : 0), list = [];
    for (let i = 0; i < count; i++) { const t = pool[(rng() * pool.length) | 0]; list.push(t); if (t === 'fly' || t === 'maggot') { list.push(t); if (rng() < 0.5) list.push(t); } if (t === 'fatty' && list.filter((x) => x === 'fatty').length > 1) list.pop(); }
    out.push(list);
  }
  return out;
}
