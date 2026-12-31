# Seoul Nat'l Univ. station and Sharosu-gil

The streets round the station are improved in four areas, each with its own pull request. The merge train allows up to 2 extra draws, 0.1 ms and 2 MB per PR. The mobile scene check measures triangles separately.

| Area | File | World metres (x east, z south) | What |
|---|---|---|---|
| Behind the station | `station-back.json` | x -2250 to -1990, z 9510 to 9960, without Sharosu-gil | Walls of the food alleys |
| West of Gwanak-ro | `gwanak-west.json` | x -2480 to -2260, z 9440 to 9930 | Walls of the back streets |
| Nakseongdae side | `nakseongdae.json` | x -2000 to -1720, z 9120 to 9920 | Walls of the streets east of Gwanak-ro |
| Sharosu-gil | `sharosu.json`, `public/props-ext/sharosu-gil.js` | x -2245 to -1640, z 9640 to 9920 | Gwanak-ro 14-gil as a shared alley: paving, lettering, gate signs, string lights, shop signs |
| Station | `station.json` | x -2420 to -2140, z 9400 to 9930, without Sharosu-gil | Towers at the crossing and along Gwanak-ro, Gwanak-gu Office |
| West | `west.json` | x -2700 to -2300, z 9330 to 9740, without Station | Offices and officetels along Nambusunhwan-ro and Bongcheon-ro |
| North | `north.json` | x -2310 to -1500, z 9150 to 9640, without Station | Haengun-dong, Bongcheon-ro and the way to Nakseongdae |

## Real walls without new models

`public/data/building-colors.json` gives a mapped building its real wall colour, cladding, number of storeys and window spacing. It costs no draw call and no triangle, and it also replaces a repeated tower model by the building's own outline. Use it for every building with evidence, and a model (GLB) only for one whose shape matters, such as Gwanak-gu Office.

```sh
node scripts/snu-station/build.mjs --list -2420 -2140 9400 9930 20   # buildings of a box, 20 m and higher: id, centre, height, shops
node scripts/snu-station/build.mjs                                    # data/snu-station/*.json -> the registry
npx vite --port 5199 --host 127.0.0.1 &
node scripts/snu-station/look.mjs OUT station-south office            # pictures in the running game (views.json)
```

An entry of `data/snu-station/<area>.json`, in the list `buildings`:

```json
{ "id": "-5_19/18", "at": [-2217, 9672.6], "n": "name or address", "wall": "#cfc7ba", "roof": "#7c8085", "accent": "#586069",
  "style": "stone", "detail": ["band"], "floors": 14, "bayWidth": 2.4, "estimated": ["bayWidth"], "source": "what was looked at, with its date" }
```

- `id` and `at` come from `--list`. `style` is panel, stone, brick or glass. `detail` is any of crown, band, fins, sign. Everything after `style` may be left out.
- List in `estimated` every field that no photograph, record or plan supports. A building without any evidence stays out of the file.
- Egg Yellow (`-5_18/415`) and Gwanak-gu Office have entries of their own in the registry already. The registry takes the first entry that fits, so correct the office there.
- Heights come from the building register and stay as they are, except where `--list` says `estimatedHeight`.

## Compared with the street in 2026

`sharosu.json`, `station-back.json`, `gwanak-west.json`, `north.json` and `nakseongdae.json` hold walls whose source starts with "Compared by eye with road view", and the same words stand in `note` of `fronts/<area>.json`. Someone looked at the newest road view (mostly July and August 2026) from the spot nearest to each wall. No picture was stored.

- Followed: material and colour of the wall, colour of the board and awning, kind of window or shutter, larger things in front of the shop. Names stay those of the map data.
- Estimates: exact colours (read by eye, very dark or very strong ones softened because the game draws them harder), widths, and which bay a shop has when the map and the street differ. Chain shops get neutral colours.
- Fronts whose note starts with "estimate" have not been compared yet: walls without a clear road view close by, and most unnamed walls.

## Upper floors

Use `windows` for a window pattern and `frontage` for a numbered entry in
[`upper-fronts.mjs`](upper-fronts.mjs). Edge numbers follow the original outline.
Positions run from 0 to 1 along each edge. Heights are metres above the centre
ground level. Keep the street signs, shutters and first-floor doors clear.
Only near tiles add these parts to their existing detail mesh.

```sh
node scripts/snu-station/build.mjs
node scripts/gen-worker-tables.mjs
node tests/snu-station-fronts.mjs
node scripts/snu-station/look.mjs OUT station-crossing station-clinic station-brick station-colonnade station-bevel station-q
```

## Rules

- Commit `data/snu-station/<area>.json`, your own models and the rebuilt registry. When `main` moved, take its registry and run `build.mjs` again: never merge it by hand.
- Photographs are looked at, never stored or used as textures. No company logos and no tenant names on models.
- Heights: `data/snu-station/heights.json` lists buildings that stand too low in the city tiles, storeys counted by eye. `node scripts/snu-station/heights.mjs` applies them before `build.mjs`; `--check` only looks.
- `building-colors.json` colours the far city only after `node scripts/recolor-hlod.mjs --area snu-station`. Run it again after changing a wall colour. Without `--area` it also replaces far colours that other landmarks chose by hand.
- Pictures of the state before: `node scripts/snu-station/look.mjs` on `main`.

## Shop fronts

`FRONTS.md`: individual fronts for the shops of all these streets, split into five areas.
