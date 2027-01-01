# 크리틱 33차 비교 / Critic round 33 comparison

`npm run ui:visual -- --scenario design-principle/critic-r33.mjs`, Before = 이 브랜치 64121b4f85 그대로의 빌드(git worktree), After = 33차 고침을 더한 빌드. 두 빌드 모두 로컬 `vite preview`, SwiftShader, 영어 화면(`?lang=en&lowspec=1&touch=1`), 같은 검토 자료(`prepareCitizen`). iPhone 15 Pro Max Safari 크기 세로 430x739(iport), 가로 932x380(iland), 배율 1, 안전 영역은 CDP로 흉내. 배달 일을 받은 뒤 일 카드를 접고, 펼치고, 차와 비행으로 바꿔 찍었다.

Before is a build of 64121b4f85 on this branch (git worktree), After adds the round 33 fixes. Both are local `vite preview` builds with SwiftShader, the English screen and the same review data, at iPhone 15 Pro Max Safari sizes with safe-area insets set through CDP. After accepting a delivery the job card is shown folded, expanded, in the car and in flight.

| 화면 / View | 바뀐 점 / Change |
|---|---|
| `job` | 접힌 일 줄이 두 줄이 되어 앞에 'Pick up'/'Deliver' 동사와 가게 이름, 아래에 거리와 팁 마감(⏱m:ss)을 보인다. 일하는 동안 생활 목표 줄은 숨어 목표가 하나다. / The folded job line now has two rows: the verb (Pick up / Deliver) and shop, then distance and tip deadline. The life goal line hides while working, so there is one goal. |
| `job-card` | 세로: 펼친 카드 위에 소원 칩이 겹쳐 그려졌다. 이제 카드를 펼친 동안 칩이 잠시 숨는다. / Portrait: the wish chip was drawn over the expanded card. It now hides while the card is open. |
| `job-car` (세로만 / portrait only) | 펼친 카드가 속도판, 차 모드, View, 확장 단추, 소원 칩을 덮었다 (5곳). 이제 카드는 왼쪽 단추줄 오른쪽에서 시작하고 오른쪽 단추 몫만큼 좁아지며 넘치면 카드 안에서 넘긴다. 모드가 바뀌면 카드가 접힌다. 0곳. Follow 단추가 따라가는 대상을 보인다. 가로는 두 빌드 모두 이 헤드리스 실행에서 차가 출발하지 않아 뺐다. / The expanded card covered the speed panel, vehicle, View, extra button and wish chip (5). It now starts right of the left button column, narrows for the right controls and scrolls inside; it folds when the mode changes. 0 covered. Follow names its target. Landscape is left out: the car did not start in either headless build. |
| `job-fly` | 세로: 'Suit up!' 알림이 Auto, View 단추를 덮고 카드가 소원 칩을 덮었다. 가로: 카드와 알림이 View를 덮었다. 이제 0곳. / Portrait: the flight toast covered Auto and View and the card covered the wish chip. Landscape: the card and toast covered View. Now none. |

| 받아들일 시험 / Acceptance | Before | After |
|---|---|---|
| `ui:overlap --vp iport,iland --touch` (새 장면: 일 카드 걷기, 차, 비행, 비행 알림, 집 안에서 창 열기) | 실패 39건 | 0건 |
| 이 시나리오 터치 단추 덮음 430x739 (접힘 / 펼침 / 차 / 비행) | 0 / 1 / 5 / 3 | 0 / 0 / 0 / 0 |
| 이 시나리오 터치 단추 덮음 932x380 (접힘 / 펼침 / 비행) | 0 / 0 / 2 | 0 / 0 / 0 |

- 배경은 검토용 무늬로 지웠다. 비교 틀은 고른 상자를 숨김에서 꺼내 보이게 하므로 숨은 부분이 비칠 수 있다. / The world is masked. The capture frame forces chosen boxes visible, so hidden parts can show through.
- 가로 그림은 두 번째 실행에서 찍어 고른 시민이 세로와 다를 수 있다. / The landscape images come from a second run, so the citizen may differ from portrait.
- 실제 iPhone 터치와 안전 영역은 헤드리스 흉내다. / Real iPhone touch and safe areas were only emulated headless.
