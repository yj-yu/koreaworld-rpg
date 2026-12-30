# Real streets outside Seoul

Walls and shop fronts of shopping streets in other cities, worked out from the real street. Seoul's areas have their own folders (`scripts/gangnam`, `scripts/snu-station` and so on). Outside Seoul the buildings come from `public/korea/m_*.bin` and have no chunk number, so an entry is found by its place alone.

| File | What it does |
|---|---|
| `places.mjs` | the list of places. `placeOf(x, z)` gives the place and the area of a point |
| `buildings.mjs` | reads the buildings as the game does: `buildingsOf(tx, tz)`, `inBox([x0, x1, z0, z1])`, `near([x, z], r)` |
| `build.mjs` | `data/<place>/<area>.json` to `public/data/building-colors.json`. `--check`, `--list X0 X1 Z0 Z1` |
| `heights.mjs` | `data/<place>/heights.json` to the building tiles `public/korea/m_*.bin`, for heights far from the storeys seen. `--check` |
| `walls.mjs` | every shop wall of the running game in the box of a place, with the shop names on its bays |

## A new place

For a single rectangular area, set `place` on its entry in `DISTRICTS` and use one file named `<place>-<area>`. The build reads the same box as the game. Skip step 1 in that case.

1. `scripts/<place>/areas.mjs` exports `BOX`, `AREAS` and `areaOf(x, z)`. Add one line to `places.mjs`.
2. Add the district to `DISTRICTS` in `public/props-ext/storefronts.js` (files `<place>-<area>`), at the end. Its place in the list has no meaning, so two branches can both add a line.
3. Write `data/<place>/<area>.json`: `{ "buildings": [ { "at": [x, z], "n", "wall", "style", "detail", "windows", "look", "estimated", "source" } ] }`. `at` is the mean of the outline's corners in world metres (`build.mjs --list`). `look` says in words what was seen. The other fields are in `scripts/snu-station/README.md`.
4. Write `data/<place>/fronts/<place>-<area>.json`. Fields: `scripts/snu-station/FRONTS.md`. `node scripts/snu-station/fronts.mjs --draft <place>-<area> walls.json` fills the walls that are missing from the names of the shops and marks them `estimate`.
5. Register the public files in `tests/data-contracts.mjs`.

`hlod.bin` holds Seoul only, so there is no far city to recolour.

## Traps

- The window patterns `frames`, `columns` and `stripe` are for apartment towers. Use `bays`, `piers`, `punched`, `ribbon`, `grid` or `panel`.
- A wall that is clearly more blue than red gets a cladding of its own from the shader (`tests/regional-streets.mjs` checks it).
- Colours look stronger and darker in the game than in a photograph. Mix about a third of grey into strong colours and keep walls above a luminance of 100.
- Road views are looked at, never stored. No logos, no brand names, no copied chain interiors.
