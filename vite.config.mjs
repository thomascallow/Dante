// Dante. Authored models live in public/models/ (see the README there). A list of the .glb files present is made at build time and by the
// dev server, so the game asks only for files that exist.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const modelsDir = `${here}public/models`;
const list = () => { const out = []; (function walk(d) { if (!fs.existsSync(d)) return; for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (/\.glb$/i.test(e.name)) out.push(path.relative(modelsDir, p).split(path.sep).join('/')); } })(modelsDir); return out.sort(); };
const modelManifest = {
  name: 'model-manifest',
  configureServer(server) { server.middlewares.use((req, res, next) => { if (req.url && req.url.split('?')[0].endsWith('/models/manifest.json')) { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(list())); } else next(); }); },
  generateBundle() { this.emitFile({ type: 'asset', fileName: 'models/manifest.json', source: JSON.stringify(list()) }); },
};
export default {
  root: here,
  base: './',
  publicDir: 'public',
  plugins: [modelManifest],
  build: { target: 'es2022', outDir: `${here}dist`, emptyOutDir: true, chunkSizeWarningLimit: 2000 },
};
