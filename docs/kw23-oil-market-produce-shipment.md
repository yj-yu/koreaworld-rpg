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


## Weekly-plan reconciliation

When the county radio publishes a new weekly schedule, `createFieldShipment` now reconciles the saved book instead of replacing its market list. `public/economy/shipment-plan-sync.js` keeps retired market cards closed for historical receipts, moves open reservations to a live market with enough capacity, and returns only the undelivered remainder when no target can accept it. The UI reports the automatic reallocation or inventory return.

Verification: `node tests/shipment-plan-sync.mjs` and `node tests/field-shipment-plan-sync-run.mjs`. The browser flow opens the phone panel, reserves and partially delivers, replaces the weekly plan, revisits the panel, settles the remaining four crates, and asserts the saved cash, market, status and inventory.


The automatic target is deterministic: among live market days with enough capacity, the earliest day in the normalized weekly plan is selected. Call `reconcileShipmentPlan(book, plan, { fallbackMarketId })` when a county-specific priority day is known.
