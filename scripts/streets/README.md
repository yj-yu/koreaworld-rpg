# Real walls and shop fronts for the shopping streets of Seoul and Busan

The table in `areas.mjs` lists streets with custom wall colours, heights and shop fronts. The Busan section explains the limits of regional references. One key, one folder: `data/streets/<key>/`. An area counts as built once that folder has a `walls.json` or a `fronts.json`. Nothing else has to be registered.

| File | What it holds |
|---|---|
| `walls.json` | `{"buildings":[{"id":"0_1/12","at":[x,z],"n":"name","wall":"#c8b49a","roof":"#..","accent":"#..","style":"panel, stone, brick or glass","detail":["crown","band","fins","sign"],"floors":5,"bayWidth":3.4,"windows":"bays, punched, ribbon, balcony, grid, panel, piers, frames, columns or stripe","look":"what was seen","estimated":["roof"],"source":"road view of Kakao Map, 2026-06"}]}`. `id` = tile and number of the building, `at` = mean of its corners. `roof`, `accent`, `detail`, `floors`, `bayWidth` and `windows` may be left out |
| `fronts.json` | the shop walls, as in [FRONTS.md](../snu-station/FRONTS.md). `note` begins with `road view of Kakao Map` or `estimate`. `keepers`: `[{"at":[x,z],"face":246,"trade":"fruit"}]`, somebody who stands beside goods that were seen outside, 1 m in front of the wall |
| `boards.json` | optional, `{"boards":[[x, z, face, "248", "ddd", "raised"]]}`: board and letter colour of a shop bay as seen on the road view, `raised` for single raised letters. The sign that hangs there takes them, also one of an invented shop. Brands keep their own |
| `heights.json` | optional, `{"rows":[{"id","n","was","to","est":true,"source"}]}`: only heights the map lacks or guessed |

`frames`, `columns` and `stripe` are for new apartment estates. A wall more blue than red is read as glass, the test refuses it. The road view is looked at only, no picture of it goes into the repository.

## 부산 / Busan

부산 건물은 지도 외곽선의 중심을 기준으로 한 동만 연결합니다. 실제 높이는 건드리지 않습니다. 검색에 포함된 사진 설명과 상호 자료가 연결되는 후보에는 `estimate, photo description`으로 출처와 참고한 특징을 적습니다. 거리 전경과 인근 상가 자료는 구역의 `references`에 기록합니다. 직접 확인한 사진은 `estimate, photo`로 구분하고, 상호 후보와 인접 상가의 참고 범위를 기록합니다. 사진에 없는 부분과 출입구 위치는 추정입니다. 원본 사진은 넣지 않습니다.

For `regional: true`, use the mean of the footprint in `at`. Regional buildings have no stable Seoul chunk index. The builder matches one centre within 30 cm and checks the neighbourhood. Run `node scripts/streets/build.mjs --list KEY` to inspect these coordinates. Keep map heights. Do not edit Seoul tile files for regional areas.

For candidate businesses, `estimate, photo description https://…` names the indexed description used as a design reference. Use `estimate, photo https://…` for a viewed image and specify whether it shows a candidate shop or only an area reference. Other walls are marked `estimate`. Area references can include nearby shops. The exterior, floor and entrance of each business still need direct verification. No photo assets are distributed. The area list keeps regional headings in survey order so that nearby additions can be merged independently.

## Work

```sh
node scripts/streets/build.mjs --list KEY 8                 # buildings of at least 8 m with their id, height and shops
npx vite --port 5199 --host 127.0.0.1 &
DISTRICT=KEY node scripts/snu-station/walls.mjs walls.json  # every shop wall with its shops. Do not commit it
node scripts/snu-station/fronts.mjs --draft KEY walls.json  # first draft of fronts.json. Walls that are there already are kept
node scripts/streets/build.mjs --heights                    # heights into the city tiles, then node scripts/build-twin-validation.mjs
node scripts/streets/build.mjs                              # what the game reads: walls and the list of areas
node scripts/snu-station/fronts.mjs                         # what the game reads: fronts
node scripts/recolor-hlod.mjs --area KEY                    # the far blocks take the wall colours
node tests/streets.mjs && node tests/storefronts.mjs
```

Written by these commands, never by hand: `public/data/street-walls/`, `public/data/street-boards/`, `public/data/storefronts/`, `public/props-ext/street-areas-list.js`, `public/chunks/c_*.bin`, `public/chunks/hlod.bin`. After a merge conflict in one of them take the version of `main` and run the commands again.

## In the game

`public/data/building-colors.json` goes to every player at the start. These areas would make it about seven times as large, so their walls come by area: `street-areas.js` loads `street-walls/<key>.json` in the chunk worker before the first tile within reach is built, and `sign-extras.js` uses the same files for the colour of tower names. A wall of these files stands on one building (2 m) and goes before the older list. If a file does not arrive, the building keeps its ordinary wall and the next tile asks again.

Shop fronts load for every area within 120 m of the player. The fronts that stand stay until the next set has come, so nothing blinks at a border.

The older districts (`scripts/konkuk`, `scripts/jongno` and so on) keep their own folders. A wall in one of them stays there, also where a box of the table touches it.
