# 군산시청 / Gunsan City Hall

![같은 자리에서 본 교체 전과 후 / Same view before and after](gunsan-city-hall-review.jpg)

왼쪽은 교체 전 지도(`b9fdcc333`), 오른쪽은 교체 후 모형(`421c12284`)을 게임에서 본 모습이다. 각 행은 카메라 위치와 방향, 시야각을 맞췄다.

Each row uses one camera position, direction and field of view. The left column shows site data from `b9fdcc333`. The right column shows the new model from `421c12284`.

위에서부터 본관 정면, 주 출입구 계단, 청사 전경 순이다.

From top to bottom, the rows show the front of the main block, the entrance steps and the whole site.

맨 아래 줄은 맑은 날 게임 시각 13시에 촬영했다. 입력한 위도와 경도는 35.9666188, 126.7359407, 방향은 35.55°, 높이는 89.45m, 상하 각도는 -28.16°, 시야각은 55°다. 도로 맞춤은 껐다.

The bottom row shows the site at 13:00 in clear weather. Camera inputs were latitude 35.9666188, longitude 126.7359407, heading 35.55°, height 89.45 m, pitch -28.16° and field of view 55°, with road snapping off.

## 위치와 자료 / Site and references

군산시청 남쪽 진입로는 타원형 화단을 두 갈래로 돈다. 가운데 계단과 양옆 경사로를 지나 같은 현관에 닿는다.

On the south side of Gunsan City Hall the drive splits around an oval garden. Central steps and side ramps lead to the same entrance.

- [군산시 온라인홍보포털, 시청사 전경 / Gunsan municipal archive, overview](https://uprbank.gunsan.go.kr/main/m28/view.do?cntsId=190)
- [군산시 온라인홍보포털, 시 청사 / Gunsan municipal archive, City Hall](https://uprbank.gunsan.go.kr/main/m30/view.do?cntsId=2289)
- OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). [Way 94665856](https://www.openstreetmap.org/way/94665856), [Way 1071041830](https://www.openstreetmap.org/way/1071041830), [Way 1071041831](https://www.openstreetmap.org/way/1071041831), [Way 1071041846](https://www.openstreetmap.org/way/1071041846).

모형의 최고점은 기준점 위 49.616m로 잡았다. 층별 높이와 지붕 단면, 창호, 마감, 조명, 조경과 보행로 경사는 외관 자료와 게임 지형을 바탕으로 추정했다.

The high point of the model sits 49.616 m above its local origin. Storey heights, roof profiles, windows, finishes, lighting, planting and path gradients are estimates based on exterior views and the terrain in the game.

## 외관과 진입로 / Exterior and approach

창 여덟 줄을 돌출부 모서리에서 꺾어 옆면으로 이었다. 옥상에는 승강기 기계실과 환기 루버를 구분했다. 광장에서는 초록색 지붕보다 차양 밑 짙은 테두리와 두 줄로 놓인 등이 먼저 보인다.

Eight rows of glazing turn the corners of a shallow projection. Two banks of louvres stand behind the lift housing. From the forecourt the dark edge and twin rows of lights under the canopy come into view before its green roof.

밤에 계단 끝선이 평평한 바닥과 섞여 보였다. 높이 16.5cm인 디딤판 네 장에 각각 빛이 이어지도록 하고, 보행면이 마지막 단에서 현관까지 끊기지 않는지 확인했다.

The stair edges were hard to distinguish from the flat paving at night. Light now reaches each of the four treads, which rise by 16.5 cm apiece. We checked the walking surface from the bottom step through to the doors.

![낮과 밤의 같은 장소 / The same views by day and at night](gunsan-city-hall.jpg)

위에서부터 본관 정면, 층별 창호, 유리 현관 순이다. 왼쪽은 낮, 오른쪽은 밤이다.

From top to bottom, the rows show the front of the main block, the window bays and the glazed entrance. The left column shows daylight and the right column shows night.

## 보행과 시야 / Walking and camera clearance

정밀 지형, 빠른 로딩용 지형, 오프라인 지형에서 각각 183개 경로를 왕복했다. 이동 중 발이 지면에 닿는지 총 462,540번 확인했고 공중에 뜬 경우는 없었다. 연속한 두 지점 사이에 높이가 20cm 이상 변한 곳은 없었다.

We walked 183 paths in both directions on the detailed, fast and offline terrain. The character stayed grounded across all 462,540 movement samples. No two consecutive samples differed in height by 20 cm or more.

출입구 주변에서 시점 107개를 검사했다. 카메라와 시선 방향의 첫 표면 사이에 최소 0.180m의 여유가 있었다.

Across 107 camera probes at the entrances, the camera stopped at least 0.180 m short of the first surface along its path.

## 재생성 / Reproduction

GLB 969,340 bytes, 18,848 triangles, 2 draws.

```sh
node scripts/gen-gunsan-city-hall.mjs
node tests/gunsan-city-hall.mjs
node tests/museum-entrance-cameras.mjs
```
