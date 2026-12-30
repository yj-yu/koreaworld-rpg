# 진주시청 / Jinju City Hall

![같은 자리에서 본 교체 전과 후 / Same view before and after](jinju-city-hall-review.jpg)

왼쪽은 교체 전 지도(`41a1a3550`), 오른쪽은 교체 후 모형(`82b54dfa9`)을 게임에서 본 모습이다. 각 행은 카메라 위치와 방향, 시야각을 맞췄다.

Each row uses one camera position, direction and field of view. The left column shows site data from `41a1a3550`. The right column shows the new model from `82b54dfa9`.

위에서부터 맞은편 보도에서 본 청사, 서쪽 진입로, 본관과 의회동 사이의 연결통로, 청사 전경 순이다.

From top to bottom, the rows show the view from the opposite pavement, the west approach, the bridge to the council building and the whole site.

맨 아래 줄은 맑은 날 게임 시각 13시에 촬영했다. 입력한 위도와 경도는 35.1790985, 128.1066739, 방향은 41.86°, 높이는 50.08m, 상하 각도는 -10.49°, 시야각은 61°다. 도로 맞춤은 껐다.

The bottom row shows the site at 13:00 in clear weather. Camera inputs were latitude 35.1790985, longitude 128.1066739, heading 41.86°, height 50.08 m, pitch -10.49° and field of view 61°, with road snapping off.

두 장면 모두 주변 지도 아홉 구역을 불러오기 위해 촬영과 보행 검사 중에만 근거리 로딩 반경을 790m로 맞췄다. 게임의 기본 설정은 그대로다.

Both the old and new scenes used a 790 m near loading radius during capture and walking checks to load all nine surrounding map tiles. The game keeps its default setting.

## 위치와 자료 / Site and references

진주시청과 시의회는 보행로 위에 놓인 연결통로로 이어진다. 지상에서는 통로 밑을 지나 둥근 의회동 앞의 바닥분수까지 걸어갈 수 있다.

A covered link between Jinju City Hall and the council building crosses above a footpath. At ground level the path continues under the link to a dry fountain in front of the round council chamber.

- [진주시 제공 청사 전경, 국제뉴스 / Exterior view from Jinju City, Gukje News](https://www.gukjenews.com/news/articleView.html?idxno=3738903)
- [진주시의회 전경, 뉴시스 / Jinju City Council exterior, Newsis](https://www.newsis.com/view/NISX20261125_0003882685)
- OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). [Way 452718125](https://www.openstreetmap.org/way/452718125), [Way 1305668216](https://www.openstreetmap.org/way/1305668216).

모형의 최고점은 기준점 위 48.173m로 잡았다. 층별 높이와 지붕 단면, 창호, 마감, 조명, 조경과 보행로 경사는 외관 자료와 게임 지형을 바탕으로 추정했다.

The high point of the model sits 48.173 m above its local origin. Storey heights, roof profiles, windows, finishes, lighting, planting and path gradients are estimates based on exterior views and the terrain in the game.

## 외관과 진입로 / Exterior and approach

동진로 쪽으로 벌어지는 낮은 날개동 뒤에 높은 사무동 세 덩어리를 세웠다. 의회동 앞쪽에는 삼각 유리 지붕을 내밀고 가는 강철 보와 양쪽 기둥이 지붕을 받치게 했다.

Three taller office blocks rise behind the low wings that open towards Dongjin-ro. A projecting glass gable at the council entrance rests on slender steel beams and a pair of posts.

멀리서 보면 바닥분수와 화단이 단색 원반처럼 보였다. 분수에는 방사형 줄눈과 금속 테두리를, 화단에는 높이가 다른 노란 꽃을 더했다. 의회동 입구에서는 걷는 사람 위에 지붕이 남고 뒤따라오는 카메라가 유리 안으로 들어가지 않게 했다.

From a distance the fountain and flower beds looked like solid discs. The fountain now has radial joints and metal rings, while yellow flowers rise to different heights in the beds. The entrance stays open under the gable, with camera stops at the glass.

본관 쪽에서 보면 넓은 안뜰이 한 가지 색으로 보여 보행로를 찾기 어려웠다. 붉은 벽돌 사이에 밝은 돌을 두 줄로 둘러 연결통로 아래까지 길을 냈다. 동진로 쪽 잔디를 가로지르는 길은 본관과 의회동 현관에 맞췄다.

From the main wing the footpath disappeared into a plain court. Two pale stone borders now run between the brick courses and continue under the bridge. Paths across the grass on the Dongjin-ro side line up with the hall and council entrances.

서쪽 진입로는 경사가 바뀌는 곳에서 두 면으로 나눴다. 차선이 만나는 위치를 두 면에서 공유해 굽은 길에서도 흰 선이 이어진다. 연결통로 북쪽에서는 기존 보도와 만나는 지점을 지붕 밖으로 옮겨 통로 아래 석재가 지면에 가리지 않게 했다.

The west drive crosses a change of slope. The two surfaces share the ends of the white lines so the markings follow the bend. At the north end of the covered link the stone path now meets the existing pavement beyond the roof, keeping the stone visible beneath the bridge.

![낮과 밤의 같은 장소 / The same views by day and at night](jinju-city-hall.jpg)

위에서부터 중정에서 본 본관, 현관 유리문, 연결통로, 의회동 앞 바닥분수 순이다. 왼쪽은 낮, 오른쪽은 밤이다.

From top to bottom, the rows show the main building from the courtyard, the glass entrance doors, the covered link and the dry fountain in front of the council building. The left column shows daylight and the right column shows night.

## 보행과 시야 / Walking and camera clearance

정밀 지형, 빠른 로딩용 지형, 오프라인 지형에서 각각 150개 경로를 왕복했다. 이동 중 발이 지면에 닿는지 총 459,978번 확인했고 공중에 뜬 경우는 없었다. 주변 지형을 따로 불러서 걸었을 때 20cm 이상 단차는 지형별로 35건씩이었다. 게임에서 정밀 지형으로 같은 경로를 걸었을 때는 교체 전 63건에서 교체 후 32건으로 줄었다. 32건 모두 기존 도로 가장자리에서 같은 높이 차를 확인했다.

We walked 150 paths in both directions on the detailed, fast and offline terrain. The character stayed grounded across all 459,978 movement samples. Loading the surrounding terrain in isolation gave 35 changes in height of at least 20 cm per terrain mode. Walking the same paths in the game on detailed terrain gave 63 before the change and 32 after it. All 32 matched the height differences at the same road edges on the old map.

출입구 주변에서 시점 81개를 검사했다. 카메라와 시선 방향의 첫 표면 사이에 최소 0.109m의 여유가 있었다.

Across 81 camera probes at the entrances, the camera stopped at least 0.109 m short of the first surface along its path.

## 재생성 / Reproduction

GLB 1,331,012 bytes, 19,957 triangles, 2 draws.

```sh
node scripts/gen-jinju-city-hall.mjs
node tests/jinju-city-hall.mjs
node tests/museum-entrance-cameras.mjs
```
