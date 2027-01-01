# 삼성역 서쪽 테헤란로 안내판 / Teheran-ro west of Samseong Station

[2022년 12월 6일 교차로에서 서쪽을 본 사진](https://commons.wikimedia.org/wiki/File:Teheran-ro_Yeongdong-daero_crossing_7.jpg)에서
파르나스 진입로 너머 중앙분리대에 기둥이 하나 서 있다. 가로대와 사선 지지대가
서행 차로 위의 녹색 판을 받친다. 기존 게임에서는 진입로 동쪽에 폭 33.39 m의
문형 구조물이 양쪽 차도를 가로질렀다. 가장 낮은 차로 여유는 5.63 m였다.

게임의 두 차도 사이 빈 곳에 기둥과 낮은 관목을 두었다. 판 너비 5.8 m,
기둥 위치와 높이, 조명은 추정치다. 사진에서 문구와 뒷면은 확인할 수 없다.
한 외함의 양면에 두 칸씩 배치해 기존 게임이 방향별로 고른 한글과 영문
행선지를 유지했다. 실제 표지 문구나 현재 설치 여부를 나타내지 않는다.

The [6 December 2022 view looking west from the crossing](https://commons.wikimedia.org/wiki/File:Teheran-ro_Yeongdong-daero_crossing_7.jpg)
shows one median pole beyond the Parnas driveway. Horizontal arms and diagonal
ties carry a compact green cabinet over westbound traffic. The old game portal
spanned 33.39 m across both carriageways east of that driveway. Its minimum
clearance in the game was 5.63 m.

The new pole and clipped hedge fit in the gap between the game road meshes.
The 5.8 m cabinet width, mast position, height and illumination are estimates.
The wording and reverse side are hidden or illegible in the photograph.
Two columns on each face retain all the game's dynamically selected Korean
and English destinations. The real wording and current installation remain
unverified.

[동행 / Eastbound](https://www.openstreetmap.org/way/443035108/history/18)
and [서행 / Westbound](https://www.openstreetmap.org/way/919185415/history/8)
are separate one-way roads in the 10 June 2026 revisions. Neither records a width.
2026년 6월 10일 지도에는 방향별 일방통행 도로가 구분돼 있고 폭 정보는 없다.
[© OpenStreetMap contributors / ODbL](https://www.openstreetmap.org/copyright)

## 동쪽으로 가는 차의 시야 / Eastbound sightline

드라이버 시점에서 50 m 수종 격자를 따라 생성한 나무 한 그루가 뒷면을 가렸다.
사진 속 신호등과 안내판 사이에는 이 나무가 보이지 않는다. 게임 좌표
(7301.33, 6476.95)에 반경 0.65 m의 제외 원을 하나 넣었다. 가로수 배치기가
가까운 반대편 연석의 후보를 쓴다. 주변 54 m 안의 가로수 수는 그대로다.

One generated tree hid the reverse face. The photograph shows no trunk at
that point between the traffic signal and the sign. Seoul's 50 m species
grid gives an area estimate. A single 0.65 m exclusion in
`landmark-tree-clear.json` at game coordinates (7301.33, 6476.95) lets the
tree placer use its alternative on the opposite kerb of the median. The
54 m test area keeps the same tree count in both chunk arrival orders.

## 검사 / Checks

`node tests/station-guide-sign.mjs`

기존 배치 파일 `bake_7_6`의 한 행만 바뀐 형태로 표시한다. 원래 좌표로
행선지를 고르고 새 좌표로 가시 거리와 충돌을 계산한다. 도로와 차량 경로는
바꾸지 않는다. 두 청크의 도로 위 321곳에서 판 아래까지 최소 6.08 m를 확인했다.

The single matching row in `bake_7_6` keeps its original lookup coordinates.
Visibility and collision follow the new position. The test loads the road meshes
from `c_14_12` and `c_14_13`, checks 321 samples under the cabinet, and finds
6.08 m minimum clearance. It projects each label from both carriageways at
eye level and with the standard 65 degree chase camera, checks delayed labels,
adjacent portals and low quality mode, then verifies disposal. The frame,
foliage and legends share the existing glyph draw. Road and traffic data stay
unchanged.
