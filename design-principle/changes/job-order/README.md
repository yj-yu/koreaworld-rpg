# 알바 주문과 계산 / Shop orders and payment

[main 51d59dedc](https://github.com/yj-yu/koreaworld-rpg/commit/51d59dedc5ba1b7f2e6369e5e9dd98d50c209539) → [#130 f3a4f89d7](https://github.com/yj-yu/koreaworld-rpg/commit/f3a4f89d727a97d5be69512f6a25dc2f1cf52f97)

주문을 보고 8초 안에 응대한다. 메뉴명과 가격을 함께 읽고, PC에서는 숫자 1 또는 버튼으로, 모바일에서는 버튼으로 주문을 받거나 계산한다. 주문 교체와 만료 시 이전 조작을 해제한다.

The player has eight seconds to serve a customer. The item and price sit together. Press 1 on desktop or use the action button on either device. Expired and superseded orders release their input handlers.

## 카드 비교 / Card details

첫 열은 기존 PR d1d48cdcc의 주문 모듈을 main 화면에서 별도로 실행한 결과다. 실제 main에는 주문 카드가 없어 아래 공식 비교의 변경 전 화면은 비어 있다.

The first column shows the original PR module from d1d48cdcc on the main HUD. Main itself has no order card, so its isolated baseline below is empty.

| 기기 / Device | 기존 PR / Original PR | 주문 / Order | 계산 / Payment |
| --- | --- | --- | --- |
| [PC](pc-game.png) | ![](pc-previous.png) | ![](pc-card.png) | ![](pc-pay.png) |
| [모바일 / Mobile](mobile-game.png) | ![](mobile-previous.png) | ![](mobile-card.png) | ![](mobile-pay.png) |

## 변경 영역 / Isolated comparison

한국어, 서울 시간대, 같은 시민과 고정 주문을 사용한다. 실제 HUD가 뜬 뒤 주문 함수를 직접 호출해 두 번째 손님에게 칼국수 10,000원을 표시한다. 게임 배경과 다른 HUD는 비교에서 제외한다.

The scenario starts the same citizen in Korean with the Seoul time zone. It invokes the order component on the live HUD for customer 2 of 4 at 12:15 with a 10,000 won noodle order. The comparison masks the world and unrelated HUD elements.

| 기기 / Device | 변경 전 / Before | 변경 후 / After | 차이 / Diff |
| --- | --- | --- | --- |
| PC 1280 × 720 | ![](order/pc-before.png) | ![](order/pc-after.png) | ![](order/pc-diff.png) |
| PC 640 × 720 | ![](order/narrow-before.png) | ![](order/narrow-after.png) | ![](order/narrow-diff.png) |
| Mobile 390 × 844 | ![](order/mobile-before.png) | ![](order/mobile-after.png) | ![](order/mobile-diff.png) |
| Mobile 844 × 390 | ![](order/landscape-before.png) | ![](order/landscape-after.png) | ![](order/landscape-diff.png) |

```sh
UI_BROWSER_CHANNEL=chrome npm run ui:visual -- --before http://127.0.0.1:5327/ --after http://127.0.0.1:5328/ --out design-principle/changes/job-order --scenario design-principle/job-order.mjs
```
