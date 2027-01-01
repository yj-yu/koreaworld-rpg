# 지역 버스 배차 기록 / Regional bus timetable records

Before 547d338c032d5245f5ecd2ebda44efc70fa92584

After b542d523998e0a53b8d5dd68b6459f2834dc95d9

양쪽 모두 비교 기준 main의 planner.js와 planner-time.js를 사용했습니다. 변경 후에는 위 커밋의 화면과 문구 변경을 적용했습니다.
Both sides use planner.js and planner-time.js from the listed Before revision. After applies the listed feature commit’s screen and translation changes.

세종 274번 양지고등학교 2026-12-23, 춘천 2-S 상공회의소 2026-12-25 정오입니다. 배차 기록이 없는 경우 운행 종료로 단정하지 않고 빈 막차 행을 숨깁니다.
Sejong 274 on Dec 23 and Chuncheon 2-S on Dec 25, 2026, at noon. The board and stop sequence distinguish a day with no listed trips from a last bus that has already left.
실제 배포용 노선과 휴대폰 화면 모듈을 사용한 독립 비교입니다. 해당 노선이 보이도록 목록을 스크롤했습니다. 전체 게임과 실물 기기는 제외했습니다.
Isolated phone views using production packs, timetable, screen renderer and extracted phone controls. The target row is scrolled into view. This excludes the full game and physical devices.

<details><summary>세종 274 board (ko)</summary>

| 화면 / View | Before | After | Diff |
|---|---|---|---|
| pc 1280x720 | ![sejong-board-ko pc before](sejong-board-ko/pc-before.png) | ![sejong-board-ko pc after](sejong-board-ko/pc-after.png) | ![sejong-board-ko pc diff](sejong-board-ko/pc-diff.png) |
| mobile 390x844 | ![sejong-board-ko mobile before](sejong-board-ko/mobile-before.png) | ![sejong-board-ko mobile after](sejong-board-ko/mobile-after.png) | ![sejong-board-ko mobile diff](sejong-board-ko/mobile-diff.png) |
| narrow 360x740 | ![sejong-board-ko narrow before](sejong-board-ko/narrow-before.png) | ![sejong-board-ko narrow after](sejong-board-ko/narrow-after.png) | ![sejong-board-ko narrow diff](sejong-board-ko/narrow-diff.png) |

</details>

<details><summary>세종 274 board (en)</summary>

| 화면 / View | Before | After | Diff |
|---|---|---|---|
| pc 1280x720 | ![sejong-board-en pc before](sejong-board-en/pc-before.png) | ![sejong-board-en pc after](sejong-board-en/pc-after.png) | ![sejong-board-en pc diff](sejong-board-en/pc-diff.png) |
| mobile 390x844 | ![sejong-board-en mobile before](sejong-board-en/mobile-before.png) | ![sejong-board-en mobile after](sejong-board-en/mobile-after.png) | ![sejong-board-en mobile diff](sejong-board-en/mobile-diff.png) |
| narrow 360x740 | ![sejong-board-en narrow before](sejong-board-en/narrow-before.png) | ![sejong-board-en narrow after](sejong-board-en/narrow-after.png) | ![sejong-board-en narrow diff](sejong-board-en/narrow-diff.png) |

</details>

<details><summary>세종 274 sequence (ko)</summary>

| 화면 / View | Before | After | Diff |
|---|---|---|---|
| pc 1280x720 | ![sejong-sequence-ko pc before](sejong-sequence-ko/pc-before.png) | ![sejong-sequence-ko pc after](sejong-sequence-ko/pc-after.png) | ![sejong-sequence-ko pc diff](sejong-sequence-ko/pc-diff.png) |
| mobile 390x844 | ![sejong-sequence-ko mobile before](sejong-sequence-ko/mobile-before.png) | ![sejong-sequence-ko mobile after](sejong-sequence-ko/mobile-after.png) | ![sejong-sequence-ko mobile diff](sejong-sequence-ko/mobile-diff.png) |
| narrow 360x740 | ![sejong-sequence-ko narrow before](sejong-sequence-ko/narrow-before.png) | ![sejong-sequence-ko narrow after](sejong-sequence-ko/narrow-after.png) | ![sejong-sequence-ko narrow diff](sejong-sequence-ko/narrow-diff.png) |

</details>

<details><summary>세종 274 sequence (en)</summary>

