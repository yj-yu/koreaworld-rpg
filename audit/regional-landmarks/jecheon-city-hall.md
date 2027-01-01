# 제천시청 / Jecheon City Hall

![같은 자리에서 본 교체 전과 후 / Same view before and after](jecheon-city-hall-review.jpg)

왼쪽은 교체 전 지도(`b9fdcc333`), 오른쪽은 교체 후 모형(`316360253`)을 게임에서 본 모습이다. 각 행은 카메라 위치와 방향, 시야각을 맞췄다.

Each row uses one camera position, direction and field of view. The left column shows site data from `b9fdcc333`. The right column shows the new model from `316360253`.

위에서부터 본관 정면, 옥상정원, 주차장을 포함한 전경 순이다.

From top to bottom, the rows show the main facade, the roof garden and the site with its car park.

맨 아래 줄은 맑은 날 게임 시각 13시에 촬영했다. 입력한 위도와 경도는 37.1316661, 128.1905039, 방향은 23.27°, 높이는 54.34m, 상하 각도는 -16.91°, 시야각은 51°다. 도로 맞춤은 껐다.

The bottom row shows the site at 13:00 in clear weather. Camera inputs were latitude 37.1316661, longitude 128.1905039, heading 23.27°, height 54.34 m, pitch -16.91° and field of view 51°, with road snapping off.

## 위치와 자료 / Site and references

제천시청 앞 주차장에서 올려다보면 본관 중앙의 넓은 차양과 서쪽 민원실의 둥근 차양이 보인다. 두 입구 사이에는 평탄한 길이 있다.

The broad main canopy and the vaulted entrance to the public service desk at Jecheon City Hall overlook a lower car park. A level walk connects the two thresholds.

- [디지털제천문화대전, 제천시청 전경 / Digital Jecheon Cultural Encyclopedia, City Hall](https://jecheon.grandculture.net/jecheon/multimedia/GC033P02128)
- [중도일보, 청사 앞 주차장과 진입로 / Joongdo Ilbo, car park and entrance drives](https://www.joongdo.co.kr/web/view.php?key=20261229010009638)
- [제천시청 옥상녹화 / Jecheon City Hall roof garden project](https://www.biotope.co.kr/blog/jecheon-cityhall-green-roof)
- OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). [Way 469363125](https://www.openstreetmap.org/way/469363125).

모형의 최고점은 기준점 위 30.87m로 잡았다. 층별 높이와 지붕 단면, 창호, 마감, 조명, 조경과 보행로 경사는 외관 자료와 게임 지형을 바탕으로 추정했다.

The high point of the model sits 30.87 m above its local origin. Storey heights, roof profiles, windows, finishes, lighting, planting and path gradients are estimates based on exterior views and the terrain in the game.

## 외관과 진입로 / Exterior and approach

외벽 타일 사이로 적갈색 창틀을 끼우고 층마다 블라인드 높이를 달리했다. 본관 6층 위 옥상정원에는 굽은 돌길이 두 식물 벽 사이를 지나 원형 화단을 돌아간다.

Reddish frames interrupt the tiled walls, with blinds at different heights on each floor. On the roof above the sixth floor, a curved stone path passes between two planted screens and around a circular bed.

높은 곳에서 보면 화단과 길의 모양이 비슷했다. 포장 돌의 크기를 달리하고 담장에는 잎이 무리 지어 자라게 했다. 차양 밑에서는 등기구 열두 개 중 여섯 개가 위를 향하고 있었다. 위치는 유지한 채 모두 아래를 향하게 고치고 금속 발판과 점자블록에 닿는 빛을 확인했다.

The beds and paths looked alike from above. Uneven paving stones and clusters of leaves on the screens now separate them. Six of the twelve lights under the entrance roofs faced upwards. All twelve now face down at their original positions. We checked the light on the metal grate and tactile paving.

처음에는 두 횡단보도 아래가 회색 바닥으로 이어져 주차장과 진입로를 구분하기 어려웠다. 양쪽에 녹지를 두고 가장자리를 돌아 내려오는 차로와 그 사이의 넓은 보행 공간을 구분했다. 횡단보도 옆에는 파란 주차면과 빗금 친 승하차 공간을 그렸다. 차선과 구획의 폭은 게임 속 경사에 맞춰 조정했다. 경사 아래에서는 잔디가 길을 가로지르지 않게 두 차로를 이었다. 연석과 차선의 꼭짓점은 기존 보행면의 높이에 맞췄다.

The two crossings once ended on an uninterrupted grey slope. Curving lanes now run around grass verges on either side of a broad paved approach. A blue parking bay and a striped transfer aisle sit beside each crossing. Lane and bay widths are estimates fitted to the slope in the game. The two lanes join at the foot of the slope, where grass once cut across the drive. The kerbs and lane markings follow the original walking surface.

![낮과 밤의 같은 장소 / The same views by day and at night](jecheon-city-hall.jpg)

위에서부터 본관 정면, 중앙 현관, 민원실 순이다. 왼쪽은 낮, 오른쪽은 밤이다.

From top to bottom, the rows show the main facade, the main entrance and the entrance to the public service office. The left column shows daylight and the right column shows night.

## 보행과 시야 / Walking and camera clearance

정밀 지형, 빠른 로딩용 지형, 오프라인 지형에서 각각 103개 경로를 왕복했다. 이동 중 발이 지면에 닿는지 총 356,808번 확인했고 공중에 뜬 경우는 없었다. 연속한 두 지점 사이에 높이가 20cm 이상 변한 곳은 없었다.

We walked 103 paths in both directions on the detailed, fast and offline terrain. The character stayed grounded across all 356,808 movement samples. No two consecutive samples differed in height by 20 cm or more.

출입구 주변에서 시점 87개를 검사했다. 카메라와 시선 방향의 첫 표면 사이에 최소 0.145m의 여유가 있었다.

Across 87 camera probes at the entrances, the camera stopped at least 0.145 m short of the first surface along its path.

## 재생성 / Reproduction

GLB 1,197,260 bytes, 19,809 triangles, 2 draws.

```sh
node scripts/gen-jecheon-city-hall.mjs
node tests/jecheon-city-hall.mjs
node tests/museum-entrance-cameras.mjs
```
