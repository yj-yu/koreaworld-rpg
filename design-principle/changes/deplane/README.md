# 여수공항 도착 직후 / Arriving at Yeosu Airport

16C에 탑승하고 가방을 부친 승객이 여수공항에 도착한 순간입니다. 이전에는 기내 출입문에서 곧바로 탑승교를 바라봤습니다. 변경 후에는 16열 옆 통로에서 기내 앞쪽을 바라봅니다. 작은 번호 쪽으로 걸어가면 앞문에서 왼쪽으로 꺾어 탑승교에 들어갈 수 있습니다.

The passenger arrives at Yeosu with seat 16C and one checked bag. Previously the passenger stood at the aircraft door facing the bridge. Now the passenger stands in the aisle beside row 16, facing smaller row numbers toward the nose. At the front door, turn left onto the bridge.

| 화면 / View | 이전 / Before | 이후 / After | 차이 / Diff |
| --- | --- | --- | --- |
| PC 1280 × 720 | ![PC before](pc-before.png) | ![PC after](pc-after.png) | ![PC diff](pc-diff.png) |
| 세로 / Touch 390 × 844 | ![Portrait before](mobile-before.png) | ![Portrait after](mobile-after.png) | ![Portrait diff](mobile-diff.png) |
| 가로 / Touch 844 × 390 | ![Landscape before](landscape-before.png) | ![Landscape after](landscape-after.png) | ![Landscape diff](landscape-diff.png) |

게임의 여수공항과 항공기를 독립적으로 렌더링했습니다. 양쪽 모두 한국어, 같은 조명과 운항 시계 30초, 시야각 65도입니다. 탑승구 예약과 도착을 처리한 뒤 시점을 발 위치에서 1.60m 올렸습니다. 두 화면에서 위치와 시선이 다른 이유는 도착 처리 결과가 다르기 때문입니다. 휴대폰은 Chrome 터치 에뮬레이션이고 HUD와 실기기 성능은 비교에서 제외했습니다.

The isolated airport renderer uses the game's parked aircraft, Korean locale, matching lights, a 30 second flight clock and 65 degree vertical field of view. Both runs call the gate's reserve, arrive and update methods. Eye height is 1.60 m above the returned position, with yaw and pitch from the passenger state. The two viewpoints therefore differ by design. Touch views use Chrome emulation. The comparison excludes the HUD and physical device performance.
