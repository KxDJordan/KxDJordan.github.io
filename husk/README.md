# HUSK: Salt Lines

Turn-based squad tactics on square tiles with an endless campaign, built with Three.js. No build step.
Serve the folder (`python3 -m http.server`) and open it in a browser.

- `src/rules.js` rules, HUSK stats, factions and map (no graphics)
  - `MAP` and `ELEV` lay out the board: what stands on each tile, and its ground level (0 to 2)
- `src/ai.js` enemy planning
- `src/camp.js` the campaign: Tender, crew, machines, chart, rivals, tides, retired Aces and the company log (no graphics)
- `src/tender.js` every screen between battles
- `src/ui.js` icons, buttons, portraits and machine sprites every screen shares
- `src/people.js` the 155 portraits, with the gender, nationalities and names that match each, and the 40 helmets generic enemies wear
- `src/paint.js` paints the player's machines in the company's two colours (`c.coat`), main and secondary, from the lime and magenta that `make_atlas.py` marks as paint in `assets/free.webp` (orange stays: it is their lights)
- `src/poster.js` paints the title picture
- `src/board.js` 3D board, camera and effects
- `src/main.js` interface and touch controls
- `src/arms.js` how every weapon looks and sounds: calibre, cadence, colour, recoil, what it does where it lands (no rules)
- `src/sound.js` every sound, synthesised in the browser (no audio files)
- `src/coach.js` one-time tips
- `tools/make_atlas.py` cuts the source sheets into game sprites. Every faction sheet has six machines, the player's twelve, and a wreck each (`HUSKS[type].grid`); `recast()` in `src/rules.js` converts saves from before they were redrawn (`CAST` counts the redraws)
- `R.deal()` in `src/rules.js` picks a new company's five machines from the twelve in `STARTERS`
- `tools/make_pilots.py` cuts the open portrait sheets, the Tidewall and Lodestar sheets and the helmets into `assets/pilots.webp` and `assets/helmets.webp`
- `tools/make_terrain.py` cuts the two prop sheets, the buildings, the ship and the two ground sheets into `assets/props.webp`, `src/props.js` and `assets/ground.webp` (props with four pictures either turn with the table or just vary: `SIDES` in `src/board.js`)
- `node tools/rules.test.mjs` rules tests
- `node tools/arms.test.mjs` checks that every weapon has a look of its own and that no two match
- `node tools/sound.test.mjs` renders every sound and checks none is silent, clipped or too long (serve the folder on port 8123 first)
- `node tools/ids.test.mjs` checks that no two elements share an id, and that `style.css` and `tender.css` never style the same class name on its own
- `node tools/bars.test.mjs` checks the health bars on the board: whole, over their machine from every side, and touched by no style but their own (serve the folder on port 8123 first)
- `node tools/camp.test.mjs 5 36` plays 5 whole campaigns of 36 days and checks nothing breaks or gets stuck
- `node tools/away.test.mjs` days and nights, fixed difficulty, teams, Tender upgrades, loot, shared rewards, the nightly warning, city armouries, who comes at high tide, Aces and their rooms, and closing a tip
- `node tools/sim.mjs 150 marrow` AI vs AI balance check (`tidewall`, `marrow`, `cordite`, `lodestar` or `choir`, then optionally who stays behind, e.g. `dov`)
- `fx/*.js` combat effects, in the format the Pixel FX forge writes (open one there to preview or refine it)
- `node tools/bake_fx.mjs` renders `fx/` with the forge's engine (`tools/pixelfx/`, MIT) into `assets/fx.webp` and `src/fx.js`

Drones: `DRONES`, `deploy`, `mend` and `unplug` in `src/rules.js`. A machine with a `bay` can send its drone out once; the drone is an ordinary unit marked `drone`, tied by `link` to the machine that sent it.

The war: `SIDES` and `allied()` in `src/rules.js` say who stands with whom (families, Authority, Choir). `sideOf()` puts a hunter from the other side of the war on side 3, against everyone. `war()` in `src/camp.js` moves ground between them at night.

Disputes and standing: a dispute is a signal of kind `war` in `src/camp.js` (`dispute`, `joinWar`, `salvageWar`, `spoils`). `c.rep` holds what each faction thinks of you, from -10 to 10. `standing()` turns it into one of five levels and `swing()` changes it. Machines lent to you are side 0 units marked `lent`.

Missions: `GOALS`, `setGoal` and `judge` in `src/rules.js` hold what each one asks and how it is won; `aim()` in `src/camp.js` decides which kind of trouble brings which. Weather and night: `SKIES`, `SIGHT` and `sees` in `src/rules.js`, `weather()` in `src/board.js`. Late arrivals: `arrivals` and `call` in `src/rules.js`, `company()` in `src/camp.js`. Lined-up attacks, last stands and noise: `BIG`, `STANDS` and `s.noise` in `src/rules.js`; a Choir patrol is side 2. Patrols on the map: `roam()` in `src/camp.js`. Radio lines: `src/radio.js`.

