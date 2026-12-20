# 크리틱 22차 비교 / Critic round 22 comparison

`npm run ui:visual -- --scenario design-principle/critic-r22.mjs`, Before = `origin/main` 2b2823aae, After = 이 브랜치(this branch). 두 빌드 모두 로컬 `vite preview`, SwiftShader, 영어 화면(`?lang=en`), 같은 검토 시민(`prepareCitizen`), 움직임 줄이기.

| 화면 / View | 크기 / Size | 바뀐 점 / Change |
|---|---|---|
| `arrival` (mobile) | 390x844, 터치 | 부산 도착 배너가 장소 카드 바로 아래에서 시작하고, 목록은 세 곳과 `+3 more`. 첫 도착 XP는 100 m 걷거나 1분 머문 뒤라고 적는다. / The Busan banner starts right under the place card, lists three places and `+3 more`, and says the arrival XP comes after a 100 m walk or a minute's stay. |
| `arrival-next` (mobile) | 390x844, 터치 | Before: 라디오 카드 위에 퀴즈가 겹쳤다. After: 한 번에 카드 하나 (배너, 라디오, 퀴즈 차례). / Before: the quiz drawn over the radio card. After: one card at a time. |
| `phone` (mobile) | 390x844, 터치 | 폰을 열어도 상태 표시줄 아래 한 줄로 지금 자리. / The current place stays visible as one line under the phone status bar. |
| `chat` (pc) | 1280x720 | 시민 대답이 낱말 로마자('Juro ... Jinaeyo') 대신 문장 영어. / Citizen answers read as English sentences instead of word-by-word romanization. |

- 시민과 시각은 같지만 대답 문장과 배경은 실행마다 조금 다를 수 있다 (시민 이야기는 날짜와 순번으로 고른다). / Answers can differ slightly between runs.
- 가로 폰(844x340)은 이 시나리오에 없다. 같은 배치를 `/tmp` 탐침으로 20초 동안 2초마다 재서 겹침 0건이었다 (PR 본문). / Landscape is not in this scenario; a 2 s probe over 20 s found 0 overlaps (see the PR).
