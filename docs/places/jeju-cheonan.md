# 제주 우도등대공원과 천안 각원사 / Udo and Gagwonsa

## 제주 우도

33.49295, 126.96600에서 능선을 따라 북동쪽으로 가면 2003년 현용 등탑, 복원 목조 등간과 창고, 1919년 구등탑 순서로 보입니다. [해양수산부의 IALA 유산 자료](https://heritage.iala.int/lighthouses/udo-lighthouse/)에 적힌 벽돌 구등탑 높이는 6.9m입니다. 끝의 풍향계까지 약 7.47m로 잡았습니다. [한라일보의 도면과 복원 사진](https://www.ihalla.com/article.php?aid=1269529200326104203)을 참고했습니다. 현용 탑의 16m와 각 시설의 방위, 울타리, 창호와 출입구 치수는 추정값입니다.

[관리동](https://www.openstreetmap.org/way/1300180850)이 두 구역에 걸쳐 생겨 같은 내부점으로 두 사본을 제외했습니다. [서쪽 보행로](https://www.openstreetmap.org/way/242803898)는 유지합니다. 30곳에서 표고를 읽고 비탈의 발판 높이를 따로 맞춥니다. 지면에 서 있는 채로 뒤늦게 설치된 발판 아래 있다면 최대 4m까지 올립니다. 옥상이나 점프 중인 사람에게 적용하는 규칙은 아닙니다.

## 천안 각원사

36.835157, 127.196880에 서쪽을 향해 앉은 청동대불을 배치했습니다. [태조산 각원사 안내](https://www.kctg.or.kr/tour/touristSiteView.do?tourist_cd=TOURIST_ID00010253)의 좌대 포함 높이 15m와 [충남 관광 안내](https://tour.chungnam.go.kr/prog/trsrcn/kor/sub02_01_02/view.do?trsrcnNo=114)를 참고했습니다. [항공사진](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/51127/18/102184/223693)으로 대좌와 마당 위치를 대조했습니다. 지름 11.28m의 기단과 옷 주름, 녹청색은 사진에서 추정했습니다. 게임의 숲에서 불상과 겹치는 다섯 그루와 마당 중앙의 다섯 그루만 제외했습니다. 정면 확인 지점은 36.835104, 127.196687입니다.

## Visiting the two sites

- Walk northeast along the ridge at 33.49295, 126.96600. The 2003 tower, restored pole with its shed and 1919 tower appear in sequence. The [IALA record](https://heritage.iala.int/lighthouses/udo-lighthouse/) gives the older brick tower a height of 6.9 m. The finial at 7.47 m, the 16 m active light, bearings, fences and window dimensions are estimates. A point inside the keeper's house removes both copies on the tile boundary. The western path stays in place. Thirty terrain samples support the terraces. A grounded visitor can rise up to 4 m to the top of a newly arrived solid footing. The upper roofs do not take part in that adjustment.
- Look east across the court from 36.835104, 127.196687. The bronze at 36.835157, 127.196880 follows the documented 15 m overall height. The lotus pedestal diameter of 11.28 m, folds and patina are estimates. Seventeen terrain samples anchor the base. The four terrain checks remove five trees intersecting the figure and five in the middle of the court. The neighbouring hall and the trees at the edges remain.

각 명소의 도형과 충돌은 [같은 지역 방문 규칙](../LOCAL-FEATURES.md)을 따릅니다. 우도는 420m, 각원사는 340m에서 불러오며 125m의 이탈 여유를 둡니다.

Each place uses [the shared visit lifecycle](../LOCAL-FEATURES.md) and a single static draw. Udo enters at 420 m, Gagwonsa at 340 m. Exit adds 125 m. Run `node tests/coast-udo-light.mjs`, `node tests/coast-gagwonsa.mjs` and `node tests/coast-live.mjs` for surface heights, approach clearance, arrival and release.

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. 사진과 지도 타일은 배포하지 않습니다. Reference images and map tiles are not distributed.
