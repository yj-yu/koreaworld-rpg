# 당진시청 / Dangjin City Hall

![같은 자리에서 본 교체 전과 후 / Same view before and after](dangjin-city-hall-review.jpg)

왼쪽은 교체 전 지도(`b9fdcc333`), 오른쪽은 교체 후 모형(`421c12284`)을 게임에서 본 모습이다. 각 행은 카메라 위치와 방향, 시야각을 맞췄다.

Each row uses one camera position, direction and field of view. The left column shows site data from `b9fdcc333`. The right column shows the new model from `421c12284`.

위에서부터 본관 앞 광장, 의회동, 청사 전경 순이다.

From top to bottom, the rows show the main approach, the council wing and the whole site.

맨 아래 줄은 맑은 날 게임 시각 13시에 촬영했다. 입력한 위도와 경도는 36.8890734, 126.6477032, 방향은 -64.17°, 높이는 40.91m, 상하 각도는 -10.97°, 시야각은 54°다. 도로 맞춤은 껐다.

The bottom row shows the site at 13:00 in clear weather. Camera inputs were latitude 36.8890734, longitude 126.6477032, heading -64.17°, height 40.91 m, pitch -10.97° and field of view 54°, with road snapping off.

## 위치와 자료 / Site and references

당진시청은 동쪽 광장에서 유리 사무동과 시의회가 한눈에 들어온다. 본관 아래 통로를 지나 의회 쪽으로 돌아갈 수 있다.

The eastern square at Dangjin City Hall looks onto the glazed offices and the council wing. A passage beneath the offices leads around to the council entrance.

- [디지털당진문화대전, 당진시청 / Digital Dangjin Cultural Encyclopedia, City Hall](https://www.grandculture.net/dangjin/dir/GC06400671)
- [당진시청 전경 / View of Dangjin City Hall](https://dangjin.grandculture.net/dangjin/multimedia/GC064P01432)
- OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). [Way 1079657962](https://www.openstreetmap.org/way/1079657962).

모형의 최고점은 기준점 위 47.619m로 잡았다. 층별 높이와 지붕 단면, 창호, 마감, 조명, 조경과 보행로 경사는 외관 자료와 게임 지형을 바탕으로 추정했다.

The high point of the model sits 47.619 m above its local origin. Storey heights, roof profiles, windows, finishes, lighting, planting and path gradients are estimates based on exterior views and the terrain in the game.

## 외관과 진입로 / Exterior and approach

사무동의 휘어진 유리면은 가운데 층에서 가장 넓다. 가로 차양을 유리 굴곡에 맞추고 모서리 밑으로 긴 기둥을 내렸다. 진입로를 따라 돌아선 의회동에는 낮은 타원형 지붕과 기울어진 태양광 패널을 얹었다.

The glass wall bows out around the middle floors. Horizontal shades follow each change in angle. Tall piers stand below the projecting corner. The council wing turns with the drive and has a low oval roof with two tilted banks of solar panels.

광장에서 보면 두 동의 출입구를 구별하기 어려웠다. 돌로 마감한 모서리에 청색 의회 글자를 세우고 본관과 의회 차양 아래의 조명이 각각 문 앞까지 닿게 했다. 통로가 굽은 곳의 조명 옆을 지나 의회동으로 드나들 수 있는지도 확인했다.

The two entrances were hard to tell apart from the square. Blue raised letters now identify the council on the stone return. Each canopy lights the paving up to its own doors. We walked both ways past the lamp on the bend and under the council chamber.

교체 전 사진의 둘째 줄은 울타리가 의회동 자리의 아래쪽을 가린다. 카메라는 그대로 두고 새 의회동의 현관과 세로 글자가 울타리 위로도 구분되는지 살폈다.

The fence obscures the lower part of the site in the middle row on the left. Keeping the camera there shows how the entrance and vertical lettering of the new council wing read above the fence.

![낮과 밤의 같은 장소 / The same views by day and at night](dangjin-city-hall.jpg)

위에서부터 차량 진입로, 본관 현관, 의회동 순이다. 왼쪽은 낮, 오른쪽은 밤이다.

From top to bottom, the rows show the drive, the main entrance and the council wing. The left column shows daylight and the right column shows night.

## 보행과 시야 / Walking and camera clearance

정밀 지형, 빠른 로딩용 지형, 오프라인 지형에서 각각 232개 경로를 왕복했다. 이동 중 발이 지면에 닿는지 총 952,182번 확인했고 공중에 뜬 경우는 없었다. 연속한 두 지점 사이에 높이가 20cm 이상 변한 곳은 없었다.

We walked 232 paths in both directions on the detailed, fast and offline terrain. The character stayed grounded across all 952,182 movement samples. No two consecutive samples differed in height by 20 cm or more.

출입구 주변에서 시점 91개를 검사했다. 카메라와 시선 방향의 첫 표면 사이에 최소 0.180m의 여유가 있었다.

Across 91 camera probes at the entrances, the camera stopped at least 0.180 m short of the first surface along its path.

## 재생성 / Reproduction

GLB 1,220,900 bytes, 19,781 triangles, 2 draws.

```sh
node scripts/gen-dangjin-city-hall.mjs
node tests/dangjin-city-hall.mjs
node tests/museum-entrance-cameras.mjs
```
