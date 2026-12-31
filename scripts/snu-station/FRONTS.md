# Individual shop fronts

Every shop on these streets had the same aluminium front. Here a wall of the map gets fronts chosen for its shops: wood, painted boards, brick, tiles or dark glass, a canopy or awning, plants, benches, boards and lamps. The game's own wall stays behind them, with its room, glass door and real sign, so a shop with a sign can still be entered.

## Areas

| Area | File (yours alone) | What it covers |
|---|---|---|
| Sharosu-gil | `sharosu.json` | walls within 15 m of the lane (`LINE` in `sharosu-gil.js`) |
| Behind the station | `station-back.json` | x -2255 to -1990, south of Nambusunhwan-ro, without Sharosu-gil: exits 5 and 6, the food alleys, the east side of Gwanak-ro |
| West of Gwanak-ro | `gwanak-west.json` | x west of -2255, south of Nambusunhwan-ro: exits 1 to 4, the alleys round Gwanak-gu Office |
| North | `north.json` | north of Nambusunhwan-ro, x west of -1990: Bongcheon-ro and Haengun-dong |
| Nakseongdae | `nakseongdae.json` | x east of -1990, both sides of Nambusunhwan-ro, without Sharosu-gil |
| Jongno 3-ga | `jongno-avenue.json`, `jongno-donhwamun.json`, `jongno-samga.json` | borders and sources in `scripts/jongno/README.md`, files in `data/jongno/fronts/` |
| Euljiro 3-ga to 5-ga | `jongno-euljiro.json` | x 930 to 2060, z -300 to 330, south of the four Jongno areas. First drafts by `scripts/jongno/old-fronts.mjs`, 448 walls after the street in June 2026: `scripts/euljiro/README.md`. Files in `data/jongno/fronts/` |
| Myeongdong | `myeongdong.json` | x 345 to 735, z 180 to 690. Files in `data/myeongdong/fronts/`, see `scripts/myeongdong/README.md` |
| Hongdae, Red Road | `hongdae-red-road.json` | walls within 27 m of the middle of the street and round its plaza (`LINE` in `red-road.js`) |
| Hongdae, north | `hongdae-station.json` | all other streets of the box, north of z 1400: towards Hongik Univ. station |
| Hongdae, south | `hongdae-club.json` | all other streets of the box, south of z 1400: the club alleys down to Sangsu |
| Gangnam Station | `gangnam-east.json`, `gangnam-west.json`, `gangnam-south.json` | x 4060 to 4800, z 6940 to 8000: borders and sources in `scripts/gangnam/README.md`, files in `data/gangnam/fronts/` |
| Sinchon, Yonsei-ro | `sinchon-yonsei.json` | within 40 m of the middle of Yonsei-ro, north of Sinchon-ro |
| Sinchon, alleys | `sinchon-myeongmul.json` | the alleys on both sides and Myeongmul-geori, north of Sinchon-ro |
| Sinchon, south | `sinchon-south.json` | south of Sinchon-ro, round the rotary |
| Konkuk Univ. Station | `konkuk-food.json`, `konkuk-rodeo.json`, `konkuk-lamb.json` | x 7690 to 8340, z 2440 to 3200: borders and sources in `scripts/konkuk/README.md`, files in `data/konkuk/fronts/` |
| Seongsu Station | `seongsu-station.json`, `seongsu-yeonmu.json`, `seongsu-east.json` | x 6600 to 7285, z 2370 to 2880: borders and sources in `scripts/seongsu/README.md`, files in `data/seongsu/fronts/` |
| Itaewon Station | `itaewon-north.json`, `itaewon-west.json`, `itaewon-east.json` | x 1040 to 1780, z 3410 to 3850: borders and sources in `scripts/itaewon/README.md`, files in `data/itaewon/fronts/` |
| Seomyeon, Busan | `seomyeon-first.json`, `seomyeon-youth.json`, `seomyeon-jeonpo.json`, `seomyeon-north.json` | x 183270 to 184300, z 266900 to 268100: `scripts/seomyeon/README.md`, files in `data/seomyeon/fronts/`. Places outside Seoul: `scripts/regional-streets/README.md` |
| Dongseongno, Daegu | `dongseongno-north.json`, `dongseongno-middle.json`, `dongseongno-south.json` | x 142540 to 143115, z 187690 to 188705: `scripts/dongseongno/README.md`, files in `data/dongseongno/fronts/` |
| Every other shopping street of Seoul | `data/streets/<key>/fronts.json` | the table in `scripts/streets/areas.mjs`: `scripts/streets/README.md` |

