# Streets round Konkuk Univ. Station

The buildings and shops of the food streets north of Achasan-ro, the clothes streets south of it and the lamb skewer street, made recognisable from the street. No interiors and no new models: walls, heights and shop fronts only, drawn by the mesh of `storefronts.js`.

| Area | Files | World metres (x east, z south) |
|---|---|---|
| `food` | `data/konkuk/food.json`, `data/konkuk/fronts/konkuk-food.json` | north of Achasan-ro: Dongil-ro 20-gil to 24-gil, Achasan-ro 25-gil to 33-gil, Neungdong-ro 11-gil and 13-gil |
| `rodeo` | `rodeo.json`, `konkuk-rodeo.json` | south of Achasan-ro: Dongil-ro 20-gil, Achasan-ro 30-gil to 34-gil |
| `lamb` | `lamb.json`, `konkuk-lamb.json` | Dongil-ro 18-gil and what lies south of it |

The box is x 7690 to 8340, z 2440 to 3200. `areaOf(x, z)` in `areas.mjs` is the exact border.

## What follows a source and what is an estimate

- 510 buildings have wall colour, material and window pattern after the road view of Kakao Map (taken June 2026, looked at 2026-12-29 KST). Roof, accent and window spacing are estimates, and shades are read by eye.
- 166 buildings stood one storey high in the map data. `heights.json` gives them the height of their top measured in the picture, within about 1 m. Heights are estimates and are marked so.
- 1,068 shop walls follow the same road view: material, colour of front, sign band and awning, kind of window or shutter, what stands outside. The bay a part belongs to is an estimate where the map's wall and the real one differ.
- Second look, 2026-12-30: guessed shop walls that a street camera does see were done again. Their `note` names the month of the picture.
- The other shop walls cannot be seen from a road view position. They are drafted from the trade in the shop's name, and their `note` says `estimate`.
- Buildings behind scaffolding or tarpaulin in June 2026 and buildings in the second row keep the game's ordinary walls.
- Dark and strong colours are softened, because the game draws them harder than the street does.
- Road views are looked at, never stored. No logos, no brand names, no copied chain interiors.

Not done: the pink block paving, the one way lane and the red gate of Dongil-ro 22-gil.

## Work

```sh
node scripts/konkuk/heights.mjs                                                    # heights.json -> the city tiles. --check only looks
node scripts/konkuk/build.mjs                                                      # walls -> building-colors.json
npx vite --port 5199 --host 127.0.0.1 &
DISTRICT=6 node scripts/snu-station/walls.mjs walls.json                           # place of konkuk in DISTRICTS (storefronts.js). Do not commit it
node scripts/snu-station/fronts.mjs                                                # fronts -> public/data/storefronts/
VIEWS=scripts/konkuk/views.json node scripts/snu-station/look.mjs OUT              # pictures, HOUR=21 for night
node tests/konkuk-streets.mjs && node tests/storefronts.mjs
node scripts/recolor-hlod.mjs --area konkuk                                        # far city, once after wall colours changed
```

After a change of heights also run `scripts/build-playgrounds.mjs` and `scripts/build-twin-validation.mjs`. After a merge take the `building-colors.json` of `main` and run `build.mjs` again. Fields of a wall entry: `scripts/snu-station/README.md`. Fields of a front: `scripts/snu-station/FRONTS.md`.
