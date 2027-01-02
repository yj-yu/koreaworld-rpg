# 플레이 중 화면 요소의 배경 흐림 / Backdrop blur over the live world

[Before, main e26dd1a28](https://github.com/yj-yu/koreaworld-rpg/commit/e26dd1a28ae04f5227a418d15fe7f475dc44b6dd) / [After 1379d82dc](https://github.com/yj-yu/koreaworld-rpg/commit/1379d82dc22fa49a71503c6283419ee4aa64f4db)

월드 위에 서는 화면 요소(뉴스 알약, 말풍선, 상호작용 안내 등)는 색은 그대로 두고 뒤를 흐리는 효과만 껐습니다. 흐림이 하나라도 그려지면 브라우저가 3D 화면 전체를 한 번 더 합성해서, 45 x 36 픽셀 알약 하나가 1920 x 1080에서 프레임당 8 ms를 썼습니다. 지도, 검색, 메뉴, 대화처럼 월드를 덮는 창은 바꾸지 않았습니다.

HUD elements that stand over the live world (the news pill, speech bubbles, interaction prompts and so on) keep their tint and lose the blur of what is behind them. One drawn blur makes the browser composite the whole 3D picture again: a pill of 45 x 36 px took 8 ms of every frame at 1920 x 1080. Windows that cover the world (map, search, menu, conversation) are unchanged.

## 거리 위에서 / Over the street

같은 페이지, 같은 멈춘 장면에서 흐림만 켜고 끈 것입니다. 배율 2로 찍었습니다. 알약 위의 시계는 크롬에서 이미 흐림이 없었고, 이제 둘이 같아집니다.

One page and one frozen picture, with only the blur switched. Captured at scale 2. The clock above the pill already had no blur in Chrome. The two now match.

| | Before | After |
| --- | --- | --- |
| PC 1280 x 720 | ![](pc-before.png) | ![](pc-after.png) |
| 세로 390 x 844 / Portrait | ![](mobile-before.png) | ![](mobile-after.png) |

## 분리 촬영 / Isolated

`npm run ui:visual`의 방식대로 같은 배경 위에 요소만 남긴 것입니다. 뒤에 흐릴 것이 없으므로 차이가 없어야 하고, 실제로 PC 0.00%, 세로 0.05%, 가로 0.02%입니다(남은 차이는 시계 숫자).

The element alone on the common matte of `npm run ui:visual`. With nothing behind to blur there should be no difference: 0.00% on PC, 0.05% in portrait, 0.02% in landscape (what remains is the clock's digits).

| | Before | After | Diff |
| --- | --- | --- | --- |
| PC | ![](isolated/news-pill/pc-before.png) | ![](isolated/news-pill/pc-after.png) | ![](isolated/news-pill/pc-diff.png) |
| 세로 / Portrait | ![](isolated/news-pill/mobile-before.png) | ![](isolated/news-pill/mobile-after.png) | ![](isolated/news-pill/mobile-diff.png) |
| 가로 / Landscape | ![](isolated/news-pill/landscape-before.png) | ![](isolated/news-pill/landscape-after.png) | ![](isolated/news-pill/landscape-diff.png) |

## 촬영 조건 / Capture conditions

macOS Chrome, 한국어, 강남역(`?lat=37.4985&lon=127.0274`), 화질 높음. 뉴스는 게임 속 하루에 따라 오고 가므로 양쪽 모두 읽지 않은 소식 3건으로 맞췄습니다(`scenario.mjs`). Before는 브랜치 빌드의 스타일 시트에서 이 규칙 하나만 뺀 것으로, main e26dd1a28의 빌드와 같은 내용입니다. 비교하지 못한 것: 말풍선, 상호작용 안내, 지하철 안내, 소원창은 같은 규칙으로 흐림이 꺼지지만 화면을 따로 찍지 않았습니다. 모두 배경이 67% 이상 불투명합니다.

Chrome on macOS, Korean, Gangnam Station (`?lat=37.4985&lon=127.0274`), High. News comes and goes with the game's day, so both sides show three unread items (`scenario.mjs`). Before is the branch build with this one rule taken out of its style sheet, which is what main e26dd1a28 builds. Not captured: speech bubbles, interaction prompts, the metro prompt and the wish window lose their blur by the same rule. Each of them has a background that is at least 67% opaque.
