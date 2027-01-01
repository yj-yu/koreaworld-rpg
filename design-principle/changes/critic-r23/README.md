# 크리틱 23차 비교 / Critic round 23 comparison

`npm run ui:visual -- --scenario design-principle/critic-r23.mjs`, Before = `origin/main` 56ee5c547, After = 이 브랜치(this branch). 두 빌드 모두 로컬 `vite preview`, SwiftShader, 영어 화면(`?lang=en`), 같은 검토 시민(`prepareCitizen`), 움직임 줄이기.

| 화면 / View | 크기 / Size | 바뀐 점 / Change |
|---|---|---|
| `arrival` (mobile) | 390x844, 터치 | Before: 검색 순간이동 직후 첫 도착 +170 XP와 기념품이 바로 들어왔다. After: '100 m 걷거나 1분 머문 뒤 +120 XP'라고 적고 보상은 미룬다. / Before: a search jump paid +170 XP and a souvenir at once. After: the card says the +120 XP comes after a 100 m walk or a minute's stay, and the reward waits. |
| `life-card` (mobile, pc) | 390x844, 1280x720 | 낮은 욕구가 셋이면 가장 급한 하나만 알리고, 카드의 욕구 막대 옆에 '+N'(나머지 낮은 욕구, 눌러서 보기). / With three low needs only the most urgent one is announced; the card shows '+N' next to the need bars. |
| `topbar` (pc) | 1280x720 | 거의 같다. 구정 칩에 접근 이름('지금 있는 지역 현황 열기')이 붙었지만 보이지 않는다. / Nearly identical; the gov chip gained an accessible name, which is not visible. |

- 시민과 시각은 같지만 배경과 문장은 실행마다 조금 다를 수 있다. / Backgrounds and lines can differ slightly between runs.
- 시민 대화, 밤 넘기기 요약, 순간이동 보상은 화면보다 시험과 탐침으로 쟀다 (`tests/npc-story.mjs`, `tests/city-discovery.mjs`, PR 본문). / Chat, overnight summary and jump rewards were measured with tests and probes (see the PR).
