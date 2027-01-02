# 와플 주문을 확인한 직후 / After confirming a waffle

[이전 / Before](before.png) | [변경 / After](after.png) | [차이 / Diff](diff.png)

Before `c937e35c10890c0b8aaf2ff016e8b2bb475335b5`

After `556068d6aea0ac247604aa32e95fe76b74ca9a85`

`npm run ui:visual` (Chromium, PC 1280 × 720, touch 390 × 844)

각 묶음에서 처음 두 줄은 PC에서 한국어, 영어 순서로 촬영했다. 셋째 줄은 터치 화면으로 같은 순서다.

In each group, desktop comes first in Korean and then English. The next row repeats both pairs on touch.

와플 가게에서 47cm 좌석에 앉아 생크림 와플을 주문한다. 왼쪽은 확인 뒤 두 프레임이 지난 때다. 오른쪽은 PC에서 E를 한 번 더 누르거나 휴대폰의 자리 주문 버튼을 탭한 직후다. 이전 모바일 화면에는 버튼이 아직 없어 탭하지 않았다.

On the left the diner has just confirmed a 3,800 won whipped cream waffle. On the right the player pressed E again or tapped the table action. The original touch layout had no visible button yet, so that frame has no second tap.

- The shop, seating, menu, order, payment and character model use the game code. The room, actor seed, camera, starting balance and clock are fixed. The desktop actor is 1.87 m tall and the touch actor is 1.55 m tall.
- The harness steps the chair and interactions at 60 Hz. There are two simulated frames between closing the order and retrying. This is a timing reproduction, not a phone speed measurement.
- A test wallet records the amount. The harness holds the nine second service callback until after the second view, then delivers the order and checks the bill on exit. Both changed paths keep the same chair and charge 3,800 won once. The previous desktop path stood up and lost the unserved order.
- `tests/shop-advice-run.mjs` covers the input gap and the check on delivery.
