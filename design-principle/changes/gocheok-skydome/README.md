# 고척돔 구장 투어 / Gocheok ballpark tour

## 도움말에서 정문으로 이동

도움말에서 `고척`을 검색하면 구장 투어 설명과 기존 ‘바로 이동’ 단추가 나타난다. 정문 계단 앞에서 관중석과 그라운드로 향하는 길을 찾을 수 있다. 도움말 레이아웃과 조작법은 유지했다. 세로 화면에서는 결과 한 건이 생기면서 메뉴 높이가 늘어나고, 가로 화면에서는 아래 내용이 밀린다. 세 화면에서 모두 단추가 보인다.

`npm run ui:visual`로 각 커밋의 메뉴, 스타일과 활동 데이터를 불러와 비교했다. Chrome 한국어, 화면 배율 1, 모션 감소, 같은 정문 좌표에서 도움말 검색창에 같은 단어를 넣고 포커스를 해제했다. 지도, 게임 배경과 외부 웹 폰트는 제외했다. 아래 수치는 바뀐 픽셀의 비율이다.

## Finding the entrance in Help

Searching for `고척` in Help now returns one activity with directions and the existing jump button. The touch sheet grows to fit the result in portrait. In landscape, the new row moves the following content down. The button remains visible in all three views.

The isolated comparison used the menu, styles and activity data from each revision in Chrome with Korean locale, scale 1 and reduced motion. The input lost focus after the same search at the main gate. The captures omit the map, game background and external web fonts. The percentages show the fraction of pixels that changed.

- Before `3bdca9df22b60b3e7788571e3ff4f924e417faef` (origin/main)
- After `345e2dc6ae205e36f05e7fde949c4a727309a55a`

| View | Before | After | Diff |
| --- | --- | --- | --- |
| Desktop 1280 x 720, 3.31% | ![Before](pc-before.png) | ![After](pc-after.png) | ![Diff](pc-diff.png) |
| Touch 390 x 844, 22.18% | ![Before](mobile-before.png) | ![After](mobile-after.png) | ![Diff](mobile-diff.png) |
| Touch 844 x 390, 29.94% | ![Before](landscape-before.png) | ![After](landscape-after.png) | ![Diff](landscape-diff.png) |

## 게임 화면 / Gameplay

외관은 기존 모델과 새 모델을 같은 위치에서 촬영했다. 차량, 보행자와 하늘은 촬영 시점에 따라 다르다. 이전 모델에는 실내가 없어 실내 비교 화면은 없다. 좌석 번호와 그라운드 진입로는 게임 속 구장 투어를 위한 구성이다.

The exterior views use the same camera for the old and new models. Traffic, pedestrians and sky vary with capture time. The previous model had no interior to compare. Seat numbering and field access are specific to the in-game tour.

| Exterior | Before (81d67abf3c) | After (7769214ad9) |
| --- | --- | --- |
| Day | ![Before](day-before.webp) | ![After](day-after.webp) |
| Night | ![Before](night-before.webp) | ![After](night-after.webp) |

![관중석에서 본 구장 / Stadium from the stands](bowl.jpg)
![개별 좌석 / Seat details](chairs.jpg)
![마운드 위에서 / On the mound](mound.jpg)
