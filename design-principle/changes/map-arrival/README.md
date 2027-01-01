# 지도 확대와 도착 화면 / Map zoom and arrival

[Before eb69ce3eb72986fd9406743e37b6e7a5975da910](https://github.com/yj-yu/koreaworld-rpg/commit/eb69ce3eb72986fd9406743e37b6e7a5975da910) / [After 3218911c7325c1a9650ff5075ea5ed61edc1b725](https://github.com/yj-yu/koreaworld-rpg/commit/3218911c7325c1a9650ff5075ea5ed61edc1b725)

## 한국어

같은 게임 빌드 설정으로 PC 마우스와 모바일 터치를 비교했습니다. 세로 화면에서는 현재 위치를 누르고 네 번 확대했습니다. 지도 가장자리에서 더 움직일 수 없던 첫 화면이 확대 기준이 되어 내 위치가 사라지던 문제를 고쳤습니다. 지도를 밀면 새로 본 지점을 기준으로 확대합니다. 가로 화면에서는 내 위치 표시가 검색창 아래에 남습니다.

박물관은 같은 좌표와 카메라로 촬영했습니다. 캐릭터가 지형보다 1.36m 높은 가운데 계단에 섭니다. 위치와 계단 모양은 그대로입니다. 휴대폰은 일정 제목과 거리를 분리해 번역합니다. 메시지의 긴 직업명은 두 줄로 보이며 PC에서 지명이 줄을 바꿔도 길 안내 버튼은 거리 옆에 남습니다.

## English

We compared the same build settings with mouse and emulated touch. On tall screens, recenter and zoom in four times. The player marker stays in view even when the first view had to stop at the canvas edge. Drag to change the focus. In short windows the full marker clears both rows of search controls.

The museum comparison fixes the map point and camera. The character stands on the existing middle tread 1.36 m above the terrain. The phone translates the goal separately from the distance and gives long occupations a second line. A wrapped district name keeps the Follow button next to the distance on desktop.

## 촬영 조건 / Capture conditions

Chrome, DPR 1, ko-KR, Asia/Seoul, reduced motion, system fonts. KO / EN denote the game language. Mobile uses touch emulation and low graphics. Both sides use local production builds.

메시지 첫 두 직업명은 UI 검사에서 잘린 문구로 고정했습니다. 경주에서는 두 쪽 모두 상세 글자를 15px로 키웠습니다. 시계, 주변 인물과 차량, 배경 로딩 및 깜박이는 표시는 달라질 수 있습니다. 아래 원본 링크로 실제 화면을 볼 수 있습니다.

The first two occupations use fixed examples from the clipping report. Both race captures use 15px detail text to exercise a long district name. Clocks, nearby citizens, traffic, streamed backgrounds and blinking markers can differ. Original captures include the surrounding controls.

| 화면 / View | Input | CSS px | Conditions | Before | After | Diff |
| --- | --- | --- | --- | --- | --- | --- |
| 세로 확대 / Portrait zoom | Mouse | 768 x 1024 | KO, recenter then zoom in four steps | [before](portrait/originals/pc-before.png) | [after](portrait/originals/pc-after.png) | [53.94%](portrait/pc-diff.png) |
| 세로 확대 / Portrait zoom | Touch | 390 x 844 | KO, recenter then zoom in four steps | [before](portrait/originals/mobile-before.png) | [after](portrait/originals/mobile-after.png) | [55.40%](portrait/mobile-diff.png) |
| 짧은 화면 / Short window | Mouse | 480 x 300 | KO, map open | [before](short/originals/pc-before.png) | [after](short/originals/pc-after.png) | [24.10%](short/pc-diff.png) |
| 짧은 화면 / Short window | Touch | 480 x 300 | KO, map open | [before](short/originals/mobile-before.png) | [after](short/originals/mobile-after.png) | [23.60%](short/mobile-diff.png) |
| 가로 확대 / Landscape zoom | Mouse | 568 x 320 | EN, maximum zoom | [before](landscape/originals/pc-before.png) | [after](landscape/originals/pc-after.png) | [25.83%](landscape/pc-diff.png) |
| 가로 확대 / Landscape zoom | Touch | 568 x 320 | EN, maximum zoom | [before](landscape/originals/mobile-before.png) | [after](landscape/originals/mobile-after.png) | [25.42%](landscape/mobile-diff.png) |
| 박물관 계단 / Museum stairs | Mouse | 1280 x 720 | KO, fixed museum pin and camera | [before](museum/originals/pc-before.png) | [after](museum/originals/pc-after.png) | [54.57%](museum/pc-diff.png) |
| 박물관 계단 / Museum stairs | Touch | 390 x 844 | KO, fixed museum pin and camera | [before](museum/originals/mobile-before.png) | [after](museum/originals/mobile-after.png) | [55.87%](museum/mobile-diff.png) |
| 휴대폰 일정 / Phone goal | Mouse | 1280 x 720 | EN, phone launcher | [before](agenda/originals/pc-before.png) | [after](agenda/originals/pc-after.png) | [0.59%](agenda/pc-diff.png) |
| 휴대폰 일정 / Phone goal | Touch | 390 x 664 | EN, phone launcher | [before](agenda/originals/mobile-before.png) | [after](agenda/originals/mobile-after.png) | [2.97%](agenda/mobile-diff.png) |
| 메시지 / Occupations | Mouse | 1280 x 720 | EN, two long occupation samples | [before](messages/originals/pc-before.png) | [after](messages/originals/pc-after.png) | [4.11%](messages/pc-diff.png) |
| 메시지 / Occupations | Touch | 390 x 664 | EN, two long occupation samples | [before](messages/originals/mobile-before.png) | [after](messages/originals/mobile-after.png) | [10.29%](messages/mobile-diff.png) |
| 긴 지명 / District and route | Mouse | 1280 x 720 | EN, race start with 15px detail size | [before](area/originals/pc-before.png) | [after](area/originals/pc-after.png) | [0.60%](area/pc-diff.png) |

## 재현 / Reproduce

각 커밋의 배포 빌드를 로컬로 실행합니다. Set BEFORE and AFTER to the two local production servers. Repeat for map.mjs, landing.mjs and phone.mjs.

```sh
UI_BROWSER_CHANNEL=chrome MAP_ORIGINALS=./originals npm run ui:visual -- --before "$BEFORE" --after "$AFTER" --scenario design-principle/changes/map-arrival/map.mjs --out ./review
```
