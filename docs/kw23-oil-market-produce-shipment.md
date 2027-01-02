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


## Weekly-plan and inventory refresh follow-up

The phone adapter now merges a county-radio inventory refresh into the saved shipment book. Existing lots with shipment history keep their authoritative available count and ledger; only uncommitted lots may be replaced by the refreshed quantity, and new lots are added without clearing cash or shipment history. A weekly-plan refresh keeps the saved settlement/cancellation records while exposing the new market days for future reservations.

The browser scenario now verifies the complete re-entry path: open the phone app, reserve two lots, partially deliver and reassign one, cancel the remainder, settle the other lots, close and reopen with a fresh adapter, apply a stock refresh, apply a changed weekly plan, and assert cash, statuses, inventory conservation and audit integrity.

Run: `npm run test:produce-shipment`
