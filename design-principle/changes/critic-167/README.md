# 이어하기와 여행 HUD / Continue and travel HUD

최신 main에서 같은 조건으로 촬영한 PR #167 비교입니다. 기존 20차와 21차 폴더는 동기화 전 기록입니다.

PR #167 comparisons against main. The previous round 20 and 21 folders show earlier work.

- Before `273ab4b50334363ad4e23027aa1c3cacd1a41bbf`
- Start `89394ae1f78424cefb21abdffee9ed8304020d7e`
- PC HUD `0437d5e93fdee9765091e217cceb1744e5b2e457`
- Mobile HUD `c6089bc66a7b98a7683631b3beab9588b2822a35`

Chrome, npm run ui:visual, CSS pixels, reduced motion. PC 1280 × 720, narrow 960 × 540, mobile 390 × 844, short 390 × 664, compact 360 × 800, landscape 844 × 390.

시작 화면에는 같은 시민의 10분 전 저장 기록과 4명의 후보를 넣었습니다. main은 이어하기를 지원하지 않아 추천 시민이 무작위로 표시됩니다. PC에서 이어하기 후 T 키로 시각을 넘기고 다시 불러와 같은 시민과 바뀐 시각이 유지되는지 확인했습니다. 휴대폰은 새 사람 선택으로 기존 시민 선택 창이 열리는지 확인했습니다.

Both builds received the same ten-minute-old save and four candidates. Main offers random suggestions. The desktop check continued the day, pressed T and verified the citizen and clock after reload. The phone check opened the original citizen picker.

게임 HUD는 구로구 시민과 시작 시각을 고정했습니다. 주변 인원은 달라질 수 있습니다. 버스는 실제 표시 모듈에 동일한 가상 탑승 정보를 전달했습니다. 부산에서는 퀴즈와 라디오를 동시에 표시하고 성격 질문을 호출했습니다. 좁은 PC는 탐험 HUD가 붙기 전 임무 영역에 비교용 윤곽선을 넣었습니다.

Gameplay uses a fixed Guro citizen and clock. Nearby counts vary. A simulated bus trip drives the real riding panel. The Busan scenario forces the radio and quiz open and requests the personality prompt. The narrow view outlines the fallback HUD before exploration loads.

| 화면 / View | Before | After | Diff |
| --- | --- | --- |
| pc ko 시작 / Start | ![pc start before](start/pc-before.png) | ![pc start after](start/pc-after.png) | ![pc start diff](start/pc-diff.png) |
| mobile ko 시작 / Start | ![mobile start before](start/mobile-before.png) | ![mobile start after](start/mobile-after.png) | ![mobile start diff](start/mobile-diff.png) |
| compact en 시작 / Start | ![compact start before](start/compact-before.png) | ![compact start after](start/compact-after.png) | ![compact start diff](start/compact-diff.png) |
| landscape en 시작 / Start | ![landscape start before](start/landscape-before.png) | ![landscape start after](start/landscape-after.png) | ![landscape start diff](start/landscape-diff.png) |
| pc en 부산 / Busan | ![pc busan before](busan/pc-before.png) | ![pc busan after](busan/pc-after.png) | ![pc busan diff](busan/pc-diff.png) |
| landscape en 부산 / Busan | ![landscape busan before](busan/landscape-before.png) | ![landscape busan after](busan/landscape-after.png) | ![landscape busan diff](busan/landscape-diff.png) |
| pc en 승차 / Bus | ![pc bus before](bus/pc-before.png) | ![pc bus after](bus/pc-after.png) | ![pc bus diff](bus/pc-diff.png) |
| mobile en 승차 / Bus | ![mobile bus before](bus/mobile-before.png) | ![mobile bus after](bus/mobile-after.png) | ![mobile bus diff](bus/mobile-diff.png) |
| short en 승차 / Bus | ![short bus before](bus/short-before.png) | ![short bus after](bus/short-after.png) | ![short bus diff](bus/short-diff.png) |
| landscape en 승차 / Bus | ![landscape bus before](bus/landscape-before.png) | ![landscape bus after](bus/landscape-after.png) | ![landscape bus diff](bus/landscape-diff.png) |
| mobile en 상단 / Toolbar | ![mobile top-bar before](top-bar/mobile-before.png) | ![mobile top-bar after](top-bar/mobile-after.png) | ![mobile top-bar diff](top-bar/mobile-diff.png) |
| landscape en 상단 / Toolbar | ![landscape top-bar before](top-bar/landscape-before.png) | ![landscape top-bar after](top-bar/landscape-after.png) | ![landscape top-bar diff](top-bar/landscape-diff.png) |
| mobile en 위치 / Location | ![mobile hud before](hud/mobile-before.png) | ![mobile hud after](hud/mobile-after.png) | ![mobile hud diff](hud/mobile-diff.png) |
| short en 위치 / Location | ![short hud before](hud/short-before.png) | ![short hud after](hud/short-after.png) | ![short hud diff](hud/short-diff.png) |
| landscape en 위치 / Location | ![landscape hud before](hud/landscape-before.png) | ![landscape hud after](hud/landscape-after.png) | ![landscape hud diff](hud/landscape-diff.png) |
| pc en 친구 / Friends | ![pc drawer before](drawer/pc-before.png) | ![pc drawer after](drawer/pc-after.png) | ![pc drawer diff](drawer/pc-diff.png) |
| pc ko 좁은 창 / Narrow | ![pc hud-960 before](hud-960/pc-before.png) | ![pc hud-960 after](hud-960/pc-after.png) | ![pc hud-960 diff](hud-960/pc-diff.png) |
