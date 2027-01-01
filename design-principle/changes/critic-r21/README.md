# 크리틱 21차 / Critic round 21

Before: main dd658badf, After: 이 브랜치 / this branch (PR #167)

두 쪽을 각각 `npm run build`로 빌드해 `vite preview`(main 4174, 브랜치 4173)로 띄우고 `npm run ui:visual`을 직접 돌렸다. Playwright Chromium headless, SwiftShader, 배율 1, 동작 줄이기, `ko-KR` 로캘과 `?lang=en`. 20차와 같이 한 시민(구로구 65세, 06f517...)만 남긴 스폰 풀로 약 11시 04분에 시작했다. 시나리오는 [scenarios/](scenarios/). 주황색은 RGB 중 한 채널이라도 12를 넘게 바뀐 픽셀이다.

Both sides were built with `npm run build`, served with `vite preview` (main on 4174, branch on 4173) and compared manually with `npm run ui:visual`. Headless Playwright Chromium with SwiftShader, scale 1, reduced motion, `ko-KR` locale and `?lang=en`. As in round 20, the spawn pool is reduced to one citizen (Guro-gu, 65, 06f517...) starting at about 11:04. Scenarios are in [scenarios/](scenarios/). Orange marks a difference above 12 in any RGB channel.

## 가로 폰 부산 퀴즈와 라디오 / Landscape Busan quiz and radio

main은 라디오가 가운데 정렬(translateX -50%)이라 퀴즈 밑으로 들어갔다. 브랜치는 퀴즈가 떠 있는 동안 라디오를 장소 카드와 퀴즈 사이(left 212 px, 너비 최대 200 px)에 두고 정렬 변환을 푼다. 장소 카드(#hud)도 함께 찍어 세 카드가 겹치지 않음을 보였다. 퀴즈 카드가 낮게 눌리는 것은 main에도 있는 문제다(20차).

On main the radio is centered (translateX -50%) and slides under the quiz. The branch puts the radio between the place card and the quiz (left 212 px, at most 200 px wide) while the quiz is open, and drops the centering transform. The place card (#hud) is captured too, to show the three cards do not overlap. The squeezed quiz card exists on main as well (round 20).

| 화면 / View | Before | After | Diff |
| --- | --- | --- | --- |
| 부산 / Busan 844 × 390 | [<img alt="busan landscape before" width="280" src="busan-land/landscape-before.png">](busan-land/landscape-before.png) | [<img alt="busan landscape after" width="280" src="busan-land/landscape-after.png">](busan-land/landscape-after.png) | [<img alt="busan landscape diff" width="280" src="busan-land/landscape-diff.png">](busan-land/landscape-diff.png) |

## 폰 위 막대 / Touch top bar

사람 아이콘 아래에 'People' 글을 붙였다. 아이콘은 그대로이고 없앤 단추는 없다.

The people icon now has a "People" caption. The icons are unchanged and no button was removed.

| 화면 / View | Before | After | Diff |
| --- | --- | --- | --- |
| 390 × 844 | [<img alt="top bar mobile before" width="145" src="top-bar/mobile-before.png">](top-bar/mobile-before.png) | [<img alt="top bar mobile after" width="145" src="top-bar/mobile-after.png">](top-bar/mobile-after.png) | [<img alt="top bar mobile diff" width="145" src="top-bar/mobile-diff.png">](top-bar/mobile-diff.png) |
| 844 × 390 | [<img alt="top bar landscape before" width="280" src="top-bar/landscape-before.png">](top-bar/landscape-before.png) | [<img alt="top bar landscape after" width="280" src="top-bar/landscape-after.png">](top-bar/landscape-after.png) | [<img alt="top bar landscape diff" width="280" src="top-bar/landscape-diff.png">](top-bar/landscape-diff.png) |

## 친구 창 바닥 줄 / Friends drawer footer

장소를 쉼표로 잇고('Gasan-dong, Geumcheon-gu') 시계는 창이 열린 동안 1초마다 맞춘다.

The place is joined with commas ("Gasan-dong, Geumcheon-gu") and the clock updates every second while the drawer is open.

| 화면 / View | Before | After | Diff |
| --- | --- | --- | --- |
| 1280 × 720 | [<img alt="drawer pc before" width="280" src="drawer/pc-before.png">](drawer/pc-before.png) | [<img alt="drawer pc after" width="280" src="drawer/pc-after.png">](drawer/pc-after.png) | [<img alt="drawer pc diff" width="280" src="drawer/pc-diff.png">](drawer/pc-diff.png) |

## 시작 화면 / Start screen

main dd658badf에는 이어하기(20차)가 없어 Before는 보통 시작 단추다. After는 20차 이어하기 위에서 작은 칩 이름을 '지난 자리(Last spot)'로 바꿨다. 이 화면에서는 스폰 자리가 'Where you left off'로 보이고 칩은 숨어 있다.

main dd658badf has no Continue (round 20), so Before shows the usual start button. After renames the small chip to "Last spot". On this screen the spawn point reads "Where you left off" and the chip is hidden.

| 화면 / View | Before | After | Diff |
| --- | --- | --- | --- |
| 1280 × 720 | [<img alt="start pc before" width="280" src="start/pc-before.png">](start/pc-before.png) | [<img alt="start pc after" width="280" src="start/pc-after.png">](start/pc-after.png) | [<img alt="start pc diff" width="280" src="start/pc-diff.png">](start/pc-diff.png) |
| 390 × 844 | [<img alt="start mobile before" width="145" src="start/mobile-before.png">](start/mobile-before.png) | [<img alt="start mobile after" width="145" src="start/mobile-after.png">](start/mobile-after.png) | [<img alt="start mobile diff" width="145" src="start/mobile-diff.png">](start/mobile-diff.png) |

## 비교하지 않은 것 / Not compared

- 알림 중복, T 빨리 감기, 욕구, 카메라: 배치가 아니라 동작과 시간이라 값으로 쟀다 (docs/critic-log.md 21차). / Toast duplicates, T fast forward, needs and camera are behavior and timing, measured as numbers in docs/critic-log.md round 21.
- 한국어 화면: 영어(기본값)만 찍었다. / Korean UI: only English (the default) was captured.
