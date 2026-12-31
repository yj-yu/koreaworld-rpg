# 인사와 두 번째 만남 / When a conversation counts as a new visit

Before `ff060243ec6591057be94302c56d417badb09162`

After `1c865c5bcdbb2be80d11a4b950e7278ca276a14e`

`npm run ui:visual` in Chromium, 1280 x 720 and 390 x 844, device scale 1. The scene uses the real citizen drawer, a controlled vehicle state and a fixed date. The 3D street, driving and native phones are outside this comparison.

2026년 10월 15일 정오, 마포구. 전날 인사를 약속한 시민이 1m 앞에 있고, 2m 옆에 행인이 있다. 다른 사람의 차에 탄 채 명부를 연다. 기존 화면은 새 인사와 ‘파이팅!’ 선택지를 띄운다. 수정 뒤에는 이전 대화를 그대로 볼 수 있다. 차에서 내려 다시 말을 걸면 인사할 수 있다. 같은 조건에서 약속과 목격 기억도 확인했다.

Mapo, October 15, 2026 at noon KST. A neighbour 1 m away agreed to a greeting the previous day. Another person stands 2 m away. Opening the directory from someone else's car used to start the greeting and offer “Let's go!” The earlier chat now stays on screen. The player can exchange the greeting on foot after leaving the car. The same run checked whether a bystander remembered it.

같은 동네에서 차를 타지 않고 같은 사람과 1m 거리를 유지한다. 첫 인사 뒤 61초마다 질문을 13회 보낸다. 화면에 표시되는 관계와 실제 만남 기록을 함께 확인한다. 기존에는 만남 14회, 친밀도 0.56이 됐다. 변경 후에는 만남 1회, 친밀도 0.04가 유지된다.

For the second view the two people remain a metre apart on foot. After opening the drawer we send 13 questions, advancing the encounter clock by 61 seconds each time. The old count reached 14 and familiarity reached 0.56. With this change they remain at one meeting and 0.04. The two local captures exercise the drawer directly. A separate mobile replay used taps.

| View, language and viewport | Before | After | Diff |
| --- | --- | --- | --- |
| promised-greeting ko pc | [before](ko/pc-before.png) | [after](ko/pc-after.png) | [diff](ko/pc-diff.png) |
| promised-greeting ko mobile | [before](ko/mobile-before.png) | [after](ko/mobile-after.png) | [diff](ko/mobile-diff.png) |
| promised-greeting en pc | [before](en/pc-before.png) | [after](en/pc-after.png) | [diff](en/pc-diff.png) |
| promised-greeting en mobile | [before](en/mobile-before.png) | [after](en/mobile-after.png) | [diff](en/mobile-diff.png) |
| standing ko pc | [before](standing-ko/pc-before.png) | [after](standing-ko/pc-after.png) | [diff](standing-ko/pc-diff.png) |
| standing ko mobile | [before](standing-ko/mobile-before.png) | [after](standing-ko/mobile-after.png) | [diff](standing-ko/mobile-diff.png) |
| standing en pc | [before](standing-en/pc-before.png) | [after](standing-en/pc-after.png) | [diff](standing-en/pc-diff.png) |
| standing en mobile | [before](standing-en/mobile-before.png) | [after](standing-en/mobile-after.png) | [diff](standing-en/mobile-diff.png) |
