# 크리틱 29차 비교 / Critic round 29 comparison

`npm run ui:visual -- --scenario design-principle/critic-r29.mjs`, Before = 이 브랜치 7c6caf04b5의 `public/` 파일(i18n, phone, npc, life, ui)을 넣은 빌드, After = 29차 고침을 더한 빌드. 두 빌드 모두 로컬 `vite preview`, SwiftShader, 영어 화면(`?lang=en&lowspec=1&touch=1`), 같은 검토 자료(`prepareCitizen`), 움직임 줄이기. 세로 폰 390x664(sport), 가로 폰 844x340(sland), 배율 1. 시민에게 깃든 뒤 부산 초량2동(집에서 300 km 넘게)으로 옮기고, 공원 밖에서도 주변 활동 목록이 보이도록 놀이 카드 하나와 도시 퀴즈 하나를 붙여 찍었다. 두 빌드의 난수 소비가 달라 고른 시민은 다르다.

Before is a build with the `public/` files (i18n, phone, npc, life, ui) of 7c6caf04b5 on this branch, After adds the round 29 fixes. Both are local `vite preview` builds with SwiftShader, the English screen, the same review data and reduced motion. Phone portrait 390x664 and phone landscape 844x340 (touch), scale 1. After taking over a citizen the player is moved to Choryang 2-dong in Busan (more than 300 km from home). One activity card and one city quiz are added so that the nearby list and the quiz show outside a park. The two builds draw random numbers differently, so the chosen citizen differs.

| 화면 / View | 바뀐 점 / Change |
|---|---|
| `place-card` | 펼친 장소 카드 아래 끝에 걸쳐 있던 주변 활동 알약이 카드 아래로 내려갔다. 장소판은 'Choryang 2- / dong'처럼 하이픈에서 갈리지 않는다. 목표 줄은 'Schedule paused'만이 아니라 '🍜 Eat nearby: ... 39m' (배고프지 않으면 '🚄 Head home: KTX about 2 h 40 min'). / The nearby pill no longer sits on the bottom of the expanded card. The place label no longer breaks at the hyphen. The goal line names one task with its distance instead of only 'Schedule paused'. |
| `nearby-open` | 펼친 주변 활동 판이 목표 줄('Schedule paused')을 덮던 것이 목표 줄 아래에서 시작한다. / The open nearby list used to cover the goal line. It now starts below it. |
| `city-quiz` | 보기 단추를 한 줄 격자로 줄여 세로 폰 퀴즈가 화면의 29%(234x317)에서 16%(234x173), 가로 폰 20%에서 14%. 장소 카드 아래에서 시작. / Answer buttons on one grid row: the portrait quiz takes 16% of the screen instead of 29%, the landscape one 14% instead of 20%. It starts below the place card. |
| `phone-weather` | 장소 줄의 하이픈만 바뀜 (날씨 말 고침은 서울 하늘 '구름많음'일 때 보이며 `tests/i18n-names-en.mjs`가 잰다). / Only the hyphens of the place line change. The sky word fix shows for 'Mostly cloudy' skies and is covered by `tests/i18n-names-en.mjs`. |

- 받아들일 시험(카드 글 줄 상자와 #ui-nearby, #journey-radio, #city-quiz, #toast, #ui-lite가 2 px 넘게 겹치는 쌍, 시나리오 `probe`): Before 세로 폰 카드 펼침 5, 목록 펼침 2, 가로 폰 카드 펼침 5. After 모두 0. `ui:overlap`의 같은 검사는 예전 side-dock, exploration에서 sport 4건, 지금 6개 화면 모두 0건. / Acceptance probe: before 5, 2 and 5 pairs, after 0 everywhere; the same `ui:overlap` check failed 4 times on the old files and passes on all six viewports now.
- 배경은 검토용 무늬로 지웠다. 비교 틀은 고른 상자를 숨김에서 꺼내 보이게 하므로 생활권 밖에서 숨는 Follow 단추가 그림에는 흐리게 보인다 (게임에서는 숨어 있음). 시작 화면 머리말('Citizen:')은 index.html이 두 빌드에 같아 그림에 없다. / The world is masked. The capture frame forces the chosen boxes visible, so the Follow button, hidden out of area in the game, shows faintly. The start screen heading is not compared because both builds share the same index.html.
