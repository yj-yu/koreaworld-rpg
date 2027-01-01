# 더샵 센텀파크 2차 201동부터 206동 / The Sharp Centum Park II

[낮과 밤 다섯 시점 / Five paired views](centum-park-two.jpg)

![위는 초안, 아래는 수정본 / First pass above, revision below](centum-park-two-review.jpg)

## 외관 검토 / Review

첫 시안에서는 창이 짙고 격자가 균일했다. 밝은 창틀과 창 하단의 가는 선, 두 층대의 두꺼운 띠로 입면을 구분했다. 야간에 옥상 기둥이 사라져 안쪽을 밝히고 지붕에 단차를 냈다. 현관에는 손잡이와 문틀을 넣었다.

The revision lightens the glass, separates the lower rails from the sills and breaks up the grid with two wider bands. Recessed light picks out the columns under the circular canopy. These views isolate six buildings on level ground in the game loader. Blender comparisons covered 201 from two sides.

## 근거와 추정 / Evidence and estimates

- [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. [201](https://www.openstreetmap.org/way/784126261), [203](https://www.openstreetmap.org/way/784126260), [205](https://www.openstreetmap.org/way/784126257) 40층, 127 m. [202](https://www.openstreetmap.org/way/784126256), [204](https://www.openstreetmap.org/way/784126254), [206](https://www.openstreetmap.org/way/784126255) 50층, 158 m. KR tile 378,529 records 117, 118, 107, 105, 96 and 97 in building number order. Each nine-point outline controls the walls, collision and replacement of map buildings.
- [수영강 건너편 / River view](https://commons.wikimedia.org/wiki/File:Busan,_Korea_-_panoramio_-_gary4now.jpg), [부산 야경 / Regional night reference](https://commons.wikimedia.org/wiki/File:Gwangandaegyo_Bridge_in_Busan,_South_Korea_(iau2207b).jpg). 단지 사진에서 밝은 외벽과 원형 지붕을 참고했다. 창 개수, 지붕 치수, 현관, 개별 점등과 조명색은 추정이다. 지반은 게임 지형 높이로 실제 해발 고도와 다를 수 있다. Exterior only. Bay counts, roof details, entrances and lighting are estimates. Ground heights follow the game terrain. No photographic textures or logos.

## 재생성 / Rebuild

Run `node scripts/gen-centum-park-two.mjs` and `node tests/centum-park-two.mjs`.
