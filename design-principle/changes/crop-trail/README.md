# 농산물 산지 탐방 / Crop trail

Before b488130deecab949bb4a110e1a4db568d926488d, After e2acef215669da1b279e7600341ac1d9a759b19f

도시 도장의 오늘과 지역 탐방에서 농산물이나 시군을 검색하고 한 품목을 고릅니다. 게임 속 읍면 안내판 35m 안에서 도보로 이 화면을 다시 열어 방문한 시군을 기록하세요. 서로 다른 세 지역에서 기록하면 완료합니다. 한두 곳만 연결된 작물은 해당 지역만 방문하면 됩니다. 캐릭터를 바꾸거나 새로고침하거나 탐방을 종료하면 기록이 사라질 수 있습니다.

[국립농산물품질관리원 GAP 인증농가 현황](https://www.data.go.kr/data/15050404/fileData.do) [2026년 9월 14일 공개 파일](https://data.mafra.go.kr/opendata/data/indexOpenDataDetail.do?data_id=20181019000000000974)의 [이용허락범위](https://www.data.go.kr/catalog/15050404/fileData.json)는 제한 없음입니다. 시군구와 품목별로 인증번호가 세 개 이상인 기록만 집계하고 게임 속 읍면 안내판과 연결했습니다. 실제 농장이나 판매장이 아니며 농가 수, 생산량, 현재 인증 여부를 뜻하지 않습니다. 세부 주소나 인증번호는 저장하지 않습니다.

Search by crop or district, then visit existing township boards in up to three districts. Mark a location on the map or use the existing travel action. Check in on foot within 35 m. The quest retains one character's current trail for the session and adds no currency, save fields or new buildings.

Of 623,371 NAQS register rows, 984 distinct district and crop pairs have at least three certificate IDs. Districts with no matching in-game township board account for 73 exclusions. The guide covers 911 pairs, 128 crops and 135 cities and counties including 79 counties in 13 regions. See docs/CROP-TRAIL.md for exclusions and attribution.

## 화면 비교 / Screen comparison

의성읍 안내판 근처에 위치를 고정한 뒤 사과를 검색해 도착을 기록합니다. 이전 버전에는 산지 탐방이 없어 같은 지역 탐방 화면에 머뭅니다.

Chrome with an empty scene and neutral background, desktop 1280×720 and touch emulation 360×680 at noon KST on 29 December 2026. The isolated fixture uses the game's quest manager, dialog, translations and data, a fixed Today card and a position at the Uiseong board. Before stays on the overview for actions only supported in After.

| View | Before | After | Diff |
|---|---|---|---|
| overview-ko pc | ![overview-ko pc before](overview-ko/pc-before.png) | ![overview-ko pc after](overview-ko/pc-after.png) | ![overview-ko pc diff](overview-ko/pc-diff.png) |
| overview-ko mobile | ![overview-ko mobile before](overview-ko/mobile-before.png) | ![overview-ko mobile after](overview-ko/mobile-after.png) | ![overview-ko mobile diff](overview-ko/mobile-diff.png) |
| picker-ko pc | ![picker-ko pc before](picker-ko/pc-before.png) | ![picker-ko pc after](picker-ko/pc-after.png) | ![picker-ko pc diff](picker-ko/pc-diff.png) |
| picker-ko mobile | ![picker-ko mobile before](picker-ko/mobile-before.png) | ![picker-ko mobile after](picker-ko/mobile-after.png) | ![picker-ko mobile diff](picker-ko/mobile-diff.png) |
| search-ko pc | ![search-ko pc before](search-ko/pc-before.png) | ![search-ko pc after](search-ko/pc-after.png) | ![search-ko pc diff](search-ko/pc-diff.png) |
| search-ko mobile | ![search-ko mobile before](search-ko/mobile-before.png) | ![search-ko mobile after](search-ko/mobile-after.png) | ![search-ko mobile diff](search-ko/mobile-diff.png) |
| route-ko pc | ![route-ko pc before](route-ko/pc-before.png) | ![route-ko pc after](route-ko/pc-after.png) | ![route-ko pc diff](route-ko/pc-diff.png) |
| route-ko mobile | ![route-ko mobile before](route-ko/mobile-before.png) | ![route-ko mobile after](route-ko/mobile-after.png) | ![route-ko mobile diff](route-ko/mobile-diff.png) |
| checked-ko pc | ![checked-ko pc before](checked-ko/pc-before.png) | ![checked-ko pc after](checked-ko/pc-after.png) | ![checked-ko pc diff](checked-ko/pc-diff.png) |
| checked-ko mobile | ![checked-ko mobile before](checked-ko/mobile-before.png) | ![checked-ko mobile after](checked-ko/mobile-after.png) | ![checked-ko mobile diff](checked-ko/mobile-diff.png) |
| overview-en pc | ![overview-en pc before](overview-en/pc-before.png) | ![overview-en pc after](overview-en/pc-after.png) | ![overview-en pc diff](overview-en/pc-diff.png) |
| overview-en mobile | ![overview-en mobile before](overview-en/mobile-before.png) | ![overview-en mobile after](overview-en/mobile-after.png) | ![overview-en mobile diff](overview-en/mobile-diff.png) |
| picker-en pc | ![picker-en pc before](picker-en/pc-before.png) | ![picker-en pc after](picker-en/pc-after.png) | ![picker-en pc diff](picker-en/pc-diff.png) |
| picker-en mobile | ![picker-en mobile before](picker-en/mobile-before.png) | ![picker-en mobile after](picker-en/mobile-after.png) | ![picker-en mobile diff](picker-en/mobile-diff.png) |
| search-en pc | ![search-en pc before](search-en/pc-before.png) | ![search-en pc after](search-en/pc-after.png) | ![search-en pc diff](search-en/pc-diff.png) |
| search-en mobile | ![search-en mobile before](search-en/mobile-before.png) | ![search-en mobile after](search-en/mobile-after.png) | ![search-en mobile diff](search-en/mobile-diff.png) |
| route-en pc | ![route-en pc before](route-en/pc-before.png) | ![route-en pc after](route-en/pc-after.png) | ![route-en pc diff](route-en/pc-diff.png) |
| route-en mobile | ![route-en mobile before](route-en/mobile-before.png) | ![route-en mobile after](route-en/mobile-after.png) | ![route-en mobile diff](route-en/mobile-diff.png) |
| checked-en pc | ![checked-en pc before](checked-en/pc-before.png) | ![checked-en pc after](checked-en/pc-after.png) | ![checked-en pc diff](checked-en/pc-diff.png) |
| checked-en mobile | ![checked-en mobile before](checked-en/mobile-before.png) | ![checked-en mobile after](checked-en/mobile-after.png) | ![checked-en mobile diff](checked-en/mobile-diff.png) |

## 성능 / Measurements

선택 전에는 농산물 모듈이나 자료 파일 요청이 없습니다. 한 화면에 품목 여섯 개 또는 안내판 세 곳만 표시합니다. 목록을 닫으면 진행 중인 요청을 취소합니다.

Three fresh contexts per side in alternating order at 360×680. Direct DOM input over loopback with request interception. The control opens and closes the city overview. After adds a crop search, selection, check-in and reset each visit. JavaScript heap is measured after forced GC. Module load and search times exclude frame presentation. These figures do not characterize physical phones or mobile networks.

| Overview | Time (ms) | Heap increase (B) | Crop requests |
|---|---:|---:|---:|
| before | 20.60 | 91,412 | 0 |
| after | 20.10 | 91,964 | 0 |

Cost: The on-demand register is 15,028 B (6,610 B gzip). Gzipped source deltas are +47 B for quests and +578 B for the English dictionary. Median first panel 19.30 ms, first search 0.20 ms and first trail 2.00 ms. No work per frame.

| Route | State | Heap (B) | Nodes | Listeners |
|---|---|---:|---:|---:|
| before | home | 3,487,820 | 53 | 28 |
| before | start | 3,579,232 | 135 | 38 |
| before | loaded | 3,579,520 | 107 | 29 |
| before | closed | 3,579,092 | 56 | 28 |
| before | turn8 | 3,702,556 | 56 | 28 |
| before | turn16 | 3,705,540 | 56 | 28 |
| before | turn32 | 3,705,540 | 56 | 28 |
| before | turn48 | 3,712,344 | 56 | 28 |
| before | turn64 | 3,714,164 | 56 | 28 |
| after | home | 3,487,836 | 53 | 28 |
| after | start | 3,579,800 | 137 | 39 |
| after | loaded | 3,831,100 | 181 | 51 |
| after | closed | 3,781,640 | 56 | 28 |
| after | turn8 | 3,971,480 | 56 | 28 |
| after | turn16 | 3,977,032 | 56 | 28 |
| after | turn32 | 4,245,852 | 56 | 28 |
| after | turn48 | 4,268,804 | 56 | 28 |
| after | turn64 | 4,272,132 | 56 | 28 |

선택 전 도시 탐방을 처음 표시할 때의 힙 증가량 차이는 중앙값 기준 552바이트입니다. 탐방을 사용한 쪽은 64회 반복해 닫은 뒤 힙 중앙값이 대조군보다 557,968바이트 높았습니다. 같은 세션에서 48회부터 64회까지 증가량의 중앙값은 탐방 3,328바이트, 대조군 1,820바이트입니다. 두 경로 모두 닫은 뒤 DOM 노드 56개와 이벤트 리스너 28개가 남았습니다. 실기기 환경을 보장하는 측정은 아닙니다.

The new route retained a measurable heap difference after first use and repeated visits. The median heap gap was 557,968 B at cycle 64. Within sessions the median increase between cycles 48 and 64 was 3,328 B with the trail and 1,820 B for controls. DOM and listener counts returned to the same values on both paths. The samples do not isolate the cause of the heap difference.

## 검증 / Verification

공식 CSV 재집계, 시군구와 품목 결합, 모든 품목의 방문 판정과 중복 방지, 약한 참조 기반 기록 초기화, 한영 검색 및 320px 터치를 검사했습니다. 게임 지형과 기존 안내판 생성 코드를 사용한 별도 표본에서 135곳 모두 표지판이 생성됐습니다. 정면 2m에서 134곳, 청도읍은 1.5m에서 지상 여유를 확인했습니다. 연속된 실제 도로 경로나 변하는 게임 내 장애물까지 검사한 결과는 아닙니다.

An offline probe used the game's terrain windows, static town exclusions, notice-board builder and solid footprints. All 135 sites published board markers. A sample 2 m forward was clear at 134 locations. At Cheongdo-eup a 1.5 m sample cleared a 0.42 m radius. This does not test an entire walking path, live traffic or changes from other players.

The pinned official download, two Python aggregation tests, reproducible board join and visit checks, KO/EN 320×640 touch flows, cancellation, retry, stale actions and three district check-ins passed. The visual and memory controls used the main revision above. Source gzip estimates compare with branch base 7e48c8f6.

The production build used the runtime revision above. perf:quick and all 68 hosted related checks passed, including 3,156 JSON contracts, 2,624 ARCH headers and the crop checks. The first ui:verify run passed Korean desktop and touch and English touch. English desktop timed out while entering a vehicle after 200 frames. The same English desktop check passed using `node scripts/ui-overlap-check.mjs --verify --lang en --vp pdesk` with the same build and thresholds. No change to that test or its timeout. Nonblocking design warnings remained.

최초 UI 검사에서 영어 데스크톱 차량 탑승이 200프레임 안에 완료되지 않았습니다. 동일 빌드와 기준으로 실패한 영어 데스크톱만 다시 검사해 통과했습니다. 한국어 두 화면과 영어 모바일은 첫 검사에서 통과했습니다.

Boot smoke passed with no console errors. The isolated touch and memory harnesses supplement the repository checks. Git merge-tree reported no conflict with b488130d.
