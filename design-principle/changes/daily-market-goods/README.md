# 상설시장 품목 찾기 / Permanent markets by product

Before 272d602d902514a0f06df258e78230b3124ab486, After 631a0385f18adbeacb1adb7e1c4995bb5c0d4761

장날 찾기에서 상설시장 찾기를 선택하면 가까운 시장부터 지도에 표시하거나 이동할 수 있습니다. 시도 한 곳을 고른 뒤 시군구와 시장명으로 찾거나, 농산물과 가공식품처럼 두 품목을 모두 취급하는 시장을 찾을 수 있습니다. 오일장 일정과 노점, 여권 도장, 소지품은 바뀌지 않습니다. 실제 영업일과 재고는 현지에서 확인하세요.

[소상공인시장진흥공단 전국전통시장표준데이터](https://www.data.go.kr/data/15012894/standard.do)의 2026년 11월 9일 기록과 기존 서울 밖 시장 좌표 1,190개를 대조했습니다. 유형이 상설장이고 개설 주기가 매일인 820곳 중 좌표 중복 14곳, 행정구역 미확정 1곳, 지면 판정 실패 3곳, 기존 행사와 가까운 14곳을 제외했습니다. 153개 시군구 788곳을 수록했고, 그중 25개 군에 48곳이 있습니다.

The calendar now offers a separate directory of 788 registered permanent markets across 153 districts. Select a province, filter by district, type a name in Korean or English or choose two product groups to find markets listing both. Map actions use existing game navigation. The directory does not create a five-day market, grant a stamp, or promise current opening hours or stock. See docs/PERMANENT-MARKETS.md for sources, exclusions and reproduction steps.

## 화면 비교 / Screen comparison

금산군에 같은 위치를 지정했습니다. 이전 버전에는 상설시장 화면이 없어 장날 찾기 화면을 기준으로 비교합니다. 충남을 선택한 뒤 금산군과 품목 두 가지를 고릅니다.

The real directory runs on a neutral background at 36.100468 N, 127.499057 E. Before stays on the five-day calendar for steps it does not support. The new screens show the province chooser, Chungnam and the two-product result in Geumsan. The calendar clock is fixed to 29 December 2026, noon KST. Desktop Chrome at 1280×720 and simulated touch at 360×680.

| View | Before | After | Diff |
|---|---|---|---|
| fair-ko pc | ![fair-ko pc before](fair-ko/pc-before.png) | ![fair-ko pc after](fair-ko/pc-after.png) | ![fair-ko pc diff](fair-ko/pc-diff.png) |
| fair-ko mobile | ![fair-ko mobile before](fair-ko/mobile-before.png) | ![fair-ko mobile after](fair-ko/mobile-after.png) | ![fair-ko mobile diff](fair-ko/mobile-diff.png) |
| chooser-ko pc | ![chooser-ko pc before](chooser-ko/pc-before.png) | ![chooser-ko pc after](chooser-ko/pc-after.png) | ![chooser-ko pc diff](chooser-ko/pc-diff.png) |
| chooser-ko mobile | ![chooser-ko mobile before](chooser-ko/mobile-before.png) | ![chooser-ko mobile after](chooser-ko/mobile-after.png) | ![chooser-ko mobile diff](chooser-ko/mobile-diff.png) |
| products-ko pc | ![products-ko pc before](products-ko/pc-before.png) | ![products-ko pc after](products-ko/pc-after.png) | ![products-ko pc diff](products-ko/pc-diff.png) |
| products-ko mobile | ![products-ko mobile before](products-ko/mobile-before.png) | ![products-ko mobile after](products-ko/mobile-after.png) | ![products-ko mobile diff](products-ko/mobile-diff.png) |
| basket-ko pc | ![basket-ko pc before](basket-ko/pc-before.png) | ![basket-ko pc after](basket-ko/pc-after.png) | ![basket-ko pc diff](basket-ko/pc-diff.png) |
| basket-ko mobile | ![basket-ko mobile before](basket-ko/mobile-before.png) | ![basket-ko mobile after](basket-ko/mobile-after.png) | ![basket-ko mobile diff](basket-ko/mobile-diff.png) |
| fair-en pc | ![fair-en pc before](fair-en/pc-before.png) | ![fair-en pc after](fair-en/pc-after.png) | ![fair-en pc diff](fair-en/pc-diff.png) |
| fair-en mobile | ![fair-en mobile before](fair-en/mobile-before.png) | ![fair-en mobile after](fair-en/mobile-after.png) | ![fair-en mobile diff](fair-en/mobile-diff.png) |
| chooser-en pc | ![chooser-en pc before](chooser-en/pc-before.png) | ![chooser-en pc after](chooser-en/pc-after.png) | ![chooser-en pc diff](chooser-en/pc-diff.png) |
| chooser-en mobile | ![chooser-en mobile before](chooser-en/mobile-before.png) | ![chooser-en mobile after](chooser-en/mobile-after.png) | ![chooser-en mobile diff](chooser-en/mobile-diff.png) |
| products-en pc | ![products-en pc before](products-en/pc-before.png) | ![products-en pc after](products-en/pc-after.png) | ![products-en pc diff](products-en/pc-diff.png) |
| products-en mobile | ![products-en mobile before](products-en/mobile-before.png) | ![products-en mobile after](products-en/mobile-after.png) | ![products-en mobile diff](products-en/mobile-diff.png) |
| basket-en pc | ![basket-en pc before](basket-en/pc-before.png) | ![basket-en pc after](basket-en/pc-after.png) | ![basket-en pc diff](basket-en/pc-diff.png) |
| basket-en mobile | ![basket-en mobile before](basket-en/mobile-before.png) | ![basket-en mobile after](basket-en/mobile-after.png) | ![basket-en mobile diff](basket-en/mobile-diff.png) |

## 측정 / Measurements

상설시장 화면을 열기 전에는 관련 모듈과 시도별 파일 요청이 없었습니다. 시도를 선택한 뒤에만 해당 지역 자료를 불러오며 최대 여섯 곳을 표시합니다.

Chrome touch emulation, 360×680, direct DOM clicks over loopback with request interception. Medians of three fresh contexts per side in alternating order. The calendar time includes initial module and data fetches. Heap is collected after forced GC. These measurements include compilation and are not hardware timings on a physical phone.

| Five-day calendar | First results incl. Playwright wait (ms) | Heap increase (B) | Permanent market requests |
|---|---:|---:|---:|
| before | 42 | 463,376 | 0 |
| after | 41 | 381,052 | 0 |

Cost: One province per selection, up to 2,929 B gzipped. Opening the new directory and selecting Busan took 16 ms. The net change was 117,964 B of JS heap compared with the calendar, after the previous dialog closed. No new work per frame.

The baseline closes and reopens the calendar. The new view opens Busan and returns to the calendar. Both finish each visit on the same list. The additional button stays in the calendar. New code loaded on demand remains available to the browser. Heap may rise while the browser compiles the modules. From visits 36 to 72 the median change was 45,376 B on the new path. Teardown closes the calendar after the last visit. The samples measure retained memory, not peak allocations.

| Calendar | Visits | Heap (B) | Nodes | Listeners |
|---|---|---:|---:|---:|
| before | start | 1,908,992 | 350 | 34 |
| before | closed | 1,978,024 | 350 | 34 |
| before | turn6 | 2,004,860 | 350 | 34 |
| before | turn18 | 2,037,328 | 350 | 34 |
| before | turn36 | 2,319,556 | 350 | 34 |
| before | turn54 | 2,342,212 | 350 | 34 |
| before | turn72 | 2,350,200 | 350 | 34 |
| before | teardown | 2,143,544 | 19 | 13 |
| after | start | 1,826,668 | 352 | 35 |
| after | closed | 1,934,416 | 352 | 35 |
| after | turn6 | 2,022,764 | 352 | 35 |
| after | turn18 | 2,062,320 | 352 | 35 |
| after | turn36 | 2,332,584 | 352 | 35 |
| after | turn54 | 2,374,168 | 352 | 35 |
| after | turn72 | 2,379,456 | 352 | 35 |
| after | teardown | 2,255,688 | 19 | 13 |

첫 장날 목록에서 수집한 힙 증가분은 463,376 B에서 381,052 B로 줄었습니다. 화면을 닫은 뒤에는 두 버전 모두 DOM 노드 19개, 이벤트 리스너 13개가 남았습니다. 상설시장 경로까지 실행한 경우 72회 후 닫았을 때의 힙 중앙값은 기존 달력만 연 경우보다 112,144 B 컸습니다.

In the three heap trials, Playwright waited for the result selector after the opening promise resolved. The median including this extra wait was 1 ms lower. A separate test with 12 fresh contexts per version in alternating order used performance.now() inside the page, timing from calling the directory through the first rendered result in the DOM. The median changed from 32.55 to 32.20 ms. The first text filter took 0.30 ms both times. The second was 0.10 ms on both. This times JavaScript up to DOM updates, excluding screen paint and phone network conditions.

## 검증 / Verification

소상공인시장진흥공단 자료를 다시 받아 기존 시장 1,190개와 대조하고 16개 시도별 파일을 모두 재생성해 검증했습니다. 이름과 지역명을 각각 정규화한 후 합쳐 한 줄로 보관합니다. 첫 검색 입력에서의 문자열 생성을 피하고 한영 검색 키 2,154개가 이전과 일치함을 확인했습니다.

The source and page checks include a fresh SEMAS comparison, shared-pin and event exclusions, district and terrain checks and all province outputs. A 320×640 touch test covers Korean and English, an interrupted province request, retry, combined filters, stale cards, immediate reopening, map marking and travel.

The final key builder first normalizes individual display fields and then joins them. In a separate comparison against the initial PR, this restored the first query from 0.70 to 0.30 ms. The initial calendar heap increase was 51,024 B larger than the lazy-key version, still below the original calendar. After 72 visits teardown heap was 8,204 B higher than the lazy version. All 2,154 Korean and English keys matched across 289 five-day and 788 permanent market records.

The screenshots compare 272d602d with 631a0385. The subsequent a42eeed2 change affects matching and its tests only. The new measurements above use a42eeed2. The updated code passed the two market datasets, the directory UI, calendar passport, mobile touch and bilingual key comparison. The broader checks below refer to the original build.

The production build and perf:quick ran from bf50b10f on 272d602d. Only tests/data-contracts.mjs changed before ci:related, which included the shared township and sports checks from fe8ba22d and all 16 new catalog pages. All 15 selected checks passed, including market UI, sports and 3,062 JSON contracts. English coverage, ui:verify for both languages and boot smoke passed. The memory and timing comparison used 272d602d as its baseline. The Before revision above identifies the screen captures.
