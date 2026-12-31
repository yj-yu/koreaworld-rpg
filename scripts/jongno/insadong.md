# Insadong / 인사동

Both sides of Insadong-gil and west to Ujeongguk-ro. Order: `fit-insadong.mjs --write`, `build.mjs`, `gen-insadong.mjs --write` (all in `scripts/jongno`), `node scripts/snu-station/fronts.mjs`, then `node tests/jongno-insadong.mjs && node tests/jongno-insadong-fronts.mjs`.

| Part | Follows | Source, looked at 2026-12-26 |
| --- | --- | --- |
| Outlines and heights | map | V-World and OpenStreetMap contributors (ODbL), as in the city chunks |
| Walls of 28 buildings on Insadong-gil | photograph | Wikimedia Commons: Insadong-gil Mar 2025 01 to 15, Insa-dong October 1 2020, Insadong South, Seoul Jongno District Insa-dong Insadong-gil. [Seoul Mediahub 2019402](https://mediahub.seoul.go.kr/archives/2019402), [2002925](https://mediahub.seoul.go.kr/archives/2002925) |
| Walls of 7 taller buildings behind | aerial picture, map record | Esri World Imagery, looked at only. Storeys from the map |
| Anyoung Insadong: podium of 20 m with lattice and louvres, open court, hotel tower on the western leg | photograph, aerial picture | Insadong-gil Mar 2025 05, 06. The map had one block of 45.5 m on the whole outline |
| Twelve other fronts of the model (boards, glass and ribs, timber, louvres, white arches, slate, tiled upper floor, stair tower, gilt window frames, hanging, rusted panels) | photograph | as above |
| Shop fronts | trade from the shop's name, manner from the photographs | each wall's `note` in `data/jongno/fronts/jongno-insadong.json` |
| Shops on 16 street walls that had none (`data/shop-street-walls.json`) | photograph for nine of them | as above |
| No poles and overhead lines along the lane (`public/visit/insadong-line.js`) | photograph | Insadong-gil Mar 2025 01 to 15 |

Estimates: depth of all parts, sides and backs that no photograph shows, the court and roof of Anyoung Insadong, height of its podium, lights at night, which shop stands behind which front, shops in seven low houses. Fronts away from Insadong-gil: see the second round in README.md. Pictures on hangings are own drawings. No interiors. The big plane and ginkgo trees of the north end are missing.

The model stands in front of the walls of the map, so signs, doors, rooms and collision stay (`keepShopFronts`). About 7,500 triangles, 10,000 near, in two draws: louvre blades and shingles are single leaning faces.

추정: 모든 부재의 깊이, 사진에 없는 옆면과 뒷면, 안녕인사동의 안마당과 옥상과 저층부 높이, 야간 점등, 어느 정면이 어느 가게인지, 낮은 집 일곱 채의 가게. 인사동길 밖의 가게 정면은 README.md의 두 번째 작업을 보세요. 실내는 없고, 북쪽 입구의 큰 플라타너스와 은행나무도 아직 없습니다.
