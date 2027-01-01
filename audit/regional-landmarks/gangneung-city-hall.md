# 강릉시청 / Gangneung City Hall

![같은 자리에서 본 교체 전과 후 / Same view before and after](gangneung-city-hall-review.jpg)

왼쪽은 교체 전 지도(`b9fdcc333`), 오른쪽은 교체 후 모형(`421c12284`)을 게임에서 본 모습이다. 각 행은 카메라 위치와 방향, 시야각을 맞췄다.

Each row uses one camera position, direction and field of view. The left column shows site data from `b9fdcc333`. The right column shows the new model from `421c12284`.

위에서부터 본관 정면, 유리 외벽과 환기창, 청사 전경 순이다.

From top to bottom, the rows show the front of the main block, the curved glazing and its vents, and the whole site.

맨 아래 줄은 맑은 날 게임 시각 13시에 촬영했다. 입력한 위도와 경도는 37.7514683, 128.8769318, 방향은 -59.63°, 높이는 155.09m, 상하 각도는 -50.74°, 시야각은 65°다. 도로 맞춤은 껐다.

The bottom row shows the site at 13:00 in clear weather. Camera inputs were latitude 37.7514683, longitude 128.8769318, heading -59.63°, height 155.09 m, pitch -50.74° and field of view 65°, with road snapping off.

## 위치와 자료 / Site and references

강릉시청은 경사면을 따라 낮은 건물이 이어지고 그 뒤로 사무동이 솟는다. 진입로의 삼각형 녹지를 돌아가면 현관이 나온다.

The low wings of Gangneung City Hall follow the hillside below an office tower. The approach curves past a triangular planting bed to the entrance.

- [강릉시청 경관조명 점등식 / Lighting at Gangneung City Hall, Enews Today](https://www.enewstoday.co.kr/news/articleView.html?idxno=2507889)
- OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). [Way 356865465](https://www.openstreetmap.org/way/356865465).

모형의 최고점은 기준점 위 77.468m로 잡았다. 층별 높이와 지붕 단면, 창호, 마감, 조명, 조경과 보행로 경사는 외관 자료와 게임 지형을 바탕으로 추정했다.

The high point of the model sits 77.468 m above its local origin. Storey heights, roof profiles, windows, finishes, lighting, planting and path gradients are estimates based on exterior views and the terrain in the game.

## 외관과 진입로 / Exterior and approach

푸른 띠창의 곡면을 따라 작은 환기창을 내고 꼭대기는 기둥과 가로대 사이로 하늘이 보이도록 열었다. 북쪽에서는 현관 뒤에 숨은 둥근 지붕이 드러난다.

Small vents project from the curved bands of blue glass. The sky shows between posts and crossbars at the top. From the north, a barrel roof comes into view behind the lobby.

현관 표지가 문 중심에서 비껴나 석재 기둥에 가려졌다. 문 위로 옮겨 양쪽 기둥 사이에 맞추고, 정면과 옆 출입구의 조명이 보행로에 닿게 했다. 문턱과 차도의 높이 차가 큰 곳은 완만하게 연결했다.

The sign sat off the door axis and a stone fin obscured it. It now sits over the doors between the two inner fins. The lights under both canopies reach the walking surface. Graded paving connects the thresholds to the drive.

첫째 줄 왼쪽은 언덕이 건물 앞을 가린 모습이다. 오른쪽에서는 진입 광장과 낮은 동의 지붕선이 이어지는 곳을 볼 수 있다. 경사면 아래 차도에서는 지금도 본관 꼭대기가 먼저 보이고, 언덕을 오르면 입구가 드러난다.

The hill hides most of the old facade in the top left view. The right side shows the plaza in front of the low wings. From the road below, the tower still comes into view first. The entrance appears as the road climbs.

![낮과 밤의 같은 장소 / The same views by day and at night](gangneung-city-hall.jpg)

위에서부터 차양 아래 보행로, 본관 유리문, 옥상 구조물 순이다. 왼쪽은 낮, 오른쪽은 밤이다.

From top to bottom, the rows show the walk below the canopy, the glass doors and the open frame on the roof. The left column shows daylight and the right column shows night.

## 보행과 시야 / Walking and camera clearance

정밀 지형, 빠른 로딩용 지형, 오프라인 지형에서 각각 209개 경로를 왕복했다. 이동 중 발이 지면에 닿는지 총 791,664번 확인했고 공중에 뜬 경우는 없었다. 연속한 두 지점 사이에 높이가 20cm 이상 변한 곳은 없었다.

We walked 209 paths in both directions on the detailed, fast and offline terrain. The character stayed grounded across all 791,664 movement samples. No two consecutive samples differed in height by 20 cm or more.

출입구 주변에서 시점 74개를 검사했다. 카메라와 시선 방향의 첫 표면 사이에 최소 0.180m의 여유가 있었다.

Across 74 camera probes at the entrances, the camera stopped at least 0.180 m short of the first surface along its path.

## 재생성 / Reproduction

GLB 970,356 bytes, 19,393 triangles, 2 draws.

```sh
node scripts/gen-gangneung-city-hall.mjs
node tests/gangneung-city-hall.mjs
node tests/museum-entrance-cameras.mjs
```
