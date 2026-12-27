# 광주 양림동과 당진 삽교호 / Yangnim and Sapgyoho

## 양림동 펭귄마을

서쪽 입구 35.140306885, 126.916505662에서 동남쪽으로 향하면 기와를 얹은 벽돌 담과 펭귄마을 글씨가 보입니다. 화단을 지나 파란 문과 자전거 바퀴, 기타가 있는 흰 담장을 따라가세요. 35.140279845, 126.916859254에서 북쪽을 보면 작은 차양 아래 시계를 진열한 집이 있습니다.

[광주관광](https://tour.gwangju.go.kr/home/tour/info/village/002.cs?act=view&category=002&infoId=52&pageIndex=1), [시계점](https://www.weeklykoreanz.com/post/골목골목-이어붙인-추억과-희망), [골목 사진](https://www.korea.kr/news/reporterView.do?newsId=148862751), [항공 사진](https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/207420/446979)을 참고했습니다. 건물 남벽과 골목의 방향을 기준으로 담장을 놓았습니다. 개별 공예품의 배치와 크기, 색은 추정했습니다. 골목 전체를 다시 포장하거나 집에 들어가는 기능을 추가하지 않았습니다. 시계 33개의 바늘은 고정입니다.

## 삽교바다공원

36.89256539, 126.82319996에서 북북동쪽으로 가면 복어 입구가 나옵니다. 중간의 네모난 광장에서 오른쪽으로 꺾어 원형 전망대까지 갈 수 있습니다. 해상 보도의 두 직선과 끝을 도는 길은 약 192m입니다. [당진시](https://www.dangjin.go.kr/prog/tursmCn/tour/sub04_03_01/view.do?cntno=93)의 소개 길이는 200m입니다.

[충남관광 항공 사진](https://tour.chungnam.go.kr/thumbnail/trsrcn/920_TRSRCN_2026063007285146217.JPG), [현장 기록](https://www.welfarehello.com/community/hometownNews/c9540620-ee39-4648-b60c-67078d3b8a89), [과거 항공 사진](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/51127/18/102131/223421), [OpenFreeMap](https://tiles.openfreemap.org/)의 [OpenStreetMap 기여자 자료](https://www.openstreetmap.org/copyright)를 대조했습니다. 폭 4.32m와 상판 높이 3.32m, 원형부 반지름 10.28m, 조형물과 난간은 사진과 지도에 맞춘 추정입니다.

## Walking the two sites

Enter Penguin Village from the west and look north at the collection of clocks on the south wall. At Sapgyo Sea Park take the boardwalk from the shore through the pufferfish, then turn northeast at the square. The deck follows the bends seen from above. Only three bridge lines that duplicate the deck at water level are omitted in the local map tile. An inland bridge and other waterfront paths are unaffected.

Both sites use the shared scenery worker. Each is drawn once with its own static geometry, with no new timer, texture or animation. The lane loads within 320 m and the boardwalk within 385 m. Leaving by another 125 m or entering the metro removes the local meshes, walls and floors.

## 확인 / Checks

```sh
node tests/coast-yangnim.mjs
node tests/coast-sapgyo-deck.mjs
node tests/coast-live.mjs
```