Zone of control: `w.holds` in `src/rules.js` marks the melee weapons that control ground. `zone`, `controls` and `parting` say which tiles, and who strikes when somebody leaves; `reach` stops a move at the edge and `move` plays the opportunity attack.

Armour: the shielding parts (`CLAD`, `LAG` in `src/camp.js`) give a unit `clad`, a steel plate on every part. `hurt` in `src/rules.js` takes the plate's value off each hit, then 1 off the plate; at 0 it is gone. Breach weapons (`fx: 'breach'`) find a plate worth 1 less, and wear it all the same. What a plate has lost is kept in `h.chips` until the machine is repaired. Each part of the health bar shows its own plate, numbered close up. Enemies wear it on difficulty 4 and 5 (`SHOD`), and every goliath has 2.

Weight: `WEIGHT` in `src/rules.js` says which machines are light, medium and heavy, and `SIZE` what that does for them. Limb HP is 3 for a light machine, 4 or 5 for a medium one and 6 or 7 for a heavy one, and frames step up the same way; `tools/rules.test.mjs` fails if two classes overlap. Goliaths are the boss class (`GOLIATHS`, `huge`, `plated`): one to a faction, two turns a round, frame at half damage until a limb goes. They borrow a heavy machine's picture and weapons, drawn at `TALL` times the size in `src/board.js`, until they have their own. For now only the Goliath mission in a single battle fields one; the campaign does not.

Pilot specialties: `CLASS`, `ARMS` and `KIT` in `src/rules.js` hold the machine weights, weapon classes and the skills each one opens. General skills are in `SKILLS` in `src/camp.js`.

Days: `DAY` and `HALF` in `src/camp.js`. `c.watch` counts down from 6; the last three are night (`isNight`, `dark`).

Difficulty: `grade_()` gives a mission its difficulty (`d`, 1 to 5) and size (`n`) when it appears. Nothing reads the squad you send. `COUNT` is how many machines each level has and `SUITS` the squad that has a fair chance, measured with the AI on both sides.

Rewards: `PAY`, `reap` and `gossip` in `src/camp.js` are the one place a win is paid, for your squad (`settle`) and for a team (`report`). `pays` is the same table in words, for the mission cards.

High tide: `landfall` in `src/camp.js` works out who would come if the tide were tonight, from standing, strength and hunters. The Tender shows it, and `tide` builds the battle from it (`q.guests` against you, `q.allies` with you).

Tonight: `pace` works out what a night does to a hunter's trail. `endDay` and the Tender's warning panel (`threats`) both read it, so the warning is always right.

Difficulty: `grade_` sets a mission's difficulty and writes down why in `q.why`. `c.power` is a faction's strength, 0 to 4.

Teams: `ERRANDS`, `odds`, `send` and `report` in `src/camp.js`. A machine that is out has `h.out` set, and its pilot has `away: 'out'`.

Parts: `GEAR` holds them all and a machine carries up to two in `h.gear`. The ones in `BASIC` can be built in the workshop, the rest are only found.

Tender upgrades: `UPGRADES` and `lvl()` in `src/camp.js`. Each retired Ace runs one room: `POSTS` pairs them up, and `boost()` is what the Ace adds once the room is built. Whose parts are whose: `HOUSE`, used by `drops` and by the city armouries (`outfitter`, `shelf`, `buyGear`). Loot: `drops`, `install` and `strip` in `src/camp.js`; `loot`, `takes` and `fit` in `src/rules.js` say what comes off a machine and where it can go. A machine with fitted weapons carries them in `u.guns`, and everything reads them through `armsOf()`.

Captives: `sway()` in `src/camp.js` works out the chance that a captive signs on.

The world: `src/world.js` lays out the Pan once per company (cities, towns, haul lines, ground), `src/chart.js` paints it a square at a time, `src/map.js` is the window you drag, and `src/road.js` holds what the Tender can meet between places. Town services and freight live in `src/camp.js`.

How battles look: `src/board.js` holds one short list of lamps (`GLOW`, `lamps`) that the ground, scenery and machine shaders all read; springs that lean and stretch each machine by weight class (`BUILD`, `jolt`, `sway`); and the close-up camera (`closeUp`, `release`). `src/main.js` picks which moments get a close-up (`moment`, `zoomIn`, `cutIn`). The manual has switches for close-ups and for full detail, and reduced motion turns off close-ups, sway and flashes of light.
