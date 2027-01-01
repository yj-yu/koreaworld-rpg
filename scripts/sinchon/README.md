# Sinchon / 신촌

Streets round Sinchon Station: Yonsei-ro, the shop alleys on both sides, Myeongmul-geori and the rotary. World metres: x -3990 to -3040, z 720 to 1480.

| Part | Follows | File |
| --- | --- | --- |
| Changcheon Church, the culture centre in Changcheon park, glass front and stair tower of the corner building across from the church, blue glass tower at the rotary, red periscope | photographs of the 2020s from a picture search, road view of June 2026 | `gen-yonsei-ro.mjs`, `data/sinchon/outlines.json` |
| Walls of 39 buildings on Yonsei-ro and at the rotary | same, each with its `source` and the fields that are `estimated` | `data/sinchon/yonsei-ro.json`, `rotary.json`, `build.mjs` |
| Walls of 744 more buildings in the alleys, on Sinchon-ro and south of it | road view of Kakao Map, June and July 2026 and some of June 2025. Roof, accent and window spacing are estimates | `data/sinchon/alleys.json`, `build.mjs` |
| 141 buildings raised to the top seen in the picture, 79 of them because their own signs hung above the roof of the map | same, about 1 m by eye, for the 79 the next storey above the highest sign, marked as estimates | `data/sinchon/heights.json`, `heights.mjs` |
| 29 shop walls on Yonsei-ro (colours, awnings, kind of front) | road view and photographs, see `note` of each wall | `data/sinchon/fronts/sinchon-yonsei.json` |
| 1,533 more shop walls. 1,012 of them have fronts, the others show a plain wall or were hidden and keep the game's plain front | road view of Kakao Map, 2026 | `data/sinchon/fronts/` |
| 1,003 shop walls with the signs that hang there, one by one (2,861 signs) | road view of Kakao Map of June 2026, read by eye. How: `scripts/street-signs/README.md` | `data/street-signs/sinchon/` |
| All other shop walls (569) | estimate from the name of the shop | `data/sinchon/fronts/` |

Yonsei-ro and the rotary were looked at on 2026-12-28, the rest on 2026-12-30, by eye. No picture is stored. Outlines and all other heights are the map's own (V-World and OpenStreetMap contributors, ODbL).

Estimates: heights of the church towers and spires, depth and size of all parts, backs and roofs, the inside of the arched mouth of the culture centre, which panes are lit at night, the fence of the church, the place of the periscope, the exact shade of a wall, which bay of a wall a shop has where map and street differ. Buildings that no camera saw keep the game's usual walls. Shop names come from the map data of the game and may differ from the shops of 2026. Missing: the flower and snack kiosks on Yonsei-ro. Building sites still stand in the map with their old buildings.

Signs, estimates: what the picture shows too small or half hidden (`est`), and letters that would vanish on the wall the game has there are a shade darker or lighter than the real ones. Small letters and letters only one sign needs take the plain gothic, because the letter sheet of the city has 4,096 places. Telephone numbers, prices, logos and posters that are only a picture are left out. The building site hoardings at Baekbeom-ro 1-gil have no signs. A shop of the game's list that no longer stands there has no sign.

```sh
node scripts/sinchon/gen-yonsei-ro.mjs --write   # model. It takes two blocks of the map away (church, culture centre) the first time
node scripts/sinchon/heights.mjs                 # heights -> city tiles, before the walls
node scripts/sinchon/build.mjs                   # walls -> public/data/building-colors.json, then recolor-hlod.mjs --area sinchon
node scripts/snu-station/fronts.mjs              # shop fronts, how to: scripts/snu-station/FRONTS.md (DISTRICT=5)
VIEWS=scripts/sinchon/views.json node scripts/snu-station/look.mjs OUT
node tests/sinchon.mjs && node tests/storefronts.mjs
```

간판: 가게 벽 1,003면에 2026년 6월 거리 사진에서 눈으로 읽은 간판 2,861개를 하나씩 걸었습니다. 작거나 반쯤 가려진 글자(`est`)는 추정입니다. 그림뿐인 포스터는 적지 않았습니다. 게임의 벽에서 안 보이는 글자는 색을 조금 짙거나 밝게 했습니다. 전화번호, 가격, 로고는 넣지 않았습니다. 백범로1길 재개발 가림막에는 간판이 없고, 없어진 가게에도 간판이 없습니다.

추정: 교회 탑과 첨탑의 높이, 모든 부재의 깊이와 크기, 뒷면과 지붕, 파랑고래 입구 안쪽, 밤에 켜지는 창, 교회 담장, 잠망경 자리, 벽의 정확한 색조와 지붕색, 창 간격, 새로 올린 141동의 높이(눈으로 잰 값, 약 1m 차이). 골목과 신촌로 남쪽의 건물 744동과 가게 벽 1,533면은 2026년 거리 사진을 눈으로 보고 맞췄고, 보이지 않은 가게 벽 569면은 상호로 짐작했습니다. 공사 중인 터에는 지도의 옛 건물이 남아 있습니다. 상호는 게임의 지도 자료라 2026년의 실제 가게와 다를 수 있습니다. 연세로의 꽃집과 간식 가판대는 아직 없습니다.
