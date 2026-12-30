# Euljiro 3-ga to 5-ga

The printing, lighting, tile and tool streets south of Cheonggyecheon, made recognisable from the pavement. Walls and shop fronts only: no new models, no interiors, no extra draw call.

| Part | Files | World metres (x east, z south) |
|---|---|---|
| Walls | `data/euljiro/west.json`, `middle.json`, `east.json` | x 720 to 1250, to 1700, to 2060, from the stream down to z 340 |
| Shop fronts | `data/jongno/fronts/jongno-euljiro.json` | x 930 to 2060, z -300 to 330. Euljiro lies in the Jongno district of `storefronts.js` |

The middle of Cheonggyecheon is the border to the Jongno 3-ga work. Shops of Euljiro 1-ga and 2-ga belong to Myeongdong.

## What follows a source and what is an estimate

- 420 buildings have wall colour, cladding, window pattern and accent after the road view of Kakao Map (April to June 2026, looked at 2026-12-29). Storeys were counted by eye where the picture shows the roof. Where the count does not fit the height of the map, `floors` is left out and named in `estimated`.
- Second look, 2026-12-30: guessed shop walls that a street camera does see were done again. Their `note` names the month of the picture.
- Shop walls whose `note` starts with `road view` were seen in the same pictures: material, board, awning, window or shutter, and what stands on the pavement. Printers, lighting, tile and tool shops put stock outside, so many have crates.
- Exact shades, roofs, window spacing and the limits of a bay are estimates. Very dark and very strong wall colours are softened, because the game draws them harder.
- Fronts whose note says `estimate` were drafted from the shop's name. Nobody looked at them.
- A shop with an old room (`public/interact/rooms/old-list.js`) keeps an old front, with the colours seen in the street.
- Road views are looked at, never stored. No logos, no chain colours, no copied signs.

## Known gaps

- Several blocks stood behind hoardings in June 2026: Supyo-dong and both sides of Eulji-ro at x 1000 to 1200, z -160 to 10, lots round x 1220 to 1470, z -140 to 0, the Sewoon 5-1 and 5-3 sites at x 1583, z -201, and Yegwan-dong 70-4 at x 1843, z 270. The map data still has the old buildings, so the game shows them with ordinary walls.
- Heights are those of the map. Some three to five storey houses are 7 m high there.
- 335 of the 750 shop walls with a sign were seen. The others are inside blocks, behind hoardings, hidden by cars, or in the row west of x 930, which has no fronts yet.
- The raised walkways of Sewoon and Jinyang arcades over the side streets are not part of this work.

## Work

```sh
node scripts/euljiro/build.mjs                                                     # walls -> building-colors.json
npx vite --port 5199 --host 127.0.0.1 &
DISTRICT=2 SHOPS=1 node scripts/snu-station/walls.mjs walls.json                   # all shop walls with their signs (4 minutes). Do not commit it
node scripts/jongno/old-fronts.mjs walls.json                                      # drafts for new walls. Seen walls are kept, except shops of the old list: check the diff
node scripts/snu-station/fronts.mjs                                                # fronts -> public/data/storefronts/
VIEWS=scripts/euljiro/views.json node scripts/snu-station/look.mjs OUT             # pictures, HOUR=21 for night, PHONE=1 for a phone
node tests/euljiro-streets.mjs && node tests/storefronts.mjs && node tests/old-rooms.mjs
node scripts/recolor-hlod.mjs --area euljiro                                       # far city, once after wall colours changed
```

After a merge take the `building-colors.json` of `main` and run `build.mjs` again. Fields of a wall entry: `scripts/snu-station/README.md`. Fields of a front: `scripts/snu-station/FRONTS.md`.
