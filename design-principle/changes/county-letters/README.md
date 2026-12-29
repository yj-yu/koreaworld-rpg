# 읍면 무인택배함 우편번호 분류 / Town locker postal game

읍면 안내판을 읽으면 옆에 무인택배함도 실제로 그려진 곳에서만 무료 분류 연습이 나옵니다. 해당 시군의 우체국 우편번호를 작은 순서로 누르고 틀리면 남은 카드로 다시 시도할 수 있습니다. 게임이 배치한 택배함입니다. 우편 접수, 결제, 실제 배달 순서와 관계없습니다.

[과학기술정보통신부 우정사업본부](https://www.data.go.kr/data/15070368/fileData.do) 2026년 8월 31일 자료 중 해당 지역 우체국과 취급국의 주소 우편번호 1,751개 기록을 사용했습니다. [공공데이터포털 이용 조건](https://www.data.go.kr/catalog/15070368/fileData.json)은 이용허락범위 제한 없음입니다. 주소, 전화번호는 제외했습니다. 운영중지, 임시청사, 군사 우편 관련 표기가 있는 항목은 제외했으며 현재의 영업을 보장하지 않습니다.

기존 게임의 안내판과 택배함 배치 후보는 121개 시군의 읍면 255곳입니다. 이 중 143곳은 68개 군 지역입니다. 지형 또는 충돌로 택배함이 생략되는 곳에서는 기존 안내판만 동작합니다. 우편번호를 고르는 창에서만 시도 자료 한 파일을 읽으며 최대 10,886바이트, gzip 2,890바이트입니다.

Read a board with a visible parcel locker and sort local office postcodes. Duplicate codes never compete within the same deal. Both the lockers and order are fictional. No actual mail is sent.

## 화면 비교 / Visual comparison

Before f5c0c9d6e954aa9b481a758a5ae552f1f10a01a2, After a72038221e9c788401958545b9425ecb35890d39

`npm run ui:visual` on Chrome, Korean and English, desktop 1280×720 and touch 360×680, December 29 2026 at noon KST. The isolated fixture runs the game city interaction manager, town mesh builder, dialogs and styles with a neutral background. After shows a rendered board and locker in Buk-myeon, Ulleung-gun, with the same flat ground stub and free placement checks on both versions. The random deal is fixed for the comparison. Before stays on the town board because the sorting action is unavailable.

| View | Before | After | Diff |
|---|---|---|---|
| board-ko pc | ![board-ko pc before](board-ko/pc-before.png) | ![board-ko pc after](board-ko/pc-after.png) | ![board-ko pc diff](board-ko/pc-diff.png) |
| board-ko mobile | ![board-ko mobile before](board-ko/mobile-before.png) | ![board-ko mobile after](board-ko/mobile-after.png) | ![board-ko mobile diff](board-ko/mobile-diff.png) |
| sorting-ko pc | ![sorting-ko pc before](sorting-ko/pc-before.png) | ![sorting-ko pc after](sorting-ko/pc-after.png) | ![sorting-ko pc diff](sorting-ko/pc-diff.png) |
| sorting-ko mobile | ![sorting-ko mobile before](sorting-ko/mobile-before.png) | ![sorting-ko mobile after](sorting-ko/mobile-after.png) | ![sorting-ko mobile diff](sorting-ko/mobile-diff.png) |
| hint-ko pc | ![hint-ko pc before](hint-ko/pc-before.png) | ![hint-ko pc after](hint-ko/pc-after.png) | ![hint-ko pc diff](hint-ko/pc-diff.png) |
| hint-ko mobile | ![hint-ko mobile before](hint-ko/mobile-before.png) | ![hint-ko mobile after](hint-ko/mobile-after.png) | ![hint-ko mobile diff](hint-ko/mobile-diff.png) |
| complete-ko pc | ![complete-ko pc before](complete-ko/pc-before.png) | ![complete-ko pc after](complete-ko/pc-after.png) | ![complete-ko pc diff](complete-ko/pc-diff.png) |
| complete-ko mobile | ![complete-ko mobile before](complete-ko/mobile-before.png) | ![complete-ko mobile after](complete-ko/mobile-after.png) | ![complete-ko mobile diff](complete-ko/mobile-diff.png) |
| board-en pc | ![board-en pc before](board-en/pc-before.png) | ![board-en pc after](board-en/pc-after.png) | ![board-en pc diff](board-en/pc-diff.png) |
| board-en mobile | ![board-en mobile before](board-en/mobile-before.png) | ![board-en mobile after](board-en/mobile-after.png) | ![board-en mobile diff](board-en/mobile-diff.png) |
| sorting-en pc | ![sorting-en pc before](sorting-en/pc-before.png) | ![sorting-en pc after](sorting-en/pc-after.png) | ![sorting-en pc diff](sorting-en/pc-diff.png) |
| sorting-en mobile | ![sorting-en mobile before](sorting-en/mobile-before.png) | ![sorting-en mobile after](sorting-en/mobile-after.png) | ![sorting-en mobile diff](sorting-en/mobile-diff.png) |
| hint-en pc | ![hint-en pc before](hint-en/pc-before.png) | ![hint-en pc after](hint-en/pc-after.png) | ![hint-en pc diff](hint-en/pc-diff.png) |
| hint-en mobile | ![hint-en mobile before](hint-en/mobile-before.png) | ![hint-en mobile after](hint-en/mobile-after.png) | ![hint-en mobile diff](hint-en/mobile-diff.png) |
| complete-en pc | ![complete-en pc before](complete-en/pc-before.png) | ![complete-en pc after](complete-en/pc-after.png) | ![complete-en pc diff](complete-en/pc-diff.png) |
| complete-en mobile | ![complete-en mobile before](complete-en/mobile-before.png) | ![complete-en mobile after](complete-en/mobile-after.png) | ![complete-en mobile diff](complete-en/mobile-diff.png) |

## 성능 / Measurements

Three fresh contexts per side, alternating order, 360×680 touch emulation on Chrome. Both sides open and close the real board. After also performs a local code lookup and sorting game. Measurement uses local request interception, direct DOM actions and forced garbage collection. Timing excludes presentation. These are desktop browser measurements, not results from a physical phone or cellular network.

| Overview | Time (ms) | Heap above idle (B) | Feature requests |
|---|---:|---:|---:|
| Before | 9.80 | 955,580 | 0 |
| After | 9.80 | 959,824 | 0 |

Town sites, median / p95 milliseconds over 25 blocks of 50 scans with the same markers and time fixed.

Before 0.0020 / 0.0040 ms. After 0.0020 / 0.0040 ms.

Town module gzip change +439 B. English dictionary gzip change +568 B, both against branch point 114a414c55b41a9a395ad388696d1f27fa9dc7e1. The following actions are new, so there is no equivalent baseline duration.

| Action | First use, median (ms) | Reopened, median (ms) |
|---|---:|---:|
| guide | 19.20 | 1.70 |
| region | 6.00 | 4.10 |
| solve | 9.30 | 1.20 |

| Version | State | Heap (B) | Nodes | Listeners |
|---|---|---:|---:|---:|
| Before | home | 4,127,368 | 20 | 17 |
| Before | start | 5,082,948 | 39 | 31 |
| Before | loaded | 5,183,332 | 38 | 31 |
| Before | closed | 5,174,176 | 23 | 30 |
| Before | turn8 | 5,476,192 | 38 | 31 |
| Before | turn16 | 5,509,996 | 23 | 30 |
| Before | turn32 | 5,530,360 | 23 | 30 |
| Before | turn48 | 5,545,792 | 23 | 30 |
| Before | turn64 | 5,547,760 | 23 | 30 |
| After | home | 4,127,656 | 20 | 17 |
| After | start | 5,087,480 | 42 | 32 |
| After | loaded | 5,294,556 | 85 | 42 |
| After | closed | 5,288,136 | 23 | 30 |
| After | turn8 | 5,636,436 | 23 | 30 |
| After | turn16 | 5,668,128 | 23 | 30 |
| After | turn32 | 5,881,092 | 23 | 30 |
| After | turn48 | 5,898,760 | 23 | 30 |
| After | turn64 | 5,902,364 | 23 | 30 |

Median of paired changes from each context's idle state after first close +113,532 B, after 64 reopens +354,276 B. Loaded JavaScript modules can remain resident. The dialogs remove their DOM and cancel pending loads on close. There is no separate update loop or renderer registration.

Cost: +0 draws, +0 triangles, +0 ms per frame, +0.354 MB retained post-GC after 64 reopens.

## 지형과 범위 / Terrain and coverage

We evaluated all 1,838 township layouts, testing both the board and locker footprint at the center and at eight compass directions. Of 255 potential pairs, 254 pairs, including 142 in counties, had neither the water code nor the unknown code in those samples. Jodo-myeon in Jindo-gun had mixed coverage. The static samples do not confirm paths or admission. The live action requires both objects to be placed and the player to be close on foot.

Reproduced the data using `python -B -X utf8 scripts/postal-game/bake.py --download --check`. The source and logic checks cover repeated postcodes, valid deal order and matching township layouts.

## 검증 / Checks

- Corrected the completed list after the initial English comparison showed the checkmark and code touching a name. The code column now sizes to its contents. The 320px touch test checks that the completed codes and names stay at least eight pixels apart. Repeated the desktop and mobile comparisons and the 64-visit measurement after this change, and confirmed that the built CSS matches the checked source byte for byte.
- An initial offline contract check lacked streamer-shaders.json. Generated the standard shader files via node scripts/shaders.mjs, then passed all 3,782 JSON contracts and 2,624 ARCH headers. Korean text coverage passed with 32,785 strings. Korean and English tests exercised travel, changing bodies, departure during a delayed fetch, retry, locker replacement and sorting.
- The CI plan against 114a414c55b4 selected 17 tests. npm run perf:quick passed, npm run ci:related passed all 17 with zero skips and retries and npm run ui:verify passed for Korean and English on desktop and mobile. The last 32 closes added 21,272 B on the feature side versus 17,400 B on the comparison side, with 23 nodes and 30 listeners in both at 32 and 64.
- npm run smoke passed with 46 frames, finite walking coordinates and zero console errors.
