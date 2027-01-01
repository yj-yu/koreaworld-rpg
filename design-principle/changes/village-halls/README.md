# 마을회관 찾기 / Find village halls

Before d0f3368baf6dc8a3e6b23a1e6a0865eca91f9c5e, After 04e8fb9c91e204f353bac4aec9f82914fce6f2b1

도시 도장의 오늘과 지역 탐방에서 마을회관 찾기를 엽니다. 시군구를 고른 뒤 회관 이름과 읍면동, 건립 연도 구간, 경로당 겸용 여부로 좁힐 수 있습니다. 특정 회관에서 거리 비교를 누르면 같은 시군구에서 가까운 다른 회관을 찾을 수 있습니다. 내 위치 기준으로 돌아가거나 게임 지도에 표시하고 이동할 수 있습니다. 직선거리이며 이동 경로나 실제 건물 출입을 보장하지 않습니다.

[전국마을회관및경로당표준데이터](https://www.data.go.kr/data/15114136/standard.do)의 공개 파일 한도 5만 건에서 일부 지역만 반영했습니다. [파일 이용허락범위](https://www.data.go.kr/catalog/15114136/fileData.json)는 제한 없음입니다. 36개 시군구 296개 읍면동의 3,537곳으로 이 중 12개 군에 1,255곳이 있습니다. 휴업과 폐업, 경로당 단독 유형, 좌표가 중복된 곳, 같은 읍면동에서 이름까지 중복된 곳, 경계와 지면이 불분명한 곳은 제외했습니다. 전화번호와 상세 주소는 저장하지 않습니다.

Choose a district under City Stamps, then filter by local area, construction year or whether a hall also serves as a senior center. Compare other halls in the district by straight-line distance from a selected location. The controls reuse in-game map marking and travel. The register is partial. It does not establish public access. No buildings or paths are added.

The export limit is 50,000 records. Of 3,703 screened rows, 8 shared coordinates, 42 lacked unique township membership, 63 disagreed on province, 6 failed ground checks and 47 duplicated a name in one township. The 3,537 retained points include 590 shared-use facilities. Eight records have no reliable year. The registry dates range from 2026-01-01 to 2026-10-15. See docs/VILLAGE-HALLS.md for exclusions and attribution.

## 화면 비교 / Screen comparison

같은 위치와 시각으로 홍성군 갈산면 갈오마을회관 부근을 비교했습니다. 이전 버전은 회관 화면이 없어 같은 지역 탐방 화면에 머뭅니다. 게임의 실제 퀘스트 UI에 오늘의 도시 카드와 좌표를 고정한 테스트 화면입니다.

Chrome on a neutral background, desktop 1280×720 and simulated touch 360×680 at noon KST on 29 December 2026. The isolated fixture uses the game's quest manager, directory, UI styles, translations and hall pages, a fixed Today card, empty scene and test position. Before stays on the overview for steps only supported in After. The scenario selects Hongseong, Galsan and halls built before 2000.

| View | Before | After | Diff |
|---|---|---|---|
| overview-ko pc | ![overview-ko pc before](overview-ko/pc-before.png) | ![overview-ko pc after](overview-ko/pc-after.png) | ![overview-ko pc diff](overview-ko/pc-diff.png) |
| overview-ko mobile | ![overview-ko mobile before](overview-ko/mobile-before.png) | ![overview-ko mobile after](overview-ko/mobile-after.png) | ![overview-ko mobile diff](overview-ko/mobile-diff.png) |
| district-ko pc | ![district-ko pc before](district-ko/pc-before.png) | ![district-ko pc after](district-ko/pc-after.png) | ![district-ko pc diff](district-ko/pc-diff.png) |
| district-ko mobile | ![district-ko mobile before](district-ko/mobile-before.png) | ![district-ko mobile after](district-ko/mobile-after.png) | ![district-ko mobile diff](district-ko/mobile-diff.png) |
| nearby-ko pc | ![nearby-ko pc before](nearby-ko/pc-before.png) | ![nearby-ko pc after](nearby-ko/pc-after.png) | ![nearby-ko pc diff](nearby-ko/pc-diff.png) |
| nearby-ko mobile | ![nearby-ko mobile before](nearby-ko/mobile-before.png) | ![nearby-ko mobile after](nearby-ko/mobile-after.png) | ![nearby-ko mobile diff](nearby-ko/mobile-diff.png) |
| filtered-ko pc | ![filtered-ko pc before](filtered-ko/pc-before.png) | ![filtered-ko pc after](filtered-ko/pc-after.png) | ![filtered-ko pc diff](filtered-ko/pc-diff.png) |
| filtered-ko mobile | ![filtered-ko mobile before](filtered-ko/mobile-before.png) | ![filtered-ko mobile after](filtered-ko/mobile-after.png) | ![filtered-ko mobile diff](filtered-ko/mobile-diff.png) |
| origin-ko pc | ![origin-ko pc before](origin-ko/pc-before.png) | ![origin-ko pc after](origin-ko/pc-after.png) | ![origin-ko pc diff](origin-ko/pc-diff.png) |
| origin-ko mobile | ![origin-ko mobile before](origin-ko/mobile-before.png) | ![origin-ko mobile after](origin-ko/mobile-after.png) | ![origin-ko mobile diff](origin-ko/mobile-diff.png) |
| overview-en pc | ![overview-en pc before](overview-en/pc-before.png) | ![overview-en pc after](overview-en/pc-after.png) | ![overview-en pc diff](overview-en/pc-diff.png) |
| overview-en mobile | ![overview-en mobile before](overview-en/mobile-before.png) | ![overview-en mobile after](overview-en/mobile-after.png) | ![overview-en mobile diff](overview-en/mobile-diff.png) |
| district-en pc | ![district-en pc before](district-en/pc-before.png) | ![district-en pc after](district-en/pc-after.png) | ![district-en pc diff](district-en/pc-diff.png) |
| district-en mobile | ![district-en mobile before](district-en/mobile-before.png) | ![district-en mobile after](district-en/mobile-after.png) | ![district-en mobile diff](district-en/mobile-diff.png) |
| nearby-en pc | ![nearby-en pc before](nearby-en/pc-before.png) | ![nearby-en pc after](nearby-en/pc-after.png) | ![nearby-en pc diff](nearby-en/pc-diff.png) |
| nearby-en mobile | ![nearby-en mobile before](nearby-en/mobile-before.png) | ![nearby-en mobile after](nearby-en/mobile-after.png) | ![nearby-en mobile diff](nearby-en/mobile-diff.png) |
| filtered-en pc | ![filtered-en pc before](filtered-en/pc-before.png) | ![filtered-en pc after](filtered-en/pc-after.png) | ![filtered-en pc diff](filtered-en/pc-diff.png) |
| filtered-en mobile | ![filtered-en mobile before](filtered-en/mobile-before.png) | ![filtered-en mobile after](filtered-en/mobile-after.png) | ![filtered-en mobile diff](filtered-en/mobile-diff.png) |
| origin-en pc | ![origin-en pc before](origin-en/pc-before.png) | ![origin-en pc after](origin-en/pc-after.png) | ![origin-en pc diff](origin-en/pc-diff.png) |
| origin-en mobile | ![origin-en mobile before](origin-en/mobile-before.png) | ![origin-en mobile after](origin-en/mobile-after.png) | ![origin-en mobile diff](origin-en/mobile-diff.png) |

## 측정 / Measurements

회관을 선택하기 전에는 해당 모듈이나 시군구 파일을 요청하지 않았습니다. 목록을 바꾸면 요청을 취소하고, 한 번에 네 곳만 표시합니다.

Three fresh contexts per side, alternating order at 360×680. Direct DOM input over loopback with request interception. Medians include JavaScript compilation. The initial measurement starts at the overview action, with the quest module already available. The control repeatedly opens and closes the overview. The new path adds one district selection and a comparison each visit, then closes both panels. Heap is measured after forced GC. These samples are not device frame times.

| Overview | Time (ms) | Heap increase (B) | Hall requests |
|---|---:|---:|---:|
| before | 20.60 | 91,412 | 0 |
| after | 18.10 | 91,964 | 0 |

Cost: One district per selection, at most 5,706 B gzipped. Median first panel 10.80 ms and first Hongseong results 12.00 ms. No work per frame. Median retained heap change from visits 8 to 32 was 288,536 B for the new route.

| Route | State | Heap (B) | Nodes | Listeners |
|---|---|---:|---:|---:|
| before | home | 3,487,640 | 53 | 28 |
| before | start | 3,579,052 | 135 | 38 |
| before | closed | 3,578,912 | 56 | 28 |
| before | turn8 | 3,702,376 | 56 | 28 |
| before | turn16 | 3,705,360 | 56 | 28 |
| before | turn32 | 3,705,360 | 56 | 28 |
| after | home | 3,487,656 | 53 | 28 |
| after | start | 3,579,620 | 137 | 39 |
| after | closed | 3,889,968 | 56 | 28 |
| after | turn8 | 4,117,236 | 56 | 28 |
| after | turn16 | 4,134,204 | 56 | 28 |
| after | turn32 | 4,405,772 | 56 | 28 |

Three additional pairs used the same loop and a longer run. The first visit was followed by 96 open, compare and close cycles. The guide fetched one district per visit, including 97 requests for this uncached stress test.

| Extended route | Closed at cycle | Heap (B) | Nodes | Listeners |
|---|---:|---:|---:|---:|
| before | 8 | 3,702,376 | 56 | 28 |
| before | 16 | 3,705,360 | 56 | 28 |
| before | 32 | 3,705,360 | 56 | 28 |
| before | 48 | 3,712,164 | 56 | 28 |
| before | 64 | 3,713,984 | 56 | 28 |
| before | 80 | 3,714,080 | 56 | 28 |
| before | 96 | 3,714,236 | 56 | 28 |
| after | 8 | 4,117,260 | 56 | 28 |
| after | 16 | 4,134,228 | 56 | 28 |
| after | 32 | 4,405,772 | 56 | 28 |
| after | 48 | 4,436,600 | 56 | 28 |
| after | 64 | 4,442,428 | 56 | 28 |
| after | 80 | 4,442,796 | 56 | 28 |
| after | 96 | 4,443,528 | 56 | 28 |

## 검증 / Verification

회관 기능을 열지 않았을 때 탐방 첫 화면의 힙 증가량 차이는 552바이트였습니다. 긴 반복 시험에서 회관을 사용한 쪽은 96회차에 닫은 뒤에도 대조군보다 힙 중앙값이 729,292바이트 컸습니다. 64회차에서 96회차까지 같은 브라우저 안의 증가량 중앙값은 1,100바이트였습니다. 닫은 뒤 노드와 이벤트 리스너 수는 두 경로 모두 56개와 28개였습니다. 실제 기기나 이동 통신망의 성능을 보장하는 측정은 아닙니다.

The long run leaves a measurable heap difference after using the feature. At cycle 96 the difference between medians is 729,292 B. Across pairs the median increase from cycle 64 to cycle 96 was 1,100 B on the guide route and 252 B on the control. Post-close node and listener counts stayed flat. This test does not attribute heap changes to any particular browser subsystem.

The production build and measurements used 04e8fb9c based on f9aa1621. The live export check, source tests, district rebake, i18n coverage, 320×640 touch tests, 3,175 JSON contracts, perf:quick, 68 related checks, Korean and English ui:verify and boot smoke passed. Two unrelated checks initially lacked regional_rail.json in the sparse checkout. Restoring the tracked input and rerunning all 68 resolved both. The visual comparison was refreshed against d0f3368b. The latest merge was checked locally with git merge-tree.
