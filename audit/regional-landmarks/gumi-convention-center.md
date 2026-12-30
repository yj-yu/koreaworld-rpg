# 구미코 / GumiCo

![교체 전과 교체 후 / Before and after replacement](gumi-convention-center-review.jpg)

각 행은 같은 위치와 방향, 화각에서 촬영한 게임 화면이다. 왼쪽은 교체 전 지도(`6d7f1aaac`), 오른쪽은 새 모형(`b184b164e`)이다. 위에서부터 주차장에서 본 정면, 남쪽 광장, 서쪽 옥외계단 자리, 위에서 본 전시동과 회의동이다.

Each row uses the same camera position, direction and field of view. The left column shows the original map (`6d7f1aaac`), the right the new model (`b184b164e`). From the top, the rows show the facade from the car park, the south square, the site of the west stair and an aerial view of the exhibition and meeting halls.

맨 아래 줄은 게임 시각 13시, 맑은 날에 촬영했다. 카메라 입력값은 위도 36.1403806, 경도 128.4433741, 방향 -38.73°, 지면 위 98.37m, 상하각 -26.24°, 화각 49.00°다.

The last row was taken in clear weather at 13:00 in the game. Camera inputs were latitude 36.1403806, longitude 128.4433741, heading -38.73°, height 98.37 m above ground, pitch -26.24° and field of view 49.00°.

비교할 때 양쪽 모두 지형 로딩 거리를 850m로 설정해 주변 타일 6개를 불러왔다. 게임의 기본 설정은 그대로다.

For both captures the terrain range was 850 m to load all 6 surrounding tiles. The default game settings are unchanged.

## 위치와 자료 / Site and references

경북 구미시 산동읍의 구미코에는 높이가 다른 두 진입로가 있다. 남쪽 광장에서 들어서면 로비가 1층이다. 동쪽 주차장에서 접근하면 2층 전시장 옆 출입구와 같은 높이에 닿는다.

GumiCo in Sandong-eup, Gumi, has two approaches at different heights. The south square leads to the ground-floor lobby. The east car park meets the doors beside the exhibition hall one floor up.

구미코 안내에 따르면 전시장은 가로 80m, 세로 40m이고 천장 높이는 9m다. 이 비례로 뒤쪽 전시동을 잡고, 북쪽 벽 가운데에 화물 출입구를 뒀다. 앞쪽 회의동은 한 층씩 물러나 동쪽에 테라스를 남긴다.

GumiCo lists an 80 by 40 m exhibition space with a 9 m ceiling. This sets the proportions of the rear hall. A freight door sits halfway along its north wall. The meeting rooms step back from the east end, leaving space for a terrace.

- [구미코 전시장 안내 / GumiCo exhibition hall](https://gumico.com/infra-info/exhibition)
- [구미코 회의실 배치 / GumiCo meeting rooms](https://gumico.com/infra-info/meeting-room)
- [구미코 주차장 안내 / GumiCo parking guide](https://gumico.com/infra-info/parking)
- OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). [Way 605375156](https://www.openstreetmap.org/way/605375156).

모형 최고점은 기준점에서 25.391m로 잡았다. 지붕 높이와 외장, 조명, 진입로 경사는 추정했다. 건물 안은 개방하지 않는다.

The highest point sits 25.391 m above the model origin. Roof heights, finishes, lighting and approach grades are estimates. The interior is closed.

## 외관과 조명 / Exterior and lighting

![정오 이후와 밤의 같은 장소 / Matching afternoon and night views](gumi-convention-center.jpg)

왼쪽은 게임 시각 13시, 오른쪽은 21시다. 위에서부터 광장 쪽 전시장 입구, 아래에서 올려다본 동쪽 계단, 위에서 내려다본 계단참, 동쪽 주차장의 충전기다.

The left column shows 13:00 in the game and the right column shows 21:00. From the top, the rows show the entrance facing the square, the east stair from below, the landing from above and a charger in the east car park.

은색 외벽을 길게 잇는 띠창 사이로 승강기 유리탑을 돌출시켰다. 광장 양쪽에서 봐도 탑의 옆면이 보인다. 밤에는 승강기, 로비와 회의실의 불 켜진 칸이 한 줄로 반복되지 않도록 층마다 위치를 달리했다.

The glass lift projects through the bands of silver cladding far enough to show its sides from both ends of the square. At night, the bright panes shift between the lift, the lobby and the meeting rooms to break up vertical repetition.

광장에는 두 곳의 출입문으로 가는 길을 비워 두고 길 가장자리에 짧은 깃발을 세웠다. 양쪽 옥외계단은 각각 44단이며 중간참이 세 곳이다. 상부 출입구 앞 바닥에는 조명이 비치고 동쪽에는 충전기 두 대와 케이블이 보인다.

Short flags flank the paths to the two banks of doors. Each exterior stair has 44 steps and three intermediate landings. Pools of light mark the paving by the upper entrances. Two chargers with charging cables stand on the east side.

첫 야간 화면에서 계단 아래 양쪽 등은 잘 보이지만, 위쪽으로 갈수록 디딤판과 중간참의 경계가 어둠에 묻힌다.

In the first night view, the two lamps at the foot of the stair stand out. Higher up, the treads blend into the landings.

두 계단의 앞면에 작은 등 48개를 나누어 넣었다. 중간참 여섯 곳에는 길게 빛이 닿도록 해 계단이 잠시 평평해지는 위치를 아래에서도 알아볼 수 있다.

The two flights now have 48 small riser lights between them. Wider pools of light pick out all six landings so walkers can locate the level sections from below.

## 보행과 시야 / Walking and camera clearance

정밀 지형, 빠른 로딩용 지형, 오프라인 지형에서 각각 405개 경로를 왕복했다. 이동 중 총 1,852,140회 검사한 결과 발이 지면에서 떨어진 적은 없었다. 경로에서 20cm 이상 높이가 바뀐 129번은 정밀 지형의 기존 도로 경계와 일치했다.

We walked 405 routes in both directions on the detailed, fast and offline terrain. The character stayed grounded across all 1,852,140 movement samples. On the detailed terrain, all 129 height changes of 20 cm or more matched existing road edges in the original scene.

위 수치는 경로를 따로 실행한 결과다. 실제 게임에서 617,380개 보행 지점을 다시 확인했을 때 높이가 한 번에 20cm 이상 바뀐 경우는 129번이었다. 모두 교체 전부터 있던 도로 경계에서 같은 높이 차가 났다.

Those counts come from isolated route tests. We replayed 617,380 movement samples in the running game. All 129 height changes of 20 cm or more matched the original road edges at the same positions.

출입구 주변 시점 187개를 검사했다. 시선 방향으로 카메라에서 첫 표면까지의 최소 거리는 약 0.149m였다.

Across 187 camera probes at the entrances, the smallest gap from the camera to the first surface in view was about 0.149 m.

## 재생성 / Reproduction

GLB 1,294,268 bytes, 18,640 triangles, 2 draws.

```sh
node scripts/gen-gumi-convention-center.mjs
node tests/gumi-convention-center.mjs
node tests/museum-entrance-cameras.mjs
```
