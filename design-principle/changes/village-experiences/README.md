# 체험마을 찾기 / Find a village experience

Before 407efac59906587c605f0f7e385f363db4aa88d6, After 9d06d0b1b6a1c0a8c999eae2d90ebc56762ebc73

산지 장터에서 체험마을 찾기를 누르고 시도를 고릅니다. 시군구와 활동을 함께 선택해 가까운 순으로 체험마을을 보거나 게임 지도에 대표 지점을 표시할 수 있습니다. 1,079곳은 복수 분류에서 찾을 수 있습니다. 도착 확인은 버튼을 누른 순간 대표 지점에서 170m 안에 있는 도보 인물만 인정합니다. 실제 체험이나 영업 여부를 보장하지 않습니다.

[전국농어촌체험휴양마을표준데이터](https://www.data.go.kr/data/15013113/standard.do)의 2026년 9월 기준 프로그램 구분을 마을명과 좌표에 연결했습니다. 16개 시도, 158개 시군구의 1,242곳 중 81개 군에 758곳이 있습니다. 운영자명이나 전화번호는 보관하지 않습니다. 분류를 판정할 수 없는 3곳과 구역을 확정하지 못한 14곳은 안내에서 제외했습니다.

From the Produce tab, choose a region and filter by district and activity. All matching activity categories are shown. The map uses the portal's representative point. Check arrival reads the current character's position on foot. No ticket, reward, teleport or save operation is involved.

The guide uses the September 2026 Korea Public Data Portal snapshot. The source terms allow reuse. A checksum ties categories to the existing reviewed coordinates. The district join uses SGIS boundaries via vuski/admdongkor. See docs/VILLAGE-PROGRAMS.md for the source, exclusion rules, attribution and reproduction.

## 화면 대조 / Screen comparison

실제 게임의 휴대폰을 별도 화면에서 열고 강원 고성군 거진어촌체험휴양마을 좌표와 시각을 고정했습니다. 기존 화면에는 체험마을 목록이 없어 해당 단계의 비교 기준은 진입 전 산지 장터입니다.

The fixture opens the game's createPhone on a neutral background at 10:30 near the Geojin Fishing Village marker. Both sides use the same viewport, position, language and time. For the new selector and arrival views, Before shows the last available screen, the Produce tab. Chrome desktop 1280×720 and touch 360×680. The market and guide comparisons use the same fixed player position at every step.

| View | Before | After | Diff |
|---|---|---|---|
| market-ko pc | ![market-ko pc before](market-ko/pc-before.png) | ![market-ko pc after](market-ko/pc-after.png) | ![market-ko pc diff](market-ko/pc-diff.png) |
| market-ko mobile | ![market-ko mobile before](market-ko/mobile-before.png) | ![market-ko mobile after](market-ko/mobile-after.png) | ![market-ko mobile diff](market-ko/mobile-diff.png) |
| province-ko pc | ![province-ko pc before](province-ko/pc-before.png) | ![province-ko pc after](province-ko/pc-after.png) | ![province-ko pc diff](province-ko/pc-diff.png) |
| province-ko mobile | ![province-ko mobile before](province-ko/mobile-before.png) | ![province-ko mobile after](province-ko/mobile-after.png) | ![province-ko mobile diff](province-ko/mobile-diff.png) |
| arrival-ko pc | ![arrival-ko pc before](arrival-ko/pc-before.png) | ![arrival-ko pc after](arrival-ko/pc-after.png) | ![arrival-ko pc diff](arrival-ko/pc-diff.png) |
| arrival-ko mobile | ![arrival-ko mobile before](arrival-ko/mobile-before.png) | ![arrival-ko mobile after](arrival-ko/mobile-after.png) | ![arrival-ko mobile diff](arrival-ko/mobile-diff.png) |
| market-en pc | ![market-en pc before](market-en/pc-before.png) | ![market-en pc after](market-en/pc-after.png) | ![market-en pc diff](market-en/pc-diff.png) |
| market-en mobile | ![market-en mobile before](market-en/mobile-before.png) | ![market-en mobile after](market-en/mobile-after.png) | ![market-en mobile diff](market-en/mobile-diff.png) |
| province-en pc | ![province-en pc before](province-en/pc-before.png) | ![province-en pc after](province-en/pc-after.png) | ![province-en pc diff](province-en/pc-diff.png) |
| province-en mobile | ![province-en mobile before](province-en/mobile-before.png) | ![province-en mobile after](province-en/mobile-after.png) | ![province-en mobile diff](province-en/mobile-diff.png) |
| arrival-en pc | ![arrival-en pc before](arrival-en/pc-before.png) | ![arrival-en pc after](arrival-en/pc-after.png) | ![arrival-en pc diff](arrival-en/pc-diff.png) |
| arrival-en mobile | ![arrival-en mobile before](arrival-en/mobile-before.png) | ![arrival-en mobile after](arrival-en/mobile-after.png) | ![arrival-en mobile diff](arrival-en/mobile-diff.png) |

## 비용과 검사 / Costs and checks

체험마을을 열기 전에는 안내 모듈과 지역 파일 요청이 없었습니다. 지역을 고르면 한 번에 한 파일만 읽고 한 화면에 최대 4곳을 표시합니다. 가장 큰 파일은 gzip 기준 4,695바이트입니다. 지역을 바꾸거나 목록을 닫으면 진행 중인 요청을 취소합니다.

Three alternating pairs of fresh 360×680 touch contexts in desktop Chrome. Medians below include automated input and browser scheduling. Heap samples use forced garbage collection. These are isolated handset measurements, not physical phone or frame timings.

| Version | Tab launch (ms) | JS heap on tab minus phone home (B) | Early guide requests |
|---|---:|---:|---:|
| before | 266 | 1476688 | 0 |
| after | 190 | 1268084 | 0 |

Choosing Gangwon and opening its first page took 236 ms including both taps. The loaded guide used 502,664 additional bytes of JS heap. Across 12 further visits after five warm-up cycles, the median change after closing was 198,748 bytes. Each deliberate selection loads the chosen province. Interception disables browser caching in this fixture.

한국어와 영어에서 터치, 오류 후 재시도, 시군구와 분류 선택, 오래된 버튼 무효화, 길 안내, 거리와 인물 변경을 확인했습니다.

The source check, offline page comparison, category tests and handset replay cover retries, stale taps, multiple categories, routing, movement and actor changes.

비교 실험에서는 Playwright로 화면 요소를 매번 찾지 않고 휴대폰 화면의 버튼을 코드에서 직접 눌렀습니다. 선택 창의 첫 로드 비용은 남지만, 90번 열고 닫아도 문서 노드 수와 이벤트 리스너 수는 늘어나지 않았습니다. 첫 방문과 반복 시의 힙 크기는 시험 방식에 따라 달라집니다.

A second check uses direct DOM clicks within the game phone and compares closing the guide with closing the existing regional statistics view. Both return to the same Produce tab. The table reports post-GC JS heap bytes and DOM counts. The guide requests the same Gangwon page on every explicit selection. The observed heap changes include browser compilation and do not establish device-wide memory or latency.

| Panel | Visits | JS heap (B) | DOM nodes | Listeners |
|---|---:|---:|---:|---:|
| Guide | 0 | 3327832 | 1865 | 50 |
| Guide | 6 | 3503760 | 1865 | 50 |
| Guide | 18 | 3622300 | 1865 | 50 |
| Guide | 50 | 3646208 | 1865 | 50 |
| Guide | 90 | 3709640 | 1865 | 50 |
| Statistics | 0 | 3331784 | 1865 | 50 |
| Statistics | 6 | 3573736 | 1865 | 50 |
| Statistics | 18 | 3639476 | 1865 | 50 |
| Statistics | 50 | 3657036 | 1865 | 50 |
| Statistics | 90 | 3714536 | 1866 | 50 |

## 검사 / Verification

웹 실행본 64ace287ecfb에서 성능 검사, 관련 검사 18개, 한국어와 영어 UI 검사, 부팅 검사와 번역 검사를 통과했습니다. 이후 도서관 분류와의 충돌을 피하기 위해 오프라인 추출기 두 파일만 고쳤습니다. public과 src의 내용이 동일한지 확인하고 407efac5와 통합한 임시 소스에서 도서관 976곳과 체험마을 1,256곳을 재추출해 저장한 자료와 대조했습니다.

The performance, 18 related tests, KO/EN UI checks, smoke and localization checks ran at 64ace287ecfb. Only two offline Python files changed afterward. The public and src trees are identical. Both library and village extracts matched on a temporary merge against 407efac5. The phone heap comparison used 34e409ac as its baseline. The screenshots use the main revision shown above.
