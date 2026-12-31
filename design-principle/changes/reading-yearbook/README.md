# 군 지역 도서관의 총람 명칭과 장서 자료

도서관 이름으로 검색했을 때 기존 결과가 없으면 검증된 공식 별칭 14개와 대조합니다. 예를 들어 경상남도교육청 거창도서관은 기존 거창도서관의 지도 핀과 기준일을 그대로 사용합니다. 다른 14곳은 2026년 1월 1일 기준 열람석 2,010석과 인쇄 도서자료 939,297권을 추가했습니다. 해당 위치의 표준자료는 2023년 또는 2024년 기준이므로 거리, 위치 표시, 이동과 버스 안내를 제공하지 않습니다. 현재 운영, 대출과 잔여 좌석은 확인되지 않았습니다.

[문화체육관광부 2026 전국 문화기반시설 총람](https://www.mcst.go.kr/site/s_policy/dept/deptView.jsp?pDataCD=0417000000&pSeq=2208&pType=02)의 명칭과 장서, 열람석 자료를 [공공누리 제1유형](https://www.kogl.or.kr/info/licenseType1.do) 출처표시 조건에 따라 발췌했습니다. [전국도서관표준데이터](https://www.data.go.kr/data/15013109/fileData.do)와 대조한 절차와 한계는 [검증 방법](https://github.com/yj-yu/koreaworld-rpg/blob/0cc26df179aeb1cdc6c7d3130c0d9e8cc3fe7748/scripts/journey/READING-YEARBOOK.md)에 정리했습니다.

## Mobile comparison

Desktop Chromium with touch and a 360 x 680 viewport. Each language uses four fresh contexts per revision in AB BA AB BA order. Twenty opens and closes are followed by one active view in Gangwon. Each of the next 24 province switches loads Gyeongnam, Gyeonggi or Gangwon, then searches for the first visible title in Korean or library in English, followed by an official Korean name. Each version makes 45 provincial file requests per context. No library file is requested before opening. Seven provincial files grew by at most 187 gzip bytes each.

Median and nearest-rank p95 include layout and exclude presentation. Forced GC precedes heap samples. The yearbook search has no match before and one card after. Closing is measured after the final switch.

### Korean

| Action | Before p50 / p95 ms | After p50 / p95 ms |
|---|---:|---:|
| Open library directory | 30.800 / 36.300 | 31.400 / 33.400 |
| Reopen | 4.200 / 5.300 | 4.100 / 4.900 |
| Province switch | 2.800 / 4.300 | 2.750 / 4.200 |
| First search | 0.200 / 0.600 | 0.200 / 0.600 |
| Yearbook query | 0.100 / 0.500 | 0.200 / 1.000 |

| State | Before heap B | After heap B | Paired growth from idle B |
|---|---:|---:|---:|
| idle | 1,472,392.0 | 1,473,948.0 | +0.0 |
| warm | 1,764,436.0 | 1,788,992.0 | +23,000.0 |
| active | 1,777,672.0 | 1,805,446.0 | +26,218.0 |
| turn3 | 1,824,320.0 | 1,844,058.0 | +18,182.0 |
| turn12 | 1,866,860.0 | 1,863,742.0 | +954.0 |
| turn24 | 2,129,870.0 | 2,170,762.0 | +38,502.0 |
| closed | 2,107,452.0 | 2,135,292.0 | +26,284.0 |

### English

| Action | Before p50 / p95 ms | After p50 / p95 ms |
|---|---:|---:|
| Open library directory | 29.850 / 32.400 | 28.850 / 29.600 |
| Reopen | 4.900 / 7.000 | 4.700 / 5.700 |
| Province switch | 3.400 / 4.700 | 3.400 / 4.900 |
| First search | 0.900 / 3.300 | 0.950 / 3.500 |
| Yearbook query | 0.100 / 1.000 | 0.200 / 1.000 |

| State | Before heap B | After heap B | Paired growth from idle B |
|---|---:|---:|---:|
| idle | 7,667,352.0 | 7,668,814.0 | +0.0 |
| warm | 8,129,152.0 | 8,153,530.0 | +22,916.0 |
| active | 8,144,570.0 | 8,169,224.0 | +23,298.0 |
| turn3 | 8,297,978.0 | 8,302,680.0 | +3,092.0 |
| turn12 | 8,751,118.0 | 8,760,406.0 | +8,084.0 |
| turn24 | 8,711,592.0 | 8,755,962.0 | +42,950.0 |
| closed | 8,683,876.0 | 8,713,006.0 | +27,646.0 |

Cost: +0 draws, +0 triangles, +0 ms recurring JS, +0.028 MB retained after GC (higher of the two language medians).

## 화면 비교 / Visual comparison

Before 8b21931c08ea92353d992ff528b2785e1a4ec46d, after 0cc26df179aeb1cdc6c7d3130c0d9e8cc3fe7748. Desktop 1280 x 720 and touch 360 x 680. Pyeongchang has a holdings-only card. Geochang keeps the existing actions. Agency and Yangpyeong queries reach the original library under its official name.

| View | Before | After | Diff |
|---|---|---|---|
| pyeongchang-ko pc | ![pyeongchang-ko pc before](pyeongchang-ko/pc-before.png) | ![pyeongchang-ko pc after](pyeongchang-ko/pc-after.png) | ![pyeongchang-ko pc diff](pyeongchang-ko/pc-diff.png) |
| pyeongchang-ko mobile | ![pyeongchang-ko mobile before](pyeongchang-ko/mobile-before.png) | ![pyeongchang-ko mobile after](pyeongchang-ko/mobile-after.png) | ![pyeongchang-ko mobile diff](pyeongchang-ko/mobile-diff.png) |
| pyeongchang-en pc | ![pyeongchang-en pc before](pyeongchang-en/pc-before.png) | ![pyeongchang-en pc after](pyeongchang-en/pc-after.png) | ![pyeongchang-en pc diff](pyeongchang-en/pc-diff.png) |
| pyeongchang-en mobile | ![pyeongchang-en mobile before](pyeongchang-en/mobile-before.png) | ![pyeongchang-en mobile after](pyeongchang-en/mobile-after.png) | ![pyeongchang-en mobile diff](pyeongchang-en/mobile-diff.png) |
| geochang-ko pc | ![geochang-ko pc before](geochang-ko/pc-before.png) | ![geochang-ko pc after](geochang-ko/pc-after.png) | ![geochang-ko pc diff](geochang-ko/pc-diff.png) |
| geochang-ko mobile | ![geochang-ko mobile before](geochang-ko/mobile-before.png) | ![geochang-ko mobile after](geochang-ko/mobile-after.png) | ![geochang-ko mobile diff](geochang-ko/mobile-diff.png) |
| geochang-en pc | ![geochang-en pc before](geochang-en/pc-before.png) | ![geochang-en pc after](geochang-en/pc-after.png) | ![geochang-en pc diff](geochang-en/pc-diff.png) |
| geochang-en mobile | ![geochang-en mobile before](geochang-en/mobile-before.png) | ![geochang-en mobile after](geochang-en/mobile-after.png) | ![geochang-en mobile diff](geochang-en/mobile-diff.png) |
| agency-ko pc | ![agency-ko pc before](agency-ko/pc-before.png) | ![agency-ko pc after](agency-ko/pc-after.png) | ![agency-ko pc diff](agency-ko/pc-diff.png) |
| agency-ko mobile | ![agency-ko mobile before](agency-ko/mobile-before.png) | ![agency-ko mobile after](agency-ko/mobile-after.png) | ![agency-ko mobile diff](agency-ko/mobile-diff.png) |
| agency-en pc | ![agency-en pc before](agency-en/pc-before.png) | ![agency-en pc after](agency-en/pc-after.png) | ![agency-en pc diff](agency-en/pc-diff.png) |
| agency-en mobile | ![agency-en mobile before](agency-en/mobile-before.png) | ![agency-en mobile after](agency-en/mobile-after.png) | ![agency-en mobile diff](agency-en/mobile-diff.png) |
| yangpyeong-ko pc | ![yangpyeong-ko pc before](yangpyeong-ko/pc-before.png) | ![yangpyeong-ko pc after](yangpyeong-ko/pc-after.png) | ![yangpyeong-ko pc diff](yangpyeong-ko/pc-diff.png) |
| yangpyeong-ko mobile | ![yangpyeong-ko mobile before](yangpyeong-ko/mobile-before.png) | ![yangpyeong-ko mobile after](yangpyeong-ko/mobile-after.png) | ![yangpyeong-ko mobile diff](yangpyeong-ko/mobile-diff.png) |
| yangpyeong-en pc | ![yangpyeong-en pc before](yangpyeong-en/pc-before.png) | ![yangpyeong-en pc after](yangpyeong-en/pc-after.png) | ![yangpyeong-en pc diff](yangpyeong-en/pc-diff.png) |
| yangpyeong-en mobile | ![yangpyeong-en mobile before](yangpyeong-en/mobile-before.png) | ![yangpyeong-en mobile after](yangpyeong-en/mobile-after.png) | ![yangpyeong-en mobile diff](yangpyeong-en/mobile-diff.png) |
