# 읍면 건립 연대 퀴즈 / Township history quiz

마을회관 찾기에서 경로당 건립 시기 퀴즈를 엽니다. 공개 기록에 포함된 10개 시도 58개 시군구 495개 읍면, 14,713건을 연대별로 집계했습니다. 군 지역은 25개 군 6,506건입니다. 시군구를 고르고 읍면을 바꿔 가장 많은 시기와 가장 이른 시기, 최근 시기를 맞혀 보세요. 동률인 연대는 모두 정답으로 표시합니다.

[전국마을회관및경로당표준데이터](https://www.data.go.kr/data/15114136/standard.do)에서 건립일자가 있는 경로당 단독 유형을 집계했습니다. 공개 파일 5만 행에 없는 곳도 있으므로 해당 지역의 전체 시설 수를 뜻하지 않습니다. [이용허락범위 제한 없음](https://www.data.go.kr/catalog/15114136/fileData.json). 원본 파일은 저장하지 않으며 게임에는 시설명, 연락처, 주소, 좌표가 들어가지 않습니다.

Select a township in Find village halls and try three questions about construction dates in a partial sample. A chart explains each answer and shows all tied decades. A dash indicates no record in this sample. There are no visitor directions or claims of access.


## 화면 비교 / Visual comparison

Before 4bd202da276ed8e09bedab39b41e3097d2ce03da, After 0dc335c973693afbe2f9ded792870a89adae0b87

`npm run ui:visual` on Chrome, Korean and English, desktop 1280×720 and touch 360×680, December 29 2026 at noon KST. The isolated fixture runs the game quest manager, dialogs, CSS and actual data on a neutral background with a fixed Today card. After shows Geochang-eup in South Gyeongsang and a reproducible three-question run. Before stays on the village hall directory where the new actions are unavailable.

| View | Before | After | Diff |
|---|---|---|---|
| directory-ko pc | ![directory-ko pc before](directory-ko/pc-before.png) | ![directory-ko pc after](directory-ko/pc-after.png) | ![directory-ko pc diff](directory-ko/pc-diff.png) |
| directory-ko mobile | ![directory-ko mobile before](directory-ko/mobile-before.png) | ![directory-ko mobile after](directory-ko/mobile-after.png) | ![directory-ko mobile diff](directory-ko/mobile-diff.png) |
| province-ko pc | ![province-ko pc before](province-ko/pc-before.png) | ![province-ko pc after](province-ko/pc-after.png) | ![province-ko pc diff](province-ko/pc-diff.png) |
| province-ko mobile | ![province-ko mobile before](province-ko/mobile-before.png) | ![province-ko mobile after](province-ko/mobile-after.png) | ![province-ko mobile diff](province-ko/mobile-diff.png) |
| town-ko pc | ![town-ko pc before](town-ko/pc-before.png) | ![town-ko pc after](town-ko/pc-after.png) | ![town-ko pc diff](town-ko/pc-diff.png) |
| town-ko mobile | ![town-ko mobile before](town-ko/mobile-before.png) | ![town-ko mobile after](town-ko/mobile-after.png) | ![town-ko mobile diff](town-ko/mobile-diff.png) |
| question-ko pc | ![question-ko pc before](question-ko/pc-before.png) | ![question-ko pc after](question-ko/pc-after.png) | ![question-ko pc diff](question-ko/pc-diff.png) |
| question-ko mobile | ![question-ko mobile before](question-ko/mobile-before.png) | ![question-ko mobile after](question-ko/mobile-after.png) | ![question-ko mobile diff](question-ko/mobile-diff.png) |
| chart-ko pc | ![chart-ko pc before](chart-ko/pc-before.png) | ![chart-ko pc after](chart-ko/pc-after.png) | ![chart-ko pc diff](chart-ko/pc-diff.png) |
| chart-ko mobile | ![chart-ko mobile before](chart-ko/mobile-before.png) | ![chart-ko mobile after](chart-ko/mobile-after.png) | ![chart-ko mobile diff](chart-ko/mobile-diff.png) |
| result-ko pc | ![result-ko pc before](result-ko/pc-before.png) | ![result-ko pc after](result-ko/pc-after.png) | ![result-ko pc diff](result-ko/pc-diff.png) |
| result-ko mobile | ![result-ko mobile before](result-ko/mobile-before.png) | ![result-ko mobile after](result-ko/mobile-after.png) | ![result-ko mobile diff](result-ko/mobile-diff.png) |
| directory-en pc | ![directory-en pc before](directory-en/pc-before.png) | ![directory-en pc after](directory-en/pc-after.png) | ![directory-en pc diff](directory-en/pc-diff.png) |
| directory-en mobile | ![directory-en mobile before](directory-en/mobile-before.png) | ![directory-en mobile after](directory-en/mobile-after.png) | ![directory-en mobile diff](directory-en/mobile-diff.png) |
| province-en pc | ![province-en pc before](province-en/pc-before.png) | ![province-en pc after](province-en/pc-after.png) | ![province-en pc diff](province-en/pc-diff.png) |
| province-en mobile | ![province-en mobile before](province-en/mobile-before.png) | ![province-en mobile after](province-en/mobile-after.png) | ![province-en mobile diff](province-en/mobile-diff.png) |
| town-en pc | ![town-en pc before](town-en/pc-before.png) | ![town-en pc after](town-en/pc-after.png) | ![town-en pc diff](town-en/pc-diff.png) |
| town-en mobile | ![town-en mobile before](town-en/mobile-before.png) | ![town-en mobile after](town-en/mobile-after.png) | ![town-en mobile diff](town-en/mobile-diff.png) |
| question-en pc | ![question-en pc before](question-en/pc-before.png) | ![question-en pc after](question-en/pc-after.png) | ![question-en pc diff](question-en/pc-diff.png) |
| question-en mobile | ![question-en mobile before](question-en/mobile-before.png) | ![question-en mobile after](question-en/mobile-after.png) | ![question-en mobile diff](question-en/mobile-diff.png) |
| chart-en pc | ![chart-en pc before](chart-en/pc-before.png) | ![chart-en pc after](chart-en/pc-after.png) | ![chart-en pc diff](chart-en/pc-diff.png) |
| chart-en mobile | ![chart-en mobile before](chart-en/mobile-before.png) | ![chart-en mobile after](chart-en/mobile-after.png) | ![chart-en mobile diff](chart-en/mobile-diff.png) |
| result-en pc | ![result-en pc before](result-en/pc-before.png) | ![result-en pc after](result-en/pc-after.png) | ![result-en pc diff](result-en/pc-diff.png) |
| result-en mobile | ![result-en mobile before](result-en/mobile-before.png) | ![result-en mobile after](result-en/mobile-after.png) | ![result-en mobile diff](result-en/mobile-diff.png) |

## 성능 / Measurements

Timings use the branch point 72a43176d0557e5943a54d7964b9e21f0290b03f to keep the overview controls equal. Three fresh contexts per side, alternating order, 360×680 touch emulation on Chrome. Both sides open and close the real overview. Both open the directory. After also performs a township load and three-question round. Measurement uses local request interception, direct DOM actions and forced garbage collection. Timing excludes presentation. These are desktop browser measurements, not results from a physical phone or cellular network.

| Overview | Time (ms) | Heap above idle (B) | Feature requests |
|---|---:|---:|---:|
| Before | 28.30 | 92,880 | 0 |
| After | 27.80 | 92,880 | 0 |

Village hall module gzip change +151 B. English dictionary gzip change +440 B, both against branch point 72a43176d0557e5943a54d7964b9e21f0290b03f. The following actions are new, so there is no equivalent baseline duration.

| Action | First use, median (ms) | Reopened, median (ms) |
|---|---:|---:|
| Load quiz | 19.20 | 1.80 |
| Read province | 7.60 | 7.00 |
| Select township | 0.00 | 0.00 |
| First question | 0.40 | 0.10 |
| All answers and charts | 0.40 | 0.20 |

| Version | State | Heap (B) | Nodes | Listeners |
|---|---|---:|---:|---:|
| Before | home | 3,487,948 | 53 | 28 |
| Before | start | 3,580,828 | 143 | 42 |
| Before | loaded | 3,744,208 | 387 | 47 |
| Before | closed | 3,746,328 | 56 | 28 |
| Before | turn8 | 3,769,860 | 56 | 28 |
| Before | turn16 | 3,777,964 | 56 | 28 |
| Before | turn32 | 4,051,796 | 56 | 28 |
| Before | turn48 | 4,052,000 | 56 | 28 |
| Before | turn64 | 4,052,036 | 56 | 28 |
| After | home | 3,487,948 | 53 | 28 |
| After | start | 3,580,828 | 143 | 42 |
| After | loaded | 3,915,572 | 694 | 57 |
| After | closed | 3,905,900 | 56 | 28 |
| After | turn8 | 4,178,776 | 56 | 28 |
| After | turn16 | 4,200,420 | 56 | 28 |
| After | turn32 | 4,206,964 | 56 | 28 |
| After | turn48 | 4,207,360 | 56 | 28 |
| After | turn64 | 4,208,680 | 56 | 28 |

Median of paired changes from each context's idle state after first close +159,044 B, after 64 reopens +156,644 B. Loaded JavaScript modules can remain resident. The dialogs remove their DOM and cancel pending loads on close. There is no update loop or renderer registration.

Cost: +0 draws, +0 triangles, +0 ms per frame, +0.157 MB retained post-GC after 64 reopens.

### 반복한 목록 열기 / Repeated overview

The individual first timings can vary with browser startup and host scheduling. A separate control in these contexts opens and closes the overview 32 times before the new feature is used. It forces layout by reading the first action row. It does not wait for presentation. The opt-in module and data are still not requested during this control.

| Version | Warm p50 (ms) | Warm p95 (ms) | Heap above idle after 32 closes (B) |
|---|---:|---:|---:|
| Before | 0.90 | 1.40 | 218,584 |
| After | 1.10 | 2.20 | 218,584 |

## 조작과 재현 / Interaction and reproducibility

기존 마을회관 목록에서 마우스나 터치로 퀴즈를 열고 시도와 시군구를 고릅니다. 거창읍에서 시작해 같은 군의 다른 읍면도 살펴봅니다. 오답을 골라도 정답과 표본 수가 표시됩니다. 선택 화면은 통신 실패 시 재시도를 지원합니다.

The first question starts in Geochang-eup. The remaining questions sample the same district, with random values fixed at 0.36 in the comparison. The script chooses the 1990s, then the final button twice. A separate Korean and English touch run exercised retry, all three questions and stale controls.

The 32-open overview control used no township page. The warm timing increase of 0.2 ms at the median and 0.8 ms at p95 was observed on this host. These timings include layout. Changes this small can depend on host scheduling. The paired difference in retained heap after using the quiz includes the loaded modules.
## 표본 기준 / Sample criteria

2024년부터 2026년까지의 기준일에 영업으로 기록된 경로당 중 1950년부터 해당 기준일까지의 건립일자가 확인된 항목을 사용합니다. 도로명과 지번 주소의 읍면이 다르거나 같은 읍면 안의 같은 시설명에 다른 건립일자가 있으면 제외합니다. 중복을 제거하고 5건 이상인 읍면만 집계합니다. 같은 읍면의 동명 시설이 같은 날 세워졌다면 한 건으로 집계될 수 있습니다.

The import considers records marked as operating in 2024 to 2026 snapshots with valid construction dates since 1950, no later than the record date. Conflicting township or construction dates are excluded. A normalized facility name counts once within a township, so two identically named facilities built on the same day could be combined. Each included township has at least five records.
