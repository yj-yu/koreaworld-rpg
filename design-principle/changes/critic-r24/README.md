# 크리틱 24차 비교 / Critic round 24 comparison

`npm run ui:visual -- --scenario design-principle/critic-r24.mjs`, Before = `origin/main` 5ed900838, After = 이 브랜치(this branch). 두 빌드 모두 로컬 `vite preview`, SwiftShader, 영어 화면(`?lang=en&touch=1&lowspec=1`), 같은 검토 시민(`prepareCitizen`), 움직임 줄이기. 폰 세로 390x664(mobile), 가로 844x340(land), 터치, 배율 1.

| 화면 / View | 바뀐 점 / Change |
|---|---|
| `walk` (mobile, land) | 걷는 동안 차 버튼이 보인다 (세로는 날기 왼쪽, 가로는 날기 오른쪽 위). 장면 카드가 'Seontaekji 3Gae (선택지 개)' 대신 '3 choices'. / The car button shows on foot (left of fly in portrait, above right of fly in landscape). The story card reads '3 choices' instead of 'Seontaekji 3Gae (선택지 개)'. |
| `car` (mobile, land) | 세로: 소원 칩이 자동 운전과 Stick 위에서 속도계 위 오른쪽 빈자리로, 접힌 장면 카드와 Follow는 왼쪽 버튼 열과 겹치지 않는다. 가로: 소원 칩이 뉴스 수 뒤로, 장면 카드는 내리기, 부스트, 날기 위에서 끝난다. / Portrait: the wish chip moves off Auto drive and Stick to the free space above the speedometer; the folded story card and Follow clear the left button column. Landscape: the wish chip sits after the news count and the story card ends above Get out, Boost and Suit up. |
| `map-head` (mobile, land) | 큰 지도 머리에 지금 동, 구 ('Garibong-dong, Guro-gu, Seoul'). 메뉴 등 다른 창 머리에도 같다. / The full map header shows the current dong and gu; other window headers do too. |

- 배경은 검토용 무늬로 지웠고, 시각과 장면 문장은 같지만 실행마다 조금 다를 수 있다. / The world is masked; clock and lines can differ slightly between runs.
- 겹침은 `npm run ui:overlap`(sport, sland에 차 부르기, 내린 뒤, 비행, 비행 중 검색 도착을 더함)으로 쟀다. 87efdd977 빌드는 차 버튼 숨김과 겹침 7건으로 실패, 이 브랜치는 0건. / Overlaps were measured with `npm run ui:overlap`, which now covers car, after-exit, fly and search landing on phones: 87efdd977 fails with a hidden car button and 7 overlaps, this branch has 0.
- 시민 대화와 영어 사전은 시험으로 쟀다 (`tests/npc-story.mjs`, `tests/i18n-names-en.mjs`). / Citizen talk and the dictionary were checked with node tests.
