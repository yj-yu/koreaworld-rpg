# 영문 역명 검색 / English station names

Before e6e5ed992f96e50ef48063c6833c10ab42500f08

After 658ff63851820f3ef45c4beb5f0280ea7a121629

정선역에서 지역 검색을 열고 영문 역명을 붙여넣었습니다. 이전에는 일치 항목이 없었고, 변경 후에는 해당 역 하나와 지도 핀이 표시됩니다.
Starting at Jeongseon Station, the same pasted queries change from no regional results to one station with its map pin.
게임의 공통 스타일과 터치 설정을 사용했습니다. 외부 글꼴은 요청하지 않아 시스템 대체 글꼴이 적용될 수 있습니다.
The comparison uses shared game styles and touch settings. External fonts are disabled, so a system fallback may be used.
실제 검색 모듈과 지도 미리보기에서 비교했습니다. 전체 게임, 기차 탑승, 실물 휴대폰은 시험하지 않았습니다.
The comparison isolates the production regional search and map preview. It excludes the full game, boarding and physical phones.

두 화면 모두 기준 main의 영어 사전을 사용했습니다. 개성 인삼밭과 영흥도버스터미널 번역 두 건만 추가됐음을 확인했습니다.
Both views use the baseline English dictionary. Its only additions are the Kaesong ginseng field and Yeongheungdo Bus Terminal.

공항 검색 모듈 layout.js와 hubs.js는 전후 모두 기준 main을 사용했습니다. 변경 후 화면은 이 기준에 역명 검색 변경을 적용한 결과입니다.
Both sides use layout.js and hubs.js from the stated main baseline. After applies the station-search change to those common dependencies.

검색 후 선택된 첫 결과가 있으면 게임의 목록 탐색과 같은 방식으로 해당 행까지 필요한 만큼 스크롤한 뒤 촬영했습니다.
When a result is selected, the comparison scrolls only as far as needed to show that row, matching the search navigation behavior.

<details><summary>Jeongseon Station (ko)</summary>

| 화면 / View | Before | After | Diff |
|---|---|---|---|
| pc 1280x720 | ![jeongseon-ko pc before](jeongseon-ko/pc-before.png) | ![jeongseon-ko pc after](jeongseon-ko/pc-after.png) | ![jeongseon-ko pc diff](jeongseon-ko/pc-diff.png) |
| mobile 390x844 | ![jeongseon-ko mobile before](jeongseon-ko/mobile-before.png) | ![jeongseon-ko mobile after](jeongseon-ko/mobile-after.png) | ![jeongseon-ko mobile diff](jeongseon-ko/mobile-diff.png) |
| narrow 360x740 | ![jeongseon-ko narrow before](jeongseon-ko/narrow-before.png) | ![jeongseon-ko narrow after](jeongseon-ko/narrow-after.png) | ![jeongseon-ko narrow diff](jeongseon-ko/narrow-diff.png) |

</details>

<details><summary>Jeongseon Station (en)</summary>

| 화면 / View | Before | After | Diff |
|---|---|---|---|
| pc 1280x720 | ![jeongseon-en pc before](jeongseon-en/pc-before.png) | ![jeongseon-en pc after](jeongseon-en/pc-after.png) | ![jeongseon-en pc diff](jeongseon-en/pc-diff.png) |
| mobile 390x844 | ![jeongseon-en mobile before](jeongseon-en/mobile-before.png) | ![jeongseon-en mobile after](jeongseon-en/mobile-after.png) | ![jeongseon-en mobile diff](jeongseon-en/mobile-diff.png) |
| narrow 360x740 | ![jeongseon-en narrow before](jeongseon-en/narrow-before.png) | ![jeongseon-en narrow after](jeongseon-en/narrow-after.png) | ![jeongseon-en narrow diff](jeongseon-en/narrow-diff.png) |

</details>

<details><summary>Auraji Station (ko)</summary>

| 화면 / View | Before | After | Diff |
|---|---|---|---|
| pc 1280x720 | ![auraji-ko pc before](auraji-ko/pc-before.png) | ![auraji-ko pc after](auraji-ko/pc-after.png) | ![auraji-ko pc diff](auraji-ko/pc-diff.png) |
| mobile 390x844 | ![auraji-ko mobile before](auraji-ko/mobile-before.png) | ![auraji-ko mobile after](auraji-ko/mobile-after.png) | ![auraji-ko mobile diff](auraji-ko/mobile-diff.png) |
| narrow 360x740 | ![auraji-ko narrow before](auraji-ko/narrow-before.png) | ![auraji-ko narrow after](auraji-ko/narrow-after.png) | ![auraji-ko narrow diff](auraji-ko/narrow-diff.png) |

</details>

<details><summary>Auraji Station (en)</summary>

| 화면 / View | Before | After | Diff |
|---|---|---|---|
| pc 1280x720 | ![auraji-en pc before](auraji-en/pc-before.png) | ![auraji-en pc after](auraji-en/pc-after.png) | ![auraji-en pc diff](auraji-en/pc-diff.png) |
| mobile 390x844 | ![auraji-en mobile before](auraji-en/mobile-before.png) | ![auraji-en mobile after](auraji-en/mobile-after.png) | ![auraji-en mobile diff](auraji-en/mobile-diff.png) |
| narrow 360x740 | ![auraji-en narrow before](auraji-en/narrow-before.png) | ![auraji-en narrow after](auraji-en/narrow-after.png) | ![auraji-en narrow diff](auraji-en/narrow-diff.png) |

</details>

<details><summary>Gangjin Station (ko)</summary>

| 화면 / View | Before | After | Diff |
|---|---|---|---|
| pc 1280x720 | ![gangjin-ko pc before](gangjin-ko/pc-before.png) | ![gangjin-ko pc after](gangjin-ko/pc-after.png) | ![gangjin-ko pc diff](gangjin-ko/pc-diff.png) |
| mobile 390x844 | ![gangjin-ko mobile before](gangjin-ko/mobile-before.png) | ![gangjin-ko mobile after](gangjin-ko/mobile-after.png) | ![gangjin-ko mobile diff](gangjin-ko/mobile-diff.png) |
| narrow 360x740 | ![gangjin-ko narrow before](gangjin-ko/narrow-before.png) | ![gangjin-ko narrow after](gangjin-ko/narrow-after.png) | ![gangjin-ko narrow diff](gangjin-ko/narrow-diff.png) |

</details>

<details><summary>Gangjin Station (en)</summary>

| 화면 / View | Before | After | Diff |
|---|---|---|---|
| pc 1280x720 | ![gangjin-en pc before](gangjin-en/pc-before.png) | ![gangjin-en pc after](gangjin-en/pc-after.png) | ![gangjin-en pc diff](gangjin-en/pc-diff.png) |
| mobile 390x844 | ![gangjin-en mobile before](gangjin-en/mobile-before.png) | ![gangjin-en mobile after](gangjin-en/mobile-after.png) | ![gangjin-en mobile diff](gangjin-en/mobile-diff.png) |
| narrow 360x740 | ![gangjin-en narrow before](gangjin-en/narrow-before.png) | ![gangjin-en narrow after](gangjin-en/narrow-after.png) | ![gangjin-en narrow diff](gangjin-en/narrow-diff.png) |

</details>
