# Regional fishery settlement

This change joins the existing fishing-job catch and a future aquaculture harvest through one shipment lifecycle: `listed → awarded → delivered` (or `cancelled`/`unsold`). A shipment id makes reconnect/retry handling idempotent, and species rows are normalized so their kilogram total remains exactly the landed total. The current fishing job keeps its existing `D.done` reward and uses an explicit game-model regional-market bid; no real price is silently presented as a market quote.

## Sources and licence boundary

- [Yeosu aquaculture-farm status API](https://www.data.go.kr/data/15179048/openapi.do): aquaculture rights, species, methods, licence dates and spatial information; the page states “이용허락범위 제한 없음”. This change does not copy live responses or infer an unverified farm location.
- [Ministry of Oceans and Fisheries consignment-sale aggregation API](https://www.data.go.kr/data/15059417/openapi.do): market/species high-low sale values and real-time updates; the page also states “이용허락범위 제한 없음”. Runtime price remains a clearly labelled game model until a keyed response is validated.
- [Wando abalone information](https://www.wando.go.kr/wando/sub.cs?m=631): source lead only because the page was not accessible from the cloud fetch; no Wando coordinate, facility or price is generated.

## Limits

The module is DOM-free and data-free: it does not create facilities, claim a growth time, or use example coordinates/prices. A later aquaculture job should call `createCatchBatch({ source: 'aquaculture' })` and the same settlement functions rather than adding a second reward path. Existing `public/jobs/fish.js` remains compatible with its current pay table and species display.
