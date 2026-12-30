# Dongseongno, Daegu

The buildings and shops of Daegu's main shopping quarter, made recognisable from the street: walls, shop fronts and the heights that were plainly wrong. No new models and no interiors. All fronts are one mesh (`storefronts.js`).

| Area | Files | World metres (x east, z south) |
|---|---|---|
| `north` | `data/dongseongno/north.json`, `fronts/dongseongno-north.json` | north of z 188100: Gyodong and the streets towards Daegu Station |
| `middle` | `middle.json`, `dongseongno-middle.json` | z 188100 to 188400: the middle of the pedestrian street and the blocks beside it |
| `south` | `south.json`, `dongseongno-south.json` | south of z 188400: the club alleys and Samdeok-dong |

The box is x 142540 to 143115, z 187690 to 188705. `areaOf(x, z)` in `areas.mjs` is the exact border.

## What follows a source and what is an estimate

- 584 buildings have wall colour, cladding, window pattern and storeys after the road view of Kakao Map (nearly all taken in 2025, looked at 2026-12-28 from the street in front of each wall). `look` says what was seen. Shades are read by eye and softened, because strong colours look stronger in the game. Roofs and bay widths are estimates.
- 749 shop walls follow the same road view: material, colour, canopy, kind of window and what stands outside. Which bay a part belongs to is an estimate where the map's wall and the real one differ. Fronts of chains are given neutral colours.
- 1,501 further shop walls are drafted from the trade in the shop's name. Their `note` says `estimate`.
- 101 heights in `heights.json` were far from the storeys seen (a four storey building 3.5 m high, for example). The new height is storeys x 3.6 to 4 m + 0.8 m, an estimate. A height that fits the picture was left alone.
- All other buildings keep the game's ordinary walls. They cannot be seen from the streets that have a road view.
- One building the map still has is gone in the road view and in the aerial picture: the one at 142839, 188524. It still stands in the game.
- Road views are looked at, never stored. No logos, no brand names, no copied chain interiors.

## Work

```sh
node scripts/regional-streets/build.mjs dongseongno                                # walls -> building-colors.json
node scripts/regional-streets/heights.mjs dongseongno                              # heights -> public/korea/m_8_11.bin
npx vite --port 5199 --host 127.0.0.1 &
node scripts/regional-streets/walls.mjs dongseongno walls.json                     # all shop walls with their signs. Do not commit it
node scripts/snu-station/fronts.mjs --draft dongseongno-AREA walls.json            # drafts for new walls, old ones are kept
node scripts/snu-station/fronts.mjs                                                # fronts -> public/data/storefronts/
URL='http://127.0.0.1:5199/?lang=ko&lat=35.8685&lon=128.5957' VIEWS=scripts/dongseongno/views.json node scripts/snu-station/look.mjs OUT
node tests/regional-streets.mjs && node tests/dongseongno-heights.mjs && node tests/storefronts.mjs
```

After a merge take `building-colors.json` and `m_8_11.bin` of `main` and run `build.mjs` and `heights.mjs` again. A height that is neither the old nor the new one stops the script: the map data changed, so look again. More on places outside Seoul: `scripts/regional-streets/README.md`.
