// Checks every .glb in public/models against the asset specification: file name, clips, materials, sockets, shape keys, size.
//   node tools/check-models.mjs                 checks public/models
//   node tools/check-models.mjs some/folder     checks another folder
// Exit code 1 if any supplied model has an error. Models not supplied yet are only listed.
import fs from 'node:fs';
import path from 'node:path';
import { ALL } from '../src/depths/modelspec.js';

const dir = process.argv[2] || 'public/models';
const known = new Map(ALL.map((s) => [s.file, s])); let errors = 0, warns = 0, ok = 0; const missing = [];

function parse(buf) {
  if (buf.toString('latin1', 0, 4) !== 'glTF') throw new Error('not a binary glTF (.glb) file');
  let o = 12, json = null, bin = null;
  while (o < buf.length) { const len = buf.readUInt32LE(o), type = buf.toString('latin1', o + 4, o + 8); if (type === 'JSON') json = JSON.parse(buf.toString('utf8', o + 8, o + 8 + len)); o += 8 + len; }
  if (!json) throw new Error('no JSON chunk'); return json;
}
function tris(j) { let t = 0; for (const m of j.meshes || []) for (const p of m.primitives || []) { const mode = p.mode ?? 4; if (mode !== 4) continue; const a = p.indices !== undefined ? j.accessors[p.indices] : j.accessors[p.attributes.POSITION]; t += Math.floor(a.count / 3); } return t; }

for (const spec of ALL) {
  const f = path.join(dir, spec.file);
  if (!fs.existsSync(f)) { missing.push(spec.file); continue; }
  const problems = [], notes = [], buf = fs.readFileSync(f);
  try {
    const j = parse(buf), clips = new Set((j.animations || []).map((a) => a.name)), mats = new Set((j.materials || []).map((m) => m.name)), nodes = new Set((j.nodes || []).map((n) => n.name));
    for (const c of spec.clips) if (!clips.has(c)) problems.push(`missing clip "${c}"`);
    for (const c of clips) if (!spec.clips.includes(c) && !(spec.optional || []).includes(c)) notes.push(`extra clip "${c}" (ignored)`);
    if (spec.kind !== 'prop' && spec.kind !== 'gear' && !mats.has('tint_main')) notes.push('no material called tint_main (the model cannot be tinted per floor, sin or boss variant)');
    for (const s of spec.sockets || []) if (!nodes.has(s)) problems.push(`missing socket "${s}"`);
    for (const m of spec.materials || []) if (!mats.has(m)) problems.push(`missing material "${m}"`);
    if (spec.shapeKeys) { const keys = new Set(); for (const m of j.meshes || []) for (const n of m.extras?.targetNames || []) keys.add(n); for (const k of spec.shapeKeys) if (!keys.has(k)) notes.push(`shape key "${k}" not found`); }
    const t = tris(j); if (t > spec.budget.tris) problems.push(`${t} triangles, over the ${spec.budget.tris} allowed`);
    const mb = buf.length / 1048576; if (mb > spec.budget.mb) problems.push(`${mb.toFixed(1)} MB, over the ${spec.budget.mb} MB allowed`);
    const bones = Math.max(0, ...(j.skins || []).map((s) => s.joints.length)), maxB = ['wizard', 'elite', 'boss'].includes(spec.kind) ? 96 : 64; if (bones > maxB) problems.push(`${bones} bones, over the ${maxB} allowed`);
    for (const a of j.accessors || []) if (a.componentType === 5126 && a.type === 'VEC3' && a.min && a.max && a.max.some((v) => Math.abs(v) > 200)) { problems.push('a vertex is more than 200 units from the origin (is the scale applied, and is it in metres?)'); break; }
    if (spec.kind === 'basic' || spec.kind === 'floor' || spec.kind === 'elite' || spec.kind === 'boss') { const names = j.nodes || []; if (!names.some((n) => n.skin !== undefined) && (j.animations || []).length && !spec.clips.every((c) => clips.has(c))) { /* node animation is fine */ } }
    notes.push(`${t} triangles, ${mb.toFixed(2)} MB, ${clips.size} clips, ${bones} bones`);
    if (problems.length) { errors++; console.log(`✗ ${spec.file}`); for (const p of problems) console.log(`    ${p}`); } else { ok++; console.log(`✓ ${spec.file}`); }
    for (const n of notes) { console.log(`    · ${n}`); if (/ignored|no material|not found/.test(n)) warns++; }
  } catch (err) { errors++; console.log(`✗ ${spec.file}\n    ${err.message}`); }
}
// files in the folder that the game will not look for
const stray = []; (function walk(d) { if (!fs.existsSync(d)) return; for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (/\.glb$/i.test(e.name)) { const rel = path.relative(dir, p).split(path.sep).join('/'); if (!known.has(rel)) stray.push(rel); } } })(dir);
if (stray.length) { console.log(`\nFiles the game will not use (wrong name or folder):`); for (const s of stray) console.log(`  ${s}`); warns += stray.length; }
console.log(`\n${ok} model${ok === 1 ? '' : 's'} pass, ${errors} with errors, ${missing.length} of ${ALL.length} not supplied yet.`);
if (process.argv.includes('--missing') && missing.length) { console.log('\nNot supplied yet:'); for (const m of missing) console.log(`  ${m}`); }
process.exit(errors ? 1 : 0);
