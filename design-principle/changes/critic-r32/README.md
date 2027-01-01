# 크리틱 32차 비교 / Critic round 32 comparison

`npm run ui:visual -- --scenario design-principle/critic-r32.mjs`, Before = 이 브랜치 d3ada06b04 그대로의 빌드(git worktree), After = 32차 고침을 더한 빌드. 두 빌드 모두 로컬 `vite preview`, SwiftShader, 영어 화면(`?lang=en&lowspec=1&touch=1`), 같은 검토 자료(`prepareCitizen`). iPhone 15 Pro Max Safari 크기 세로 430x739(iport), 가로 932x380(iland), 배율 1, 안전 영역은 CDP로 흉내 (세로 위 59, 아래 34 / 가로 좌우 59, 아래 21). 키보드는 visualViewport 높이를 줄여 흉내 냈다.

Before is a build of d3ada06b04 on this branch (git worktree), After adds the round 32 fixes. Both are local `vite preview` builds with SwiftShader, the English screen and the same review data. iPhone 15 Pro Max Safari sizes, portrait 430x739 and landscape 932x380, scale 1, with safe-area insets set through CDP. The keyboard is emulated by shrinking the visual viewport.

| 화면 / View | 바뀐 점 / Change |
|---|---|
| `start` | 시작 화면 단추 중 44 px보다 낮은 것이 두 화면 모두 8개였다. 이제 0개. / Eight start screen buttons were under 44 px on both sizes. Now none. |
| `talk` | 세로: 입력칸(#ni-in)의 가운데를 눌러도 입력칸이 아니라 창 다른 부분이 받았다. 가로: 입력칸이 아래 줄('Live as', 'Citizen profile')과 3,829 px² 겹쳤다. 이제 대화 칸은 입력줄이 아래에 고정되고 글은 위에서 넘기며, 두 화면 모두 입력칸이 자기 자리를 받고 겹침 0. / Portrait: tapping the middle of the talk input hit another part of the window. Landscape: the input sat 3,829 px² under the footer. The talk pane now pins the input row at the bottom; it receives its own tap on both sizes and nothing overlaps it. |
| `talk-keyboard` | 키보드가 올라오면 세로 입력칸 아래 끝이 615 px로 보이는 높이 400 px 밖에 있었다. 이제 392 px로 키보드 위에 남는다. 가로는 머리, 시민 고르기, 칩을 접어 보이는 230 px 안(222 px)에 입력칸이 넓게 남는다. / With the keyboard up the portrait input ended at 615 px, below the visible 400 px. It now ends at 392 px. Landscape folds the header, picker and chips so the input stays inside the visible 230 px. |
| `job` (세로만 / portrait only) | 배달 일을 받으면 일 카드(Auto travel, Move, Cancel)와 소원 칩이 왼쪽 스틱 자리의 36.2%, 시점 자리의 10.6%를 덮었다. 이제 일은 장소 카드 밑 접힌 한 줄(누르면 펼침), 소원 칩은 그 아래 고정, 스틱 자리는 그 밑에서 시작해 1.7% / 2.3%. 가로는 전후 차이가 1% 아래라 뺐다. / After accepting a delivery the quest card and wish chip covered 36.2% of the thumb stick zone and 10.6% of the look zone. The quest is now one tappable line under the place card, the wish chip is fixed below it and the stick zone starts underneath: 1.7% and 2.3%. Landscape changed by under 1%, so it is left out. |

| 받아들일 시험 / Acceptance | Before | After |
|---|---|---|
| `ui:overlap --vp iport,iland --drawer` | 실패 23건 | 0건 |
| `ui:overlap --vp iport,iland --touch` (엄지 자리 격자, 겹침, 끌기, 44 px, 키보드 안내 글자) | 실패 49건 | 0건 |
| 430x739 일 받은 뒤 스틱 / 시점 자리 중 다른 요소 (이 시나리오) | 36.2% / 10.6% | 1.7% / 2.3% |
| 44 px 아래 시작 화면 단추 430x739 / 932x380 | 8 / 8 | 0 / 0 |

- 배경은 검토용 무늬로 지웠다. 비교 틀은 고른 상자를 숨김에서 꺼내 보이게 하므로 숨은 부분이 비칠 수 있다. / The world is masked. The capture frame forces chosen boxes visible, so hidden parts can show through.
- 실제 iPhone 키보드와 두 손가락 확대는 헤드리스에서 흉내만 냈다. / The real iPhone keyboard and pinch zoom were only emulated headless.
- 같은 시드라도 두 빌드의 난수 소비가 달라 고른 시민이 다를 수 있다. / The builds draw random numbers differently, so the citizen may differ.
