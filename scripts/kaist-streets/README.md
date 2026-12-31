# 카이스트 대전 본원 주변 / Around the KAIST main campus

대전 본원과 인접한 네 구역을 게임 좌표 x 33120~35200, z 131500~133800에서 조사했다. 서쪽은 궁동 로데오거리 동쪽 경계, 동쪽은 갑천 건너 만년동 상가까지다. 건물은 외곽선 꼭짓점의 평균, 점포는 외벽 중점, 도로 선분은 양 끝점의 중점으로 구역을 나눈다.

The four districts cover 2.08 by 2.30 km between the east edge of the Gung-dong shopping area and the Mannyeon blocks across the Gapcheon. The inventory uses the mean of each footprint's vertices and the midpoints of shop walls and road segments.

| 구역 / District | 건물 / Buildings | 외벽 / Shop walls | 칸 / Bays | 기존 도로 선분 / Existing segments |
|---|---:|---:|---:|---:|
| [북측 연구단지와 과학로 / North](../../data/streets/kaistnorth) | 257 | 22 | 110 | 270 |
| [정문과 서측 / Main and west approaches](../../data/streets/kaistmain) | 118 | 8 | 61 | 103 |
| [어은동 / Eoeun](../../data/streets/eoeun) | 296 | 308 | 745 | 202 |
| [만년동 / Mannyeon](../../data/streets/mannyeon) | 363 | 404 | 1169 | 125 |
| 합계 / Total | 1034 | 742 | 2085 | 700 |

## 근거와 한계 / Evidence and limits

카카오맵 2026년 9월 로드뷰를 2026년 12월 31일에 대조했다. 점포 외벽 24면에는 가까운 파노라마의 색, 재료, 차양이나 창 배치를 참고했다. 각 구역 fronts.json에서 사진을 참고한 범위와 추정을 구분한다. 가게별 영업 상태와 간판은 게임 자료를 따른다. 나머지 718면은 건물 용도와 상호 후보, 외곽선에 따라 추정했다. 건물 외장은 아파트 발코니, 연구소의 띠창과 기둥, 주택가의 벽돌과 밝은 석재 등으로 구분했다. 작은 구조물 등 44동과 중심이 겹쳐 구분하기 어려운 2동의 기본 외장은 유지했다. 지형, 지붕 높이, 출입구, 도로망과 별도 캠퍼스 모델은 그대로 둔다.

September 2026 Kakao Map views checked on 2026-12-31 inform 24 shop walls, sometimes from an adjacent view. The reference and the visible details are in each district's fronts.json. The other 718 are estimates from footprints, building use and likely trades. Exact colours, storeys, sign positions and tenant matches are estimates throughout. The game retains its own names, opening hours and doors. Forty-four small or special structures and two ambiguous centres retain their base walls. Terrain, heights, road topology and separate campus models remain in place.

| 지점 / View | 관찰 / Observation |
|---|---|
| [정문 / Main gate](https://map.kakao.com/?panoid=1215218582&pan=325&tilt=10&map_attribute=ROADVIEW) | 조경 띠와 꽃, 가로수 / Flowers and tree rows around the approach |
| [서측 / West](https://map.kakao.com/?panoid=1215209098&pan=270&tilt=10&map_attribute=ROADVIEW) | 전정한 둥근 관목 / Clipped round shrubs |
| [북측 / North](https://map.kakao.com/?panoid=1215278052&pan=140&tilt=10&map_attribute=ROADVIEW) | 가로수 사이로 끊어진 낮은 생울타리 / Low hedges broken by deciduous trees |
| [동측 / East](https://map.kakao.com/?panoid=1215224456&pan=55&tilt=10&map_attribute=ROADVIEW) | 도로변 나무와 낮은 관목 / Mixed trees and low shrubs |
| [어은동 / Eoeun](https://map.kakao.com/?panoid=1215211314&pan=54&tilt=10&map_attribute=ROADVIEW) | 양쪽 차양과 상가 사이 통로 / Awnings and side passage |
| [만년동 / Mannyeon](https://map.kakao.com/?panoid=1215467019&pan=4&tilt=10&map_attribute=ROADVIEW) | 옅은 석재와 셔터, 마주 보는 어두운 벽 / Stone and shutter opposite dark cladding |

가로수와 관목은 도로 폭과 녹지에 맞춰 배치했다. 위치와 수종은 추정이다. 보행로, 건물, 물가, 교차로와 좁은 골목은 피해 간다. 700개 선분은 기존 오프라인 도로망 기준이며 3개 이상의 선분이 좌표를 공유하는 지점은 67곳이다. 온라인에서 보충되는 소로와 교내 보행로는 이 통계에서 제외했다.

Tree positions and species are estimates. Planting follows eligible green verges along the loaded roads, leaving gaps for pavement, intersections, water and buildings. Narrow shopping lanes have shop details instead. The 700 segments are existing offline roads with 67 shared vertices of degree three or more. This count excludes optional online minor ways and campus paths.

## 확인 / Verification

```sh
node scripts/gen-worker-tables.mjs --check
node scripts/kaist-streets/check.mjs
node scripts/streets/build.mjs --check
node tests/streets.mjs
node tests/storefronts.mjs
node tests/park-planting.mjs
node tests/regional-park-visit.mjs
# With Vite running on port 5199, start a separate visit for distant views.
VIEWS=scripts/kaist-streets/views.json node scripts/snu-station/look.mjs /tmp/eoeun west east alley taco
VIEWS=scripts/kaist-streets/views.json node scripts/snu-station/look.mjs /tmp/kaist gate
```
