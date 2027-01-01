# Myeongdong

The buildings and shop fronts of Myeongdong between Euljiro 1-ga, Namdaemun-ro, Toegye-ro and the cathedral, after what stands there in June 2026.

| Layer | File | What it says |
|---|---|---|
| Walls | `data/myeongdong/myeongdong.json` | colour, cladding, storeys and window pattern of 254 buildings. Fields: `scripts/snu-station/README.md` |
| Heights | `data/myeongdong/heights.json` | 8 buildings that the map gives one or two storeys although three to five stand there |
| Shop fronts | `data/myeongdong/fronts/myeongdong.json` | the fronts of every shop wall. Fields: `scripts/snu-station/FRONTS.md` |

```sh
node scripts/jongno/heights.mjs --district=myeongdong           # heights -> city tiles, building numbers stay
node scripts/myeongdong/build.mjs                               # walls -> building-colors.json
node scripts/recolor-hlod.mjs --area myeongdong                 # the same colours for the far city
npx vite --port 5199 --host 127.0.0.1 &
DISTRICT=4 node scripts/snu-station/walls.mjs walls.json        # shop walls with their signs. Do not commit it
node scripts/snu-station/fronts.mjs --draft myeongdong walls.json   # drafts only for walls that are not in the file
node scripts/snu-station/fronts.mjs                             # fronts -> public/data/storefronts/
VIEWS=scripts/myeongdong/views.json node scripts/snu-station/look.mjs OUT
node tests/myeongdong-walls.mjs && node tests/storefronts.mjs
```

## What is known and what is not

- Seen: the street sides of the 254 buildings in the Kakao road view of June 2026, by eye. No picture was saved, copied or used as a texture. Colours are read off a screen and are near, not measured.
- Estimated: roofs, the width of a window bay, everything behind the first row, storeys counted by eye, and the heights of the eight raised buildings.
- A front whose `note` names the road view has the kind, colour and awning of the shop that stood there. Which bay it fills is an estimate. All other notes begin with `estimate`.
- Behind scaffolding in June 2026, so left as they were: 1_0/196 (its wall), 1_0/361, 1_1/131.
- Shops change often here. Correct one line, run `fronts.mjs`.
- No logos, no names of chains and no brand colours: names come from the signs of the game. The signs themselves are recorded from the road view in `data/street-signs/myeongdong/` ([how](../street-signs/README.md)), so far along 명동8길: there they carry the names that hang in the street, without logos.

The wall shader reads a wall that is more blue than red as its own cladding palette. A real glass wall therefore says `glass`. Any other wall stays just below that line. Never use the window patterns `frames`, `columns` and `stripe` here: they belong to new apartment estates, and the game puts a stone porch before every such building.
