# 학교 인근 버스 정류장 / Public bus stops near schools

Before `f9aa1621428e8453411bbc11e2da44ed362af876`

After `cf49d9960e41e6a6145b976d8e87603e4c9f5dc6`

진부고등학교 기준점, 게임 평일 조건으로 실제 버스 목록을 비교했습니다. 기존에는 기본 목록을 쓰고, 변경 후에는 학교 인근 정류장 메뉴로 들어갑니다. 각 목록에서 같은 학교 이름을 입력하고 방향을 바꿉니다.

The isolated npm run ui:visual fixture opens the production transfer directory at the Jinbu High School reference point on an in-game weekday. Both sides search for the same school and change direction. After opens the new public stop directory. The Jangpyeong trip uses route 120 outbound and 210 on return.

Chrome at 1366x768 desktop and 360x740 touch emulation. Uses real local bus packs and production controls, with an isolated page and stub map callbacks. The game does not guide players into a school.

### 환승 목록 / Transfer directory

| 화면 / Screen | Before | After | Diff |
|---|---|---|---|
| pc | ![entry pc before](entry/pc-before.png) | ![entry pc after](entry/pc-after.png) | ![entry pc diff](entry/pc-diff.png) |
| mobile | ![entry mobile before](entry/mobile-before.png) | ![entry mobile after](entry/mobile-after.png) | ![entry mobile diff](entry/mobile-diff.png) |

### 평창 진부고등학교 방면 / Jinbu High School

| 화면 / Screen | Before | After | Diff |
|---|---|---|---|
| pc | ![jinbu pc before](jinbu/pc-before.png) | ![jinbu pc after](jinbu/pc-after.png) | ![jinbu pc diff](jinbu/pc-diff.png) |
| mobile | ![jinbu mobile before](jinbu/mobile-before.png) | ![jinbu mobile after](jinbu/mobile-after.png) | ![jinbu mobile diff](jinbu/mobile-diff.png) |

### 장평터미널 방면 / Jangpyeong Terminal

| 화면 / Screen | Before | After | Diff |
|---|---|---|---|
| pc | ![return pc before](return/pc-before.png) | ![return pc after](return/pc-after.png) | ![return pc diff](return/pc-diff.png) |
| mobile | ![return mobile before](return/mobile-before.png) | ![return mobile after](return/mobile-after.png) | ![return mobile diff](return/mobile-diff.png) |
