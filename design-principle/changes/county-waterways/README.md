# 저수지 기록과 물길 퍼즐 / Reservoirs and canals

도시 도장의 오늘과 지역 탐방에서 시도를 고르면 해당 자료만 읽습니다. 시군구별 주수원공과 보조수원공, 유효저수량, 유역면적과 수혜면적을 살펴봅니다. 수로를 돌려 16칸 모두에 물을 보내는 퍼즐을 풀고 선택했던 기록으로 돌아갑니다.

[한국농어촌공사 시설기본정보](https://www.data.go.kr/data/15117184/fileData.do) 2025년 12월 31일자 3,424건을 [행정안전부 법정동코드](https://www.code.go.kr/stdcode/regCodeL.do)와 대조했습니다. [이용허락범위 제한 없음](https://www.data.go.kr/catalog/15117184/fileData.json)입니다. 16개 시도의 160개 지역 중 75군에 2,125건이 있습니다. 폐지된 법정동 코드 1,608건은 당시 지명을 유지했습니다. 시설 ID, 주소 코드, 좌표는 포함하지 않습니다.

Browse KRC records and rotate pipes to water every tile. Historical capacities do not show current water levels or access. The puzzles are fictional, with no operating controls or travel prompts.

시도별 최대 30,336바이트, gzip 10,495바이트입니다. 퍼즐 코드는 플레이를 누른 뒤에만 불러옵니다.

## 화면 비교 / Visual comparison

Before 72a43176d0557e5943a54d7964b9e21f0290b03f, After 116fc461d44930b021f51ee46afa79a71bfe5713

`npm run ui:visual` on Chrome, Korean and English, desktop 1280×720 and touch 360×680, December 29 2026 at noon KST. The isolated fixture runs the game quest manager, dialogs, CSS and actual data on a neutral background with a fixed Today card. After shows Jeonnam, Gangjin-gun, the first reservoir record and its canal puzzle. Before stays on the city overview where the new actions are unavailable.

| View | Before | After | Diff |
|---|---|---|---|
| overview-ko pc | ![overview-ko pc before](overview-ko/pc-before.png) | ![overview-ko pc after](overview-ko/pc-after.png) | ![overview-ko pc diff](overview-ko/pc-diff.png) |
| overview-ko mobile | ![overview-ko mobile before](overview-ko/mobile-before.png) | ![overview-ko mobile after](overview-ko/mobile-after.png) | ![overview-ko mobile diff](overview-ko/mobile-diff.png) |
| province-ko pc | ![province-ko pc before](province-ko/pc-before.png) | ![province-ko pc after](province-ko/pc-after.png) | ![province-ko pc diff](province-ko/pc-diff.png) |
| province-ko mobile | ![province-ko mobile before](province-ko/mobile-before.png) | ![province-ko mobile after](province-ko/mobile-after.png) | ![province-ko mobile diff](province-ko/mobile-diff.png) |
| record-ko pc | ![record-ko pc before](record-ko/pc-before.png) | ![record-ko pc after](record-ko/pc-after.png) | ![record-ko pc diff](record-ko/pc-diff.png) |
| record-ko mobile | ![record-ko mobile before](record-ko/mobile-before.png) | ![record-ko mobile after](record-ko/mobile-after.png) | ![record-ko mobile diff](record-ko/mobile-diff.png) |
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
| board-en pc | ![board-en pc before](board-en/pc-before.png) | ![board-en pc after](board-en/pc-after.png) | ![board-en pc diff](board-en/pc-diff.png) |
| board-en mobile | ![board-en mobile before](board-en/mobile-before.png) | ![board-en mobile after](board-en/mobile-after.png) | ![board-en mobile diff](board-en/mobile-diff.png) |
| complete-en pc | ![complete-en pc before](complete-en/pc-before.png) | ![complete-en pc after](complete-en/pc-after.png) | ![complete-en pc diff](complete-en/pc-diff.png) |
| complete-en mobile | ![complete-en mobile before](complete-en/mobile-before.png) | ![complete-en mobile after](complete-en/mobile-after.png) | ![complete-en mobile diff](complete-en/mobile-diff.png) |

## 성능 / Measurements

Three fresh contexts per side, alternating order, 360×680 touch emulation on Chrome. Both sides open and close the real overview. After also performs a province lookup, board, first turn and hint-assisted solution. Measurement uses local request interception, direct DOM actions and forced garbage collection. Timing excludes presentation. These are desktop browser measurements, not results from a physical phone or cellular network.

| Overview | Time (ms) | Heap above idle (B) | Feature requests |
|---|---:|---:|---:|
| Before | 18.50 | 92,880 | 0 |
| After | 18.80 | 93,224 | 0 |

Quest script gzip change +46 B. English dictionary gzip change +899 B, both against branch point 72a43176d0557e5943a54d7964b9e21f0290b03f. The following actions are new, so there is no equivalent baseline duration.

| Action | First use, median (ms) | Reopened, median (ms) |
|---|---:|---:|
| guide | 11.40 | 0.70 |
| region | 6.20 | 4.30 |
| board | 11.50 | 1.30 |
| tile | 0.10 | 0.10 |
| solve | 0.50 | 0.30 |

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
| After | start | 3,581,188 | 145 | 43 |
| After | loaded | 3,907,024 | 765 | 70 |
| After | closed | 3,834,560 | 56 | 28 |
| After | turn8 | 3,980,312 | 56 | 28 |
| After | turn16 | 4,000,232 | 56 | 28 |
| After | turn32 | 4,296,392 | 56 | 28 |
| After | turn48 | 4,297,592 | 56 | 28 |
| After | turn64 | 4,299,376 | 56 | 28 |

Median of paired changes from each context's idle state after first close +127,768 B, after 64 reopens +576,788 B. Loaded JavaScript modules can remain resident. The dialogs remove their DOM and cancel pending loads on close. There is no update loop or renderer registration.

Cost: +0 draws, +0 triangles, +0 ms per frame, +0.577 MB retained post-GC after 64 reopens.

### 반복한 목록 열기 / Repeated overview

The individual first timings can vary with browser startup and host scheduling. A separate control in these contexts opens and closes the overview 32 times before the new feature is used. It forces layout by reading the first action row. It does not wait for presentation. The opt-in module and data are still not requested during this control.

| Version | Warm p50 (ms) | Warm p95 (ms) | Heap above idle after 32 closes (B) |
|---|---:|---:|---:|
| Before | 0.75 | 1.00 | 218,584 |
| After | 0.70 | 0.90 | 219,040 |

Earlier observation on revision 43e675cf2b484789db8c0a4e5fa61891946181d2 during packaging, before adding the 32 warm-up opens. A separate non-browser worker ran for ten seconds during the end of the final pair.

- before first overview median 116.40 ms, heap above idle 92,588 B.
- after first overview median 119.50 ms, heap above idle 290,024 B.
The first trial recorded a paired retained difference of 312,032 B after 64 reopens. All six contexts ended with 56 DOM nodes and 28 listeners.

## 검증 / Checks

- 한국농어촌공사와 행정안전부 공개 자료를 다시 읽고 배포용 파일과 대조했습니다. `python -B -X utf8 scripts/waterways/bake.py --download --check` and `python -B -X utf8 tests/waterways-source.py`.
- `node tests/waterways.mjs` verified all 3,424 solutions, including 3,041 distinct solved layouts. `node tests/waterways-ui.mjs` exercised 320px KO and EN touch, abort, retry, stale actions, puzzle solution and reset.
- `node tests/i18n-coverage.mjs` checked 32,867 Korean strings. `node tests/data-contracts.mjs` checked 3,787 JSON files and 2,624 ARCH headers.
- `npm run ci:plan` selected 69 checks against 72a43176d055. `npm run perf:quick` passed. `npm run ci:related` passed 69/69, zero retries or skipped checks.
- The 32-to-64 repeat measurements differ by 2,984 bytes on the feature side, with 56 nodes and 28 listeners after every measured close. The extra heap at 64 opens includes retained browser and module state. There is no evidence from this test that a physical phone will match these timings.
- npm run ui:verify passed Korean and English on desktop and mobile. npm run smoke passed with 52 frames, finite positions after walking and no console errors.
