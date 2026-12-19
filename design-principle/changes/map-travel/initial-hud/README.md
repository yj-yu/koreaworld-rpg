# 시작 전 퀘스트 영역 / Quest area before entry

[Before 5d4c28323](https://github.com/yj-yu/koreaworld-rpg/commit/5d4c283234668bbaa7ee05162f206e09fff3344d) / [After 2c3eeae4d](https://github.com/yj-yu/koreaworld-rpg/commit/2c3eeae4d7484f37dc82ba73703c084ef567c0c4)

PC 960 x 540, 한국어, 서울 시간, 배율 1, 동작 줄이기, 같은 기본 글꼴입니다. 브라우저 검사 SENTINEL-07과 같이 시작 버튼을 누르기 전에 로딩 화면을 걷고, 역삼동에서 지도를 열고 닫은 뒤 메뉴와 역 안내, 속도계, 퀘스트 영역을 함께 표시했습니다. 주황색은 내용이 없는 퀘스트 영역이고 파란색은 메뉴와 역 안내입니다. 점선과 옅은 배경은 측정을 위해서만 넣었습니다.

Desktop at 960 x 540, Korean, Asia/Seoul, scale 1, reduced motion and matching system fonts. As in the SENTINEL-07 browser check, the scenario removes the loading screen before pressing Start, opens and closes the map in Yeoksam-dong and forces the menu, station prompt, speedometer and quest area to appear together. Orange marks the empty quest area. Blue marks the menu and the station prompt. The dashed outlines and tint are only for measurement.

초기 퀘스트 상자의 위쪽을 20px에서 88px로 내려 두 겹침을 없앴습니다. 탐험 화면이 뜨면 PC와 터치 모두 기존 여백 값을 계속 사용합니다. 시작 전의 빈 퀘스트 영역을 강제로 여는 PC 검사만 재현한 비교입니다. 실제 플레이와 터치 비교는 [기존 지도 비교](../README.md)에 있습니다.

The fallback top offset changes from 20 px to 88 px to clear both controls. Once exploration loads, the desktop and touch layouts keep their original spacing. This fixture covers the desktop check that forces the empty area to appear before entry. See the [map comparison](../README.md) for live play and touch views.

[원본 화면 전 / Full before](pc-before.png) / [원본 화면 후 / Full after](pc-after.png) / [재현 코드 / Scenario](scenario.mjs)

| Before | After | Diff |
| --- | --- | --- |
| ![Before](isolated/pc-before.png) | ![After](isolated/pc-after.png) | ![Diff](isolated/pc-diff.png) |

```sh
MAP_ORIGINALS=./review/full UI_BROWSER_CHANNEL=chrome npm run ui:visual -- \
  --before http://127.0.0.1:5207/ --after http://127.0.0.1:5199/ \
  --scenario design-principle/changes/map-travel/initial-hud/scenario.mjs --out ./review/isolated
```
