# 크리틱 20차 / Critic round 20

[Before, main d68a498db](https://github.com/yj-yu/koreaworld-rpg/commit/d68a498dbd13b6c57b02379b8eb093f4726b45e3)　[After, 68ba11e98](https://github.com/yj-yu/koreaworld-rpg/commit/68ba11e981ac9971a920f3a54f6fb72bc1f86427)

두 커밋을 각각 `npm run build`로 빌드해 `vite preview`(main 5207, 브랜치 5199)로 띄우고 `npm run ui:visual`을 직접 돌렸다. Playwright Chromium headless, SwiftShader, 배율 1, 동작 줄이기, `ko-KR` 로캘과 `?lang=en`(영어 화면, 게임 기본값)이다. 두 쪽 모두 같은 시민(구로구 65세, 06f517...)만 남긴 스폰 풀로 약 11시 04분에 시작했다. 시나리오는 [scenarios/](scenarios/)에 있다. 주황색은 RGB 중 한 채널이라도 12를 넘게 바뀐 픽셀이다. 시작 화면 After는 f1a35af67에서 찍었다. 68ba11e98은 그 위에 가로 폰 HUD CSS 한 줄만 고친 커밋이라 시작 화면에는 닿지 않는다.

Both commits were built with `npm run build`, served with `vite preview` (main on 5207, branch on 5199) and compared manually with `npm run ui:visual`. Headless Playwright Chromium with SwiftShader, scale 1, reduced motion, `ko-KR` locale and `?lang=en` (English, the game default). Both sides used a spawn pool reduced to one citizen (Guro-gu, 65, 06f517...) starting at about 11:04. Scenarios are in [scenarios/](scenarios/). Orange marks a difference above 12 in any RGB channel. The start screen After was captured on f1a35af67. 68ba11e98 only adds one landscape HUD CSS selector on top, which does not touch the start screen.

## 시작 화면 이어하기 / Start screen with a saved day

두 쪽 모두 12시간 안의 이어하기 칸(`seoulworld-rpg.cont.v1`, 10분 전, 같은 사람의 `body.v1 cur`)을 미리 넣었다. main에는 이어하기가 없어 같은 칸이 있어도 '랜덤 시민'과 'Live a day in someone's shoes'만 보인다. 브랜치는 첫 단추가 'Continue as Jung Sangguk (Guro-gu, 11:04)', 둘째 단추가 'Start as a new person'이고 스폰 자리는 'Where you left off'다. 폰에서는 첫 단추가 두 줄로 접히지만 이름, 구, 시각이 다 보인다. 제목이 위로 올라간 것(PC 23 px, 폰 13 px)은 단추가 하나 늘어 가운데 정렬이 바뀐 것이다.

Both sides were seeded with a continue entry less than 12 hours old (`seoulworld-rpg.cont.v1`, 10 minutes ago, matching `body.v1 cur`). main has no Continue, so it still shows a random citizen and "Live a day in someone's shoes". The branch shows "Continue as Jung Sangguk (Guro-gu, 11:04)" first, "Start as a new person" second, and the spawn point reads "Where you left off". On the phone the first button wraps to two lines with name, district and time intact. The upward shift of the title (23 px on desktop, 13 px on the phone) comes from the extra button in the vertically centered block.

| 화면 / View | Before | After | Diff |
| --- | --- | --- | --- |
| 시작 / Start 1280 × 720 | [<img alt="start pc before" width="280" src="start/start/pc-before.png">](start/start/pc-before.png) | [<img alt="start pc after" width="280" src="start/start/pc-after.png">](start/start/pc-after.png) | [<img alt="start pc diff" width="280" src="start/start/pc-diff.png">](start/start/pc-diff.png) |
| 시작 / Start 390 × 844 | [<img alt="start mobile before" width="145" src="start/start/mobile-before.png">](start/start/mobile-before.png) | [<img alt="start mobile after" width="145" src="start/start/mobile-after.png">](start/start/mobile-after.png) | [<img alt="start mobile diff" width="145" src="start/start/mobile-diff.png">](start/start/mobile-diff.png) |

## 깃든 뒤 접힌 장소 카드 / Collapsed place card after possessing

깃든 직후 3초, 접힌 `#hud-me`만 남겼다. 목표는 'Cafe, 180m, 서쪽'이다. 지금 기본 화면인 탐험 HUD(`body.explore`)는 접힌 카드에서 목적지(`.hm-p`)를 이미 숨기므로 20차의 '목적지 둘째 줄' 규칙이 보이는 차이를 만들지 않는다 (세로 0.00%, 가로 0.00%). 처음 비교에서는 가로 폰에서 거리 '← 180m'가 ▾ 오른쪽으로 떨어졌다(0.29%). 20차의 `flex-wrap: nowrap`이 탐험 HUD의 줄바꿈을 덮었기 때문이라 68ba11e98에서 그 규칙을 탐험 HUD 밖으로 한정했고, 다시 찍은 값이 아래 표다.

Captured three seconds after possessing, with only the collapsed `#hud-me` visible. The goal is "Cafe, 180m, west". The exploration HUD (`body.explore`), now the default, already hides the destination (`.hm-p`) in the collapsed card, so the round 20 second-line rule makes no visible difference here (portrait 0.00%, landscape 0.00%). The first comparison showed the landscape distance "← 180m" detached to the right of the ▾ (0.29%), because the round 20 `flex-wrap: nowrap` overrode the exploration HUD wrapping. 68ba11e98 limits that rule to non-exploration HUDs, and the table shows the recapture.

| 화면 / View | Before | After | Diff |
| --- | --- | --- | --- |
| 장소 카드 / Place card 390 × 844 | [<img alt="hud mobile before" width="145" src="hud/hud/mobile-before.png">](hud/hud/mobile-before.png) | [<img alt="hud mobile after" width="145" src="hud/hud/mobile-after.png">](hud/hud/mobile-after.png) | [<img alt="hud mobile diff" width="145" src="hud/hud/mobile-diff.png">](hud/hud/mobile-diff.png) |
| 장소 카드 / Place card 844 × 390 | [<img alt="hud landscape before" width="280" src="hud/hud/landscape-before.png">](hud/hud/landscape-before.png) | [<img alt="hud landscape after" width="280" src="hud/hud/landscape-after.png">](hud/hud/landscape-after.png) | [<img alt="hud landscape diff" width="280" src="hud/hud/landscape-diff.png">](hud/hud/landscape-diff.png) |

## 부산 퀴즈, 라디오, 성격 질문 / Busan quiz, radio and survey

깃든 뒤 부산(35.1577, 129.0596)으로 옮기고 `scripts/ui-overlap-check.mjs`의 `busan+god-q` 단계와 같이 도시 퀴즈와 지역 라디오를 띄운 다음 0.9초 뒤 성격 질문(`god/me.js askItem`)을 불렀다. 4.2초 뒤 퀴즈, 라디오, 성격 질문, 소원 카드만 남겼다. main은 성격 질문이 퀴즈와 같은 자리에 떠 퀴즈를 가렸고 두 카드가 함께 숫자 키를 받는다. 브랜치는 퀴즈가 떠 있는 동안 질문이 기다린다. 라디오는 소원 카드 오른쪽(left 356 px)으로 옮겨졌다.

After possessing, the player was moved to Busan (35.1577, 129.0596). As in the `busan+god-q` step of `scripts/ui-overlap-check.mjs`, the city quiz and local radio were forced on, and the personality survey (`god/me.js askItem`) was requested 0.9 s later. The capture 4.2 s later keeps only the quiz, radio, survey and wish cards. On main the survey opens over the quiz and both take the number keys. On the branch the survey waits while the quiz is open. The radio moves to the right of the wish card (left 356 px).

| 화면 / View | Before | After | Diff |
| --- | --- | --- | --- |
| 부산 / Busan 1280 × 720 | [<img alt="busan pc before" width="280" src="busan/busan/pc-before.png">](busan/busan/pc-before.png) | [<img alt="busan pc after" width="280" src="busan/busan/pc-after.png">](busan/busan/pc-after.png) | [<img alt="busan pc diff" width="280" src="busan/busan/pc-diff.png">](busan/busan/pc-diff.png) |

PC 퀴즈 카드는 두 커밋 모두 48 px 높이로 눌린다 (스크롤 높이 245 px). `city-discovery.js`의 `bottom:276px`와 탐험 HUD의 `top:55%`가 함께 걸려서이며 main에도 있는 문제다. main에서는 성격 질문이 덮어 보이지 않았을 뿐이다. 이 PR에서는 고치지 않았다.

On both commits the desktop quiz card is squeezed to 48 px (scroll height 245 px) because `bottom:276px` from `city-discovery.js` and `top:55%` from the exploration HUD apply together. This exists on main, where the survey covered it. It is not fixed in this PR.

## 960 × 540 HUD 겹침 (main CI 막힘) / 960 × 540 HUD overlap (CI blocker on main)

Before는 main dd658badf, After는 이 브랜치다. `tests/perf-budget.mjs` SENTINEL-07과 같은 상태(시작 단추 전, `?lang=ko`, 시청역 안내, 속도, 임무 카드를 강제로 켬)를 [scenarios/hud-960.mjs](scenarios/hud-960.mjs)로 찍었다. 탐험 HUD가 붙기 전에는 빈 임무 카드에 바탕이 없어 시험이 재는 상자를 점선(파랑, 임무 카드는 주황)으로 그렸다. main은 HUD 개편(ab5e3c58a)의 `#quest-hud` 기본 자리(top 20 px, left 288 px)가 가운데 메뉴(#topbar)와 그 아래 역 안내(낮은 화면 top 44 px)에 겹친다. 브랜치는 `body:not(.explore)`일 때만 top 88 px로 내려 둘 밑에 둔다. 실제 플레이의 탐험 HUD 자리는 그대로다 (0.40% 바뀜).

Before is main dd658badf, After is this branch. [scenarios/hud-960.mjs](scenarios/hud-960.mjs) reproduces the SENTINEL-07 state of `tests/perf-budget.mjs` (before the start button, `?lang=ko`, City Hall station prompt, speed and mission card forced on). The empty mission card has no fill before the exploration HUD loads, so the measured boxes are dashed (blue, mission card orange). On main the HUD redesign (ab5e3c58a) puts the default `#quest-hud` at top 20 px, left 288 px, over the centered menu (#topbar) and the station prompt below it (top 44 px on short screens). The branch moves it to top 88 px only under `body:not(.explore)`, below both. The exploration HUD position used in play is unchanged (0.40% changed).

| 화면 / View | Before | After | Diff |
| --- | --- | --- | --- |
| HUD 960 × 540 | [<img alt="hud 960 before" width="280" src="hud-960/hud-960/pc-before.png">](hud-960/hud-960/pc-before.png) | [<img alt="hud 960 after" width="280" src="hud-960/hud-960/pc-after.png">](hud-960/hud-960/pc-after.png) | [<img alt="hud 960 diff" width="280" src="hud-960/hud-960/pc-diff.png">](hud-960/hud-960/pc-diff.png) |

## 비교하지 않은 것 / Not compared

- 버스 노선 이름 'Local bus (route estimate)'와 탄 동안 줄 '🚌 {no} → Next: {stop}': SwiftShader에서 탄 버스가 오래 서 있어(비평 기록 20차) 같은 조건으로 맞추지 못했다. / Bus route labels and the riding line: the boarded bus stays stopped under SwiftShader (critic log round 20), so matching conditions could not be set up.
- T 키 시간 넘기기, 알림 중복 막기: 배치가 아니라 동작과 시간의 변화라 이미지로 비교하지 않았다. 값은 docs/critic-log.md 20차. / T key fast-forward and toast dedupe: behavior and timing, not layout. Measurements are in docs/critic-log.md round 20.
- 폰 길고양이 카드 빈 줄 찾기: 고양이를 같은 거리에 두는 조건을 만들지 못했다. / Mobile stray-cat card placement: a cat at a matching distance could not be staged.
- 한국어 화면: 영어(기본값)만 찍었다. / Korean UI: only English (the default) was captured.
