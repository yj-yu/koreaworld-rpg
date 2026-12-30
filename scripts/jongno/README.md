# Streets round Nakwon Arcade

The buildings of Jongno round 낙원악기상가, made recognisable from the street: walls, shapes and shop fronts. No interiors. Five areas, the first four each with its own pull request.

| Area | What | Files that are its own |
|---|---|---|
| `nakwon` | Nakwon-dong and Gyeongun-dong: from the first buildings behind the east side of Insadong-gil to both sides of Samil-daero, with Unhyeongung and Tapgol Park (lead) | `data/jongno/nakwon.json`, `data/jongno/fronts/jongno-nakwon.json` |
| `insadong` | Both sides of Insadong-gil (27 m to the east of its middle), west to Ujeongguk-ro | `insadong.json`, `jongno-insadong.json` |
| `donhwamun` | Ikseon-dong and Donhwamun-ro: east of the buildings on Samil-daero and of Supyo-ro | `donhwamun.json`, `jongno-donhwamun.json` |
| `avenue` | Jong-ro 2-ga and Gwancheol-dong: everything south of z -487, both sides of Jong-ro, down to Cheonggyecheon, without Tapgol Park | `avenue.json`, `jongno-avenue.json` |
| `samga` | Jong-ro 3-ga to the 4-ga crossing, x 1400 to 1800, z -700 to the middle of Cheonggyecheon: across from Jongmyo, both sides of Seun Sangga. What lies south of the stream belongs to Euljiro | `samga.json`, `jongno-samga.json` |

`areaOf(x, z)` in `areas.mjs` is the exact border, in world metres (x east, z south). A building goes by the mean of its corners, a shop wall by its middle, and `tests/jongno.mjs` refuses anything over the border. North of Yulgok-ro belongs to nobody here.

## Three layers, cheapest first

1. **Walls**, `data/jongno/<area>.json`: real colour, cladding, storeys, window pattern of a mapped building. No draw call, no triangle. Same fields as `scripts/snu-station/README.md`.
2. **Shop fronts**, `data/jongno/fronts/jongno-<area>.json`: see `scripts/snu-station/FRONTS.md`. No further draw call.
3. **A model (GLB)** only where the shape matters. Prefix `jongno-`, one GLB of at most 2 draws for all the models of an area where possible, generator `scripts/jongno/gen-<area>.mjs`.

An area may cost at most 2 draws, 20,000 triangles and 2 MB.

```sh
node scripts/snu-station/build.mjs --list X0 X1 Z0 Z1 [min height]                 # buildings of a box
node scripts/jongno/build.mjs                                                      # walls -> building-colors.json
node scripts/jongno/heights.mjs                                                    # buildings that stand too low -> city tiles
npx vite --port 5199 --host 127.0.0.1 &
DISTRICT=2 node scripts/snu-station/walls.mjs walls.json                           # all shop walls with their signs. Do not commit it
node scripts/snu-station/fronts.mjs --draft jongno-AREA walls.json                 # first draft from the names, then set by hand
node scripts/snu-station/fronts.mjs                                                # fronts -> public/data/storefronts/
VIEWS=my-views.json node scripts/snu-station/look.mjs OUT                          # pictures
node tests/jongno.mjs && node tests/storefronts.mjs
```

## Rules

- Change shared files (`scripts/snu-station/*`, `public/props-ext/storefront*.js`, `scripts/jongno/areas.mjs`, `build.mjs`) only through the lead area.
- Never edit chunk files (`public/chunks/c_*`) without telling the other areas: building numbers move, and every entry of all areas hangs on them.
- `public/data/building-colors.json` and `public/data/storefronts/*.json` are written by the scripts. After a merge take the version of `main` and run the scripts again.
- After changing wall colours: `node scripts/recolor-hlod.mjs --area jongno` for the far city, once, after the merge of `main`.
- `source` names what was looked at, with its date. Everything not seen goes into `estimated`. Photographs are looked at, never stored. No logos, no brand names, no copied chain interiors.

