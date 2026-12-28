# 8열의 빈 좌석 찾기 / Finding an open seat in row 8

지정 좌석 없이 8열 통로 중앙에서 기체 뒤쪽을 바라봅니다. 8A, 8B, 8C를 다른 승객이 이용 중이라고 가정했습니다. 이전에는 세 버튼이 모두 비활성화됐습니다. 이제 통로 건너편 8D에 바로 앉거나 8E와 8F를 누를 수 있습니다. 고개를 한쪽으로 돌리면 그쪽 좌석만 표시됩니다.

The passenger has no printed preference and faces the tail from the center of the aisle at row 8. Simulated occupants hold 8A, 8B and 8C. Previously all three buttons were disabled. Now the passenger can sit in 8D or tap 8E or 8F. Looking towards a specific side still displays that side.

| 화면 / View | 이전 / Before (0c908c9f3bd) | 이후 / After (681e39bde38) | 차이 / Diff |
| --- | --- | --- | --- |
| PC 1280 × 720 | ![PC before](pc-before.png) | ![PC after](pc-after.png) | ![PC diff](pc-diff.png) |
| 세로 / Portrait 390 × 844 | ![Portrait before](mobile-before.png) | ![Portrait after](mobile-after.png) | ![Portrait diff](mobile-diff.png) |
| 가로 / Landscape 844 × 390 | ![Landscape before](landscape-before.png) | ![Landscape after](landscape-after.png) | ![Landscape diff](landscape-diff.png) |

동일한 한국어 기내 화면과 실제 좌석 버튼을 사용했습니다. 기내 번호와 바닥 표시는 선행 PR에서 추가됐습니다. 모바일 화면은 Chrome 터치 에뮬레이션입니다.

Both views use the Korean cabin and its seat controls in isolation. The row numbers and floor markings come from an earlier PR. Mobile views use Chrome touch emulation.
