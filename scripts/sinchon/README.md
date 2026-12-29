# Sinchon / 신촌

Streets round Sinchon Station: Yonsei-ro, the shop alleys on both sides, Myeongmul-geori and the rotary. World metres: x -3990 to -3040, z 720 to 1480.

| Part | Follows | File |
| --- | --- | --- |
| Changcheon Church, the culture centre in Changcheon park, glass front and stair tower of the corner building across from the church, blue glass tower at the rotary, red periscope | photographs of the 2020s from a picture search, road view of June 2026 | `gen-yonsei-ro.mjs`, `data/sinchon/outlines.json` |
| Walls of 39 buildings on Yonsei-ro and at the rotary | same, each with its `source` and the fields that are `estimated` | `data/sinchon/yonsei-ro.json`, `rotary.json`, `build.mjs` |
| 29 shop walls on Yonsei-ro (colours, awnings, kind of front) | road view and photographs, see `note` of each wall | `data/sinchon/fronts/sinchon-yonsei.json` |
| All other shop walls (1,703) | estimate from the name of the shop | `data/sinchon/fronts/` |

All looked at on 2026-12-28, by eye. No picture is stored. Outlines and heights are the map's own (V-World and OpenStreetMap contributors, ODbL).

Estimates: heights of the church towers and spires, depth and size of all parts, backs and roofs, the inside of the arched mouth of the culture centre, which panes are lit at night, the fence of the church, the place of the periscope, wall colours of the alleys away from Yonsei-ro (the game's usual ones). Shop names come from the map data of the game and may differ from the shops of 2026. Missing: the flower and snack kiosks on Yonsei-ro.

```sh
node scripts/sinchon/gen-yonsei-ro.mjs --write   # model. It takes two blocks of the map away (church, culture centre) the first time
node scripts/sinchon/build.mjs                   # walls -> public/data/building-colors.json, then recolor-hlod.mjs --area sinchon
node scripts/snu-station/fronts.mjs              # shop fronts, how to: scripts/snu-station/FRONTS.md (DISTRICT=5)
VIEWS=scripts/sinchon/views.json node scripts/snu-station/look.mjs OUT
node tests/sinchon.mjs && node tests/storefronts.mjs
```

추정: 교회 탑과 첨탑의 높이, 모든 부재의 깊이와 크기, 뒷면과 지붕, 파랑고래 입구 안쪽, 밤에 켜지는 창, 교회 담장, 잠망경 자리, 연세로에서 떨어진 골목의 벽 색. 연세로 밖 가게 앞면 1,703면은 상호로 짐작했습니다. 상호는 게임의 지도 자료라 2026년의 실제 가게와 다를 수 있습니다. 연세로의 꽃집과 간식 가판대는 아직 없습니다.