## Old eating places

`old-fronts.mjs` gives every shop whose room is an old one (`public/interact/rooms/old-list.js`) an old front, in the four areas and in Euljiro 3-ga to 5-ga, and drafts the other shops of Euljiro. Run it again after changing the list or the signs: `DISTRICT=2 SHOPS=1 node scripts/snu-station/walls.mjs WALLS.json`, `node scripts/jongno/old-fronts.mjs WALLS.json`, `node scripts/snu-station/fronts.mjs`. Materials, colours and what stands outside are estimates after press photographs of such shops, not surveys of single ones.

## Jongno 3-ga

Looked at on 2026-12-28/29 in the road view of Kakao Map, taken in June and July 2026, by eye only, nothing stored: 543 shop walls between x 900 and 1800, the street sides of Donhwamun-ro, Supyo-ro, Jong-ro, Cheonggyecheon-ro and the alleys between them.

- Walls with the note `Compared by eye with road view of Kakao Map, June/July 2026` follow what was seen: colour of the front, awning, band behind the sign, window, stock on the pavement. Where the shutter was down that morning the window is an estimate. The order of the bays can be off by one. All other walls stay `estimate`.
- Buildings with the source `road view of Kakao Map` follow the street side. Roofs, bay widths and the number of storeys (counted by eye) are listed as estimated. 52 heights in `heights.json` come from that count at 3.5 m a storey. Colours are softened, because very dark or strong walls look black or glow in the game.
- Houses that are gone: the block across from Jongmyo and the block of the former cinema (construction areas of OpenStreetMap) and seven houses at Cheonggyecheon (road view only) are in `scripts/lib/seoul-new-estates.json`. The hoarding round them is `public/props-ext/jongno-sites.js`, tested by `tests/jongno-sites.mjs`. When a building stands there one day, take the ring out of `SITES` and add the building.
- `VIEWS=scripts/jongno/samga-views.json node scripts/snu-station/look.mjs OUT` takes the comparison pictures.
- Not done: names of jewellers and other shops that the map does not know (the game shows a sign with the trade), letters on the hoarding, what lies behind it, the footbridge deck of Seun Sangga.

## Second round, 2026-12-30: the rest of the four areas

What the first round only guessed from names or from the air in `nakwon`, `insadong`, `donhwamun` and `avenue` was looked at in the road view of Kakao Map, by eye only, nothing stored. Most pictures are of June and July 2026, some of 2021, 2023 and 2025.

- 828 building walls (77 replace estimates, 751 are new): `insadong` 167, `nakwon` 105, `donhwamun` 351, `avenue` 205. Everything compared before was left as it was.
- About 400 of them stand in back alleys with pictures of 2013 or 2015 only. `source` names the month and `wall` is listed in `estimated`.
- 198 heights, all `est`: storeys counted by eye. A house was left alone when a similar height stands within 16 m behind it or when it is the base of a model.
- 1,015 shop walls carry a note with the picture month. 242 of them are plain or hidden from the street and keep the front of the game. About 1,160 of 2,624 walls are still estimates: no camera has passed them since 2021.
- Estimated everywhere: roofs, accents, bay widths, exact shades (softened, brick is kept warm because it turns purple in the shade, dark blue fronts are greyed because they glow). Signs are those of the map, not of the street.
- Not done: building sites still show the old houses (the Gongpyeong-dong block, plots along Cheonggyecheon-ro, the plot on Yulgok-ro near Donhwamun).

Order after a merge: `heights.mjs`, `build.mjs`, `node scripts/snu-station/fronts.mjs`, `node scripts/recolor-hlod.mjs --area jongno`, `node scripts/build-playgrounds.mjs`, `node scripts/build-twin-validation.mjs`. `was` in `heights.json` is the height in untouched tiles.
