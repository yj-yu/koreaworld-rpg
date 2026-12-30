# 시군구 검색 결과 넘기기 / District results

- Before `0c908c9f3bd989b269177565c3d2608440c13517`
- After `f242bcfb23742cfb9567a07d604e2350c4d504c3`

지역 탐색에서 전남광주, 신안군, 섬을 차례로 선택한 첫 화면입니다. 홍도 근처에서 같은 14개 결과가 보입니다.
이제 다음을 눌러 나머지 섬을 찾고 이전을 눌러 돌아올 수 있습니다.
Chromium의 한국어 지역 탐색 테스트 환경에서 검색창만 분리했습니다.
실기기나 전체 게임의 배경은 비교하지 않았습니다.

The Korean regional browser fixture opens the Shinan island list near Hongdo.
The first 14 matches stay in place. Next opens the remaining results in batches and Previous returns to earlier matches.
The comparison isolates the search modal in Chromium. It excludes the surrounding game and physical devices.

| 화면 / View | 변경 전 / Before | 변경 후 / After | 차이 / Diff |
|---|---|---|---|
| PC 1280 x 800 | ![Before](pc-before.png) | ![After](pc-after.png) | ![Diff](pc-diff.png) |
| Mobile 360 x 740 | ![Before](mobile-before.png) | ![After](mobile-after.png) | ![Diff](mobile-diff.png) |
