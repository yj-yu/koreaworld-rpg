# 인천공항 KO101 동승 / Shared flight KO101

| 기준 / Revision | Commit |
|---|---|
| main | `5ce5b178cfb274af49753bfb4ab9b3749deb5fff` |
| feat/multiplayer-airliner | `691637ab877242193b9eb34ad57d1a7a791f1f64` |

[조종사와 승객 화면 / Pilot and passenger](ko101.gif)

같은 채널에서 하늘이 조종하고 다온과 가람이 탑승했습니다. 왼쪽은 하늘, 오른쪽은 다온입니다. 실제 게임을 세 개의 Chrome 세션으로 실행하고 로컬 방 서버에서 상태를 중계했습니다. 탑승교에서 후진한 다음 유도로 이동을 생략하고 활주로 가속, 이륙, 좌선회를 빠르게 재생합니다.

Three Chrome sessions exchanged game state through a local room server. Haneul flies on the left. Daon, one of two passengers, rides on the right. The accelerated recording cuts from pushback to the runway, then shows takeoff and a left bank.

화면 비교는 `npm run ui:visual`로 한국어, 최저 화질, 여름 정오에 촬영했습니다. 양쪽 모두 인천 T1의 같은 출발 편에 예약 및 조종사 상태 메시지를 재생했습니다. 예약 중인 조종석은 버튼을 숨기며, 운항 중에는 조종사를 표시하고 지상에 멈추면 하차 버튼을 띄웁니다. 후진 중 시점과 배경 로딩 차이도 비교에 포함됩니다.

The paired screenshots replay the same seat claim and pilot poses in Chrome at Incheon T1, in Korean at summer noon on the lowest graphics setting. An occupied cockpit hides the reservation action. The flight label identifies the pilot and passengers can leave when stopped. Differences include camera follow during pushback and background streaming.

### PC 960×540

| 화면 / View | 전 / Before | 후 / After | 차이 / Diff |
|---|---|---|---|
| 다른 사람의 조종석 예약 / Reserved cockpit | ![Reserved cockpit pc before](reserved/pc-before.png) | ![Reserved cockpit pc after](reserved/pc-after.png) | ![Reserved cockpit pc diff](reserved/pc-diff.png) |
| 조종사 표시 / Pilot on board | ![Pilot on board pc before](pilot/pc-before.png) | ![Pilot on board pc after](pilot/pc-after.png) | ![Pilot on board pc diff](pilot/pc-diff.png) |
| 정차 후 하차 / Leaving on the ground | ![Leaving on the ground pc before](exit/pc-before.png) | ![Leaving on the ground pc after](exit/pc-after.png) | ![Leaving on the ground pc diff](exit/pc-diff.png) |

### Mobile 844×390

| 화면 / View | 전 / Before | 후 / After | 차이 / Diff |
|---|---|---|---|
| 다른 사람의 조종석 예약 / Reserved cockpit | ![Reserved cockpit mobile before](reserved/mobile-before.png) | ![Reserved cockpit mobile after](reserved/mobile-after.png) | ![Reserved cockpit mobile diff](reserved/mobile-diff.png) |
| 조종사 표시 / Pilot on board | ![Pilot on board mobile before](pilot/mobile-before.png) | ![Pilot on board mobile after](pilot/mobile-after.png) | ![Pilot on board mobile diff](pilot/mobile-diff.png) |
| 정차 후 하차 / Leaving on the ground | ![Leaving on the ground mobile before](exit/mobile-before.png) | ![Leaving on the ground mobile after](exit/mobile-after.png) | ![Leaving on the ground mobile diff](exit/mobile-diff.png) |
