# Streets round Itaewon Station

The buildings and shops of Itaewon-ro, the food street behind the big hotel, Bogwang-ro and the way up to the mosque, made recognisable from the street. No interiors: walls and shop fronts only, drawn in the one mesh of `storefronts.js`.

| Area | Files | World metres (x east, z south) |
|---|---|---|
| `north` | `data/itaewon/north.json`, `data/itaewon/fronts/itaewon-north.json` | north of Itaewon-ro |
| `west` | `west.json`, `itaewon-west.json` | south of it, west of Bogwang-ro |
| `east` | `east.json`, `itaewon-east.json` | south of it, east of Bogwang-ro |

The box is x 1040 to 1780, z 3410 to 3850. `areaOf(x, z)` in `areas.mjs` is the exact border. The mosque and the gates of the food street are models of earlier work.

## What follows a source and what is an estimate

- Seen in Kakao Map's road view of July 2026, looked at on 2026-12-28 from 249 spots: the street sides of 259 buildings and 329 shop walls (note `road view ...`). Taken from it: material, colour, awning, kind of window and what stands outside.
- Estimates on those: exact shades, roofs, bay widths, which bay of the game's wall a part belongs to, and the walls behind the street.
- The other 200 shop walls are drafted from the trade in the shop's name (note `estimate`). Shop names are the map's, so a sign may name an older shop than the front it hangs on.
- Second look, 2026-12-30: guessed shop walls that a street camera does see were done again. Their `note` names the month of the picture.
- Not followed: heights. The game keeps the heights of its map, though six buildings look taller in the street (`2_7/769`, `2_7/652`, `2_7/640`, `2_7/743`, `3_7/220`, `3_7/221`).
- Behind sheets or fences in July 2026, left as they were: `2_7/80`, `2_7/228`, `3_7/200`. On the east side of southern Bogwang-ro many shops stand empty with taped windows, waiting for the redevelopment.
- Road views are looked at, never stored. No logos, no brand names, no copied chain interiors.

## Work

```sh
node scripts/snu-station/build.mjs --list 1040 1780 3410 3850 5                    # buildings: id, centre, height, shops
node scripts/itaewon/build.mjs                                                     # walls -> building-colors.json
npx vite --port 5199 --host 127.0.0.1 &
DISTRICT=itaewon node scripts/snu-station/walls.mjs walls.json                     # all shop walls with their signs. Do not commit it
node scripts/snu-station/fronts.mjs --draft itaewon-AREA walls.json                # drafts for new walls, old ones are kept
node scripts/snu-station/fronts.mjs                                                # fronts -> public/data/storefronts/
node scripts/recolor-hlod.mjs --area itaewon                                       # far city, once after wall colours changed
VIEWS=scripts/itaewon/views.json node scripts/snu-station/look.mjs OUT road-west     # pictures in the running game
node tests/itaewon-streets.mjs && node tests/storefronts.mjs
```

After a merge take the `building-colors.json` of `main` and run `build.mjs` again. Fields of a wall entry: `scripts/snu-station/README.md`. Fields of a front: `scripts/snu-station/FRONTS.md`.