`areaOf()` in `fronts.mjs` decides which wall belongs where. World metres, x east, z south. The files are `data/snu-station/fronts/<area>.json` (Hongdae: `data/hongdae/fronts/`, Myeongdong: `data/myeongdong/fronts/`, Sinchon: `data/sinchon/fronts/`, Seongsu: `data/seongsu/fronts/`), and the game reads the short copies in `public/data/storefronts/`. Two areas share no file. `DISTRICTS` in `storefronts.js` lists the districts: only the files of the one the player is in are loaded, so a further district costs nothing elsewhere. Change `storefront-kit.js` only when a shape is really missing, and then alone: put it in its own commit and say so.

## Work

```sh
npx vite --port 5199 --host 127.0.0.1 &
node scripts/snu-station/walls.mjs walls.json                    # all shop walls with the shops whose sign hangs on each bay (1 minute). Do not commit it. DISTRICT=1 for Hongdae, 2 Jongno, 3 Gangnam, 4 Myeongdong, 5 Sinchon, or a name: konkuk, seongsu, itaewon
node scripts/snu-station/fronts.mjs --draft AREA walls.json      # first draft from the names. Walls already in the file are kept
node scripts/snu-station/fronts.mjs --list AREA walls.json       # wall, bays, shops, and what stands there now
node scripts/snu-station/fronts.mjs                              # check, write public/data/storefronts/*.json
VIEWS=my-views.json node scripts/snu-station/look.mjs OUT        # pictures, HOUR=21 for night
node tests/storefronts.mjs
```

The draft is only a start. Go along each street in the pictures, wall by wall, and set the fronts by hand: neighbours should differ, a chain of the same colour looks made up, and quiet back streets stay plainer than the busy ones. Offices, banks and clinics keep the game's front (`null`).

One line a wall: `{"at":[x,z],"face":degrees,"bays":[front or null, ...],"note":"..."}`. `at`, `face` and the number of bays come from `walls.mjs`. Bays run from left to right as seen from the street. A front:

- `k`: izakaya, pub, cafe, painted, bistro, brick, grill, snack, noodle, shop, old, clean or dark, and for places that have been there for decades nopo, nopotile, nopowood, daepo or dabang (`KINDS` in `storefront-kit.js`). Everything else is optional and replaces what the kind brings.
- `c` colour of the wall, `trim` of posts and window bars, `hc` of the canopy, `tc` of the band behind the sign, `lc` of lanterns, `pc` of planters, `bc` of banners, as `#rrggbb`.
- `wall`, `top` (band behind the sign, `null` = the game's board): paint, wood, planks, brick, tile, corrugated, steel, stucco, stone.
- `win`: grid, big, fold, lowfold, slats, showcase, sash, dark, counter, solid, none. `sill`: height of the wall below it, 0 to 1.3.
- `hood`: shingle, metal, cloth, stripes, flat, tarp, continuous, inset, none. Use continuous for cloth meeting the next bay and inset for separate shades between stone piers. `deep`: 0.4 to 1.5 m.
- `out`: bench, pots, planter, hedge, board, banner, crates, step, terrace, deck, menu, tub, stools, chairs, basins, gas, briquettes, drum. A hedge fills the window width. A terrace uses two shallow treads with a runner (`c2`) on wide pavements with a moderate cross slope. Raised entrances extend over the automatic landing. What does not fit beside the door or would stand on the carriageway is left out by itself.
- `lamp`: goose, bulbs, lanterns, globes, strip, or null.

The street follows the same shutters as the rooms. Closed shops switch off lamps and put away their standing signs, loose stock and entrance curtains. Fixed frames and steps stay put. A room marked as open around the clock keeps its display.

`slats` adds wooden battens outside the window and a short split curtain above the door. `showcase` adds a counter with steel trays if the window is at least 1 m wide and both ends and the centre clear the road and nearby buildings.

`lowfold` fits the two low bays at 69 Gwanak-ro 14-gil. Its scaled frame keeps the 95 cm doors open at eye level under the original sign. Both bays share the same painted band (`tc`), dark tracks (`trim`) and timber step (`c2`). The poster colours use `bc`. Use `node tests/sharosu-69.mjs` to check the wall, signs, stairs, pavement and door clearances.

`note` says what was looked at, with its date, or `estimate`. A front is an estimate unless a photograph shows it.

## Limits

- One mesh for all areas: +1 draw call in all, none for a further area. At most 19,500 triangles at any place (`LIMIT`), nearest bays first, built 1.2 ms a frame. The low setting (some phones) gets at most 9,000 and no finest level. `?relief=0` keeps the plain fronts.
- No company logos, chain interiors or brand colours copied from a real chain. No letters on a front: names come from the game's signs. Photographs are looked at, never stored.
- Bays that are the stairs to the floors above stay as they are, unless a real shop's sign hangs there.
- Beyond 95 m, and in the PC client, the plain fronts remain.

## Entering shops

The game already lets the player into every shop whose sign it knows (`public/interact/`): the room follows the kind of shop, not the real interior. Fronts never cover the 95 cm door, so nothing changes there. Bays without a sign have no room to enter.
