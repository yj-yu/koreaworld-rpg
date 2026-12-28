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
- 100 buildings in the back streets have wall colour, cladding, window pattern and accent after the road view of Kakao Map (taken June 2026, looked at 2026-12-28). Roof colour and window spacing are estimates, and shades are read by eye.
- 76 shop walls (`SEEN` in `fronts-seen.mjs`) follow the same road view: material, colour, canopy, window type and what stands outside. The bay a part belongs to is an estimate where the map's wall and the real one differ.
- Every other shop front is drafted from the trade in the shop's name. Its `note` says `estimate`.
- All other buildings of the box keep the game's ordinary walls. None of them was looked at.
- Road views are looked at, never stored. No logos, no brand names, no copied chain interiors.

## Work

```sh
node scripts/snu-station/build.mjs --list 4060 4800 6940 8000 5                    # buildings: id, centre, height, shops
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
