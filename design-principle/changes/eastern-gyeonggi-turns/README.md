# 경기 동부 버스 행선지와 하차 목록 / Eastern Gyeonggi bus stops

Before a4c0ab151511a2736cf0e9ca553da4b967bf04c3

After b2f60eca4489b7deaeb32d9466a0e502aca2c476

이천, 여주, 양평 85개 노선의 회차 안내를 공식 종점에 맞추고 승하차 목록에서 긴 지명이 잘리지 않도록 했습니다. 같은 승차 위치에서 출발 및 막차 시각과 하차 순서를 대조했습니다.
The turn point now matches the listed terminal on 85 routes. Boarding and alighting titles can wrap beyond two lines. The same stops, departures, last departures and stop order were checked on both versions.

실제 게임의 시군 팩, 지역 교통 화면, 한영 번역과 전화기 스타일을 독립 페이지에 연결했습니다. 2026-12-24 00:00, 서울 시간대, 노선 번호로 필터한 기점입니다. 전체 게임, 3D 주행 및 실물 단말은 이 비교에 포함되지 않습니다.
An isolated phone page uses the game transit modules, styles, translations and municipal data. Captures show departures at the origin filtered by route number at 00:00 on 2026-12-24 in Asia/Seoul. The full game, 3D driving and physical phones are outside this comparison.

Chromium, DPR 1, ko-KR, reduced motion. PC 1280x720 mouse, mobile 390x844 touch, mobile360 360x800 touch.

Official comparison via design-principle/visual-review.mjs.

승하차 66개 화면 조합에서 넘침 또는 잘림이 관찰된 조합은 20개에서 0개로 바뀌었습니다. 한 조합은 기기, 언어, 노선, 승차 위치로 구분합니다.
Across 66 combinations of viewport, language, route and boarding position, detected overflow changed from 20 to 0.

## 이천 10 승차 안내 / Icheon 10 departures (KO)

| View | Before | After | Diff |
| --- | --- | --- | --- |
| pc | ![ko-icheon-10-board/pc-before.png](ko-icheon-10-board/pc-before.png) | ![ko-icheon-10-board/pc-after.png](ko-icheon-10-board/pc-after.png) | ![ko-icheon-10-board/pc-diff.png](ko-icheon-10-board/pc-diff.png) |
| mobile | ![ko-icheon-10-board/mobile-before.png](ko-icheon-10-board/mobile-before.png) | ![ko-icheon-10-board/mobile-after.png](ko-icheon-10-board/mobile-after.png) | ![ko-icheon-10-board/mobile-diff.png](ko-icheon-10-board/mobile-diff.png) |
| mobile360 | ![ko-icheon-10-board/mobile360-before.png](ko-icheon-10-board/mobile360-before.png) | ![ko-icheon-10-board/mobile360-after.png](ko-icheon-10-board/mobile360-after.png) | ![ko-icheon-10-board/mobile360-diff.png](ko-icheon-10-board/mobile360-diff.png) |

## 이천 10 승차 안내 / Icheon 10 departures (EN)

| View | Before | After | Diff |
| --- | --- | --- | --- |
| pc | ![en-icheon-10-board/pc-before.png](en-icheon-10-board/pc-before.png) | ![en-icheon-10-board/pc-after.png](en-icheon-10-board/pc-after.png) | ![en-icheon-10-board/pc-diff.png](en-icheon-10-board/pc-diff.png) |
| mobile | ![en-icheon-10-board/mobile-before.png](en-icheon-10-board/mobile-before.png) | ![en-icheon-10-board/mobile-after.png](en-icheon-10-board/mobile-after.png) | ![en-icheon-10-board/mobile-diff.png](en-icheon-10-board/mobile-diff.png) |
| mobile360 | ![en-icheon-10-board/mobile360-before.png](en-icheon-10-board/mobile360-before.png) | ![en-icheon-10-board/mobile360-after.png](en-icheon-10-board/mobile360-after.png) | ![en-icheon-10-board/mobile360-diff.png](en-icheon-10-board/mobile360-diff.png) |

## 여주 910 하차 목록 / Yeoju 910 stops (KO)

| View | Before | After | Diff |
| --- | --- | --- | --- |
| pc | ![ko-yeoju-910-stops/pc-before.png](ko-yeoju-910-stops/pc-before.png) | ![ko-yeoju-910-stops/pc-after.png](ko-yeoju-910-stops/pc-after.png) | ![ko-yeoju-910-stops/pc-diff.png](ko-yeoju-910-stops/pc-diff.png) |
| mobile | ![ko-yeoju-910-stops/mobile-before.png](ko-yeoju-910-stops/mobile-before.png) | ![ko-yeoju-910-stops/mobile-after.png](ko-yeoju-910-stops/mobile-after.png) | ![ko-yeoju-910-stops/mobile-diff.png](ko-yeoju-910-stops/mobile-diff.png) |
| mobile360 | ![ko-yeoju-910-stops/mobile360-before.png](ko-yeoju-910-stops/mobile360-before.png) | ![ko-yeoju-910-stops/mobile360-after.png](ko-yeoju-910-stops/mobile360-after.png) | ![ko-yeoju-910-stops/mobile360-diff.png](ko-yeoju-910-stops/mobile360-diff.png) |

## 양평 77 하차 목록 / Yangpyeong 77 stops (EN)

| View | Before | After | Diff |
| --- | --- | --- | --- |
| pc | ![en-yangpyeong-77-stops/pc-before.png](en-yangpyeong-77-stops/pc-before.png) | ![en-yangpyeong-77-stops/pc-after.png](en-yangpyeong-77-stops/pc-after.png) | ![en-yangpyeong-77-stops/pc-diff.png](en-yangpyeong-77-stops/pc-diff.png) |
| mobile | ![en-yangpyeong-77-stops/mobile-before.png](en-yangpyeong-77-stops/mobile-before.png) | ![en-yangpyeong-77-stops/mobile-after.png](en-yangpyeong-77-stops/mobile-after.png) | ![en-yangpyeong-77-stops/mobile-diff.png](en-yangpyeong-77-stops/mobile-diff.png) |
| mobile360 | ![en-yangpyeong-77-stops/mobile360-before.png](en-yangpyeong-77-stops/mobile360-before.png) | ![en-yangpyeong-77-stops/mobile360-after.png](en-yangpyeong-77-stops/mobile360-after.png) | ![en-yangpyeong-77-stops/mobile360-diff.png](en-yangpyeong-77-stops/mobile360-diff.png) |
