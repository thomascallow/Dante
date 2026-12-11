// Progress that outlives a run: what you have seen, what you have earned, and what is still locked. Kept in localStorage.
const KEY = 'dante_meta';
const fresh = () => ({ best: { inferno: 0, paradiso: 0 }, bosses: 0, kills: 0, runs: 0, wins: { inferno: 0, hard: 0, paradiso: 0 }, seen: {}, tally: {}, skin: 'default', sphere: 1, unl: {} });
let M = fresh();
try { const j = JSON.parse(localStorage.getItem(KEY)); if (j) { const d = fresh(); M = Object.assign(d, j, { best: { ...d.best, ...j.best }, wins: { ...d.wins, ...j.wins } }); } } catch (e) { /* first visit, or private mode */ }
export const meta = M;
export function saveMeta() { try { localStorage.setItem(KEY, JSON.stringify(M)); } catch (e) { /* private mode */ } }

// goals: id -> [what the player reads, how it is met]
export const GOALS = {
  circle3: ['Reach circle 3', (m) => m.best.inferno >= 3],
  circle4: ['Reach circle 4', (m) => m.best.inferno >= 4],
  circle5: ['Reach circle 5', (m) => m.best.inferno >= 5],
  circle6: ['Reach circle 6', (m) => m.best.inferno >= 6],
  circle7: ['Reach circle 7', (m) => m.best.inferno >= 7],
  boss1: ['Defeat a guardian', (m) => m.bosses >= 1],
  boss5: ['Defeat 5 guardians', (m) => m.bosses >= 5],
  kills200: ['Slay 200 creatures', (m) => m.kills >= 200],
  infwin: ['Beat Inferno', (m) => m.wins.inferno > 0],
  hardwin: ['Beat Inferno on Hard', (m) => m.wins.hard > 0],
  parwin: ['Beat Paradiso', (m) => m.wins.paradiso > 0],
  sphere4: ['Reach sphere 4', (m) => m.best.paradiso >= 4],
  sphere7: ['Reach sphere 7', (m) => m.best.paradiso >= 7],
};
export const goalMet = (g) => !g || GOALS[g][1](M);
export const goalText = (g) => GOALS[g][0];

// items that must be earned before they can be offered
export const LOCKS = {
  marrow: 'circle3', void: 'circle3', wisps: 'circle3',
  storm: 'circle4', thorn: 'circle4',
  cataclysm: 'boss1', cinder: 'boss1',
  lantern: 'circle5', seed: 'circle5',
  frenzy: 'kills200', infchoir: 'circle6', maw: 'circle7',
  virtue: 'sphere4', seraph: 'sphere7', beatific: 'sphere4',
};
export const isLocked = (id) => !!LOCKS[id] && !goalMet(LOCKS[id]);

// wizard looks: robe, hat and trim
export const SKINS = {
  default: { name: 'Violet', goal: null, cloak: '#3a2760', trim: '#b89860' },
  ash: { name: 'Ashen', goal: 'circle3', cloak: '#4a4a58', trim: '#d0d0e0' },
  verdant: { name: 'Verdant', goal: 'boss5', cloak: '#1f4a3a', trim: '#a8e8b0' },
  ember: { name: 'Ember', goal: 'hardwin', cloak: '#6a1e18', trim: '#ffb050' },
  gilded: { name: 'Gilded', goal: 'parwin', cloak: '#6a5018', trim: '#fff0b0' },
};
export const skinOpen = (k) => !SKINS[k].goal || goalMet(SKINS[k].goal);

// paradiso: sphere 1 opens with the realm; later spheres open by reaching them
export const sphereGoal = (n) => (n <= 1 ? null : `Reach sphere ${n}`);
export const sphereOpen = (n) => n <= 1 || M.best.paradiso >= n;

export function noteSeen(id) { if (!M.seen[id]) { M.seen[id] = 1; saveMeta(); } }

// after anything that could have changed a goal: the list of things that just opened
export function newlyOpen(byId) {
  const out = [];
  for (const id in LOCKS) if (!M.unl[id] && goalMet(LOCKS[id])) { M.unl[id] = 1; out.push(byId[id] ? byId[id].name : id); }
  for (const k in SKINS) if (SKINS[k].goal && !M.unl['skin_' + k] && goalMet(SKINS[k].goal)) { M.unl['skin_' + k] = 1; out.push(SKINS[k].name + ' robes'); }
  for (let n = 2; n <= 9; n++) if (!M.unl['sph' + n] && sphereOpen(n)) { M.unl['sph' + n] = 1; out.push(`Start at sphere ${n}`); }
  if (out.length) saveMeta(); return out;
}
