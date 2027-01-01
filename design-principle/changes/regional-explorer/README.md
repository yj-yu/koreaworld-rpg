# 지역 탐색 / Regional explorer

[Before b040ec45](https://github.com/yj-yu/koreaworld-rpg/commit/b040ec458049dde1f081d9e445e00327a4db6805) and [After 092b740a](https://github.com/yj-yu/koreaworld-rpg/commit/092b740a3d76fdc4d22de440ec2c81771426a005)

홍도에 게임 위치를 고정하고 한국어 검색 창을 비교했습니다. 기존 화면에는 지역 탐색이 없어 같은 위치의 전국 바로가기를 표시했습니다. 울릉군 선택과 독도박물관 주변 정류장 추가는 실제 지역 색인을 사용했습니다.

The comparison uses the search component and production place data with a fixed in-game position on Hongdo. The baseline shows the nationwide shortcuts where the new screens were absent. The district view selects Ulleung. The itinerary starts at Dokdo Museum and adds a modeled stop. The map, other result providers and travel are isolated from this comparison. Both sides use Korean Chromium at 1280 x 720 and touch emulation at 390 x 844.

| 화면 / View | Desktop | Touch |
| --- | --- | --- |
| 전국 바로가기 / Shortcuts | [Comparison](entry/) | [View](entry/mobile-after.png) |
| 종류 / Categories | [Comparison](categories/) | [View](categories/mobile-after.png) |
| 추가 종류 / More categories | [Comparison](outdoors/) | [View](outdoors/mobile-after.png) |
| 분교 / Schools | [Comparison](schools/) | [View](schools/mobile-after.png) |
| 울릉군 / District | [Comparison](district/) | [View](district/mobile-after.png) |
| 일정 / Itinerary | [Comparison](itinerary/) | [View](itinerary/mobile-after.png) |
