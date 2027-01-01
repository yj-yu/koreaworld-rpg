# 지역 공연과 축제 기록에서 보는 문화공간

시군구를 고르고 문화공간 기록을 누르면 전시실, 방음 연습실 등 기록된 공간과 공연장별 객석 수를 볼 수 있습니다. 평창문화예술회관의 중공연장은 373석, 소공연장은 180석입니다. 기존 월별 행사 통계를 바꾸지 않고 홍천군 등 월별 자료가 없는 6곳도 조회할 수 있습니다. 자료가 없는 달의 수치나 새 이동 지점은 만들지 않았습니다.

[문화체육관광부 2026 전국 문화기반시설 총람](https://www.mcst.go.kr/site/s_policy/dept/deptView.jsp?pDataCD=0417000000&pSeq=2208&pType=02)의 2026년 1월 1일 기준 시설 명세를 발췌하고 시도별로 정리했습니다. [공공누리 제1유형](https://www.kogl.or.kr/info/licenseType1.do) 출처표시 조건을 따릅니다. 180개 시군구 457곳 중 156곳이 73개 군에 있습니다. 실제 행사장, 현재 운영 여부, 대관 가능 여부는 확인되지 않았습니다. [Source details and verification](https://github.com/yj-yu/koreaworld-rpg/blob/9e245aa9239631b7215bef2a7f31230269fc69ed/scripts/journey/culture-spaces/README.md).

## Mobile comparison

Local fixture in desktop Chromium emulating a 360 x 680 touch viewport. Four fresh contexts per language and revision in AB BA AB BA order. Timings include layout and exclude presentation. The first open includes initial style loads. Values use median and nearest-rank p95. Heap and counters use medians after forced GC.

Twenty ordinary opens, then one active view, read 21 calendar responses per context and no cultural space files. The optional action loads two modules on demand, then one regional JSON file per uncached district. The current dialog retains only three filtered districts. The largest file is 4,230 bytes decoded and 1,280 bytes gzip. Twenty-four optional lookups rotated between Pyeongchang, Yongin and Jeju City. Revisits and paging made no additional requests. Turn measurements follow collapsing the results. The final measurement follows closing the calendar.

### Korean

| Action | Before p50 / p95 ms | After p50 / p95 ms |
|---|---:|---:|
| First calendar open | 24.50 / 29.70 | 21.85 / 23.90 |
| Reopen calendar | 5.30 / 6.20 | 4.50 / 5.20 |
| Pyeongchang spaces | n/a | 0.60 / 9.40 |
| Yongin spaces | n/a | 0.60 / 3.40 |
| Jeju City spaces | n/a | 0.50 / 2.50 |
| Next page in Jeju City | n/a | 0.15 / 1.20 |

| Version | State | JS heap B | DOM nodes | Listeners |
|---|---|---:|---:|---:|
| Before | idle | 1,476,996.0 | 20.0 | 13.0 |
| Before | warm | 1,692,540.0 | 20.0 | 13.0 |
| Before | active | 1,745,752.0 | 362.0 | 34.0 |
| Before | closed | 1,692,548.0 | 20.0 | 13.0 |
| After | idle | 1,478,660.0 | 20.0 | 13.0 |
| After | warm | 1,701,332.0 | 20.0 | 13.0 |
| After | active | 1,753,460.0 | 371.0 | 36.0 |
| After | turn3 | 1,936,876.0 | 268.0 | 34.0 |
| After | turn12 | 1,963,440.0 | 268.0 | 34.0 |
| After | turn24 | 1,989,116.0 | 268.0 | 34.0 |
| After | closed | 1,886,212.0 | 20.0 | 13.0 |

Median paired heap change from idle after 20 calendar opens was +7,128.0 B. After optional browsing and closing the calendar it was +192,000.0 B.

### English

| Action | Before p50 / p95 ms | After p50 / p95 ms |
|---|---:|---:|
| First calendar open | 23.15 / 27.60 | 23.20 / 24.70 |
| Reopen calendar | 5.20 / 6.20 | 4.50 / 5.20 |
| Pyeongchang spaces | n/a | 0.60 / 7.90 |
| Yongin spaces | n/a | 0.65 / 3.10 |
| Jeju City spaces | n/a | 0.50 / 3.80 |
| Next page in Jeju City | n/a | 0.20 / 1.10 |

| Version | State | JS heap B | DOM nodes | Listeners |
|---|---|---:|---:|---:|
| Before | idle | 7,671,880.0 | 20.0 | 13.0 |
| Before | warm | 8,038,652.0 | 20.0 | 13.0 |
| Before | active | 8,088,360.0 | 362.0 | 34.0 |
| Before | closed | 8,038,700.0 | 20.0 | 13.0 |
| After | idle | 7,673,308.0 | 20.0 | 13.0 |
| After | warm | 8,047,676.0 | 20.0 | 13.0 |
| After | active | 8,101,428.0 | 371.0 | 36.0 |
| After | turn3 | 8,337,764.0 | 268.0 | 34.0 |
| After | turn12 | 8,371,564.0 | 268.0 | 34.0 |
| After | turn24 | 8,392,968.0 | 268.0 | 34.0 |
| After | closed | 8,290,004.0 | 20.0 | 13.0 |

Median paired heap change from idle after 20 calendar opens was +7,620.0 B. After optional browsing and closing the calendar it was +249,648.0 B.

Cost: +0 draws, +0 triangles, +0 ms recurring JS, +0.250 MB retained after GC (larger of the two language medians).

## 화면 비교 / Visual comparison

Before bb1cc03f68eb6e60d08c8f806109946594f02b5f, after 9e245aa9239631b7215bef2a7f31230269fc69ed. Chrome with a fixed clock of noon KST on 29 December 2026. The same fixture selects Pyeongchang on desktop 1280 x 720 and touch 360 x 680 in both languages. The hall view opens the space records. Hongcheon County has no monthly series, so its previous view remains on Pyeongchang. The last pair compares Jeju City's calendar with the second page of its records.

| View | Before | After | Diff |
|---|---|---|---|
| calendar-ko pc | ![calendar-ko pc before](calendar-ko/pc-before.png) | ![calendar-ko pc after](calendar-ko/pc-after.png) | ![calendar-ko pc diff](calendar-ko/pc-diff.png) |
| calendar-ko mobile | ![calendar-ko mobile before](calendar-ko/mobile-before.png) | ![calendar-ko mobile after](calendar-ko/mobile-after.png) | ![calendar-ko mobile diff](calendar-ko/mobile-diff.png) |
| calendar-en pc | ![calendar-en pc before](calendar-en/pc-before.png) | ![calendar-en pc after](calendar-en/pc-after.png) | ![calendar-en pc diff](calendar-en/pc-diff.png) |
| calendar-en mobile | ![calendar-en mobile before](calendar-en/mobile-before.png) | ![calendar-en mobile after](calendar-en/mobile-after.png) | ![calendar-en mobile diff](calendar-en/mobile-diff.png) |
| hall-ko pc | ![hall-ko pc before](hall-ko/pc-before.png) | ![hall-ko pc after](hall-ko/pc-after.png) | ![hall-ko pc diff](hall-ko/pc-diff.png) |
| hall-ko mobile | ![hall-ko mobile before](hall-ko/mobile-before.png) | ![hall-ko mobile after](hall-ko/mobile-after.png) | ![hall-ko mobile diff](hall-ko/mobile-diff.png) |
| hall-en pc | ![hall-en pc before](hall-en/pc-before.png) | ![hall-en pc after](hall-en/pc-after.png) | ![hall-en pc diff](hall-en/pc-diff.png) |
| hall-en mobile | ![hall-en mobile before](hall-en/mobile-before.png) | ![hall-en mobile after](hall-en/mobile-after.png) | ![hall-en mobile diff](hall-en/mobile-diff.png) |
| county-ko pc | ![county-ko pc before](county-ko/pc-before.png) | ![county-ko pc after](county-ko/pc-after.png) | ![county-ko pc diff](county-ko/pc-diff.png) |
| county-ko mobile | ![county-ko mobile before](county-ko/mobile-before.png) | ![county-ko mobile after](county-ko/mobile-after.png) | ![county-ko mobile diff](county-ko/mobile-diff.png) |
| county-en pc | ![county-en pc before](county-en/pc-before.png) | ![county-en pc after](county-en/pc-after.png) | ![county-en pc diff](county-en/pc-diff.png) |
| county-en mobile | ![county-en mobile before](county-en/mobile-before.png) | ![county-en mobile after](county-en/mobile-after.png) | ![county-en mobile diff](county-en/mobile-diff.png) |
| paging-ko pc | ![paging-ko pc before](paging-ko/pc-before.png) | ![paging-ko pc after](paging-ko/pc-after.png) | ![paging-ko pc diff](paging-ko/pc-diff.png) |
| paging-ko mobile | ![paging-ko mobile before](paging-ko/mobile-before.png) | ![paging-ko mobile after](paging-ko/mobile-after.png) | ![paging-ko mobile diff](paging-ko/mobile-diff.png) |
| paging-en pc | ![paging-en pc before](paging-en/pc-before.png) | ![paging-en pc after](paging-en/pc-after.png) | ![paging-en pc diff](paging-en/pc-diff.png) |
| paging-en mobile | ![paging-en mobile before](paging-en/mobile-before.png) | ![paging-en mobile after](paging-en/mobile-after.png) | ![paging-en mobile diff](paging-en/mobile-diff.png) |
