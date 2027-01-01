# 서울어린이대공원 놀이동산 / Seoul Children's Grand Park rides

도움말에서 ‘어린이대공원’을 검색한 뒤 매표소를 선택하세요. 자유이용권은 매표소, 무인발권기와 각 탑승구에서 살 수 있습니다. 운행 중이면 입구에 표시된 시간만큼 기다리세요. 탑승은 F 또는 손 모양 버튼, 시점 전환은 C 또는 눈 모양 버튼입니다.

Search Help for “Grand Park” and select Ticket office. Get a day pass at the counter, kiosk or any ride entrance. If the ride is moving, wait for the countdown at the gate. Press F or tap the hand to board. Press C or tap the eye to change the camera.

## 도움말 비교 / Help comparison

기준은 main `bc063fbac5`, 게임 변경은 `c549503af9`입니다. 두 버전의 메뉴와 사전을 같은 배경에서 실행했습니다. 기존 목적지 8개를 유지하고 매표소, 패밀리코스터, 회전목마, 슈퍼바이킹을 추가했습니다. 주황색은 달라진 픽셀입니다.

The menu and translations run against a fixed background on main `bc063fbac5` and game revision `c549503af9`. The ticket office, Family Coaster, Carousel and Super Viking join the eight existing destinations. Orange marks changed pixels.

| 화면 / View | 이전 / Before | 이후 / After | 차이 / Diff |
| --- | --- | --- | --- |
| PC 한국어 | ![](ko/pc-before.png) | ![](ko/pc-after.png) | ![](ko/pc-diff.png) |
| PC English | ![](en/pc-before.png) | ![](en/pc-after.png) | ![](en/pc-diff.png) |
| 모바일 한국어 | ![](ko/mobile-before.png) | ![](ko/mobile-after.png) | ![](ko/mobile-diff.png) |
| Touch English | ![](en/mobile-before.png) | ![](en/mobile-after.png) | ![](en/mobile-diff.png) |

```sh
npm run ui:visual -- --before http://127.0.0.1:5821/ --after http://127.0.0.1:5819/ --scenario design-principle/changes/neungdong-rides/scenario.mjs --out design-principle/changes/neungdong-rides
```

## 게임 화면 / In the game

Chromium에서 게임을 정오로 맞추고 낮은 그래픽 설정으로 실행했습니다. PC는 1100×680, 터치 에뮬레이션은 390×844입니다. 전경은 같은 좌표와 각도에서 촬영했습니다. 사람과 탑승물의 위치는 시간에 따라 달라집니다.

Captured in Chromium at noon with low graphics, using 1100×680 on desktop and 390×844 with touch emulation. The overview uses the same position and camera angles on each version. People and vehicles move between frames.

| 전경 / Overview | 이전 / Before | 이후 / After | 차이 / Diff |
| --- | --- | --- | --- |
| PC | ![](park/pc-before.png) | ![](park/pc-after.png) | ![](park/pc-diff.png) |
| 모바일 / Touch | ![](park/mobile-before.png) | ![](park/mobile-after.png) | ![](park/mobile-diff.png) |

| 매표소 / Ticket office | 패밀리코스터 / Family Coaster |
| --- | --- |
| ![](play/pc-ko-counter.png) | ![](play/pc-ko-coaster-outside.png) |
| 슈퍼바이킹 / Super Viking | 후룸라이드 / Log Flume |
| ![](play/pc-ko-ship-outside.png) | ![](play/pc-ko-flume-outside.png) |

| Ticket office | Boarding | Carousel |
| --- | --- | --- |
| ![](play/mobile-en-counter.png) | ![](play/mobile-en-horses-gate.png) | ![](play/mobile-en-horses-outside.png) |
| Family Coaster | Super Viking | Log Flume |
| ![](play/mobile-en-coaster-outside.png) | ![](play/mobile-en-ship-outside.png) | ![](play/mobile-en-flume-seat.png) |

한국어 PC와 영어 터치에서 매표소로 이동해 9만 원 중 3만 원을 한 번만 지불했습니다. 17종 모두 탑승과 운행, 외부 시점, 탑승구 복귀를 확인했습니다. 기구 사이는 좌표로 이동하고 시험 시계를 앞당겨 대기와 운행 시간을 단축했습니다. 대기줄은 별도 지형 충돌 검사로 확인했습니다.

On Korean desktop and English touch, the ticket office charged 30,000 won once from a test balance of 90,000. Both runs covered boarding, motion, an outside view and return to the gate for all 17 rides. The test moved between entrances by coordinates and advanced the clock to sample each cycle. A separate collision test checked the queue paths.

[운영사 배치도와 현장 사진 / Operator's guide and photos](https://www.childrenpark.net/sub/intro.html)와 [서울시설공단 안내도 / Park map](https://www.sisul.or.kr/open_content/childrenpark/introduce/map02.jsp)를 참고했습니다. 궤도와 지형에 맞춘 높이, 운행 시간, 대기줄 길이는 추정치입니다.

Ride heights, cycle durations and queue lengths are estimates. The boundary and simplified paths use [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) data under ODbL, ways [417133466](https://www.openstreetmap.org/way/417133466), [631915941](https://www.openstreetmap.org/way/631915941) and [631043930](https://www.openstreetmap.org/way/631043930).
