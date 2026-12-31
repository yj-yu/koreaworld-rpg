# Streets round Seongsu Station

The buildings and shops of Yeonmujang-gil, Seongsui-ro 7-gil and 7ga-gil, Achasan-ro and the lanes between them, made recognisable from the street: red brick workshops, painted pop-up shops, corrugated yards and the glass offices behind them. No interiors, no new models: walls and shop fronts only, in the one mesh of `storefronts.js`.

| Area | Files | World metres (x east, z south) |
|---|---|---|
| `station` | `data/seongsu/station.json`, `data/seongsu/fronts/seongsu-station.json` | Achasan-ro and the lanes north west of the line through Yeonmujang 5ga-gil |
| `yeonmu` | `yeonmu.json`, `seongsu-yeonmu.json` | Yeonmujang-gil and the lanes round it, west of Yeonmujang 11-gil |
| `east` | `east.json`, `seongsu-east.json` | east of Yeonmujang 11-gil |

The box is x 6600 to 7285, z 2370 to 2880. `areaOf(x, z)` in `areas.mjs` is the exact border. The next district (Konkuk University station) begins at x 7690, more than 400 m away.

## What follows a source and what is an estimate

- 412 buildings have wall colour, cladding, window pattern and accent after the road view of Kakao Map (taken July 2026, looked at 2026-12-29). Roof colour and window spacing are estimates. Shades are read by eye, and very dark or strong ones are softened a little. Where a building was wrapped in an advertisement that day, the plain wall is given.
- 473 shop walls follow the same road view: material, colour, canopy, window type and what stands outside. Which bay a part belongs to is an estimate where the map's wall and the real one differ. Bays that are car ports, hedges or yards keep the game's front (`null`). Colours close to those of a chain were changed.
- 204 further walls could not be seen from the street and are drafted from the trade in the shop's name. Their `note` says `estimate`.
- Second look, 2026-12-30: guessed shop walls that a street camera does see were done again. Their `note` names the month of the picture.
- 5 walls belong to the pop-up street (`public/places/seongsu-popups-street.js`), which draws them itself. They stay empty here.
- Heights are those of the map. Some low buildings on it are taller in reality, such as the dark glass block at 7110, 2766.
- Road views are looked at, never stored. No logos, no brand names, no copied chain interiors.

## Work

```sh
node scripts/snu-station/build.mjs --list 6600 7285 2370 2880 3                    # buildings: id, centre, height, shops
node scripts/seongsu/build.mjs                                                     # walls -> building-colors.json
node scripts/snu-station/fronts.mjs                                                # fronts -> public/data/storefronts/
npx vite --port 5199 --host 127.0.0.1 &
VIEWS=scripts/seongsu/views.json node scripts/snu-station/look.mjs OUT             # pictures, HOUR=21 for night
node tests/seongsu-streets.mjs && node tests/storefronts.mjs
node scripts/recolor-hlod.mjs --area seongsu                                       # far city, once after wall colours changed
```

New shop walls: `DISTRICT=7 node scripts/snu-station/walls.mjs walls.json`, then `fronts.mjs --draft seongsu-AREA walls.json`. After a merge take the `building-colors.json` of `main` and run `build.mjs` again. Fields of a wall entry: `scripts/snu-station/README.md`. Fields of a front: `scripts/snu-station/FRONTS.md`.

Trap: a wall whose blue is clearly above its red gets a cladding palette of its own from the shader, unless its style is `glass`. The test checks it.
