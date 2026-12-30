# 내 차로 나가는 상금 레이스 / Prize races in your own car

[디자인 원칙](../../ui-ux/README.md) / [Design principles](../../ui-ux/README.en.md)

레이스는 늘 혼자 달렸고 상금이 없었다. 이제 같은 급 상대 차 다섯 대와 겨루고 등수대로 상금을 받는다. 고르는 화면에서 내 차, 빌린 차, 혼자 기록 재기 중 하나를 고르면 참가비와 상금이 그 자리에서 바뀌고, 돈이 모자라거나 근무 중이면 까닭이 단추 옆에 뜬다. 코스는 빈 격자 대신 실제 도로, 건물, 물과 녹지가 있는 지도 위에 달리는 길 그대로 그린다. 달리는 화면에는 등수 한 칸만 더했다. 결과 화면은 순위표와 이번에 번 돈을 나란히 보여 준다.

Races used to be solo with no prize. You now race five rival cars of the same class and are paid by finishing place. Choose your own car, a loan car or a solo time trial on the picker. The fee and prizes change in place, and the reason shows when you cannot enter. The course is drawn along the road it really follows, on a map with streets, buildings, water and green instead of an empty grid. The race screen gains one number, your place. The result sheet lists the order and the money side by side.

변경 전 `6487ae27f`, 변경 후는 이 가지. 소프트웨어 렌더, 테헤란로 밤, 출발 4.9초 뒤. 달리는 차와 카메라 위치가 달라 거리 배경도 차이에 잡힌다. 결과 화면은 결승선 앞에서 이어 달려 찍었다.

Before is `6487ae27f`, after is this branch. Software rendering, Teheran-ro at night, 4.9 s after the start. The car differs, so the street behind it also shows in the diff. The result sheet was shot by resuming just before the finish line.

### 고르는 화면 / Picker

| 화면 / View | 변경 전 / Before | 변경 후 / After | 차이 / Diff |
| --- | --- | --- | --- |
| PC 1280 × 720 | ![pick pc before](pick-pc-before.jpg) | ![pick pc after](pick-pc-after.jpg) | ![pick pc diff](pick-pc-diff.jpg) |
| 세로 폰 / Portrait 390 × 844 | ![pick phone before](pick-phone-before.jpg) | ![pick phone after](pick-phone-after.jpg) | ![pick phone diff](pick-phone-diff.jpg) |

### 달리는 화면 / Race

| 화면 / View | 변경 전 / Before | 변경 후 / After | 차이 / Diff |
| --- | --- | --- | --- |
| PC 1280 × 720 | ![race pc before](race-pc-before.jpg) | ![race pc after](race-pc-after.jpg) | ![race pc diff](race-pc-diff.jpg) |
| 가로 폰 / Landscape 844 × 390 | ![race phone before](race-phone-before.jpg) | ![race phone after](race-phone-after.jpg) | ![race phone diff](race-phone-diff.jpg) |

### 결과 / Result

| 화면 / View | 변경 전 / Before | 변경 후 / After | 차이 / Diff |
| --- | --- | --- | --- |
| PC 1280 × 720 | ![result pc before](result-pc-before.jpg) | ![result pc after](result-pc-after.jpg) | ![result pc diff](result-pc-diff.jpg) |
| 가로 폰 / Landscape 844 × 390 | ![result phone before](result-phone-before.jpg) | ![result phone after](result-phone-after.jpg) | ![result phone diff](result-phone-diff.jpg) |

### 새 화면 / New views

| 화면 / View | PC | 폰 / Phone |
| --- | --- | --- |
| 출발선 / Grid | ![grid pc](grid-pc-after.jpg) | ![grid phone](grid-phone-after.jpg) |
| 빌린 차로 / Loan car | ![lent pc](lent-pc-after.jpg) | ![lent phone](lent-phone-after.jpg) |
| 혼자 기록 재기 / Time trial | ![alone pc](alone-pc-after.jpg) | ![alone phone](alone-phone-after.jpg) |

| 스포츠카 급, 영어 / Sports class, English | 결과, 영어 / Result, English |
| --- | --- |
| ![roadster](roadster-pc-en-after.jpg) | ![result en](result-pc-en-after.jpg) |

| 코스 지도 / Course map | PC | 세로 폰 / Portrait |
| --- | --- | --- |
| 북악스카이웨이 / Bugak Skyway | ![bukak pc](map-bukak-pc-after.jpg) | ![bukak phone](map-bukak-phone-after.jpg) |
| 부산 / Busan | ![busan pc](map-busan-pc-after.jpg) | ![busan phone](map-busan-phone-after.jpg) |

![제주, 가로 폰, 영어 / Jeju, landscape phone, English](map-jeju-land-en-after.jpg)

지도: OpenStreetMap, Overture Maps (ODbL), ESA WorldCover 2021 (CC BY 4.0). `node scripts/bake-race-maps.mjs`

### 같은 서버 사람들과 함께 / Racing together

같은 서버의 누구나 코스와 차급을 골라 사람을 모은다. 다른 사람에게는 작은 카드가 뜨고, 고르는 화면에서는 목록 위에 보인다. 두 사람의 화면을 이어 찍었다. / Anyone on the server can gather players for a course and class. Others get a small card, and the picker lists it above the courses. Shot with two connected clients.

| 단계 / Step | PC | 폰 / Phone |
| --- | --- | --- |
| 부르기와 고르기 / Invitation | ![pick pc](meet-pick-pc-after.jpg) | ![call](meet-call-land-en-after.jpg) |
| 모으기 / Gathering | ![gather pc](meet-gather-pc-after.jpg) | ![pick land](meet-pick-land-en-after.jpg) |
| 달리기 / Race | ![race pc](meet-race-pc-after.jpg) | ![race land](meet-race-land-en-after.jpg) |

| 세로 폰 / Portrait | 결과 / Result |
| --- | --- |
| ![portrait](meet-pick-phone-en-after.jpg) | ![result](meet-result-land-en-after.jpg) |
