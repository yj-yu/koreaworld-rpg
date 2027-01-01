# 부산 센텀시티 동쪽 백화점 건물 / East department store at Centum City, Busan

[본관과 몰을 함께 불러온 낮과 밤 열두 시점 / Twelve day and night pairs with both neighbours present](busan-centum-east.jpg)

![위는 초안, 아래는 수정본 / First study above and revision below](busan-centum-east-review.jpg)

## 센텀남대로 쪽 곡면 / The bow above Centumnam-daero

[해 질 무렵 길 건너편에서 본 사진](https://commons.wikimedia.org/wiki/File:Centum_City,_Busan.jpg)에는 짙은 청록색 모서리와 그 앞을 감싸는 유리 벽, 아래쪽의 촘촘한 세로살, 안쪽에 들어간 출입구와 이를 받치는 석재 기둥이 보인다. 유리 벽을 24구간으로 나누고 아래쪽은 구간마다 창살을 네 개씩 두었다. 입구 조명은 따뜻하고 높은 층의 유리는 푸른 기운이 약하게 남도록 했다. 1차 모델은 보행자 눈높이에서 옆면이 평평하고 단조로웠다. 벡스코 쪽에 돌출된 금속 틀과 브래킷, 천장 조명과 화단을 보탰다. 정면에서 보이던 동쪽 테두리와 모서리 사이의 틈을 막고 작은 그림은 황동 곡선으로 직접 만들었다.

The name identifies the building in the reference photograph. The [acquisition announcement](https://www.shinsegaegroupnewsroom.com/shinsegae-town-to-be-built-in-busan-centum-city/) describes plans for the wider site. The model keeps the photographed building and the passage to the west. It does not assume a future connection or a particular tenant. The round corner, hanging glass wall and roof were reviewed from opposite directions in Blender and at street level with the game loader. The comparison uses a five-metre sample grid of the game terrain. No logos, photos or temporary decorations are embedded.

## 위치와 한계 / Location and limits

- [OpenStreetMap contributors, ODbL, way 421026815](https://www.openstreetmap.org/way/421026815). The main outline has ten vertices. The source gives a 60 m height and ten levels. The building centre is at 7.8 m on the game terrain, with the ground along the boundary ranging from 5.24 m to 12.15 m.
- 정면 아래는 외벽을 들여 보행로와 현관을 구분했다. 곡면의 반지름과 돌출 폭, 문 위치, 뒤편 화물 셔터와 설비, 동쪽 유리창과 창틀 간격, 옥상 테라스와 식재, 조명의 배치와 밝기는 추정이다. 실내와 지하 공간은 생략했다.
- Collisions follow the recessed entrances, projecting bow, piers, corner bay, upper volumes, planting beds and forecourt posts. The metal casings, handrails, trees and equipment above the roof are visual details.

## 검사 / Checks

`node scripts/gen-busan-centum-east.mjs` and `node tests/busan-centum-east.mjs`. One draw, 13,664 triangles and 745,236 bytes. The test loads the original department store and mall with this building. It checks that only the eastern proxy is replaced, follows the western passage in 0.5 m steps, tests both front approaches and checks the bow, the end of the eastern frame, the roofline, lighting, interrupted loading and repeat visits.