| 화면 / View | Before | After | Diff |
|---|---|---|---|
| pc 1280x720 | ![sejong-sequence-en pc before](sejong-sequence-en/pc-before.png) | ![sejong-sequence-en pc after](sejong-sequence-en/pc-after.png) | ![sejong-sequence-en pc diff](sejong-sequence-en/pc-diff.png) |
| mobile 390x844 | ![sejong-sequence-en mobile before](sejong-sequence-en/mobile-before.png) | ![sejong-sequence-en mobile after](sejong-sequence-en/mobile-after.png) | ![sejong-sequence-en mobile diff](sejong-sequence-en/mobile-diff.png) |
| narrow 360x740 | ![sejong-sequence-en narrow before](sejong-sequence-en/narrow-before.png) | ![sejong-sequence-en narrow after](sejong-sequence-en/narrow-after.png) | ![sejong-sequence-en narrow diff](sejong-sequence-en/narrow-diff.png) |

</details>

<details><summary>춘천 2-S board (ko)</summary>

| 화면 / View | Before | After | Diff |
|---|---|---|---|
| pc 1280x720 | ![chuncheon-board-ko pc before](chuncheon-board-ko/pc-before.png) | ![chuncheon-board-ko pc after](chuncheon-board-ko/pc-after.png) | ![chuncheon-board-ko pc diff](chuncheon-board-ko/pc-diff.png) |
| mobile 390x844 | ![chuncheon-board-ko mobile before](chuncheon-board-ko/mobile-before.png) | ![chuncheon-board-ko mobile after](chuncheon-board-ko/mobile-after.png) | ![chuncheon-board-ko mobile diff](chuncheon-board-ko/mobile-diff.png) |
| narrow 360x740 | ![chuncheon-board-ko narrow before](chuncheon-board-ko/narrow-before.png) | ![chuncheon-board-ko narrow after](chuncheon-board-ko/narrow-after.png) | ![chuncheon-board-ko narrow diff](chuncheon-board-ko/narrow-diff.png) |

</details>

<details><summary>춘천 2-S board (en)</summary>

| 화면 / View | Before | After | Diff |
|---|---|---|---|
| pc 1280x720 | ![chuncheon-board-en pc before](chuncheon-board-en/pc-before.png) | ![chuncheon-board-en pc after](chuncheon-board-en/pc-after.png) | ![chuncheon-board-en pc diff](chuncheon-board-en/pc-diff.png) |
| mobile 390x844 | ![chuncheon-board-en mobile before](chuncheon-board-en/mobile-before.png) | ![chuncheon-board-en mobile after](chuncheon-board-en/mobile-after.png) | ![chuncheon-board-en mobile diff](chuncheon-board-en/mobile-diff.png) |
| narrow 360x740 | ![chuncheon-board-en narrow before](chuncheon-board-en/narrow-before.png) | ![chuncheon-board-en narrow after](chuncheon-board-en/narrow-after.png) | ![chuncheon-board-en narrow diff](chuncheon-board-en/narrow-diff.png) |

</details>

<details><summary>춘천 2-S sequence (ko)</summary>

| 화면 / View | Before | After | Diff |
|---|---|---|---|
| pc 1280x720 | ![chuncheon-sequence-ko pc before](chuncheon-sequence-ko/pc-before.png) | ![chuncheon-sequence-ko pc after](chuncheon-sequence-ko/pc-after.png) | ![chuncheon-sequence-ko pc diff](chuncheon-sequence-ko/pc-diff.png) |
| mobile 390x844 | ![chuncheon-sequence-ko mobile before](chuncheon-sequence-ko/mobile-before.png) | ![chuncheon-sequence-ko mobile after](chuncheon-sequence-ko/mobile-after.png) | ![chuncheon-sequence-ko mobile diff](chuncheon-sequence-ko/mobile-diff.png) |
| narrow 360x740 | ![chuncheon-sequence-ko narrow before](chuncheon-sequence-ko/narrow-before.png) | ![chuncheon-sequence-ko narrow after](chuncheon-sequence-ko/narrow-after.png) | ![chuncheon-sequence-ko narrow diff](chuncheon-sequence-ko/narrow-diff.png) |

</details>

<details><summary>춘천 2-S sequence (en)</summary>

| 화면 / View | Before | After | Diff |
|---|---|---|---|
| pc 1280x720 | ![chuncheon-sequence-en pc before](chuncheon-sequence-en/pc-before.png) | ![chuncheon-sequence-en pc after](chuncheon-sequence-en/pc-after.png) | ![chuncheon-sequence-en pc diff](chuncheon-sequence-en/pc-diff.png) |
| mobile 390x844 | ![chuncheon-sequence-en mobile before](chuncheon-sequence-en/mobile-before.png) | ![chuncheon-sequence-en mobile after](chuncheon-sequence-en/mobile-after.png) | ![chuncheon-sequence-en mobile diff](chuncheon-sequence-en/mobile-diff.png) |
| narrow 360x740 | ![chuncheon-sequence-en narrow before](chuncheon-sequence-en/narrow-before.png) | ![chuncheon-sequence-en narrow after](chuncheon-sequence-en/narrow-after.png) | ![chuncheon-sequence-en narrow diff](chuncheon-sequence-en/narrow-diff.png) |

</details>
