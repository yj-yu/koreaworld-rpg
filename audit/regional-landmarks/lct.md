# 해운대 엘시티

처음 배치한 위치와 평면을 기록한 자료다. 현재 외관과 야경은 [해운대 해수욕장에서 본 해안선](haeundae-beach.md)에서 볼 수 있다.

기존 랜드마크타워는 해변 쪽 410 m 건물에서 약 155 m 떨어져 있었다. 지도에서 세 고층 건물과 공용 저층부의 중심과 평면을 각각 가져왔다. 랜드마크타워의 위치를 옮기고 기단에 유리창과 출입구를 추가했다. 주거동은 바다 쪽에서 볼 때 왼쪽이 A동, 가운데가 B동이다.

| 건물 | 지도 타일과 인덱스 | 게임 좌표 X, Z | 모델 높이 |
| --- | --- | --- | --- |
| 더샵 A동 | 386,533 #91 | 193236, 266862 | 339.1 m |
| 더샵 B동 | 386,533 #109 | 193321, 266917 | 333 m |
| 랜드마크타워 | 386,534 #0 | 193390, 267011 | 411.6 m |
| 상가와 옥상 테라스 | 386,533 #122 | 193322, 266941 | 최고 43.62 m |

[건물별 높이와 층수](https://ko.wikipedia.org/wiki/해운대_엘시티_더샵)는 건물 정보 표를 따랐다. B동 높이는 본문에서 333.1 m로도 표기한다. [OpenStreetMap 기여자](https://www.openstreetmap.org/copyright)의 외곽선은 저장소의 국내 건물 타일에서 0.1 m 단위로 읽었다. [해변에서 본 세 동](https://commons.wikimedia.org/wiki/File:Haeundae_Beach_and_Haeundae_LCT_The_Sharp.jpg)과 [야경](https://commons.wikimedia.org/wiki/File:Haeundae_Beach_Night_View.jpg)을 참고했다. 사진이나 로고를 모델에 넣지 않았다.

## 검토와 수정

![위는 초안, 아래는 최종 배치](lct-review.jpg)

초안에서 두 주거동의 평평한 지붕과 흰 띠가 서로 구별되지 않았다. 지붕 안쪽에 설비와 차양을 넣고 외곽 유리 높이를 달리했다. 계단실 불빛은 두 세로줄로 이어진다. 사진에 보이는 A동의 청백색과 B동의 보라색을 나눠 적용했다. 상가가 빠진 초안에서는 세 건물이 지면에서 각각 솟아 보였다. 공용 저층부의 해변 쪽에 유리 상점과 차양을 추가했다.

![게임 로더로 비교한 해변 방향, 배면, 지붕, 계단실과 테라스](haeundae-lct.jpg)

랜드마크타워의 기본 형태는 기존 모델을 유지했다. 주거동 창호와 지붕 장식, 공용부의 단차와 수조 배치, 조도와 점등 패턴은 추정이다. 위 화면은 네 모델을 상대 좌표로 배치한 비교 장면이다. 바다와 주변 건물, 실제 지형은 생략했다.

## Haeundae LCT

This study records the original placement and plans. See the [Haeundae beachfront](haeundae-beach.md) for the current facades and night views.

The former landmark position missed the tall beachfront footprint by about 155 m. Four map outlines now replace the corresponding generic blocks. The upper row shows the first residential models beside the old landmark shell at the corrected position. The lower row includes the shared mall, roof equipment, separate crown colours and vertical stair lights. Lighting and terrace details are estimates.

Run `node scripts/gen-haeundae-details.mjs haeundae-lct` for the 101-storey tower and `node scripts/gen-lct.mjs` for the other three buildings and placement. Run `node tests/busan-landmarks.mjs`, `node tests/leveled-landmarks.mjs` and `node tests/landmark-skyline.mjs` to check the old and new sites, nearby buildings, model budgets, night colours and distant rendering.
