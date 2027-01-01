# 서면 롯데호텔 부산과 롯데백화점 부산본점 / Lotte Hotel Busan and the Busan Main Branch in Seomyeon

[낮과 밤 열네 시점 / Fourteen day and night pairs](busan-seomyeon-hotel.jpg)

![위는 초안, 아래는 수정본 / First study above and revision below](busan-seomyeon-hotel-review.jpg)

## 가야대로에서 바라본 두 날개 / View from Gaya-daero

[Council on Vertical Urbanism](https://www.skyscrapercenter.com/building/lotte-hotel-busan/2614)에 수록된 Agoda와 Onyo의 사진을 대조했다. 두 날개 사이에는 창이 없는 석재 벽이 뒤로 들어가 있고 그 양옆으로 각각 여덟 줄의 객실 창과 돌출된 세로 기둥이 이어진다. 위층은 폭이 좁아지면서 유리창과 기둥 간격이 넓어진다. 172.8m는 이 자료의 건축 높이다. 층수는 이 자료에 지상 41층으로 실려 있고 [호텔 층별 안내를 정리한 문서](https://ko.wikipedia.org/wiki/롯데호텔_부산)에는 최고층 표기가 43층, 야외 수영장이 7층으로 나온다. 층간 높이와 옥탑 형태, 수영장 크기와 위치는 추정했다.

The first study left a bare roof behind the hotel. A raised glass hall now carries the pool, cabanas and deck. Looking from the garage side in Blender and the game loader revealed the need for a return wall and a fascia above the hotel podium. The lobby planters sit at different heights to meet the pavement, which slopes sharply to the east. The approach views use a five-metre sample grid of the game terrain.

[서면의 야간 사진](https://commons.wikimedia.org/wiki/File:Lotte_Department_Store_in_Seomyeon.jpg)에서 본점의 처마선을 따라 얇은 푸른빛이 돌고 벽 아래에서 위로 조명이 퍼진다. 초안의 밝은 유리띠를 어두운 유리와 승강기 두 대로 바꾸고 양옆에 아치형 차양과 끝 조명을 두었다. 두 차양 아래에 서서 보았을 때 겹쳐 있던 작은 지붕을 걷어냈다. 호텔은 창 하나마다 커튼을 따로 치지 않고 객실 단위로 묶었다. 사진, 상표, 행사 광고와 계절 장식은 사용하지 않았다.

## 평면과 추정 / Footprints and estimates

- [OpenStreetMap contributors, ODbL](https://www.openstreetmap.org/way/244148032), building parts [1548088176](https://www.openstreetmap.org/way/1548088176) and [1548088178](https://www.openstreetmap.org/way/1548088178) through [1548088185](https://www.openstreetmap.org/way/1548088185). One main footprint replaces one local proxy. The underground station remains separate.
- 저층부의 높이와 창 간격, 입구의 너비, 주차 구획, 옥상 설비와 파라솔, 승강기 위치, 객실별 점등과 빛의 색은 추정이다. 실내, 지하 주차장과 지하철 연결 공간은 구현하지 않았다.
- Collisions cover the two wings, podiums, garage, roof structures, the pool deck and the overhead canopies and posts. Beams, pool furniture and mechanical fittings are visual details. Canopy clearance uses the lowest part of each curve.

## 검사 / Checks

`node scripts/gen-busan-seomyeon-hotel.mjs` and `node tests/busan-seomyeon-hotel.mjs`. One draw, 18,981 triangles, 1,022,980 bytes. The tests cover the lone replacement, the central recess, the cover and supports of each of three entrances, the garage return, the pool surface, both roof heights, light response, departure during loading and return visits.
