# 여수공항 주기장 항공기 앞문 / Parked aircraft entry at Yeosu

기존 모형에서는 조종실 바닥이 탑승구 쪽으로 튀어나와 통로에 25cm 높이의 단차가 보였습니다. 주기장 모형에서만 바닥 끝을 격벽 안으로 옮기고 격벽 아래를 카펫까지 내렸습니다. 탑승교에서 들어오거나 기내 통로에서 돌아나갈 때 모두 같은 높이의 카펫이 이어집니다.

The cockpit platform protruded into the front doorway, leaving a visible 25 cm step across the walking path. On the parked model only, its edge now ends inside the bulkhead. The bulkhead extends to the carpet, leaving a level passage between the bridge and the aisle.

- Before `6b0cc9d589f10872bd4342423ce1bd0d1976ac6e`
- After `5ae328d3dd8316799e7c351fea54bc77d6ac44df`
- Chrome 159, WebGL, ko-KR, DPR 1, 66° vertical field of view, camera 1.6 m above the cabin floor.

| 시점 / View | PC 1280×720 | Touch 390×844 |
| --- | ---: | ---: |
| [탑승교에서 진입 / Entering from the bridge](entry/) | 2.27% | 8.39% |
| [기내에서 출구 방향 / Returning from the aisle](return/) | 3.90% | 6.74% |

두 버전 모두 여수공항의 같은 주기장에서 탑승 시작 1초 후의 장면을 같은 카메라와 조명으로 렌더링했습니다. 표의 수치는 저장소 시각 비교 도구에서 색상 차이가 기준을 넘은 픽셀 비율입니다. 공항 모듈만 분리해 촬영했으며 모바일은 터치 모의 환경입니다.

Both revisions use the same RSU stand, camera positions and lighting one second after boarding opens. Percentages show the share of pixels above the repository visual review threshold. The captures isolate the airport modules and use touch emulation for mobile.
