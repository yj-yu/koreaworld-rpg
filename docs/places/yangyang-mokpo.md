# 양양 낙산사와 목포 고하도 / Naksansa and Gohado

## 해수관음상

낙산사 남동쪽 참배 마당 38.1263307, 128.628654에서 북서쪽을 바라보면 보입니다. 중심은 38.12649, 128.62847입니다. 대좌를 일반 건물로 대신하던 팔각형 한 동만 지웁니다. 서쪽의 원통보전과 참배로는 유지합니다.

[양양군 소개](https://tour.yangyang.go.kr/pub/yynature.do?mode=v&seq=169&sfld=hit)와 [전면 사진](https://commons.wikimedia.org/wiki/File:Haesugwaneum_statue_02.jpg), [항공 영상](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/51127/18/100999/224736)을 대조했습니다. 높이 16m는 연화좌 위의 입상에 적용했습니다. 팔각 기단과 연화좌를 포함한 전체 20.53m는 사진 비례로 잡은 추정값입니다. 관, 옷주름, 손끝과 기단의 부조를 같은 메시 안에 넣었습니다.

## 고하도 전망대

목포시 고하도안길 234, 34.777924275, 126.3592348입니다. 남서쪽 산길에서 들어와 계단과 전시층을 거쳐 옥상 동쪽 출구로 올라갑니다. 전망대의 윤곽을 대신하던 일반 건물만 제외하고 남쪽 화장실과 등산로를 유지합니다.

[한국관광공사 사진](https://access.visitkorea.or.kr/ms/detail.do?cotId=3dbf5ee1-51f0-44ed-8672-57a19df0476f), [항공 영상](https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/104031/223083)과 [건물 윤곽](https://www.openstreetmap.org/way/1203890632)을 대조했습니다. [높이 24m](https://www.ardentnews.co.kr/news/articleView.html?idxno=11140)를 참고하고 사진에서 읽은 판옥선의 방향을 번갈아 쌓았습니다. 일곱 계단 구간과 내부 동선은 게임용 추정입니다.

## How to visit

Look northwest from the Naksansa courtyard toward the statue. Its lotus base and octagonal plinth bring the estimated total to 20.53 m including the standing figure. On Gohado approach the tower from the southwest. Climb past the alternating ship ends and exit onto the roof facing Mokpo Bridge. The landings and interior circulation are approximations. Photographs and imagery are references only.

Each site loads one static mesh on approach through the shared scenery worker. The respective entry and exit distances are 420/545 m and 480/605 m. No new textures, clocks or regular update loops. The Gohado survey can rise by about 6 m on refinement. An occupied storey moves with the same tower only when the old floor is at the visitor's feet and the new one is at the corresponding height. A first arrival, jump, flight or trip outside the tower keeps the usual rules.

## 재현 / Checks

```sh
node tests/coast-naksansa-gwaneum.mjs
node tests/coast-gohado.mjs
node tests/coast-gohado-transfer.mjs
node tests/coast-live.mjs
```
