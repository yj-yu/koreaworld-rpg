# Eungam and Saejeol / 응암, 새절

Box x -5800 to -4950, z -2900 to -1700, in Eunpyeong-gu. How the files are read: [scripts/streets/README.md](../../../scripts/streets/README.md).

| What | Count |
|---|---:|
| Buildings with wall colour, material and windows (`walls.json`) | 2,125 |
| of these with a common shade instead of their own (`wall` in `estimated`) | 335 |
| Shop walls (`fronts.json`) | 1,373 |
| of these after the road view | 743 |
| of the 743, plain or hidden, so the game keeps its front | 180 |
| of the 1,373 drafted from the shop name, marked `estimate` | 630 |
| Raised buildings (`heights.json`) | 44 |

Seen in the road view of Kakao Map on 2026-12-30, nearly all in pictures of June and July 2026. The month stands on each row. The pictures were looked at only, none of them is stored here.

## Estimates

- Wall shades are measured in the picture or read by eye. Dark and strong ones are softened, because the game draws them harder.
- Roof, accent colour and bay width of every building, and where one shop ends and the next begins.
- Heights: top read in the picture, within about 1.5 m. They replace default heights of about 3.5 to 7 m in the map. Each was looked at a second time in a larger picture. 24 doubtful first readings (narrow slivers beside taller buildings, a building further back) were dropped and keep the height of the map.
- The 630 drafts are mostly walls in back lanes and walls no camera sees clearly.

## Missing

- About 150 buildings behind trees or walls, or not clear in the picture, keep the ordinary wall of the game. So do buildings inside the blocks that no camera shows.
- Stalls and canopies of the market lanes as shapes, outside stairs, pitched roofs, paving, trees along the Bulgwang stream. Interiors neither.
- Not checked on a real phone or in the PC client.

## 한국어

건물 2,125채의 외벽과 가게 벽 1,373곳입니다. 743곳은 카카오맵 로드뷰(대부분 2026년 6월과 7월)를 눈으로 보고 옮겼고, 630곳은 상호로 짐작한 초안입니다. 지도에 높이가 기본값으로 들어 있던 건물 44채는 사진에서 꼭대기를 읽어 올렸습니다 (약 1.5m 오차). 색, 가게 사이 경계, 지붕색은 추정입니다. 로드뷰 사진은 저장하지 않았습니다. 나무나 담에 가린 건물, 시장 골목의 차양과 좌판 모양, 바깥 계단, 바닥 포장, 실내는 바꾸지 않았습니다.
