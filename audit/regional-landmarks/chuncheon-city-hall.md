# 춘천시청 / Chuncheon City Hall

![같은 자리에서 본 교체 전과 후 / Same view before and after](chuncheon-city-hall-review.jpg)

왼쪽은 교체 전 지도(`b9fdcc333`), 오른쪽은 교체 후 모형(`88646da3b`)을 게임에서 본 모습이다. 각 행은 카메라 위치와 방향, 시야각을 맞췄다.

Each row uses one camera position, direction and field of view. The left column shows site data from `b9fdcc333`. The right column shows the new model from `88646da3b`.

위에서부터 광장에서 본 본관, 시의회, 청사 전경 순이다.

From top to bottom, the rows show the main block from the square, the council wing and the whole site.

맨 아래 줄은 맑은 날 게임 시각 13시에 촬영했다. 입력한 위도와 경도는 37.8800235, 127.7295604, 방향은 15.32°, 높이는 58.68m, 상하 각도는 -17.75°, 시야각은 55°다. 도로 맞춤은 껐다.

The bottom row shows the site at 13:00 in clear weather. Camera inputs were latitude 37.8800235, longitude 127.7295604, heading 15.32°, height 58.68 m, pitch -17.75° and field of view 55°, with road snapping off.

## 위치와 자료 / Site and references

춘천시청 본관과 시의회는 광장을 사이에 두고 출입구가 갈린다. 잔디를 따라 정자 옆으로 가면 본관 유리 현관이 보인다.

Chuncheon City Hall and the city council have separate entrances off the public square. The walk past the lawn and pavilion leads to the glazed lobby.

- [춘천시 봄내소식지, 춘천시청사 변천사 / Chuncheon municipal newsletter, history of City Hall](https://bomnae.chuncheon.go.kr/contentView?contentNo=425)
- [춘천디지털기록관, 춘천시청 / Chuncheon Digital Archives, City Hall](https://cc-archives.or.kr/kr/types/view.php?idx=22591)
- OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). [Way 942812013](https://www.openstreetmap.org/way/942812013), [Way 481318167](https://www.openstreetmap.org/way/481318167), [Way 942812008](https://www.openstreetmap.org/way/942812008).

모형의 최고점은 기준점 위 39.169m로 잡았다. 층별 높이와 지붕 단면, 창호, 마감, 조명, 조경과 보행로 경사는 외관 자료와 게임 지형을 바탕으로 추정했다.

The high point of the model sits 39.169 m above its local origin. Storey heights, roof profiles, windows, finishes, lighting, planting and path gradients are estimates based on exterior views and the terrain in the game.

## 외관과 진입로 / Exterior and approach

본관 가운데는 위에서 내려다보이는 중정을 남겼다. 사무동이 테라스를 가로지르는 곳에는 가는 기둥을 세우고, 낮은 의회동의 돌출부 둘레에는 청동색 테를 둘렀다. 잔디는 바닥분수 쪽으로 네 단에 걸쳐 낮아진다.

An open court cuts into the roof of the main block. Slender piers carry the offices across a terrace. A bronze frame follows the projecting floors of the lower council wing. Four terraces of lawn step down to the dry fountain.

처음에는 정자 안에서 올려다볼 때만 등불 두 개가 보였다. 등불 아래 보도에 빛이 닿는 위치를 따로 잡아 기둥 양쪽에 밝은 자리가 생기도록 했다. 자전거 보관대 앞은 잔디 가장자리를 물려 길을 확보했다.

At first the two lanterns were visible only when looking up inside the pavilion. Each now lights a separate patch of paving beside the central post. The lawn stops short of the bicycle stands to leave a way past them.

옛 건물과 겹쳐 끊겼던 서쪽 보도가 청사 교체 후 이어지면서 보도와 흙바닥 사이에 턱이 생겼다. 보도 가장자리에서 잔디까지 세 구간으로 경사를 나눴다. 청사와 차도 높이는 그대로 두었다.

The west pavement now continues past the old building footprint. Three short slopes lead from its inner edge to the grass. The hall and carriageway stay at their original heights.

![낮과 밤의 같은 장소 / The same views by day and at night](chuncheon-city-hall.jpg)

위에서부터 본관 모서리, 유리 출입문, 정자 안에서 올려다본 등불 순이다. 왼쪽은 낮, 오른쪽은 밤이다.

From top to bottom, the rows show the corner of the main block, the glazed doors and a view up at the lanterns inside the pavilion. The left column shows daylight and the right column shows night.

## 보행과 시야 / Walking and camera clearance

정밀 지형, 빠른 로딩용 지형, 오프라인 지형에서 각각 156개 경로를 왕복했다. 이동 중 발이 지면에 닿는지 총 644,142번 확인했고 공중에 뜬 경우는 없었다. 게임에서도 같은 경로를 정밀 지형으로 다시 걸었다. 20cm 이상 단차 20건은 모두 교체 전과 같은 도로 가장자리에서 나왔다. 서쪽 경사면을 다듬기 전에는 이 구간을 포함해 30건이었다.

We walked 156 paths in both directions on the detailed, fast and offline terrain. The character stayed grounded across all 644,142 movement samples. We repeated the routes in the game on detailed terrain. All 20 changes in height of at least 20 cm matched road edges on the original map. The same run recorded 30 such changes before the west slope was graded.

출입구 주변에서 시점 97개를 검사했다. 카메라와 시선 방향의 첫 표면 사이에 최소 0.201m의 여유가 있었다.

Across 97 camera probes at the entrances, the camera stopped at least 0.201 m short of the first surface along its path.

## 재생성 / Reproduction

GLB 1,346,940 bytes, 19,925 triangles, 2 draws.

```sh
node scripts/gen-chuncheon-city-hall.mjs
node tests/chuncheon-city-hall.mjs
node tests/museum-entrance-cameras.mjs
```
