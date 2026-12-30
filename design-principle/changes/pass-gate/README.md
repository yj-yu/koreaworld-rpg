# 여수공항 탑승구 / Boarding gate

탑승구 화면에 탑승권 좌석이 표시됩니다. 기존 편명, 목적지, 탑승 마감까지 남은 시간과 출발 시각은 유지됩니다.

The gate adds the seat printed on the boarding pass. It keeps the flight number, destination, time until boarding closes and departure time.

| 화면 / View | 이전 / Before | 이후 / After | 차이 / Diff |
| --- | --- | --- | --- |
| PC 1280 × 720 | ![pc before](pc-before.png) | ![pc after](pc-after.png) | ![pc diff](pc-diff.png) |
| 세로 / Touch 390 × 844 | ![mobile before](mobile-before.png) | ![mobile after](mobile-after.png) | ![mobile diff](mobile-diff.png) |
| 가로 / Touch 844 × 390 | ![landscape before](landscape-before.png) | ![landscape after](landscape-after.png) | ![landscape diff](landscape-diff.png) |

한국어, 여수공항, 탑승 시작 24초 후, 좌석 16C, 가방 접수 완료로 설정했습니다. Chrome에서 공항 장면만 같은 조명과 63도 수직 시야각으로 비교했습니다. 터치 화면은 브라우저 에뮬레이션입니다.

Chrome rendered the isolated airport scene in Korean with matching lights and a 63° vertical field of view. The fixture sets seat 16C and a checked bag 24 seconds after boarding opens. The touch views use browser emulation. No physical-device performance or full-game HUD was measured.

카메라 위치 (가로 / 세로)와 목표 / Camera (landscape / portrait) and target

`(0, 5.12, -10) / (0, 5.12, -5.2) → (0, 6.12, -15.26)`
