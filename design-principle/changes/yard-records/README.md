# 농기계 임대소에서 보유 기록과 농작업 퀴즈 / Farm records at rental yards

Before 208a1f46f0a266a28ae381d854717a0141b8dce8, After 8d11d23be98997535ccee9209e8a35dde1ee21e0

걸어서 게임에 배치된 농기계 임대사업소 표지판 5m 이내로 다가가 E 키나 터치로 기록을 확인합니다. 종류별 대수와 기준일을 보고, 해당 기계를 등록한 다른 임대소 세 곳을 직선거리 순으로 찾고 지도에 표시할 수 있습니다. 농작업 퀴즈는 이곳에 기록된 장비만 정답으로 출제합니다. 새 보상이나 저장 상태는 없습니다.

[전국농기계임대정보표준데이터](https://www.data.go.kr/data/15017325/standard.do)의 2026-12-28 검토분 501건에서 기존 배치 자료 348건을 재현했습니다. [배포 조건](https://www.data.go.kr/catalog/15017325/fileData.json)은 이용허락범위 제한 없음입니다. 도, 시군, 읍면동 경계가 일치하고 100m 이내에서 하나로 확인된 임대소는 211곳입니다. 표지판이 가려지는 해남군 옥천면을 제외해 74개 시군의 210곳만 사용합니다. 이 중 44개 군에 135곳이 있습니다. 9곳에서 더하기 기호로 구분한 대수는 합산하지 않고 보존했습니다. 자료 기준일은 2025-12-30부터 2026-11-26까지입니다. 위치와 모델은 추정이고, 현재 대여 가능 여부를 나타내지 않습니다.

Only a rendered sign offers the activity. On foot, press E or tap to see the eight reported equipment categories. Choose a category to compare up to three other yards by straight-line distance. Selecting a destination replaces the current map pin. For yards without a verified match, the panel offers only other yards. The register provides historical counts including implements. No phone numbers, street addresses or personal details enter the client.

The offline test used the game's streamed terrain, the static town placement checks and the real town sign builder at noon on simulation day 32. Of 211 matched sites, 210 had a drawn sign and 210 also had a clear sample two metres in front of it. This checks a point near the sign. It cannot establish a walking route or account for every runtime obstruction.

## 화면 비교 / Screen comparison

강원 정선군 북평면 임대소에서 한국어와 영어, PC와 모바일을 비교했습니다. 이전 버전에는 상호작용이 없어 같은 위치를 유지합니다. 고정한 평지에 게임의 마을 배치와 표지판 생성, 상호작용 후보, 번역, 패널 코드를 사용한 격리 화면입니다.

Chrome desktop 1280×720 and simulated touch 360×680. Each view uses the Bukpyeong yard in Jeongseon, Gangwon, at 11:00 on simulation day 180. The fixture draws the prompt using the game's prompt CSS and candidate, with a neutral background and flat ground. The Before view has no sign prompt and stays put. The comparison chooses root crop harvesters and answers the first question.

| View | Before | After | Diff |
|---|---|---|---|
| prompt-ko pc | ![prompt-ko pc before](prompt-ko/pc-before.png) | ![prompt-ko pc after](prompt-ko/pc-after.png) | ![prompt-ko pc diff](prompt-ko/pc-diff.png) |
| prompt-ko mobile | ![prompt-ko mobile before](prompt-ko/mobile-before.png) | ![prompt-ko mobile after](prompt-ko/mobile-after.png) | ![prompt-ko mobile diff](prompt-ko/mobile-diff.png) |
| stock-ko pc | ![stock-ko pc before](stock-ko/pc-before.png) | ![stock-ko pc after](stock-ko/pc-after.png) | ![stock-ko pc diff](stock-ko/pc-diff.png) |
| stock-ko mobile | ![stock-ko mobile before](stock-ko/mobile-before.png) | ![stock-ko mobile after](stock-ko/mobile-after.png) | ![stock-ko mobile diff](stock-ko/mobile-diff.png) |
| nearby-ko pc | ![nearby-ko pc before](nearby-ko/pc-before.png) | ![nearby-ko pc after](nearby-ko/pc-after.png) | ![nearby-ko pc diff](nearby-ko/pc-diff.png) |
| nearby-ko mobile | ![nearby-ko mobile before](nearby-ko/mobile-before.png) | ![nearby-ko mobile after](nearby-ko/mobile-after.png) | ![nearby-ko mobile diff](nearby-ko/mobile-diff.png) |
| quiz-ko pc | ![quiz-ko pc before](quiz-ko/pc-before.png) | ![quiz-ko pc after](quiz-ko/pc-after.png) | ![quiz-ko pc diff](quiz-ko/pc-diff.png) |
| quiz-ko mobile | ![quiz-ko mobile before](quiz-ko/mobile-before.png) | ![quiz-ko mobile after](quiz-ko/mobile-after.png) | ![quiz-ko mobile diff](quiz-ko/mobile-diff.png) |
| result-ko pc | ![result-ko pc before](result-ko/pc-before.png) | ![result-ko pc after](result-ko/pc-after.png) | ![result-ko pc diff](result-ko/pc-diff.png) |
| result-ko mobile | ![result-ko mobile before](result-ko/mobile-before.png) | ![result-ko mobile after](result-ko/mobile-after.png) | ![result-ko mobile diff](result-ko/mobile-diff.png) |
| prompt-en pc | ![prompt-en pc before](prompt-en/pc-before.png) | ![prompt-en pc after](prompt-en/pc-after.png) | ![prompt-en pc diff](prompt-en/pc-diff.png) |
| prompt-en mobile | ![prompt-en mobile before](prompt-en/mobile-before.png) | ![prompt-en mobile after](prompt-en/mobile-after.png) | ![prompt-en mobile diff](prompt-en/mobile-diff.png) |
| stock-en pc | ![stock-en pc before](stock-en/pc-before.png) | ![stock-en pc after](stock-en/pc-after.png) | ![stock-en pc diff](stock-en/pc-diff.png) |
| stock-en mobile | ![stock-en mobile before](stock-en/mobile-before.png) | ![stock-en mobile after](stock-en/mobile-after.png) | ![stock-en mobile diff](stock-en/mobile-diff.png) |
| nearby-en pc | ![nearby-en pc before](nearby-en/pc-before.png) | ![nearby-en pc after](nearby-en/pc-after.png) | ![nearby-en pc diff](nearby-en/pc-diff.png) |
| nearby-en mobile | ![nearby-en mobile before](nearby-en/mobile-before.png) | ![nearby-en mobile after](nearby-en/mobile-after.png) | ![nearby-en mobile diff](nearby-en/mobile-diff.png) |
| quiz-en pc | ![quiz-en pc before](quiz-en/pc-before.png) | ![quiz-en pc after](quiz-en/pc-after.png) | ![quiz-en pc diff](quiz-en/pc-diff.png) |
| quiz-en mobile | ![quiz-en mobile before](quiz-en/mobile-before.png) | ![quiz-en mobile after](quiz-en/mobile-after.png) | ![quiz-en mobile diff](quiz-en/mobile-diff.png) |
| result-en pc | ![result-en pc before](result-en/pc-before.png) | ![result-en pc after](result-en/pc-after.png) | ![result-en pc diff](result-en/pc-diff.png) |
| result-en mobile | ![result-en mobile before](result-en/mobile-before.png) | ![result-en mobile after](result-en/mobile-after.png) | ![result-en mobile diff](result-en/mobile-diff.png) |

## 측정 / Measurements

Eight fresh Chrome contexts per version, alternating order at 360×680 in batches of three pairs and five pairs, direct DOM input and loopback request interception. The first timed entry builds the sign and looks for the prompt with modules and towns already loaded. Both versions clear and rebuild the sites every visit. After also opens the inventory, compares alternatives, answers a quiz question and closes the panel. Heap samples follow forced collection. These do not measure frame rate or network latency on a real phone.

| First sign | Time (ms) | Heap increase (B) | Record requests before tap |
|---|---:|---:|---:|
| before | 3.55 | 150,756 | 0 |
| after | 3.60 | 154,332 | 0 |

Cost: First explicit tap loads the guide and one 5,829 B gzipped list. Median first inventory 20.10 ms, nearby comparison 0.70 ms, quiz and answer 0.30 ms. Median post-close heap change from cycle 32 to 64 was 12,516 B on the new path.

| Route | State | Heap (B) | Nodes | Listeners |
|---|---|---:|---:|---:|
| before | home | 2,130,744 | 23 | 13 |
| before | start | 2,281,500 | 23 | 13 |
| before | closed | 2,271,788 | 21 | 13 |
| before | turn8 | 2,497,512 | 21 | 13 |
| before | turn16 | 2,411,512 | 21 | 13 |
| before | turn32 | 2,416,584 | 21 | 13 |
| before | turn48 | 2,424,360 | 21 | 13 |
| before | turn64 | 2,425,344 | 21 | 13 |
| after | home | 2,130,996 | 23 | 13 |
| after | start | 2,285,328 | 24 | 14 |
| after | closed | 2,393,144 | 21 | 13 |
| after | turn8 | 2,604,728 | 21 | 13 |
| after | turn16 | 2,619,740 | 21 | 13 |
| after | turn32 | 2,889,316 | 21 | 13 |
| after | turn48 | 2,898,004 | 21 | 13 |
| after | turn64 | 2,901,832 | 21 | 13 |

## 검증 / Verification

표지판까지 접근했을 때 자료 요청은 0건이었습니다. 첫 접근 시간의 중앙값은 3.55ms에서 3.60ms로, 힙 증가량은 3,576바이트 늘었습니다. 64회 반복 후 기록을 본 경우와 보지 않은 경우의 힙 중앙값 차이는 476,488바이트였습니다. 두 경우 모두 화면을 닫으면 노드는 21개, 리스너는 13개였습니다. 로컬 Chrome에서 측정한 결과이며 실기기의 지연 시간이나 메모리를 보장하지 않습니다.

At cycle 64 the difference between median closed heaps was 476,488 B. Median changes from cycle 32 to 64 were 8,732 B on the control and 12,516 B with the activity. In the first three pairs sign access took 3.60 and 3.80 ms respectively. Five more pairs were included in the table to check timing variation.

The production build and comparison measurements used 8d11d23b based on c27944e4. Visual Before was refreshed against 208a1f46. Passed the source comparison, three importer tests, offline rebake, 210 ground probes and the blocked control, 320×640 touch tests in Korean and English, English coverage, perf:quick, 28 related checks, ui:verify and boot smoke. The first run of the coastal retention test counted two new garden registry requests as harbour reads. The test-only correction preserves three harbour requests and checks the two garden requests separately. All 28 checks passed on rerun. No runtime inputs changed after the build.
