# KW23 oil-market produce shipment

This independent module connects to a county radio weekly plan through normalizeFieldPlan and keeps the market-day economy deterministic.

## Player flow

1. Open the county radio weekly plan and choose an open five-day market.
2. Reserve a crop lot. Reserved quantity leaves inventory immediately, so the same crate cannot be reserved twice.
3. Return on market day and deliver in parts. Each delivery records its quantity and leaves the remaining reservation open.
4. Cancel the remaining quantity when weather or transport fails; the remaining crates return to inventory.
5. Reassign an open reservation to another market day when the weekly plan changes.
6. After the final delivery, settle once. Settlement is idempotent for already settled saves and adds only the outstanding amount to cash.
7. Revisit the market-day card or restore the save. The same shipment, inventory, cash and bilingual actions are available.

## Integration contract

Call createProduceShipmentBook({ plan, inventory, cash, actorId }). Pass the county radio plan as plan.marketDays, plan.markets, or plan.schedule. The phone screen can render listMarketDays(), getMarketDayCard(id) and listShipments(); it should call domain actions rather than mutate state.

The module is dependency-free and does not allocate Three.js objects. Keep it outside the render loop: mobile memory is bounded by shipment count and input latency is independent of scene streaming.

## Verification

Run: node tests/produce-shipment.mjs

The test covers reservation, inventory deduction, partial delivery, reassignment, settlement, cancellation, bilingual action labels, duplicate settlement protection, invalid inputs and save restoration.


## Settlement panel follow-up

The panel keeps a fully delivered lot visible as **인도 완료·정산 대기 / Delivered·due** until the player presses **대금 정산 / Settle**. The summary card shows reserved remainder, unsettled delivered quantity and amount, cumulative settlement, and cash. This prevents an automatic settlement from hiding the payment step after a return visit; settlement remains idempotent and the ledger is available through `listLedger()`.

## Inventory handoff and re-entry follow-up

`getMarketDayCard(id)` now returns the selected market's report, current stock report, and settlement summary together. The phone panel renders the same stock breakdown (available, reserved, delivered) above the shipment cards, so a reservation or a returned remainder is visible immediately. `createFieldShipment().reload()` rehydrates the persisted book without changing the weekly plan, and a newly created adapter also restores the same ledger from local storage.

The browser flow covers two independent paths: full delivery followed by idempotent settlement, and partial delivery followed by market-day reassignment and cancellation of the remainder. It then creates a fresh adapter and checks the persisted cash, cancelled shipment, inventory conservation, and audit result. The Node parity test runs the same scenario against both `src` and `public` modules to prevent the game entry point from drifting from the domain tests.


## 후속 장부 연결

- `syncInventory(items)`는 농장 재고 갱신을 기존 출하 장부에 반영하면서 예약·인도·정산 이력을 보존한다. 증감은 `inventory-synced` 원장 이벤트로 남고 보존량 감사에 포함된다.
- `koop:field-inventory` 이벤트의 `detail.items` 또는 `detail.inventory`를 패널이 수신한다. `setInventory`도 장부를 새로 만들지 않고 동일 동기화 경로를 사용한다.
- 장부 요약은 예약 잔여 금액, 정산 대기 금액, 누적 정산 수량을 함께 제공하며, 품목 보고에는 예약·인도·정산 금액을 표시한다.
- 검증 명령: `npm run test:produce-shipment`. 실제 브라우저 러너는 로컬 Chromium 바이너리 부재로 실행 환경에서 시작되지 않았고, 배포 게임 페이지는 0% 로딩 상태가 유지되어 패널 클릭까지 진행되지 않았다.
