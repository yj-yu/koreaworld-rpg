# Streets round Gangnam Station

The buildings and shops on and behind Gangnam-daero and Teheran-ro, made recognisable from the street. No interiors, no new models: walls and shop fronts only, +1 draw call for all fronts (the mesh of `storefronts.js`).

| Area | Files | World metres (x east, z south) |
|---|---|---|
| `east` | `data/gangnam/east.json`, `data/gangnam/fronts/gangnam-east.json` | east of Gangnam-daero, north of Teheran-ro |
| `west` | `west.json`, `gangnam-west.json` | west of Gangnam-daero, north of Seocho-daero |
| `south` | `south.json`, `gangnam-south.json` | south of both |

The box is x 4060 to 4800, z 6940 to 8000. `areaOf(x, z)` in `areas.mjs` is the exact border.

## What follows a source and what is an estimate

- The towers at the crossing and along the avenues are models or `real-walls` entries of earlier work. Their sources are in `scripts/blender/station_facades.md`.
- 525 buildings have wall colour, cladding, window pattern and accent after the road view of Kakao Map (taken June 2026): 100 looked at on 2026-12-28 (`crown`, `frontage` and so on by hand), 425 on 2026-12-30. Roof colour and window spacing are estimates, and shades are read by eye.
- 47 buildings stood too low on the map. `data/gangnam/heights.json` gives them the height measured in the pictures (about 1 m off, `est`). Where it says 30 m or so, the top lay above the picture and the building is at least that high. A building with a taller one close behind it on the map was left alone, because the two cannot be told apart in the picture.
- 1,130 of 1,306 shop walls follow the road view: 76 of the first round (`SEEN` in `fronts-seen.mjs`), the others of the second, whose `note` says `looked at 2026-12-30`. Taken over: material, colour, canopy, window type and what stands outside. The bay a part belongs to is an estimate where the map's wall and the real one differ.
- The other shop walls (back yards, fences, trees or no camera in sight) are drafted from the trade in the shop's name. Their `note` says `estimate`.
- Building sites of June 2026 keep the old house of the map: 8_14/31, 8_14/99, 8_15/56, 8_15/72, 9_14/333, 9_15/369.
- Road views are looked at, never stored. No logos, no brand names on the fronts, no copied chain interiors.
- The signs themselves are recorded from the road view of June 2026 in `data/street-signs/gangnam/` ([how](../street-signs/README.md)): 1,277 shop walls, one file for each part of the area, sorted by road. They carry the names that hang in the street, without logos, telephone numbers and prices. Signs at the end of a wall were often read at a slant, so their width and small print are estimates.
- The name plates of the modelled blocks on the avenue come from `public/props-ext/hero-signs.js` and were not changed.

## Work

```sh
node scripts/snu-station/build.mjs --list 4060 4800 6940 8000 5                    # buildings: id, centre, height, shops
node scripts/gangnam/heights.mjs                                                   # heights -> city tiles, once
node scripts/gangnam/build.mjs                                                     # walls -> building-colors.json
npx vite --port 5199 --host 127.0.0.1 &
DISTRICT=3 node scripts/snu-station/walls.mjs walls.json                           # all shop walls with their signs (3 minutes). Do not commit it
node scripts/snu-station/fronts.mjs --draft gangnam-AREA walls.json                # drafts for new walls, old ones are kept
node scripts/gangnam/fronts-seen.mjs                                               # the fronts seen in the street over the drafts
node scripts/snu-station/fronts.mjs                                                # fronts -> public/data/storefronts/
VIEWS=scripts/gangnam/views.json node scripts/snu-station/look.mjs OUT             # pictures, HOUR=21 for night
node tests/gangnam-streets.mjs && node tests/storefronts.mjs
node scripts/recolor-hlod.mjs --area gangnam                                       # far city, once after wall colours changed
```

After a merge take the `building-colors.json` of `main` and run `build.mjs` again. Fields of a wall entry: `scripts/snu-station/README.md`. Fields of a front: `scripts/snu-station/FRONTS.md`.

Trap: a wall whose blue is clearly above its red gets a cladding palette of its own from the shader. Keep blue close to red. `tests/gangnam-streets.mjs` checks it.
