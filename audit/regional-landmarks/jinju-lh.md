# 진주 한국토지주택공사 본관 / Korea Land and Housing Corporation Headquarters, Jinju

![충의로 쪽에서 같은 카메라로 본 교체 전과 후 / Same camera from the south before and after replacement](jinju-lh-review.jpg)

## 배치와 입면 / Plan and facade

경남 진주시 충의로 19에 있는 본관과 연결된 낮은 동들을 만들었다. [형상엔지니어링의 공사 자료](http://www.hsgj.co.kr/best/852)에서 지상 20층을 확인했다. [한국건축문화대상 수상작 설명과 사진](http://kaa.kira.or.kr/bbs/board.php?bo_table=history&wr_id=139)에서 남쪽 잔디마당, 마당을 감싸는 낮은 지붕, 지붕이 서쪽에서 본관으로 휘어 올라가는 모습을 참고했다.

남쪽 유리창 앞에는 위로 갈수록 바깥으로 기울고 동쪽이 높아지는 차양을 세웠다. 마름모를 이루는 두 방향의 날개를 서로 다른 깊이에 놓고, 창에서 차양까지 지지대를 연결했다. 북쪽에는 세 층 높이의 창틀 여섯 개를 좌우로 엇갈리게 놓았다. 동쪽에는 정원 쪽으로 방향을 바꾸는 흰 띠를 둘렀다. 유리창과 조명, 글자, 광장의 두 금속 곡선은 직접 만들었다.

The office and its two lower wings stand at 19 Chungui-ro, Jinju. The [engineer's record](http://www.hsgj.co.kr/best/852) lists 20 storeys above ground. The [Korean Architecture Culture Awards account](http://kaa.kira.or.kr/bbs/board.php?bo_table=history&wr_id=139) shows the lawn, curved roof and branches that rise from the western end into the tower.

The screen leans away from the south windows and rises to the east. Its crossing blades sit at different depths, with ties back to the facade. Six three-storey frames alternate left and right on the north facade. The white bands on the east side turn back towards the garden. Window maps, lighting, lettering and the pair of metal arcs in the court are original.

![수정 전후 보행로와 정원에서 본 차양 / Revised approach and screen from the gardens](jinju-lh-garden.jpg)

## 지형과 보행 / Ground and access

두 번째 검사에서 현관 앞길에 자동으로 심어진 나무를 발견했다. 건물 중앙에 있던 식재 제외 구역을 정원 쪽으로 옮겨 광장과 보행로를 덮었다. 모델에 직접 심은 화단의 나무와 길 양옆의 수목은 유지했다.

A tree appeared in the middle of the path on a second visit. The planting exclusion now centres on the court and covers the approach to the doors. The planted beds remain on both sides of the walk.

- [OpenStreetMap 기여자, ODbL, 본관](https://www.openstreetmap.org/way/890736013), [늘벗동](https://www.openstreetmap.org/way/1112618186), [공감동](https://www.openstreetmap.org/way/1112618187)의 연결된 윤곽을 사용했다. 조사한 인근 30동 중 세 동을 교체했다. 북서쪽 [나래동](https://www.openstreetmap.org/way/890736014)을 포함한 27동은 그대로 두었다.
- 현관의 상세 지형 높이는 19.07m, 오프라인 지형은 55.55m다. 현관을 기준으로 건물과 보행로, 충돌선을 함께 이동한다. 차도 가장자리에서 충돌선까지 약 24.6m, 보행로까지 약 59.8m 이상 떨어져 있다.
- 초안은 정문에서 약 36m 떨어진 곳에서 포장이 땅에 묻혔다. 정원을 돌아 남쪽 진입로에 닿도록 높이와 폭을 바꾸었다. 두 길을 0.5m 이하 간격으로 왕복 검사했다. 상세 지형에서 748번의 검사 중 걸리는 곳은 없었고 인접 지점의 높이 차는 최대 0.026m였다.
- 최고점 99.7m와 층별 치수, 건물 배면, 외장, 조형물, 식재, 설비, 조명은 추정이다. 내부는 구현하지 않았다.

- The connected outlines follow [the office](https://www.openstreetmap.org/way/890736013), [Neulbeot](https://www.openstreetmap.org/way/1112618186) and [Gonggam](https://www.openstreetmap.org/way/1112618187) from OpenStreetMap contributors, ODbL. The model replaces three of 30 nearby buildings and leaves 27, including [Narae](https://www.openstreetmap.org/way/890736014) to the northwest.
- The doorway sits at 19.07 m on detailed terrain and 55.55 m offline. It sets a common height for the building, paths and collision surfaces. The nearest carriageway is approximately 24.6 m from the collision edges and 59.8 m from the paths.
- The first approach disappeared into the ground about 36 m from the doors. The revised paving follows the garden to the southern drive. We sampled the two paths in both directions at intervals of half a metre or less. All 748 queries cleared the obstacles on detailed terrain. The greatest change in height between adjacent samples was 0.026 m.
- The 99.7 m peak, floor heights, rear elevation, finishes, sculpture, planting, equipment and lighting are estimates. The model covers the exterior.

![실제 게임의 낮과 밤 / Day and night in the game](jinju-lh.jpg)

| 재현 / Reproduce | 명령 / Command |
| --- | --- |
| 모델과 배치 / Model and placement | `node scripts/gen-jinju-lh.mjs` |
| 지형, 보행, 이탈과 재방문 / Terrain, walking, departure and return | `node tests/jinju-lh.mjs` |
