# 청주오스코 / Cheongju OSCO

![교체 전과 교체 후 / Before and after replacement](cheongju-osco-review.jpg)

각 행은 같은 위치와 방향, 화각에서 촬영한 게임 화면이다. 왼쪽은 교체 전 지도(`cd691324a`), 오른쪽은 새 모형(`cfbee72ec`)이다. 위에서부터 1번 출입구와 유도 블록, 회의동 앞의 둥근 처마, 반대편 하역장, 위에서 본 전시장과 잔디밭이다.

Each row uses the same camera position, direction and field of view. The left column shows the original map (`cd691324a`), the right the new model (`cfbee72ec`). From the top, the rows show the tactile path to Gate 1, the curved eaves of the meeting wing, the loading bays on the far side and an aerial view of the exhibition hall and lawn.

맨 아래 줄은 게임 시각 13시, 맑은 날에 촬영했다. 카메라 입력값은 위도 36.6275970, 경도 127.3326135, 방향 114.96°, 지면 위 109.16m, 상하각 -21.99°, 화각 53.00°다.

The last row was taken in clear weather at 13:00 in the game. Camera inputs were latitude 36.6275970, longitude 127.3326135, heading 114.96°, height 109.16 m above ground, pitch -21.99° and field of view 53.00°.

## 위치와 자료 / Site and references

충북 청주시 오송읍의 청주오스코는 잔디밭을 따라 서쪽으로 긴 유리 로비가 이어진다. 넓은 전시동과 그보다 낮은 회의동은 높이와 지붕선을 달리해 멀리서도 구분할 수 있다.

The long west lobby of Cheongju OSCO looks out across the lawn in Osong-eup. The broad exhibition hall and the lower meeting wing have different rooflines that remain distinct from across the grounds.

오스코는 전시장 세 곳을 합친 공간을 134.3×74.7m로 안내한다. 모형의 전시동에 이 치수를 반영하고 반대편 하역장에는 구역별로 셔터와 작업등을 놓았다.

OSCO lists 134.3 by 74.7 m for the three exhibition halls together. These dimensions guide the main volume. Each loading area on the far side has its own shutters and work lights.

- [오스코 전시장 규격 / OSCO exhibition halls](https://osco.or.kr/facilities_guide/contents/)
- [오스코 층별 안내 / Floor plans](https://osco.or.kr/facilities_guide/floor/)
- [오스코 시설 개요 / Venue overview](https://osco.or.kr/osco/company/)
- OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). [Way 1423171859](https://www.openstreetmap.org/way/1423171859).

모형 최고점은 기준점에서 26.273m로 잡았다. 지붕 높이와 외장, 조명, 진입로 경사는 추정했다. 건물 안은 개방하지 않는다.

The highest point sits 26.273 m above the model origin. Roof heights, finishes, lighting and approach grades are estimates. The interior is closed.

## 외관과 조명 / Exterior and lighting

![정오 이후와 밤의 같은 장소 / Matching afternoon and night views](cheongju-osco.jpg)

왼쪽은 게임 시각 13시, 오른쪽은 21시다. 첫 줄은 잔디밭 너머로 보이는 로비다. 다음 세 줄에서 바깥계단, 3번 출입구, 하역장 셔터 위 조명을 비교할 수 있다.

The left column shows 13:00 in the game and the right column shows 21:00. The first row looks across the lawn to the lobby. The next three compare the lights at the outdoor stairs, Gate 3 and a loading bay shutter.

광장 가까이에서는 낮은 표지와 화단이 출입구를 가리기 쉬웠다. 전시장 가운데와 회의동으로 이어지는 길을 넓게 비웠다. 잔디밭 테두리와 생울타리, 나무 아래 의자는 길이 낮아지는 곳에서 지면을 따라 내려간다.

Low markers and planters can hide the way in when viewed from the square. Wider gaps lead to the centre of the exhibition hall and to the meeting rooms. The lawn edge, hedges and seats around the trees follow the slope of the approach.

위에서 보면 태양광 패널과 원형 배기구가 보인다. 금속 그릴과 그 아래 날개는 먼 거리에서 서로 깜박이지 않도록 한 장에 그렸다. 밤에는 로비 쪽의 따뜻한 조명과 하역장 작업등의 색을 구분했다.

From above, solar panels and round exhaust fans break up the roofs. Each fan shares a texture with its grille to avoid flicker at a distance. The warm lobby lighting and the loading bay lamps use different colours after dark.

포장 위로 풀이 올라오던 곳은 건물과 광장의 윤곽에 맞춰 정리했다. 길 건너와 광장 바깥의 식생, 잔디밭 가장자리에 심은 나무는 남겼다.

Grass broke through several paved areas in the first pass. Ground cover now stops at the edge of the grounds. The planted trees, vegetation beyond the plaza and greenery across the road remain in place.

## 보행과 시야 / Walking and camera clearance

정밀 지형, 빠른 로딩용 지형, 오프라인 지형에서 각각 232개 경로를 왕복했다. 이동 중 총 1,119,438회 검사한 결과 발이 지면에서 떨어진 적은 없었다. 경로에서 20cm 이상 높이가 바뀐 2번은 정밀 지형의 기존 도로 경계와 일치했다.

We walked 232 routes in both directions on the detailed, fast and offline terrain. The character stayed grounded across all 1,119,438 movement samples. On the detailed terrain, both height changes of 20 cm or more matched existing road edges in the original scene.

위 수치는 경로를 따로 실행한 결과다. 실제 게임에서 373,146개 보행 지점을 다시 확인했을 때 높이가 한 번에 20cm 이상 바뀐 경우는 2번이었다. 모두 교체 전부터 있던 도로 경계에서 같은 높이 차가 났다.

Those counts come from isolated route tests. We replayed 373,146 movement samples in the running game. Both height changes of 20 cm or more matched the original road edges at the same positions.

출입구 주변 시점 462개를 검사했다. 시선 방향으로 카메라에서 첫 표면까지의 최소 거리는 약 0.148m였다.

Across 462 camera probes at the entrances, the smallest gap from the camera to the first surface in view was about 0.148 m.

## 재생성 / Reproduction

GLB 1,137,764 bytes, 18,192 triangles, 2 draws.

```sh
node scripts/gen-cheongju-osco.mjs
node tests/cheongju-osco.mjs
node tests/museum-entrance-cameras.mjs
```
