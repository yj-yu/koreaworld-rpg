# 송도 더샵 센트럴파크 / Songdo The Sharp Central Park

[1차 낮과 밤 / Phase 1](songdo-central-1-west.jpg) | [2차 낮과 밤 / Phase 2](songdo-central-2-west.jpg) | [2차 측면 / Profile](songdo-central-profile.jpg)

![초안 위, 수정 아래 / Draft above and revision below](songdo-central-park-review.jpg)

## 같은 시점에서 본 두 안 / Matched views

1차 초안에서는 밝은 창틀 때문에 돌출창과 뒤쪽 창을 구별하기 어려웠다. 창틀의 밝기를 낮추고 세 층씩 엇갈리는 곡면의 깊이를 1.65 m에서 2.02 m로 늘렸다. 2차는 공원 쪽 유리가 정면에서 평평하게 보였다. 높이에 따른 곡률 변화를 키우고 유리벽을 따라가는 세로 프레임을 넣었다. 옥상에는 설비와 가림판을, 입구에는 차양과 유리문을 추가했다. 밤에는 로비와 일부 세대만 밝힌다.

The bright grid hid the alternating bays in the first draft. Phase 1 now has darker recessed glass and deeper three-storey projections. Phase 2 has continuous mullions following a stronger curve on the lake side. The profile view shows the change in depth. Louvers, plant, doors and canopies break up the roof and ground floor. The game loader renders each group in isolation. The Blender check compares the west tower of each phase from both sides.

## 근거와 추정 / Evidence and estimates

- [동별 높이 표 / Tower tables](https://ko.wikipedia.org/wiki/송도_더샵_센트럴파크). 1차는 세 동 모두 47층 163 m다. 2차는 표에 나온 49층 169 m 한 동과 42층 152 m 두 동을 적용했다. 요약문과 표의 최고 높이가 달라 동별 표를 기준으로 삼았다. The tower tables take precedence over the conflicting summary. The tallest Phase 2 model uses the highest KR record in that group. The west, middle and east labels describe location. The assignment to individual buildings is approximate.
- [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. KR 평면과 게임 지형에서 위치와 지면 높이를 가져왔다. Tile and record numbers are listed in scripts/lib/songdo-central-park.mjs. Collision follows the mapped ground plan.
- [여섯 동 / Group](https://commons.wikimedia.org/wiki/File:인천_센트럴_파크_-_panoramio.jpg), [1차 돌출창 / Projecting bays](https://commons.wikimedia.org/wiki/File:Songdo_International_Business_District_29.JPG), [2차 공원 쪽 / Lake elevation](https://commons.wikimedia.org/wiki/File:Songdo_Central_Park.JPG). 사진은 외형 참고에만 사용했다. 곡면 깊이, 창 간격, 설비, 입구와 야간 점등은 추정했다. 저층 상가는 포함하지 않았다. Curvature, glazing, plant, entrances and night occupancy are estimates. The six towers exclude retail blocks. No photo textures or logos are used.

## 재생성 / Rebuild

Run `node scripts/gen-songdo-residences.mjs` and `node tests/songdo-residences.mjs`. The test measures the glass vertices against the lake-facing edge and checks all twelve Songdo residential models.
