# 청주 지웰시티몰 / Gwell City Mall in Cheongju

[같은 지형에서 본 낮과 밤 30쌍 / Thirty day and night pairs on the game terrain](cheongju-gwell.jpg)

![첫 여섯 줄은 초안, 아래 여섯 줄은 수정본 / Six early pairs followed by the same views after the changes](cheongju-gwell-review.jpg)

## 대농로 양쪽 / Either side of Daenong-ro

[신영의 대농지구 사진](https://www.shinyoung21.com/bp/details.aspx?per_seq=343)에서 [위에서 본 두 동](https://www.shinyoung21.com/Upload/business/20230320_174659393.jpg), [원형 모서리와 안뜰](https://www.shinyoung21.com/Upload/business/20221007_085810295.jpg), [북쪽 연결통로](https://www.shinyoung21.com/Upload/business/20221007_085810309.jpg), [도로를 가로지르는 남쪽 통로](https://www.shinyoung21.com/Upload/business/20221007_085810341.jpg)와 [2관의 유리 진열 벽](https://www.shinyoung21.com/Upload/business/20221007_085810356.jpg)을 비교했다. [층별 구성](https://ko.wikipedia.org/wiki/지웰시티몰)에 따라 북쪽 백화점 유플렉스 2층으로 통로를 이었다. 주거 단지의 높은 동과 1관 위에 비스듬히 선 건물을 구분했다.

The two footprints follow OpenStreetMap contributors (ODbL) [892375859](https://www.openstreetmap.org/way/892375859) and [892375858](https://www.openstreetmap.org/way/892375858). The map heights are 72.5 m and 25.5 m. [World Imagery](https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9) helped locate the stepped terrace, two banks of solar panels, checker paving and central skylight. No photographs or commercial posters are included. The cinema windows contain original prints of folded paper, the sun and reeds by a lake.

## 수정 과정 / Review

1. 첫 모델은 안쪽 상가가 모두 같은 색이고 빈 공간이 크게 남았다. 돌기둥 사이로 물러난 점포와 돌출 차양을 만들고 간판 및 문마다 색과 금속 장식을 달리했다. 1관의 상부 회랑은 아치와 유리 지붕, 마름모 포장으로 구분했다. 두 계단은 곡선 발코니 한 칸씩 정확히 차지한다.
2. The check caught a gap under the south link. A missing southeast corner had cut off part of the first mall. Restoring that vertex completes the street wall. The three spans belong to Mall I. Its ground is 64.2 m, compared with 59 m at the department store and 61.22 m at the cinema. The north link meets the department store between 68.44 and 73.68 m. Both cross-street links run from 69.14 to 74.09 m above sea level.
3. 밤에 수반이 검게 보이던 렌더를 보고 물가의 반사와 수면의 작은 호를 추가했다. 정적인 수면, 창별 점등, 계단 밑의 등과 통로 천장등을 구분했다. 유리창 너머의 색, 설비, 세부 치수, 조도와 야간 점등은 추정했다.
4. The game keeps the existing terrain. The real sunken space becomes an open, sloping court with two stairs up to the shopping balconies. The models represent exteriors. The enclosed spans have no walkable interior. There is no underground floor, cinema interior or street edit. The review isolates the two models and the adjacent store on a neutral surface sampled from the game DEM.

## 검사 / Checks

Run `node scripts/gen-cheongju-gwell.mjs` and `node tests/cheongju-gwell.mjs`. The test loads all three neighbours, checks the two original proxy buildings and the three clearance envelopes before and after loading, and samples 62 treads along the centre and both sides. It also checks the upper and lower surfaces of the spans, the balcony slabs, two entrance canopies, the ten collector rows and the skylight. The test reloads the models and checks the day and night transitions.

| Model | Draws | Triangles | GLB bytes |
|---|---:|---:|---:|
| 1관 | 1 | 13,000 | 755,844 |
| 2관 | 1 | 5,330 | 356,644 |
