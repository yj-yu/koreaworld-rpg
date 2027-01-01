# 크리틱 31차 비교 / Critic round 31 comparison

`npm run ui:visual -- --scenario design-principle/critic-r31.mjs`, Before = 이 브랜치 c1992b0a54 그대로의 빌드(git worktree), After = 31차 고침을 더한 빌드. 두 빌드 모두 로컬 `vite preview`, SwiftShader, 영어 화면(`?lang=en&lowspec=1&touch=1`), 같은 검토 자료(`prepareCitizen`), 움직임 줄이기. 세로 폰 390x664(sport), 가로 폰 844x340(sland), 배율 1. 시민에게 깃든 뒤 사람 창(Friends and citizens)을 열고 활동 줄을 긴 글('Taking the subway home after a long shift at the neighborhood clinic')로 바꿔 찍었다.

Before is a build of c1992b0a54 on this branch (git worktree), After adds the round 31 fixes. Both are local `vite preview` builds with SwiftShader, the English screen, the same review data and reduced motion. Phone portrait 390x664 and phone landscape 844x340 (touch), scale 1. After taking over a citizen the People window is opened and the activity line is set to a long sentence.

| 화면 / View | 바뀐 점 / Change |
|---|---|
| `drawer-talk` | 세로 폰: 활동 줄이 Talk, Nearby, Neighborhood 탭 위에 44x36, 54x36, 43x36 px 겹쳤고 말투 글이 관계 고르기 칸 밑으로 5x14 px 들어갔다. 이제 탭 아래에 차례로 놓여 0건. 가로 폰: 활동 줄이 시민 고르기 칸 밑에 253x11 px 깔렸다. 이제 이름표 묶음이 고르기 칸 위에 차례로 놓여 0건. / Portrait: the activity line ran over the three tabs and the speech style label went under the relation picker. Landscape: the activity line sat under the citizen picker. Now 0 overlaps on both. |
| `drawer-lite` | 저사양 안내(#ui-lite)가 열린 사람 창 위에 떠 있었다 (두 화면). 이제 창이 열린 동안 숨고 닫으면 다시 보인다. / The low-spec prompt stayed on top of the open window. It now hides while a window is open and comes back when it closes. |
| `coach-xl` | 글자 '아주 크게'(--uiz 1.3)에서 세로 폰 첫 안내 카드가 가운데 기준으로 커져 왼쪽이 -28 px로 화면 밖에 나갔다. 이제 왼쪽 위 기준으로 커져 12 px. 가로 폰은 전후 모두 화면 안이라 뺐다. / At extra large text the guide card grew from its centre and went 28 px off the left edge. It now grows from the top left (12 px). Landscape was already on screen, so it is left out. |

| 받아들일 시험 / Acceptance | Before | After |
|---|---|---|
| `ui:overlap --vp sport,sland --drawer` (새 사람 창 검사, 대화, 주변 시민, 동네 상황판, 시민 정보 x 기본, 아주 큰 글자) | 실패 54건 (sport 35, sland 16, HUD 3) | 0건 |
| 활동 줄과 탭 겹침 390x664 | 44x36, 54x36, 43x36 | 0 |
| 활동 줄과 시민 고르기 844x340 | 253x11 | 0 |
| 사람 창이 열린 동안 #ui-lite 보임 | 보임 / 보임 | 숨음 / 숨음 |
| 아주 큰 글자 첫 안내 왼쪽 390x664 | -28 px | 12 px |

- 배경은 검토용 무늬로 지웠다. 비교 틀은 고른 상자를 숨김에서 꺼내 보이게 하므로 숨은 부분이 그림에서 비칠 수 있다. / The world is masked. The capture frame forces chosen boxes visible, so hidden parts can show through.
- 시나리오의 간단한 겹침 줄(로그)은 스크롤 틀로 자르지 않아 대화 칸 안에서 스크롤된 말풍선도 센다. 판정은 스크롤 틀로 자르는 `ui-overlap-check.mjs`의 `checkDrawerText`가 한다. / The scenario's quick log does not clip by scroll boxes; the pass or fail comes from checkDrawerText, which does.
- 같은 시드라도 두 빌드의 난수 소비가 달라 고른 시민이 다르다. / The builds draw random numbers differently, so the citizen differs.
