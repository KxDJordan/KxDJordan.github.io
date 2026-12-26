# HUSK: Salt Lines

Battle prototype: turn-based squad tactics on square tiles, built with Three.js. No build step.
Serve the folder (`python3 -m http.server`) and open it in a browser.

- `src/rules.js` rules, HUSK stats, factions and map (no graphics)
- `src/ai.js` enemy planning
- `src/board.js` 3D board, camera and effects
- `src/main.js` interface and touch controls
- `tools/make_atlas.py` cuts the source sheets into game sprites
- `node tools/rules.test.mjs` rules tests
- `node tools/sim.mjs 150 marrow` AI vs AI balance check (`tidewall` or `marrow`, then optionally who stays behind, e.g. `dov`)
