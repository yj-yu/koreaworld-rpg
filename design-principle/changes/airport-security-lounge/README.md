# 인천공항 T1 출발 동선 / Incheon T1 departures

| 버전 / Revision | Commit |
| --- | --- |
| main | `49c9cd506a68d4e399913e21e59fdebfa91d6f0c` |
| feat/airport-security-lounge | `2096dd7cae2a5273c6c393f6d38e8c52a4d0684b` |

보안검색대의 양쪽 벨트와 이동식 차단문, 탑승구 양옆의 세 편 출발 안내, 대기석과 계단 양쪽의 카페·충전석을 비교했습니다. 카페와 충전석은 배경 시설입니다. 사진은 트레이의 이동, 검색 취소, 실제 탑승 여부를 보여주지 않습니다.

The views compare the scanner and moving doors, three scheduled services at Gate 01, the seating and both sides of the lounge. The café and charging bar are scenery. Still images do not demonstrate belt movement, cancellation or boarding.

Chrome · 한국어 / Korean · 여름 정오 / summer noon · 최저 화질 / lowest detail · `npm run ui:visual`. PC 960×540, 터치 / mobile 844×390. 같은 운항 시각과 카메라에서 캔버스와 근처 행동 버튼만 비교했습니다. Both builds use the same service clock, camera and capture area (canvas and nearby action button).

## 보안검색 / Security

| 화면 / View | 전 / Before | 후 / After |
| --- | --- | --- |
| pc | ![security pc before](security/pc-before.png) | ![security pc after](security/pc-after.png) |
| mobile | ![security mobile before](security/mobile-before.png) | ![security mobile after](security/mobile-after.png) |

## 탑승구 / Gate 01

| 화면 / View | 전 / Before | 후 / After |
| --- | --- | --- |
| pc | ![gate pc before](gate/pc-before.png) | ![gate pc after](gate/pc-after.png) |
| mobile | ![gate mobile before](gate/mobile-before.png) | ![gate mobile after](gate/mobile-after.png) |

## 대기석 / Seating

| 화면 / View | 전 / Before | 후 / After |
| --- | --- | --- |
| pc | ![seats pc before](seats/pc-before.png) | ![seats pc after](seats/pc-after.png) |
| mobile | ![seats mobile before](seats/mobile-before.png) | ![seats mobile after](seats/mobile-after.png) |

## 출발 대합실 / Lounge

| 화면 / View | 전 / Before | 후 / After |
| --- | --- | --- |
| pc | ![lounge pc before](lounge/pc-before.png) | ![lounge pc after](lounge/pc-after.png) |
| mobile | ![lounge mobile before](lounge/mobile-before.png) | ![lounge mobile after](lounge/mobile-after.png) |

## 동승 / Shared flight

| 화면 / View | 전 / Before | 후 / After |
| --- | --- | --- |
| pc | ![PC before](flight/pc-before.png) | ![PC after](flight/pc-after.png) |
| mobile | ![Mobile before](flight/mobile-before.png) | ![Mobile after](flight/mobile-after.png) |

비행 비교에는 같은 출발 직후에 동승자 한 명의 상태를 재생했습니다. 기존 버전은 프레임 시간으로 움직여 기체 위치와 주변 경관의 로딩에 작은 차이가 있습니다. 별도로 [두 플레이어의 시점](two-clients.jpg)을 촬영했습니다. 인천 T1에서 제주행 KO101편에 타고 하차할 때까지 서로 독립된 두 브라우저 환경에서 로컬로 접속 메시지를 중계했습니다.

The flight comparison replays one peer during pushback. Frame timing on the old build and streamed scenery can differ. The [two-client sequence](two-clients.jpg) shows two isolated browser contexts exchanging real game messages through a local WebSocket relay during boarding, pushback, cruise and disembarkation. It does not test the production relay.
