# 도시 도장과 시군 여행 / City stamps and district trips

Before `80b320f14acca58bdf2a4462835b27591e6fa4cc`

After `bb2c36f4dcde27c01c03082afd2d8f1a8a3f0f66`

| 화면 / View | 기기 / Device | 변경 전 / Before | 변경 후 / After | 차이 / Diff |
| --- | --- | --- | --- | --- |
| 도시 도장 / City stamps | pc | [Before](overview/pc-before.png) | [After](overview/pc-after.png) | [Diff](overview/pc-diff.png) |
| 도시 도장 / City stamps | mobile | [Before](overview/mobile-before.png) | [After](overview/mobile-after.png) | [Diff](overview/mobile-diff.png) |
| 지역 맛보기 / Local food | pc | [Before](itinerary/pc-before.png) | [After](itinerary/pc-after.png) | [Diff](itinerary/pc-diff.png) |
| 지역 맛보기 / Local food | mobile | [Before](itinerary/mobile-before.png) | [After](itinerary/mobile-after.png) | [Diff](itinerary/mobile-diff.png) |
| 시군 순환 코스 / District circuits | pc | [Before](district-tour/pc-before.png) | [After](district-tour/pc-after.png) | [Diff](district-tour/pc-diff.png) |
| 시군 순환 코스 / District circuits | mobile | [Before](district-tour/mobile-before.png) | [After](district-tour/mobile-after.png) | [Diff](district-tour/mobile-diff.png) |
| 철도 환승 / Rail transfers | pc | [Before](rail-transfer/pc-before.png) | [After](rail-transfer/pc-after.png) | [Diff](rail-transfer/pc-diff.png) |
| 철도 환승 / Rail transfers | mobile | [Before](rail-transfer/mobile-before.png) | [After](rail-transfer/mobile-after.png) | [Diff](rail-transfer/mobile-diff.png) |

## 화면 확인 / Review

제주 표선오일시장 앞에서 2026년 12월 12일 오전 10시 기준으로 확인했습니다.
처음에는 카드 104개 중 오늘과 탐방에 필요한 카드 2개만 만듭니다.
위쪽 분류 선택으로 도시별 도장, 교통, 수집, 지역 놀이, 저장 또는 전체 목록을 엽니다.
화면에서 바로 음식을 맛보고 일정을 계획할 수 있습니다. 시장에 표시되는 메뉴는 게임 설정입니다.
신설한 순환 코스와 철도 환승 창의 변경 전 사진은 같은 자리의 도시 도장 화면입니다.

The fixture mounts the full city tab at Pyoseon market, Jeju at 10 am KST on December 12, 2026.
The first render builds two cards. A native picker opens each group or the full list.
Tasting is within reach on touch even outside a city arrival circle.
For new dialogs the left image shows the previous city tab.
Rail estimates exclude access to the station, including the ferry from Jeju.
The test loads the game modules from Git with no world rendering.

## 재현 / Reproduce

```sh
npm run ui:visual -- --before http://localhost:4400/ --after http://localhost:4401/ --scenario design-principle/changes/provincial-connections/compare.mjs --out design-principle/changes/provincial-connections
node scripts/journey/profile-city-sections.mjs 80b320f14a bb2c36f4dc
node scripts/journey/provincial-quest-smoke.mjs
```
