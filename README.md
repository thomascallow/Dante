# Dante

A browser roguelike: nine circles of Inferno
Built with three.js and Vite, no game engine.

Currently playable at https://thomascallow.github.io/Dante/ while we are in design and development.

## Run it

Needs Node 20 or newer.

```
npm install
npm run dev        # open the address it prints, usually http://localhost:5570
```

Controls are on the title screen. WASD moves, the mouse aims and the left button fires (or use the arrow keys), Space or E uses the active spell, Q or F leaves a moon sparkle, P pauses.

## Build and host

```
npm run build      # writes dist/
npm run preview    # serves dist/ at http://localhost:5571 to test the build
```

`dist/` is plain static files with relative paths, so it works from any static host or sub-folder: GitHub Pages, Netlify, Cloudflare Pages, an S3 bucket. For GitHub Pages, publish the contents of `dist/` (for example with the `gh-pages` branch or a Pages workflow that runs `npm ci && npm run build` and uploads `dist`). Nothing is loaded from other hosts.

## Authored models

The models are still under development so I have included placeholders for now. Once designs have been finalised, drop `.glb` files into `public/models/` as described in `public/models/README.md`, and the game will use them in place of the code-built placeholders. `npm run models:check` validates them against the asset specification.

## Layout

- `index.html`: the page and HUD
- `src/depths/`: the game (rooms, enemies, bosses, items, realms, wizard, model loader)
- `src/*.js`: particles, air and flame effects shared from original project
- `src/depths/modelspec.js`: every model file name and required clip
- `tools/`: model checker and stand-in generator
