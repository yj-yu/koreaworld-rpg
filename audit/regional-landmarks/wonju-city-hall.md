# 원주시청 / Wonju City Hall

![같은 자리에서 본 교체 전과 후 / Same view before and after](wonju-city-hall-review.jpg)

왼쪽은 교체 전 지도(`b9fdcc333`), 오른쪽은 교체 후 모형(`421c12284`)을 게임에서 본 모습이다. 각 행은 카메라 위치와 방향, 시야각을 맞췄다.

Each row uses one camera position, direction and field of view. The left column shows site data from `b9fdcc333`. The right column shows the new model from `421c12284`.

위에서부터 본관 진입로와 차양, 백운아트홀 출입문, 청사 전경 순이다.

From top to bottom, the rows show the canopy over the main approach, the entrance to Baekun Art Hall and the whole site.

맨 아래 줄은 맑은 날 게임 시각 13시에 촬영했다. 입력한 위도와 경도는 37.3418883, 127.9216138, 방향은 -88.80°, 높이는 65.41m, 상하 각도는 -13.57°, 시야각은 57°다. 도로 맞춤은 껐다.

The bottom row shows the site at 13:00 in clear weather. Camera inputs were latitude 37.3418883, longitude 127.9216138, heading -88.80°, height 65.41 m, pitch -13.57° and field of view 57°, with road snapping off.

## 위치와 자료 / Site and references

원주시청과 백운아트홀은 경사면의 같은 단에 있다. 차가 다니는 회차로에서 유리 차양이 시청 현관으로 이어지고, 반대쪽에는 둥근 공연장 로비가 보인다.

Wonju City Hall and Baekun Art Hall share a hillside terrace. A glass canopy runs from the turning loop to City Hall. The round theatre lobby stands across the forecourt.

- [원주시청사 건축 개요 / Wonju City Hall project description](https://www.kolonglobal.com/sub/construction_view.php?gc_ix=150)
- [한국관광공사, 원주 백운아트홀 / Korea Tourism Organization, Wonju Baekun Art Hall](https://english.visitkorea.or.kr/svc/whereToGo/locIntrdn/rgnContentsView.do?vcontsId=1646507)
- [원주시의회 청사안내도 / Wonju City Council building guide](https://council.wonju.go.kr/content/council/buildingGuide.html)
- OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). [Way 581720573](https://www.openstreetmap.org/way/581720573), [Way 668656922](https://www.openstreetmap.org/way/668656922), [Way 581720628](https://www.openstreetmap.org/way/581720628), [Way 581720645](https://www.openstreetmap.org/way/581720645).

모형의 최고점은 기준점 위 55.875m로 잡았다. 층별 높이와 지붕 단면, 창호, 마감, 조명, 조경과 보행로 경사는 외관 자료와 게임 지형을 바탕으로 추정했다.

The high point of the model sits 55.875 m above its local origin. Storey heights, roof profiles, windows, finishes, lighting, planting and path gradients are estimates based on exterior views and the terrain in the game.

## 외관과 진입로 / Exterior and approach

사무동 끝에는 세로로 긴 계단실 창을 넣고 위로 돌출된 유리면은 끝에서 한 칸 앞에 멈췄다. 공연장 로비에는 얇은 원형 지붕을 씌워 뒤편의 높은 무대동과 구분했다.

Vertical stair windows frame the office tower. The taller projecting glass panel stops short of the end bay. A thin circular roof distinguishes the theatre lobby from the taller stage house behind it.

차량 통로와 보행로를 같은 색으로 비추면 경계가 흐려졌다. 차양 아래의 푸른빛은 중앙에 두고 가장자리에 따뜻한 빛을 비췄다. 공연장 문 앞에서는 발판, 금속 살, 점자블록의 높이를 따로 유지해 빛이 바닥을 덮지 않도록 했다.

Lighting the drive and walk in the same colour obscured their boundary. The cool light now stays in the centre, with warmer light along the edges. At the theatre doors the mat, metal slats and tactile paving keep their separate heights under the reflected light.

![낮과 밤의 같은 장소 / The same views by day and at night](wonju-city-hall.jpg)

위에서부터 본관 정면, 차양 밑면, 백운아트홀 곡면 입구 순이다. 왼쪽은 낮, 오른쪽은 밤이다.

From top to bottom, the rows show the main facade, the underside of the canopy and the curved entrance of Baekun Art Hall. The left column shows daylight and the right column shows night.

## 보행과 시야 / Walking and camera clearance

정밀 지형, 빠른 로딩용 지형, 오프라인 지형에서 각각 123개 경로를 왕복했다. 이동 중 발이 지면에 닿는지 총 529,788번 확인했고 공중에 뜬 경우는 없었다. 연속한 두 지점 사이에 높이가 20cm 이상 변한 곳은 없었다.

We walked 123 paths in both directions on the detailed, fast and offline terrain. The character stayed grounded across all 529,788 movement samples. No two consecutive samples differed in height by 20 cm or more.

출입구 주변에서 시점 146개를 검사했다. 카메라와 시선 방향의 첫 표면 사이에 최소 0.180m의 여유가 있었다.

Across 146 camera probes at the entrances, the camera stopped at least 0.180 m short of the first surface along its path.

## 재생성 / Reproduction

GLB 1,310,552 bytes, 19,953 triangles, 2 draws.

```sh
node scripts/gen-wonju-city-hall.mjs
node tests/wonju-city-hall.mjs
node tests/museum-entrance-cameras.mjs
```
