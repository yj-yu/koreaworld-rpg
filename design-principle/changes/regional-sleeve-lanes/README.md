# 여수공항 탑승교 양방향 안내 / Yeosu jet bridge lanes

탑승객은 노란색, 도착객은 민트색 화살표를 따라 각자 오른쪽으로 이동합니다. 탑승교가 꺾이는 지점에서 도착 화살표가 반대편 차선으로 이어지던 문제를 고쳤습니다. 비행기 문 앞에서는 바닥 이음새 사이에 방향을 표시했고, 탑승교가 접힐 때 바닥과 함께 움직입니다.

Amber arrows lead to the aircraft and mint arrows lead back to the terminal. Both routes keep right through the bend. The new arrows sit between the panel joints and retract with the floor. The kick plates show only their inner faces and tops, keeping the floor and sleeve at 219 quads.

- Before `db67bbe0f91d102e05c3d2b5c8a9a13366b03e08` (same airport modules as `ae668c72e191e49c0afbafd8713e120570e064b7`)
- After `46603919b37e29820732eb92e8ed7fcb7d6b1e4a`
- Chrome, ko-KR, DPR 1, 66° vertical field of view, camera 1.58 m above the floor.
- ui:visual, RSU, parked aircraft with the bridge extended, same lighting and camera poses. Results show the percentage of changed pixels.
- 여수공항 3D 장면을 별도로 불러와 탑승교를 완전히 연결한 상태에서 촬영했습니다. 모바일은 터치 화면 에뮬레이션이며 실제 휴대폰과 전체 게임 화면은 포함하지 않았습니다.
- These isolated 3D views use touch emulation on desktop. They do not measure phone performance or test walking input.

| 시점 / View | PC 960×540 | Touch 390×844 |
| --- | ---: | ---: |
| 항공기 방향 / boarding | 0.86% | 2.77% |
| 청사 방향 / arrival | 1.06% | 2.99% |
| 탑승교 모퉁이 / bend | 0.48% | 1.76% |

각 폴더의 전후 및 차이 이미지는 같은 위치에서 촬영했습니다. Each folder includes before, after and difference images taken from the same position.
