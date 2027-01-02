# 죽도의 두 번째 파도 / A second wave at Jukdo

[이전 / Before](before.png) | [변경 / After](after.png) | [차이 / Diff](diff.png)

Before `88e7cec980191a166219037aa79e052f62bc0404`

After `96468d397fd870cbd4b82446c2699b22068ccff5`

`npm run ui:visual` (Chromium, PC 1280 × 720, touch 390 × 844)

각 묶음에서 처음 두 줄은 PC에서 한국어, 영어 순서로 촬영했다. 셋째 줄은 터치 화면으로 같은 순서다.

In each group, desktop comes first in Korean and then English. The next row repeats both pairs on touch.

체험 앱에서 10월 11일 오후 1시, 파고 0.6m의 죽도로 간다. 보드 한 대를 빌려 첫 파도에서 왼쪽으로 계속 틀어 거품에 빠진다. 다시 보드에 올라 바다 쪽으로 저어 나가 해변을 바라보고 두 번째 파도를 탄다.

두 번째 시도에서 방향을 바꿀 때, 저을 때, 일어설 때의 안내가 다시 보인다. 41m를 탄 결과는 작은 화면에서도 첫 줄에 뜬다. 이 거리는 오늘의 최장 거리와 다를 수 있다. 대여료 3만 원은 한 번 낸다.

첫 묶음은 해변 쪽으로 돌기와 젓기, 둘째는 서기와 착지 결과다. `tests/visit-east-surf.mjs`와 같은 50ms 간격으로 조작한 두 버전의 이벤트를 각각 브라우저의 게임 메시지 창에 재생했다. 안내 부분만 비교하도록 배경과 시계를 고정했다.

Visit Jukdo at 13:00 on October 11 with a 0.6 m wave reading. Rent a board. Hold forward and left after standing to fall in the foam. Paddle out again, turn toward shore and stand for the second ride. Both runs use the same inputs, even when the old version offers no guidance. The rental is 30,000 won once.

The first pair shows the turn and paddle prompts. The next pair shows standing and the 41 m result. Each revision supplies its own message events to the browser on a fixed background. In this simulation the second approach at 90.10, 92.05 and 96.25 seconds had display delays of 0, 250 and 0 ms. Those timings describe the game queue, not a device benchmark.
