# HUSK: Salt Lines

Battle prototype: turn-based squad tactics on square tiles, built with Three.js. No build step.
Serve the folder (`python3 -m http.server`) and open it in a browser.

- `src/rules.js` rules, HUSK stats, factions and map (no graphics)
  - `MAP` and `ELEV` lay out the board: what stands on each tile, and its ground level (0 to 2)
- `src/ai.js` enemy planning
- `src/board.js` 3D board, camera and effects
- `src/main.js` interface and touch controls
- `tools/make_atlas.py` cuts the source sheets into game sprites
- `tools/make_terrain.py` cuts the prop, ship and ground sheets into `assets/props.webp`, `src/props.js` and `assets/ground.webp`
- `node tools/rules.test.mjs` rules tests
- `node tools/sim.mjs 150 marrow` AI vs AI balance check (`tidewall`, `marrow` or `cordite`, then optionally who stays behind, e.g. `dov`)
- `fx/*.js` combat effects, in the format the Pixel FX forge writes (open one there to preview or refine it)
- `node tools/bake_fx.mjs` renders `fx/` with the forge's engine (`tools/pixelfx/`, MIT) into `assets/fx.png` and `src/fx.js`
