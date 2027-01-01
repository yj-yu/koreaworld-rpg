# 철도 여행 퀴즈 / Rail expedition quizzes

- Before · main `dcf7ed0de420d5e70db8ae8e981c1d90df4ea8c9`
- After · PR #3564 `4df4fb9a2038b85e6582dd3fb6e1a77035080be6` + 이 문서와 함께 제출한 수정 / changes containing this review
- Chromium · PC 1280×720 · touch 320×740 · DPR 1 · ko-KR · Asia/Seoul

살미 승하차 비교(`flow-ko`, `flow-en`)와 홍성 합계(`count-ko`, `count-en`)를 새 기록으로 열고 같은 창에서 영어로 전환했습니다. main에는 퀴즈가 없어 같은 역의 수첩을 담았습니다. `pr-head/`는 기존 PR과의 별도 비교입니다. 홍성 모바일 영어 화면에서 Journeys 내부 폭과 스크롤 폭이 57/62px에서 70/70px로 바뀌고 높이는 44px를 유지했습니다. 하차 인원은 Alightings로 표시되고 질문은 승하차 인원을 묻습니다.

Each run opens Salmi (flow) and Hongseong (count) with empty progress and switches the open dialog from Korean to English. Main shows the station book because it has no quiz. The separate `pr-head/` comparison shows the original quiz. At 320px, Journeys grew from 57 to 70 CSS pixels inside the border, eliminating 5px of overflow at the same 44px height. The quiz now distinguishes Alightings from Stop and asks for passenger counts.

각 폴더의 이미지 / Images per folder · `{pc,mobile}-{before,after,diff}.png`. 주황색은 달라진 픽셀입니다. Orange marks changed pixels. The test isolates the station dialog from the game HUD. Touch is emulated.

```sh
node scripts/journey/rail-expedition-smoke.mjs
npm run ui:visual -- --before http://127.0.0.1:4320 --after http://127.0.0.1:4322 --scenario design-principle/rail-expedition.mjs --out design-principle/changes/rail-expedition
```
