# 지방 도시철도 역 검색 / Regional metro station search

부산 1호선 부산역에서 전체 노선을 선택하고 해운대역을 검색했다. 기존 화면은 결과가 비어 있고 제목에 역이 두 번 붙었다. 변경 후에는 제목이 부산역으로 나오고 부산 2호선 해운대역이 검색된다. 검색어가 없으면 직통역 목록을 유지한다. 승차 방식과 운임은 그대로다.

At Busan Station on Line 1, search for 해운대역 with all lines selected. The old title repeated the station suffix and the list was empty. The revised title reads 부산역 and the list shows Haeundae on Line 2. Clearing the query restores direct stops. Boarding and fares are unchanged.

| 화면 / View | 변경 전 / Before | 변경 후 / After | 차이 / Diff |
| --- | --- | --- | --- |
| PC 1280 × 720 | [Before](pc-before.png) | [After](pc-after.png) | [0.44%](pc-diff.png) |
| 터치 / Touch 390 × 844 | [Before](mobile-before.png) | [After](mobile-after.png) | [0.82%](mobile-diff.png) |

- Before (origin/main) 4579af66c6cb9b581cbadf93ed5685ca6ac0c333
- After 2acadf36f3247c58361303b2325965e604770960

두 화면 모두 npm run ui:visual, Chromium, ko-KR, Asia/Seoul, 배율 1로 비교했다. 실제 역 자료와 노선도 DOM을 불러오고 현재 역을 부산역으로 고정했다. 전체 게임의 3D 장면과 실기기는 비교 대상에서 제외했다.

Both views use npm run ui:visual in Chromium with ko-KR, Asia/Seoul and device scale 1. The isolated map loads the actual station data, markup and styles with Busan Station as the active stop. This comparison excludes the 3D scene and physical devices.
