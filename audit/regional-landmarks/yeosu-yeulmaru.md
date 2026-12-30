# 여수 예울마루 / Yeulmaru, Yeosu

![같은 자리에서 본 교체 전과 후 / Same view before and after](yeosu-yeulmaru-review.jpg)

왼쪽은 교체 전(`7096fe268`), 오른쪽은 교체 후(`2499b8070`) 게임 화면이다. 각 행은 카메라 위치와 방향, 시야각을 맞췄다.

Each row shows the game before (`7096fe268`, left) and after (`2499b8070`, right) from the same position, orientation and field of view.

아래 왼쪽은 기존 건물의 외벽이다. 같은 지점에서 교체 후에는 계단 양쪽의 공연장 입구가 보인다.

The old facade fills the lower left frame. From that same spot, the two entrances now come into view on either side of the stairs.

## 위치와 자료 / Site and references

망마공원 언덕을 따라 두 공연장 사이로 긴 계단이 올라간다. 분수 앞에서 위쪽 로비까지 모형의 높이 차는 29.44m다. 지붕은 가운데 유리골과 양쪽의 계단식 잔디밭으로 나뉜다.

A long stair climbs between the two performance halls in Mangma Park. In the model the upper lobby stands 29.44 m above the fountain. The roof is a glazed valley between terraced lawns.

- [운영 재단의 시설 소개 / Foundation overview](https://www.gscaltex.com/kr/Sustainability/Socialcontribution/GSCfoundationYeulmaru)
- [개관 10주년 자료 / Ten years of the venue](https://gscaltexmediahub.com/esg/yeulmaru_10years/)
- OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). [187778995](https://www.openstreetmap.org/way/187778995), [1351490137](https://www.openstreetmap.org/way/1351490137).

모형 기준점에서 가장 높은 부분까지 40.15m로 잡았다. 이 높이와 각 층의 치수, 마감재, 조명 및 포장 경사는 추정값이다.

The model rises 40.15 m above its local datum. The height, floor dimensions, finishes, lights and paving grades are estimates.

## 외관과 길 / Exterior and approach

지붕을 한 장으로 덮으면 위쪽에서 계단과 두 공연장의 경계가 사라졌다. 유리 지붕을 지지하는 긴 보와 가로대를 따로 만들고, 유리 한 칸마다 가장자리를 비워 둔 점무늬를 넣었다. 아래쪽 두 출입구와 위쪽 로비는 각각 다른 깊이로 물렸다.

One continuous roof obscured the division between the stair and the two halls when viewed from uphill. Long beams and crossbars now support individual panes with dotted centres and clear edges. The lower entrances and upper lobby sit in separate recesses.

상세 지형은 계단을 덮고, 간략 지형에서는 반대로 경사면이 낮아졌다. 계단과 언덕 위 출구 주변의 높이만 두 군데에서 조정했다. 지도상의 분수가 게임의 차도와 겹쳐 도로를 그대로 두고 분수 노즐 두 줄을 길가의 짧은 광장에 모았다. 나무를 비우는 범위는 지붕과 계단 폭을 따라 나눴다.

The detailed terrain cut into the steps, while the coarser terrain dropped below them. Two local terrain adjustments follow the stair and upper exit. The mapped fountain overlaps the game road. The road stays in place and two rows of flush nozzles fit on the short apron above the verge. Separate tree clearings follow the roof and stair instead of the whole hillside.

![낮과 밤의 같은 장소 / The same views by day and at night](yeosu-yeulmaru.jpg)

왼쪽은 낮, 오른쪽은 밤이다. 두 화면 모두 교체 후 건물이다.

The left column shows the new building by day. The right column shows it at night.

## 보행과 시야 / Walking and sight lines

기존 일반 건물 1동을 교체했다. 상세, 빠른 로딩, 오프라인 지형에서 게임의 보행 코드를 사용해 23개 경로를 왕복했다. 총 174,984스텝에서 발이 뜨거나 진행선에서 2mm 넘게 벗어난 경우는 없었다. 도로 경계에서 올라가는 한 걸음은 지형별로 최대 22.61~23.63cm다. 예전 일반 건물에 가로막힌 23개 경로에서 같은 좌표의 도로와 지면 높이를 따로 비교했다. 단차는 0.1mm 이내로 같았다.

The site replaces 1 generic building. The game’s walking code followed 23 paths in both directions on detailed, fast and offline terrain. Across 174,984 steps the walker stayed grounded and within 2 mm of each line. Maximum upward steps at the road edge range from 22.61 to 23.63 cm across the terrain modes. A previous generic building blocked 23 routes there. Comparing road and terrain heights at the same coordinates gives the same step to within 0.1 mm.

출입구에서 카메라와 실제 모형 표면의 거리를 34회 검사했다. 막힌 방향에서 가장 가까운 간격은 약 17.4cm였다. 지형 높이를 바꾼 뒤에도 검사했다.

The camera checks compare the boom with the model triangles, including a repeat after changing ground height. The smallest gap on the 34 obstructed views was about 17.4 cm.

## 재생성 / Reproduction

GLB 1,192,988 bytes, 15,424 triangles, 2 draws.

```sh
node scripts/gen-yeosu-yeulmaru.mjs
node tests/yeosu-yeulmaru.mjs
node tests/museum-entrance-cameras.mjs
```
