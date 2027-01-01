# 크리틱 30차 비교 / Critic round 30 comparison

`npm run ui:visual -- --scenario design-principle/critic-r30.mjs`, Before = 이 브랜치 16a5330211 그대로의 빌드(git worktree), After = 30차 고침을 더한 빌드. 두 빌드 모두 로컬 `vite preview`, SwiftShader, 영어 화면(`?lang=en&lowspec=1&touch=1`), 같은 검토 자료(`prepareCitizen`), 움직임 줄이기. 세로 폰 390x664(sport), 가로 폰 844x340(sland), 844x390(land), 배율 1. 시민에게 깃든 뒤 관악구 봉천동으로 옮겨 찍었다. 함께하기 서버는 이 환경에서 막혀 있다 (실제로 서버에 닿지 못하는 때와 같다).

Before is a build of 16a5330211 on this branch (git worktree), After adds the round 30 fixes. Both are local `vite preview` builds with SwiftShader, the English screen, the same review data and reduced motion. Phone portrait 390x664 and phone landscape 844x340 and 844x390 (touch), scale 1. After taking over a citizen the player is moved to Bongcheon-dong, Gwanak-gu. The Together server is blocked here, as when a player cannot reach it.

| 화면 / View | 바뀐 점 / Change |
|---|---|
| `lite-guide` | 첫 안내(1/3)가 떠 있을 때 저사양 안내가 세로 폰에서 안내 카드 266x47을, 가로 폰 844x340에서 위 막대 144x44를, 844x390에서 안내 카드 292x25를 덮었다. 이제 작게(340 px 폭) 위 막대, 사람 알약, 안내, 장소 묶음과 겹치지 않는 첫 자리에 놓인다 (세 화면 0건). / The low-spec prompt covered the guide card (portrait), the top bar (844x340) or the guide (844x390). It is now smaller and takes the first free spot clear of the top bar, name pill, guide and place group: 0 overlaps on all three. |
| `lite-card` | 장소 카드를 펼친 때 가로 폰 두 화면에서 위 막대 190x44를 덮던 것이 0건. / With the place card open it covered 190x44 of the landscape top bar. Now 0. |
| `search-hospital` | 1 ~ 3위가 평양 병원(199.5 ~ 200.3 km), 4위가 경찰병원역(16.2 km)이던 것이 봉천동 가까운 병원 순(0.2, 0.4, 0.6, 0.7, 0.9 km). / Ranks 1 to 3 were Pyongyang hospitals 200 km away. Now the nearest hospitals come first (0.2 to 0.9 km). |
| `search-pharmacy` | 결과 0이 가까운 약국 14곳(0.0 ~ 0.1 km부터). 폰 배달, 버스 앱과 같은 상가 자료를 글자를 넣었을 때만 받는다. / No results before, now 14 nearby pharmacies from the same shop data the phone apps use, loaded only once something is typed. |
| `together-press` | 누르고 0.9초: Before 글 없음, After '🌐 Connecting to the Together server...'. 그림은 같음(비교 틀은 알림 투명도를 바꾸지 않음), 글은 아래 표. / 0.9 s after the press: no text before, a connecting notice now (same picture, the text is in the log). |
| `together-fail` | 9초 안: Before 글 없음, After '⚠️ Couldn't reach the Together server (try 1). Playing solo and retrying'. 다시 누르면 (try 2)로 다시 알린다 (`tests/online-clock-switch.mjs`). / Within 9 s a failure notice, again for every new press. |
| `car-call` | 이 환경에서는 차 모듈이 이미 받아져 있어 두 빌드 모두 '🚙 Compact Sedan called!'. 처음 누를 때(모듈을 받는 동안) '🚙 Calling your car...'를 바로 보이고, 부른 알림은 첫 안내 카드에도 막히지 않는다. / Both builds show 'called!' here because the car module was already loaded. On a first press 'Calling your car...' now shows at once and the answer is no longer held back by the guide card. |

| 받아들일 시험 / Acceptance | Before | After |
|---|---|---|
| `#ui-lite`와 #mb-top, #life-pill, #ui-coach, #explore-plan 겹침 (시나리오 `liteProbe`, 안내 / 카드) 390x664 | 266x47 / 0 | 0 / 0 |
| 같은 값 844x340 | 144x44 / 190x44 | 0 / 0 |
| 같은 값 844x390 | 292x25 / 190x44 | 0 / 0 |
| 'hospital' 첫 줄 / 첫 5줄 최대 거리 | 199.5 km / 200.3 km (북한 3) | 0.2 km / 0.9 km |
| 'pharmacy' 결과 수 | 0 | 14 |
| 함께하기 누르고 0.9초 글, 9초 안 실패 알림 | 없음, 없음 | 있음, 있음 |

- 배경은 검토용 무늬로 지웠다. 비교 틀은 고른 상자를 숨김에서 꺼내 보이게 하므로 겹친 부분이 그림에서 비친다. / The world is masked. The capture frame forces the chosen boxes visible, so covered parts show through.
- 같은 시드라도 두 빌드의 난수 소비가 달라 고른 시민의 하루가 다를 수 있다. / The builds draw random numbers differently, so the citizen's day can differ.
