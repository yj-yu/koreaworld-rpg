# 지역 착한가격 메뉴 퍼즐 / Good Price menu puzzle

도시 도장의 오늘과 지역 탐방에서 시도와 시군구를 고르고 업소명, 메뉴, 업종과 가격으로 검색합니다. 지역 안의 카드 두 장을 골라 목표 금액을 맞춥니다. 같은 합계를 만드는 다른 해답도 인정하고 목록으로 돌아오면 검색 조건을 유지합니다.

[행정안전부 착한가격업소 현황](https://www.data.go.kr/data/3045247/fileData.do) 2026년 3분기 공개 자료입니다. 서울을 제외한 음식점과 제과점 8,207행 중 메뉴 누락 285행, 500원 미만 제외 후 빈 기록 한 행, 중복 한 행을 뺐습니다. [이용허락범위 제한 없음](https://www.data.go.kr/catalog/3045247/fileData.json)입니다. 205개 시군구 7,920행에 가격 16,653건, 군 지역만 82군 1,611행입니다. 주소와 연락처는 넣지 않았습니다.

Pick a district to compare historical menu prices and play a two-card budget game. The original Korean names preserve conditions and portions. Prices and availability can change. There is no ordering or wallet action.

한 번에 메뉴 다섯 건만 그립니다. 지역별 파일은 최대 21,296바이트, gzip 6,700바이트입니다. 지역 선택 모듈이 내용 기반 파일 이름을 관리하고 빌드가 SHA-256 접두사를 검사합니다. 첫 HTML의 주소 목록에는 205개 메뉴 파일이 추가되지 않습니다.

## 화면 비교 / Visual comparison

Before 72a43176d0557e5943a54d7964b9e21f0290b03f, After 90f1840fd0731d76dc41c895a88b6f13b3a1ec08

`npm run ui:visual` on Chrome, Korean and English, desktop 1280×720 and touch 360×680, December 29 2026 at noon KST. The isolated fixture runs the game quest manager, dialogs, CSS and actual data on a neutral background with a fixed Today card. After shows Gangjin-gun, a red bean porridge search with a ₩7,000 cap and a two-card puzzle. The visual fixture fixes the random draw.. Before stays on the city overview where the new actions are unavailable.

| View | Before | After | Diff |
|---|---|---|---|
| overview-ko pc | ![overview-ko pc before](overview-ko/pc-before.png) | ![overview-ko pc after](overview-ko/pc-after.png) | ![overview-ko pc diff](overview-ko/pc-diff.png) |
| overview-ko mobile | ![overview-ko mobile before](overview-ko/mobile-before.png) | ![overview-ko mobile after](overview-ko/mobile-after.png) | ![overview-ko mobile diff](overview-ko/mobile-diff.png) |
| province-ko pc | ![province-ko pc before](province-ko/pc-before.png) | ![province-ko pc after](province-ko/pc-after.png) | ![province-ko pc diff](province-ko/pc-diff.png) |
| province-ko mobile | ![province-ko mobile before](province-ko/mobile-before.png) | ![province-ko mobile after](province-ko/mobile-after.png) | ![province-ko mobile diff](province-ko/mobile-diff.png) |
| record-ko pc | ![record-ko pc before](record-ko/pc-before.png) | ![record-ko pc after](record-ko/pc-after.png) | ![record-ko pc diff](record-ko/pc-diff.png) |
| record-ko mobile | ![record-ko mobile before](record-ko/mobile-before.png) | ![record-ko mobile after](record-ko/mobile-after.png) | ![record-ko mobile diff](record-ko/mobile-diff.png) |
| search-ko pc | ![search-ko pc before](search-ko/pc-before.png) | ![search-ko pc after](search-ko/pc-after.png) | ![search-ko pc diff](search-ko/pc-diff.png) |
| search-ko mobile | ![search-ko mobile before](search-ko/mobile-before.png) | ![search-ko mobile after](search-ko/mobile-after.png) | ![search-ko mobile diff](search-ko/mobile-diff.png) |
| board-ko pc | ![board-ko pc before](board-ko/pc-before.png) | ![board-ko pc after](board-ko/pc-after.png) | ![board-ko pc diff](board-ko/pc-diff.png) |
| board-ko mobile | ![board-ko mobile before](board-ko/mobile-before.png) | ![board-ko mobile after](board-ko/mobile-after.png) | ![board-ko mobile diff](board-ko/mobile-diff.png) |
| complete-ko pc | ![complete-ko pc before](complete-ko/pc-before.png) | ![complete-ko pc after](complete-ko/pc-after.png) | ![complete-ko pc diff](complete-ko/pc-diff.png) |
| complete-ko mobile | ![complete-ko mobile before](complete-ko/mobile-before.png) | ![complete-ko mobile after](complete-ko/mobile-after.png) | ![complete-ko mobile diff](complete-ko/mobile-diff.png) |
| overview-en pc | ![overview-en pc before](overview-en/pc-before.png) | ![overview-en pc after](overview-en/pc-after.png) | ![overview-en pc diff](overview-en/pc-diff.png) |
| overview-en mobile | ![overview-en mobile before](overview-en/mobile-before.png) | ![overview-en mobile after](overview-en/mobile-after.png) | ![overview-en mobile diff](overview-en/mobile-diff.png) |
| province-en pc | ![province-en pc before](province-en/pc-before.png) | ![province-en pc after](province-en/pc-after.png) | ![province-en pc diff](province-en/pc-diff.png) |
| province-en mobile | ![province-en mobile before](province-en/mobile-before.png) | ![province-en mobile after](province-en/mobile-after.png) | ![province-en mobile diff](province-en/mobile-diff.png) |
| record-en pc | ![record-en pc before](record-en/pc-before.png) | ![record-en pc after](record-en/pc-after.png) | ![record-en pc diff](record-en/pc-diff.png) |
| record-en mobile | ![record-en mobile before](record-en/mobile-before.png) | ![record-en mobile after](record-en/mobile-after.png) | ![record-en mobile diff](record-en/mobile-diff.png) |
| search-en pc | ![search-en pc before](search-en/pc-before.png) | ![search-en pc after](search-en/pc-after.png) | ![search-en pc diff](search-en/pc-diff.png) |
| search-en mobile | ![search-en mobile before](search-en/mobile-before.png) | ![search-en mobile after](search-en/mobile-after.png) | ![search-en mobile diff](search-en/mobile-diff.png) |
| board-en pc | ![board-en pc before](board-en/pc-before.png) | ![board-en pc after](board-en/pc-after.png) | ![board-en pc diff](board-en/pc-diff.png) |
| board-en mobile | ![board-en mobile before](board-en/mobile-before.png) | ![board-en mobile after](board-en/mobile-after.png) | ![board-en mobile diff](board-en/mobile-diff.png) |
| complete-en pc | ![complete-en pc before](complete-en/pc-before.png) | ![complete-en pc after](complete-en/pc-after.png) | ![complete-en pc diff](complete-en/pc-diff.png) |
| complete-en mobile | ![complete-en mobile before](complete-en/mobile-before.png) | ![complete-en mobile after](complete-en/mobile-after.png) | ![complete-en mobile diff](complete-en/mobile-diff.png) |

## 성능 / Measurements

Three fresh contexts per side, alternating order, 360×680 touch emulation on Chrome. Both sides open and close the real overview. After also performs a district lookup, search, puzzle and solution. Measurement uses local request interception, direct DOM actions and forced garbage collection. Timing excludes presentation. These are desktop browser measurements, not results from a physical phone or cellular network.

| Overview | Time (ms) | Heap above idle (B) | Feature requests |
|---|---:|---:|---:|
| Before | 23.40 | 92,880 | 0 |
| After | 21.30 | 93,220 | 0 |

Quest script gzip change +43 B. English dictionary gzip change +836 B, both against branch point 72a43176d0557e5943a54d7964b9e21f0290b03f. The following actions are new, so there is no equivalent baseline duration.

| Action | First use, median (ms) | Reopened, median (ms) |
|---|---:|---:|
| guide | 14.30 | 0.80 |
| region | 7.80 | 4.30 |
| search | 0.10 | 0.00 |
| board | 10.10 | 1.00 |
| solve | 0.20 | 0.10 |

| Version | State | Heap (B) | Nodes | Listeners |
|---|---|---:|---:|---:|
| Before | home | 3,487,948 | 53 | 28 |
| Before | start | 3,580,828 | 143 | 42 |
| Before | loaded | 3,706,532 | 56 | 28 |
| Before | closed | 3,706,776 | 56 | 28 |
| Before | turn8 | 3,720,136 | 56 | 28 |
| Before | turn16 | 3,720,764 | 56 | 28 |
| Before | turn32 | 3,722,396 | 56 | 28 |
| Before | turn48 | 3,722,468 | 56 | 28 |
| Before | turn64 | 3,722,492 | 56 | 28 |
| After | home | 3,487,964 | 53 | 28 |
| After | start | 3,581,184 | 145 | 43 |
| After | loaded | 3,857,092 | 625 | 64 |
| After | closed | 3,854,140 | 56 | 28 |
| After | turn8 | 3,950,712 | 56 | 28 |
| After | turn16 | 3,960,908 | 56 | 28 |
| After | turn32 | 4,245,004 | 56 | 28 |
| After | turn48 | 4,247,196 | 56 | 28 |
| After | turn64 | 4,249,036 | 56 | 28 |

Median of paired changes from each context's idle state after first close +147,348 B, after 64 reopens +526,528 B. Loaded JavaScript modules can remain resident. The dialogs remove their DOM and cancel pending loads on close. There is no update loop or renderer registration.

Cost: +0 draws, +0 triangles, +0 ms per frame, +0.527 MB retained post-GC after 64 reopens.

### 반복한 목록 열기 / Repeated overview

The individual first timings can vary with browser startup and host scheduling. A separate control in these contexts opens and closes the overview 32 times before the new feature is used. It forces layout by reading the first action row. It does not wait for presentation. The opt-in module and data are still not requested during this control.

| Version | Warm p50 (ms) | Warm p95 (ms) | Heap above idle after 32 closes (B) |
|---|---:|---:|---:|
| Before | 0.80 | 1.20 | 218,584 |
| After | 0.80 | 1.10 | 219,036 |

## 검증 / Checks

- The 320px Korean and English test opens the real directory, retries after a failed request, changes district under delayed loading, filters prices, solves a two-card budget and leaves without a wallet charge. A first English visual run showed the selected province label cut short. Each geographic selector now gets a full line on narrow screens. The repeated 320px test asserts their widths, and the 360px captures show the complete province name.
- Reproduced the 205 district pages with `python -B -X utf8 scripts/local-meals/bake.py --download --check`. Passed `python -B -X utf8 tests/local-meals-source.py`, `node tests/local-meals.mjs`, `node tests/local-meals-ui.mjs`, `node tests/data-contracts.mjs` (3,976 JSON files, 2,624 ARCH headers) and `node tests/i18n-coverage.mjs` (32,860 Korean strings).
- The dialog fetches one district at a time. The data pages are absent from the initial page version table. At the 32nd and 64th measured closes, median JS heap differed by 4,032 B on the feature side, with 56 nodes and 28 listeners both times. Browser timing resolution can round short actions to 0.00 ms.

- Against 72a43176d055, npm run ci:plan selected 73 tests. npm run perf:quick, npm run ci:related (73/73 including module versions, no retries or skips), npm run ui:verify (KO and EN) and npm run smoke (49 frames and zero console errors) passed.
