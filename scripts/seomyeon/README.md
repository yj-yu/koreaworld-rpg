# Seomyeon, Busan

The buildings and shops round Seomyeon crossing, made recognisable from the street: walls and shop fronts only, no new models and no interiors. All fronts are one mesh (`storefronts.js`).

| Area | Files | World metres (x east, z south) |
|---|---|---|
| `first` | `data/seomyeon/first.json`, `fronts/seomyeon-first.json` | west of Jungang-daero, south of Gaya-daero: Seomyeon 1-beonga, the food alleys, the clinics of Seomyeon-ro |
| `youth` | `youth.json`, `seomyeon-youth.json` | between Jungang-daero and Dongcheon-ro: Youth Street and the alleys round it |
| `jeonpo` | `jeonpo.json`, `seomyeon-jeonpo.json` | east of Dongcheon-ro: Jeonpo cafe street |
| `north` | `north.json`, `seomyeon-north.json` | north of Gaya-daero and Seojeon-ro |

The box is x 183270 to 184300, z 266900 to 268100. `areaOf(x, z)` in `areas.mjs` is the exact border.

## What follows a source and what is an estimate

- 315 of the 2,113 buildings have wall colour, cladding and window pattern after the road view of Kakao Map (nearly all taken March 2026, some November 2025 or 2026, looked at 2026-12-28 from 200 places). Each entry says in `look` what was seen. Shades are read by eye and softened, because strong colours look stronger in the game.
- 348 shop walls follow the same road view: material, colour, canopy, kind of window and what stands outside. Which bay a part belongs to is an estimate where the map's wall and the real one differ.
- The other shop walls that have a front are drafted from the trade in the shop's name. Their `note` says `estimate`.
- All other buildings keep the game's ordinary walls. They were not looked at. Heights and outlines were not changed.
- Road views are looked at, never stored. No logos, no brand names, no copied chain interiors.

## Work

```sh
node scripts/regional-streets/build.mjs                                            # walls -> building-colors.json
npx vite --port 5199 --host 127.0.0.1 &
node scripts/regional-streets/walls.mjs seomyeon walls.json                        # all shop walls with their signs. Do not commit it
node scripts/snu-station/fronts.mjs --draft seomyeon-AREA walls.json               # drafts for new walls, old ones are kept
node scripts/snu-station/fronts.mjs                                                # fronts -> public/data/storefronts/
VIEWS=scripts/seomyeon/views.json node scripts/snu-station/look.mjs OUT            # pictures, HOUR=21 for night, PHONE=1 for a phone
node tests/regional-streets.mjs && node tests/storefronts.mjs
```

After a merge take the `building-colors.json` of `main` and run `build.mjs` again. More on places outside Seoul: `scripts/regional-streets/README.md`.
