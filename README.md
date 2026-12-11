# Dante

A browser roguelike: nine circles of Inferno, then (once Inferno is cleared on Hard) nine warped spheres of Paradiso. Cast tears, pick one of three items, fight the guardian at the bottom of each floor, and find the cracked walls that lead to Purgatorio. Built with three.js and Vite; no game engine.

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

Drop `.glb` files into `public/models/` as described in `public/models/README.md`; the game uses them in place of the code-built placeholders. `npm run models:check` validates them against the asset specification.

## Layout

- `index.html`: the page and HUD
- `src/depths/`: the game (rooms, enemies, bosses, items, realms, wizard, model loader)
- `src/*.js`: particles, air and flame effects shared from the original project
- `src/depths/modelspec.js`: every model file name and required clip
- `tools/`: model checker and stand-in generator

## Controls

- Desktop: WASD move, mouse aim and hold to shoot (or arrow keys), Space/E spell, Q/F moon sparkle, P pause.
- Phone/tablet (landscape): left pad moves, right pad shoots in the direction you hold, SPELL and MOON buttons, pause at top right.

The camera is a narrow-lens, steep tilt (about 68 degrees) that shows the whole room and the front faces of pedestals and rocks, like Binding of Isaac.

## Troubleshooting

If the title buttons do nothing, the game script did not load. A red banner now says so. The usual cause is publishing the source files instead of the build: run `npm run build` and publish `dist/` (the included GitHub Actions workflow does this when Pages is set to "GitHub Actions").

## Progress, unlocks and saves

- The title screen has **Log** (every item and sin; unseen ones are silhouettes) and **Unlocks** (locked items with their goals, wizard looks, Paradiso start spheres). Progress is stored in the browser (`dante_meta`); clearing site data resets it.
- The run is saved every second or so and whenever you leave the page (`dante_run`). **Continue run** on the title screen rebuilds the same floor and puts you back in the same room, at the same spot, with the same enemies and health, paused until you resume. Death or a win clears the save.
- The game pauses when the tab or app loses focus.
- To change what is locked or what unlocks it, edit `src/depths/meta.js` (`GOALS`, `LOCKS`, `SKINS`).
