# 환선굴 탐방로 조작 / Hwanseongul trail controls

- Before · `origin/main` `8537c35d5a11370fcbc7bfb3d64e1f018939ee62`
- After · `fix/solid-rails-and-cave` `dee043f0726af05d97b8d6788d992e12e428878a`

환선굴 입장 직후의 화면입니다. `npm run ui:visual`로 같은 캐릭터와 기본 위치에서 한국어 조작부만 비교했습니다. 모바일에서 점프가 보이고 나가기 조작판이 그 위로 이동합니다. 세로와 가로 모두 스틱을 난간 방향으로 유지한 채 점프해 1.05m 위에 착지하고, 안쪽으로 내려온 뒤 나갈 수 있습니다. 낮은 천장과 탐방로 바깥은 막혀 있습니다. PC의 조작판은 그대로입니다.

The images isolate the Korean controls immediately after entering Hwanseongul. Both revisions use the same initial position, visitor and local time in Chromium. The touch exit bar clears the existing jump button. Two simulated fingers on the stick and jump button reached the 1.05 m handrail and returned to the deck in both orientations. The PC bar stays in place. The background is masked by the comparison tool.

| 화면 / View | 크기 / Size | 변경 / Changed | 이전 / Before | 이후 / After | 차이 / Diff |
| --- | --- | --- | --- | --- | --- |
| 세로 / Portrait | 390 × 844 | 3.91% | [Before](mobile-before.png) | [After](mobile-after.png) | [Diff](mobile-diff.png) |
| 가로 / Landscape | 844 × 390 | 3.86% | [Before](landscape-before.png) | [After](landscape-after.png) | [Diff](landscape-diff.png) |
| PC | 1280 × 720 | 0.00% | [Before](pc-before.png) | [After](pc-after.png) | [Diff](pc-diff.png) |
