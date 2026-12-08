// Writes a plain stand-in .glb for any model in the list: a coloured box with every required clip, socket and material name, so the
// wiring (file names, clips, sockets) can be tried before the real art arrives. These are NOT art: do not ship them.
//   node tools/make-stand-in.mjs boss_charon              writes tmp-models/bosses/boss_charon.glb
//   node tools/make-stand-in.mjs all --out some/folder    writes every model
import fs from 'node:fs';
import path from 'node:path';
import { ALL, BY_KEY } from '../src/depths/modelspec.js';

const args = process.argv.slice(2), outI = args.indexOf('--out'), out = outI >= 0 ? args.splice(outI, 2)[1] : 'tmp-models', want = args[0];
if (!want) { console.error('usage: node tools/make-stand-in.mjs <model key | all> [--out folder]'); process.exit(1); }
const list = want === 'all' ? ALL : [BY_KEY[want]]; if (list.some((s) => !s)) { console.error(`unknown model "${want}". Keys: ${ALL.map((s) => s.key).join(', ')}`); process.exit(1); }

const SIZE = { wizard: [1.6, 4.6, 1.6], basic: [1, 1.4, 1.4], floor: [1, 1.4, 1.4], elite: [2.4, 3, 2.4], boss: [3.5, 5, 3.5], gear: [0.5, 0.5, 0.5], prop: [0.5, 0.5, 0.5] };
const COLORS = { wizard: [0.8, 0.7, 1], basic: [0.9, 0.7, 0.6], floor: [0.7, 0.9, 0.7], elite: [1, 0.7, 0.4], boss: [0.9, 0.5, 0.5], gear: [1, 0.9, 0.5], prop: [1, 0.5, 0.5] };

function glb(spec) {
  const [w, h, d] = SIZE[spec.kind], hx = w / 2, hz = d / 2, P = [], N = [], I = [];
  const faces = [[[0, 0, 1], [-hx, 0, hz], [hx, 0, hz], [hx, h, hz], [-hx, h, hz]], [[0, 0, -1], [hx, 0, -hz], [-hx, 0, -hz], [-hx, h, -hz], [hx, h, -hz]], [[1, 0, 0], [hx, 0, hz], [hx, 0, -hz], [hx, h, -hz], [hx, h, hz]], [[-1, 0, 0], [-hx, 0, -hz], [-hx, 0, hz], [-hx, h, hz], [-hx, h, -hz]], [[0, 1, 0], [-hx, h, hz], [hx, h, hz], [hx, h, -hz], [-hx, h, -hz]], [[0, -1, 0], [-hx, 0, -hz], [hx, 0, -hz], [hx, 0, hz], [-hx, 0, hz]]];
  faces.forEach(([n, ...v], f) => { for (const p of v) { P.push(...p); N.push(...n); } I.push(f * 4, f * 4 + 1, f * 4 + 2, f * 4, f * 4 + 2, f * 4 + 3); });
  const bufs = []; let off = 0; const views = [], acc = [];
  const add = (arr, type, comp, ct, target, minmax) => { const b = Buffer.from(ct === 5123 ? new Uint16Array(arr).buffer : new Float32Array(arr).buffer); const pad = (4 - (b.length % 4)) % 4; views.push({ buffer: 0, byteOffset: off, byteLength: b.length, ...(target ? { target } : {}) }); bufs.push(b, Buffer.alloc(pad)); off += b.length + pad; acc.push({ bufferView: views.length - 1, componentType: ct, count: arr.length / comp, type, ...(minmax || {}) }); return acc.length - 1; };
  const aP = add(P, 'VEC3', 3, 5126, 34962, { min: [-hx, 0, -hz], max: [hx, h, hz] }), aN = add(N, 'VEC3', 3, 5126, 34962), aI = add(I, 'SCALAR', 1, 5123, 34963);
  const nodes = [{ name: 'root', children: [] }], rootKids = nodes[0].children;
  nodes.push({ name: 'body', mesh: 0 }); rootKids.push(1);
  const sockets = spec.kind === 'wizard' ? WIZ : [];
  for (const s of sockets) { nodes.push({ name: s, translation: [0, h * 0.5, 0.4] }); rootKids.push(nodes.length - 1); }
  const names = [...spec.clips, ...(spec.optional || [])], animations = [];
  const tIn = add([0, 0.5, 1], 'SCALAR', 1, 5126, null, { min: [0], max: [1] });
  names.forEach((n, i) => { const a = 0.15 + (i % 5) * 0.05, q = (ang) => [0, Math.sin(ang / 2), 0, Math.cos(ang / 2)]; const out = add([...q(0), ...q(a), ...q(0)], 'VEC4', 4, 5126); animations.push({ name: n, samplers: [{ input: tIn, output: out, interpolation: 'LINEAR' }], channels: [{ sampler: 0, target: { node: 1, path: 'rotation' } }] }); });
  const mats = [{ name: 'tint_main', pbrMetallicRoughness: { baseColorFactor: [...COLORS[spec.kind], 1], metallicFactor: 0, roughnessFactor: 0.8 } }, { name: 'tint_trim', pbrMetallicRoughness: { baseColorFactor: [1, 0.85, 0.5, 1], metallicFactor: 0, roughnessFactor: 0.8 } }, { name: 'eye_glow', emissiveFactor: [1, 1, 1] }, { name: 'glow', emissiveFactor: [0.5, 0.5, 1] }];
  const json = { asset: { version: '2.0', generator: 'make-stand-in' }, scene: 0, scenes: [{ nodes: [0] }], nodes, meshes: [{ name: 'stand_in', primitives: [{ attributes: { POSITION: aP, NORMAL: aN }, indices: aI, material: 0 }] }], materials: mats, accessors: acc, bufferViews: views, buffers: [{ byteLength: off }], ...(animations.length ? { animations } : {}) };
  let j = Buffer.from(JSON.stringify(json)); j = Buffer.concat([j, Buffer.alloc((4 - (j.length % 4)) % 4, 0x20)]); const bin = Buffer.concat(bufs);
  const head = Buffer.alloc(12); head.write('glTF', 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + j.length + 8 + bin.length, 8);
  const ch = (len, type) => { const b = Buffer.alloc(8); b.writeUInt32LE(len, 0); b.write(type, 4, 'latin1'); return b; };
  return Buffer.concat([head, ch(j.length, 'JSON'), j, ch(bin.length, 'BIN\0'), bin]);
}
const WIZ = ALL[0].sockets;
for (const s of list) { const f = path.join(out, s.file); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, glb(s)); }
console.log(`wrote ${list.length} stand-in model${list.length === 1 ? '' : 's'} to ${out}/`);
