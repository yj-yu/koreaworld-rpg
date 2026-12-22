# 인천공항 T1에서 제주행 탑승 / Boarding at Incheon T1

[정문부터 이륙까지 / Entrance to takeoff](boarding.gif) · [게임 이용 방법 / Playing the route](../../../docs/airports.md)

| 화면 / View | 커밋 / Revision |
| --- | --- |
| main | `92b03884af09ddacbb7248ed7b07dc44038861ea` |
| feat/domestic-airports | `e245e0ad024e5e123ad051800eeadbd957607c36` |

Chrome, 한국어, 여름 정오, 최저 화질에서 `npm run ui:visual`로 게임 화면과 근처 행동 버튼만 비교했습니다. PC는 960×540, 모바일 터치는 844×390입니다. 기존 지도에는 청사 안에서 비행기에 탑승하는 동선이 없어 같은 평면 좌표와 방향에서 보이는 지상 풍경을 담았습니다. 충돌 보정, 카메라 높이와 시점 전환도 차이 이미지에 포함됩니다.

Chrome at summer noon in Korean on the lowest quality preset. The comparison isolates the game canvas and nearby action controls on desktop (960×540) and landscape touch (844×390). The baseline shows the ground at the corresponding horizontal coordinates and heading. It has no equivalent boarding interior. Collision correction, camera height and the switch to first person contribute to the pixel differences.

| 장면 / Scene | PC | 모바일 / Touch |
| --- | --- | --- |
| 횡단보도와 정문 / Entrance | [before](terminal/pc-before.png) · [after](terminal/pc-after.png) · [diff](terminal/pc-diff.png) | [before](terminal/mobile-before.png) · [after](terminal/mobile-after.png) · [diff](terminal/mobile-diff.png) |
| 보안검색대 / Security | [before](security/pc-before.png) · [after](security/pc-after.png) · [diff](security/pc-diff.png) | [before](security/mobile-before.png) · [after](security/mobile-after.png) · [diff](security/mobile-diff.png) |
| 01번 탑승구와 운항표 / Gate 01 | [before](gate/pc-before.png) · [after](gate/pc-after.png) · [diff](gate/pc-diff.png) | [before](gate/mobile-before.png) · [after](gate/mobile-after.png) · [diff](gate/mobile-diff.png) |
| 기내 및 조종 선택 / Cabin and pilot option | [before](cabin/pc-before.png) · [after](cabin/pc-after.png) · [diff](cabin/pc-diff.png) | [before](cabin/mobile-before.png) · [after](cabin/mobile-after.png) · [diff](cabin/mobile-diff.png) |

기내는 앞문에서 30열 방향을 본 화면입니다. GIF는 게임 시계를 제주행 KO101편에 맞춘 후 보행 입력으로 이동하는 실제 게임 프레임입니다. 보안검색과 탑승구 개방을 기다리고 기내에 들어가 조작 없이 출발합니다. 대기와 지상 이동을 압축했습니다. 480×270, 463프레임, 46.3초입니다.

The cabin view looks toward row 30 from the front door. The GIF uses game frames with a reproducible clock for KO101 to Jeju. Walking inputs take the player through security and the timed gate. Departure is automatic from inside the cabin. Waiting and taxiing are accelerated. The recording is 480×270 with 463 frames over 46.3 seconds.
