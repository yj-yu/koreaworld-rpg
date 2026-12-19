# 미니맵과 순간이동 / Minimap and teleport

[Before, main 5d4c28323](https://github.com/yj-yu/koreaworld-rpg/commit/5d4c283234668bbaa7ee05162f206e09fff3344d)　[After 2c3eeae4d](https://github.com/yj-yu/koreaworld-rpg/commit/2c3eeae4d7484f37dc82ba73703c084ef567c0c4)

게임 시작과 일반 클릭 후 커서를 자유롭게 쓸 수 있습니다. 드래그로 시점을 돌리고 우클릭으로 커서를 잠급니다. Esc로 풀 수 있습니다. 미니맵이나 M으로 지도를 열면 순간이동이 선택됩니다. 지명은 표시된 장소로, 빈 곳은 누른 지점으로 이동합니다. 길 안내 / 저장과 자동 비행의 목적지 선택은 이동 없이 열립니다.

The cursor stays free on entry and after ordinary clicks. Drag to look, right-click to toggle capture and use Esc to release. The minimap and M open the map in teleport mode. Names target the place shown. Empty terrain uses the selected coordinates. Directions, saving and flight planning stay available without a jump.

오른쪽의 내 위치, 확대, 축소 버튼은 44 x 44px를 유지하고 간격을 6px로 맞췄습니다. 작은 가로 화면에서도 검색과 명소 목록, 확대 버튼을 누를 수 있습니다. [처음 검토한 버전](https://github.com/yj-yu/koreaworld-rpg/tree/dc7850e724e76c152c7d7d40472feb2512482b96/design-principle/changes/map-travel)과 [시작 전 퀘스트 영역 비교](initial-hud/README.md)를 별도로 남겼습니다.

The location and zoom controls retain 44 x 44 px targets with 6 px between them. Short landscape screens keep room for the search field, the first row of places and all three map controls. The [original review](https://github.com/yj-yu/koreaworld-rpg/tree/dc7850e724e76c152c7d7d40472feb2512482b96/design-principle/changes/map-travel) and the [pre-entry quest area check](initial-hud/README.md) are available separately.

## 촬영 조건 / Capture conditions

두 빌드 모두 Windows Chrome, 서울 시간, 배율 1, 동작 줄이기를 사용했습니다. 봉천동에서 같은 기본 인물로 시작했고 터치 환경은 브라우저에서 재현했습니다. 첫 가이드에서 게임 루프를 멈춰 배경 움직임을 줄이고, 양쪽에 같은 시스템 글꼴을 적용했습니다. 시계, 교통, 표지판 등 실시간 요소는 조금씩 다를 수 있습니다. 세로 390 x 664 화면은 시민 선택지 검사와 같은 별도 예시로 첫 알림과 선택지를 함께 띄웠습니다.

Both local builds use Chrome on Windows, Asia/Seoul, scale 1 and reduced motion. The same default character starts in Bongcheon-dong. Touch is emulated. We froze the world at the first guide and used the same system fonts. Live clocks, traffic and signs can vary in the originals. The 390 x 664 portrait fixture uses the citizen drawer scenario with the power notice and opening choices active together.

목적지 카드 비교에는 양쪽 모두 같은 명소를 썼습니다. 변경 후에는 먼저 길 안내 / 저장을 골랐습니다. 조작과 시점 안내는 PC 전용입니다. 그 외 공통 화면은 PC와 세로, 가로 터치로 비교했습니다. 검토할 화면 중 빠진 비교는 없습니다.

Both direction cards show the same landmark. The new path explicitly selects directions and saving first. Camera and shortcut copy changed on desktop only. All common map views cover desktop and both touch orientations. All listed comparisons are paired.

대부분의 화면은 한국어입니다. 작은 가로 화면은 가이드를 본 상태에서 같은 장소로 시작해 PC와 터치를 비교했습니다. 영어 568 x 320과 한국어 480 x 320에서 각각 지도와 명소 목록을 확인했습니다.

The main views are in Korean. For the compact landscape comparison both builds start in the same location with the guide already seen. We compared the map and its places list in English at 568 x 320 and in Korean at 480 x 320 with mouse and touch.

아래 명령의 scenario.mjs를 compact.mjs로 바꾸면 작은 가로 화면을 촬영합니다. / Replace scenario.mjs with compact.mjs in the command below for the compact landscape comparison.

[작은 가로 화면 / Compact landscape](compact.mjs)　[재현 시나리오 / Capture scenario](scenario.mjs)　[검토 절차 / Review instructions](../../README.en.md#pr-review-process)

```sh
MAP_ORIGINALS=./review/full UI_BROWSER_CHANNEL=chrome npm run ui:visual -- \
  --before http://127.0.0.1:5207/ --after http://127.0.0.1:5199/ \
  --scenario design-principle/changes/map-travel/scenario.mjs --out ./review/isolated
```

## 화면 원본과 차이 / Original screens and differences

원본 링크는 게임 전체 화면입니다. 아래 비교는 같은 배경 위에 조작 영역만 남겼습니다. 주황색은 RGB 채널 중 하나라도 차이가 12를 넘는 픽셀입니다.

Open the original links for the full game. The comparison tool isolates each control on a common background. Orange marks pixels with a difference above 12 in any RGB channel.

### 첫 방문과 미니맵 / Guide and minimap

| 화면 / View | 원본 / Full | Before | After | Diff |
| --- | --- | --- | --- | --- |
| PC 1280 x 720 | [전 / Before](guide/pc-before.png) [후 / After](guide/pc-after.png) | [<img width="230" alt="Guide and minimap PC before" src="isolated/guide/pc-before.png">](isolated/guide/pc-before.png) | [<img width="230" alt="Guide and minimap PC after" src="isolated/guide/pc-after.png">](isolated/guide/pc-after.png) | [<img width="230" alt="Guide and minimap PC diff" src="isolated/guide/pc-diff.png">](isolated/guide/pc-diff.png) |
| Touch 390 x 844 | [전 / Before](guide/mobile-before.png) [후 / After](guide/mobile-after.png) | [<img width="118" alt="Guide and minimap Touch before" src="isolated/guide/mobile-before.png">](isolated/guide/mobile-before.png) | [<img width="118" alt="Guide and minimap Touch after" src="isolated/guide/mobile-after.png">](isolated/guide/mobile-after.png) | [<img width="118" alt="Guide and minimap Touch diff" src="isolated/guide/mobile-diff.png">](isolated/guide/mobile-diff.png) |
| Landscape 844 x 390 | [전 / Before](guide/landscape-before.png) [후 / After](guide/landscape-after.png) | [<img width="230" alt="Guide and minimap Landscape before" src="isolated/guide/landscape-before.png">](isolated/guide/landscape-before.png) | [<img width="230" alt="Guide and minimap Landscape after" src="isolated/guide/landscape-after.png">](isolated/guide/landscape-after.png) | [<img width="230" alt="Guide and minimap Landscape diff" src="isolated/guide/landscape-diff.png">](isolated/guide/landscape-diff.png) |

### 확대 지도 / Expanded map

| 화면 / View | 원본 / Full | Before | After | Diff |
| --- | --- | --- | --- | --- |
| PC 1280 x 720 | [전 / Before](map/pc-before.png) [후 / After](map/pc-after.png) | [<img width="230" alt="Expanded map PC before" src="isolated/map/pc-before.png">](isolated/map/pc-before.png) | [<img width="230" alt="Expanded map PC after" src="isolated/map/pc-after.png">](isolated/map/pc-after.png) | [<img width="230" alt="Expanded map PC diff" src="isolated/map/pc-diff.png">](isolated/map/pc-diff.png) |
| Touch 390 x 844 | [전 / Before](map/mobile-before.png) [후 / After](map/mobile-after.png) | [<img width="118" alt="Expanded map Touch before" src="isolated/map/mobile-before.png">](isolated/map/mobile-before.png) | [<img width="118" alt="Expanded map Touch after" src="isolated/map/mobile-after.png">](isolated/map/mobile-after.png) | [<img width="118" alt="Expanded map Touch diff" src="isolated/map/mobile-diff.png">](isolated/map/mobile-diff.png) |
| Landscape 844 x 390 | [전 / Before](map/landscape-before.png) [후 / After](map/landscape-after.png) | [<img width="230" alt="Expanded map Landscape before" src="isolated/map/landscape-before.png">](isolated/map/landscape-before.png) | [<img width="230" alt="Expanded map Landscape after" src="isolated/map/landscape-after.png">](isolated/map/landscape-after.png) | [<img width="230" alt="Expanded map Landscape diff" src="isolated/map/landscape-diff.png">](isolated/map/landscape-diff.png) |

### 명소와 지도 링크 / Places and links

| 화면 / View | 원본 / Full | Before | After | Diff |
| --- | --- | --- | --- | --- |
| PC 1280 x 720 | [전 / Before](places/pc-before.png) [후 / After](places/pc-after.png) | [<img width="230" alt="Places and links PC before" src="isolated/places/pc-before.png">](isolated/places/pc-before.png) | [<img width="230" alt="Places and links PC after" src="isolated/places/pc-after.png">](isolated/places/pc-after.png) | [<img width="230" alt="Places and links PC diff" src="isolated/places/pc-diff.png">](isolated/places/pc-diff.png) |
| Touch 390 x 844 | [전 / Before](places/mobile-before.png) [후 / After](places/mobile-after.png) | [<img width="118" alt="Places and links Touch before" src="isolated/places/mobile-before.png">](isolated/places/mobile-before.png) | [<img width="118" alt="Places and links Touch after" src="isolated/places/mobile-after.png">](isolated/places/mobile-after.png) | [<img width="118" alt="Places and links Touch diff" src="isolated/places/mobile-diff.png">](isolated/places/mobile-diff.png) |
| Landscape 844 x 390 | [전 / Before](places/landscape-before.png) [후 / After](places/landscape-after.png) | [<img width="230" alt="Places and links Landscape before" src="isolated/places/landscape-before.png">](isolated/places/landscape-before.png) | [<img width="230" alt="Places and links Landscape after" src="isolated/places/landscape-after.png">](isolated/places/landscape-after.png) | [<img width="230" alt="Places and links Landscape diff" src="isolated/places/landscape-diff.png">](isolated/places/landscape-diff.png) |

### 길 안내와 저장 / Directions and save

| 화면 / View | 원본 / Full | Before | After | Diff |
| --- | --- | --- | --- | --- |
| PC 1280 x 720 | [전 / Before](directions/pc-before.png) [후 / After](directions/pc-after.png) | [<img width="230" alt="Directions and save PC before" src="isolated/directions/pc-before.png">](isolated/directions/pc-before.png) | [<img width="230" alt="Directions and save PC after" src="isolated/directions/pc-after.png">](isolated/directions/pc-after.png) | [<img width="230" alt="Directions and save PC diff" src="isolated/directions/pc-diff.png">](isolated/directions/pc-diff.png) |
| Touch 390 x 844 | [전 / Before](directions/mobile-before.png) [후 / After](directions/mobile-after.png) | [<img width="118" alt="Directions and save Touch before" src="isolated/directions/mobile-before.png">](isolated/directions/mobile-before.png) | [<img width="118" alt="Directions and save Touch after" src="isolated/directions/mobile-after.png">](isolated/directions/mobile-after.png) | [<img width="118" alt="Directions and save Touch diff" src="isolated/directions/mobile-diff.png">](isolated/directions/mobile-diff.png) |
| Landscape 844 x 390 | [전 / Before](directions/landscape-before.png) [후 / After](directions/landscape-after.png) | [<img width="230" alt="Directions and save Landscape before" src="isolated/directions/landscape-before.png">](isolated/directions/landscape-before.png) | [<img width="230" alt="Directions and save Landscape after" src="isolated/directions/landscape-after.png">](isolated/directions/landscape-after.png) | [<img width="230" alt="Directions and save Landscape diff" src="isolated/directions/landscape-diff.png">](isolated/directions/landscape-diff.png) |

### 자동 비행 목적지 / Autoflight destination

| 화면 / View | 원본 / Full | Before | After | Diff |
| --- | --- | --- | --- | --- |
| PC 1280 x 720 | [전 / Before](destination/pc-before.png) [후 / After](destination/pc-after.png) | [<img width="230" alt="Autoflight destination PC before" src="isolated/destination/pc-before.png">](isolated/destination/pc-before.png) | [<img width="230" alt="Autoflight destination PC after" src="isolated/destination/pc-after.png">](isolated/destination/pc-after.png) | [<img width="230" alt="Autoflight destination PC diff" src="isolated/destination/pc-diff.png">](isolated/destination/pc-diff.png) |
| Touch 390 x 844 | [전 / Before](destination/mobile-before.png) [후 / After](destination/mobile-after.png) | [<img width="118" alt="Autoflight destination Touch before" src="isolated/destination/mobile-before.png">](isolated/destination/mobile-before.png) | [<img width="118" alt="Autoflight destination Touch after" src="isolated/destination/mobile-after.png">](isolated/destination/mobile-after.png) | [<img width="118" alt="Autoflight destination Touch diff" src="isolated/destination/mobile-diff.png">](isolated/destination/mobile-diff.png) |
| Landscape 844 x 390 | [전 / Before](destination/landscape-before.png) [후 / After](destination/landscape-after.png) | [<img width="230" alt="Autoflight destination Landscape before" src="isolated/destination/landscape-before.png">](isolated/destination/landscape-before.png) | [<img width="230" alt="Autoflight destination Landscape after" src="isolated/destination/landscape-after.png">](isolated/destination/landscape-after.png) | [<img width="230" alt="Autoflight destination Landscape diff" src="isolated/destination/landscape-diff.png">](isolated/destination/landscape-diff.png) |

### 시점 조작 / Camera guide

| 화면 / View | 원본 / Full | Before | After | Diff |
| --- | --- | --- | --- | --- |
| PC 1280 x 720 | [전 / Before](look/pc-before.png) [후 / After](look/pc-after.png) | [<img width="230" alt="Camera guide PC before" src="isolated/look/pc-before.png">](isolated/look/pc-before.png) | [<img width="230" alt="Camera guide PC after" src="isolated/look/pc-after.png">](isolated/look/pc-after.png) | [<img width="230" alt="Camera guide PC diff" src="isolated/look/pc-diff.png">](isolated/look/pc-diff.png) |

### 단축키 / Shortcuts

| 화면 / View | 원본 / Full | Before | After | Diff |
| --- | --- | --- | --- | --- |
| PC 1280 x 720 | [전 / Before](controls/pc-before.png) [후 / After](controls/pc-after.png) | [<img width="230" alt="Shortcuts PC before" src="isolated/controls/pc-before.png">](isolated/controls/pc-before.png) | [<img width="230" alt="Shortcuts PC after" src="isolated/controls/pc-after.png">](isolated/controls/pc-after.png) | [<img width="230" alt="Shortcuts PC diff" src="isolated/controls/pc-diff.png">](isolated/controls/pc-diff.png) |

### 도움말 / Help

| 화면 / View | 원본 / Full | Before | After | Diff |
| --- | --- | --- | --- | --- |
| PC 1280 x 720 | [전 / Before](help/pc-before.png) [후 / After](help/pc-after.png) | [<img width="230" alt="Help PC before" src="isolated/help/pc-before.png">](isolated/help/pc-before.png) | [<img width="230" alt="Help PC after" src="isolated/help/pc-after.png">](isolated/help/pc-after.png) | [<img width="230" alt="Help PC diff" src="isolated/help/pc-diff.png">](isolated/help/pc-diff.png) |
| Touch 390 x 844 | [전 / Before](help/mobile-before.png) [후 / After](help/mobile-after.png) | [<img width="118" alt="Help Touch before" src="isolated/help/mobile-before.png">](isolated/help/mobile-before.png) | [<img width="118" alt="Help Touch after" src="isolated/help/mobile-after.png">](isolated/help/mobile-after.png) | [<img width="118" alt="Help Touch diff" src="isolated/help/mobile-diff.png">](isolated/help/mobile-diff.png) |
| Landscape 844 x 390 | [전 / Before](help/landscape-before.png) [후 / After](help/landscape-after.png) | [<img width="230" alt="Help Landscape before" src="isolated/help/landscape-before.png">](isolated/help/landscape-before.png) | [<img width="230" alt="Help Landscape after" src="isolated/help/landscape-after.png">](isolated/help/landscape-after.png) | [<img width="230" alt="Help Landscape diff" src="isolated/help/landscape-diff.png">](isolated/help/landscape-diff.png) |

### 시민 선택지와 알림 / Arrival notice and choices

| 화면 / View | 원본 / Full | Before | After | Diff |
| --- | --- | --- | --- | --- |
| Touch 390 x 664 | [전 / Before](arrival/mobile-before.png) [후 / After](arrival/mobile-after.png) | [<img width="118" alt="Arrival notice and choices Touch before" src="isolated/arrival/mobile-before.png">](isolated/arrival/mobile-before.png) | [<img width="118" alt="Arrival notice and choices Touch after" src="isolated/arrival/mobile-after.png">](isolated/arrival/mobile-after.png) | [<img width="118" alt="Arrival notice and choices Touch diff" src="isolated/arrival/mobile-diff.png">](isolated/arrival/mobile-diff.png) |

### 작은 가로 화면의 지도 / Compact Korean map

| 화면 / View | 원본 / Full | Before | After | Diff |
| --- | --- | --- | --- | --- |
| PC 480 x 320 | [전 / Before](map-ko/pc-before.png) [후 / After](map-ko/pc-after.png) | [<img width="230" alt="Compact Korean map PC before" src="isolated/map-ko/pc-before.png">](isolated/map-ko/pc-before.png) | [<img width="230" alt="Compact Korean map PC after" src="isolated/map-ko/pc-after.png">](isolated/map-ko/pc-after.png) | [<img width="230" alt="Compact Korean map PC diff" src="isolated/map-ko/pc-diff.png">](isolated/map-ko/pc-diff.png) |
| Touch 480 x 320 | [전 / Before](map-ko/mobile-before.png) [후 / After](map-ko/mobile-after.png) | [<img width="230" alt="Compact Korean map Touch before" src="isolated/map-ko/mobile-before.png">](isolated/map-ko/mobile-before.png) | [<img width="230" alt="Compact Korean map Touch after" src="isolated/map-ko/mobile-after.png">](isolated/map-ko/mobile-after.png) | [<img width="230" alt="Compact Korean map Touch diff" src="isolated/map-ko/mobile-diff.png">](isolated/map-ko/mobile-diff.png) |

### 작은 가로 화면의 명소 / Compact Korean places

| 화면 / View | 원본 / Full | Before | After | Diff |
| --- | --- | --- | --- | --- |
| PC 480 x 320 | [전 / Before](places-ko/pc-before.png) [후 / After](places-ko/pc-after.png) | [<img width="230" alt="Compact Korean places PC before" src="isolated/places-ko/pc-before.png">](isolated/places-ko/pc-before.png) | [<img width="230" alt="Compact Korean places PC after" src="isolated/places-ko/pc-after.png">](isolated/places-ko/pc-after.png) | [<img width="230" alt="Compact Korean places PC diff" src="isolated/places-ko/pc-diff.png">](isolated/places-ko/pc-diff.png) |
| Touch 480 x 320 | [전 / Before](places-ko/mobile-before.png) [후 / After](places-ko/mobile-after.png) | [<img width="230" alt="Compact Korean places Touch before" src="isolated/places-ko/mobile-before.png">](isolated/places-ko/mobile-before.png) | [<img width="230" alt="Compact Korean places Touch after" src="isolated/places-ko/mobile-after.png">](isolated/places-ko/mobile-after.png) | [<img width="230" alt="Compact Korean places Touch diff" src="isolated/places-ko/mobile-diff.png">](isolated/places-ko/mobile-diff.png) |

### 영문 검색창 / English search

| 화면 / View | 원본 / Full | Before | After | Diff |
| --- | --- | --- | --- | --- |
| PC 568 x 320 | [전 / Before](map-en/pc-before.png) [후 / After](map-en/pc-after.png) | [<img width="230" alt="English search PC before" src="isolated/map-en/pc-before.png">](isolated/map-en/pc-before.png) | [<img width="230" alt="English search PC after" src="isolated/map-en/pc-after.png">](isolated/map-en/pc-after.png) | [<img width="230" alt="English search PC diff" src="isolated/map-en/pc-diff.png">](isolated/map-en/pc-diff.png) |
| Touch 568 x 320 | [전 / Before](map-en/mobile-before.png) [후 / After](map-en/mobile-after.png) | [<img width="230" alt="English search Touch before" src="isolated/map-en/mobile-before.png">](isolated/map-en/mobile-before.png) | [<img width="230" alt="English search Touch after" src="isolated/map-en/mobile-after.png">](isolated/map-en/mobile-after.png) | [<img width="230" alt="English search Touch diff" src="isolated/map-en/mobile-diff.png">](isolated/map-en/mobile-diff.png) |

### 영문 명소 목록 / English places

| 화면 / View | 원본 / Full | Before | After | Diff |
| --- | --- | --- | --- | --- |
| PC 568 x 320 | [전 / Before](places-en/pc-before.png) [후 / After](places-en/pc-after.png) | [<img width="230" alt="English places PC before" src="isolated/places-en/pc-before.png">](isolated/places-en/pc-before.png) | [<img width="230" alt="English places PC after" src="isolated/places-en/pc-after.png">](isolated/places-en/pc-after.png) | [<img width="230" alt="English places PC diff" src="isolated/places-en/pc-diff.png">](isolated/places-en/pc-diff.png) |
| Touch 568 x 320 | [전 / Before](places-en/mobile-before.png) [후 / After](places-en/mobile-after.png) | [<img width="230" alt="English places Touch before" src="isolated/places-en/mobile-before.png">](isolated/places-en/mobile-before.png) | [<img width="230" alt="English places Touch after" src="isolated/places-en/mobile-after.png">](isolated/places-en/mobile-after.png) | [<img width="230" alt="English places Touch diff" src="isolated/places-en/mobile-diff.png">](isolated/places-en/mobile-diff.png) |
