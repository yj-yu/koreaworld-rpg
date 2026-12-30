# Sadang Station: Bangbae, Sadang and Namhyeon sides / 사당역 일대

Box x -350 to 650, z 9500 to 10400. How the files are read: [scripts/streets/README.md](../../../scripts/streets/README.md).

| What | Count |
|---|---:|
| Buildings with wall colour, material and windows (`walls.json`) | 1,605 |
| of these with one of eleven common shades, marked as estimated | 463 |
| Shop walls (`fronts.json`) | 1,228 |
| of these after the road view | 765 |
| of these seen as a plain wall or hidden, the front of the game stays | 180 |
| drafted from the shop name, marked `estimate` | 463 |
| Raised buildings (`heights.json`) | 79 |

Seen in the road view of Kakao Map on 2026-12-30, mostly in pictures of June and July 2026. The month stands on each row. The pictures were looked at only, none of them is stored here. The line from the camera to each wall was tested against the outlines of the map first, so that no other house is read by mistake.

## Estimates

- Wall and front shades are read by eye. Dark walls are drawn a little lighter, because the game made them black.
- Roof, accent colour and bay width of every building, and where one shop ends and the next begins.
- Heights: top read or storeys counted in the picture, within about 1.5 m.

## Missing

- 463 shop walls that were not read: no clear picture, or no shop name on the map.
- About 150 buildings that no picture shows freely keep the ordinary wall of the game.
- Thirteen low buildings that look taller in the pictures kept their height, because the footprint or the view left a doubt.
- Paving, trees, street stalls and interiors were not touched.
- Not checked on a real phone or in the PC client.

## 한국어

건물 1,605채의 외벽과 가게 벽 1,228곳입니다. 가게 벽 765곳은 카카오맵 로드뷰를 눈으로 보고 옮겼고, 463곳은 상호로 짐작한 초안입니다. 지도보다 높은 건물 79채는 사진에서 층수나 꼭대기를 읽어 올렸습니다 (약 1.5m 오차). 색, 가게 사이 경계, 지붕색은 추정이고, 463채는 자주 쓰는 열한 가지 색 가운데 하나로 칠했습니다. 로드뷰 사진은 저장하지 않았습니다. 사진에 안 보이는 건물, 바닥 포장, 나무, 노점, 실내는 바꾸지 않았습니다.

Picture note: the picture tool moves the camera away from props and walls, so `seungbang2` in `views.json` has no picture from the same spot before the change.
