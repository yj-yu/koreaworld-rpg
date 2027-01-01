# 부산 센텀시티 본관과 몰 / Centum City in Busan

[낮과 밤 열두 시점 / Twelve day and night pairs](busan-centum.jpg)

![위는 초안, 아래는 수정본 / First study above and revision below](busan-centum-review.jpg)

## 빛과 깊이 / Depth and light

[개점 안내 사진](https://www.shinsegae.com/store/main.do?storeCd=SC00008)과 [수영강 쪽에서 본 전경](https://www.shinsegaegroupnewsroom.com/shinsegae-town-to-be-built-in-busan-centum-city/), [같은 방향의 야경](https://www.shinsegaegroupnewsroom.com/worlds-largest-department-store-sinsegae-centum-city/)을 대조했다. 초안에서 본관의 곡면 지붕 세 단은 밤이 되면 한 덩어리로 보였다. 아치마다 금속 테두리를 바깥으로 옮기고 점 형태의 빛을 넣었다. 석재 벽에는 조명을 받는 아래쪽과 위쪽의 밝기 차이를 줬다. 멀리서 검게 닫혀 보인 골프연습장은 가로살마다 약한 반사광을 더했다. 보행자 시점에서 연결통로 바닥에 조명이 보이도록 했고 몰의 층별 테라스와 정원에 난간을 보탰다.

The lower curved glass roof steps down three times towards Centumnam-daero. The [evening street view](https://commons.wikimedia.org/wiki/File:Centum_City,_Busan.jpg) shows the warm edge of the stone wall, tall glazed entrance and a louvered enclosure above the shops. The two display panels are original abstract patterns. The slats leave a view into the [driving range](https://www.shinsegae.com/store/centum-entertainment.do?storeCd=SC00008). Comparing the first and revised views in Blender and the game loader showed where the entrance needed deeper sides and the roof needed a low elliptical skylight. The final paired views use the two site elevations and a five-metre sample grid of the game terrain.

## 배치와 한계 / Placement and limits

- [본관](https://www.openstreetmap.org/way/421026813), [몰](https://www.openstreetmap.org/way/421026814), [연결통로](https://www.openstreetmap.org/way/1047712218)의 평면과 본관의 97m 높이는 OpenStreetMap contributors (ODbL) 자료다. 통로는 한 번만 제작해 본관에 붙였다. 본관 터보다 도로 중앙이 1.57m 높아 이 차이를 반영했다. 도로 중앙 기준으로 통로 하단은 13m, 상단은 18m다. 양쪽 건물까지 모두 지상 통행이 가능하고 통로 내부는 들어갈 수 없다.
- The [floor guide](https://www.shinsegae.com/store/floor.do?storeCd=SC00008) shows a fourth floor link, the mall garden on the seventh floor and the western terrace on the ninth floor of the main building. The [neighbouring building](https://www.openstreetmap.org/way/421026815) on the east side is separate. Entrance positions, the 43 m height of the mall, step depths, ceiling heights, glass curvature, planting, canopy fittings and light intensities are estimates. The roof gardens are exterior studies. The interiors, amusement installations and underground floors are omitted.
- 충돌은 두 건물과 테라스, 세 단의 유리 지붕, 옥상 골프연습장의 하부와 상부, 채광창과 연결통로를 따른다. 가는 창틀과 난간, 식재와 조명은 시각 요소다. 사진이나 상표, 광고물을 모델에 넣지 않았다.

## 검사 / Checks

`node scripts/gen-busan-centum.mjs` and `node tests/busan-centum.mjs`. Two draws, 16,804 triangles and 957,436 bytes together. Checks cover exactly three replaced footprints, each entrance approach, road clearance below the gallery, the junctions at both ends, the three barrel roofs, the shop terraces, day and night, unloading during arrival and two return visits with both buildings present.
