import assert from 'node:assert/strict';
import { addHaul, cancelBatch, completeDelivery, createCatchBatch, landingManifest, placeBid, recordBatch, settleAuction, settleCatchBatch } from '../public/jobs/fishery.js';
const lots = []; addHaul(lots, '고등어', '우럭', 20, 12); addHaul(lots, '우럭', '고등어', 10, 4); assert.deepEqual(landingManifest(lots, 30), [{ species: '고등어', kg: 18 }, { species: '우럭', kg: 12 }]); assert.equal(landingManifest([{ species: '고등어', kg: 19 }], 20), null); assert.throws(() => addHaul([], '고등어', '', 1, 1));
const batch = createCatchBatch({ id: 'wild:test', source: 'wild', portId: 'port:y', catchRows: [{ species: '고등어', kg: 12 }, { species: '우럭', kg: 8 }], totalKg: 20, createdAt: 1 });
assert.equal(batch.rows.reduce((n, row) => n + row.kg, 0), 20); assert.equal(batch.status, 'listed');
assert.equal(placeBid(batch, { id: 'low', buyer: 'market-a', amount: 12000, placedAt: 2, expiresAt: 100 }), true);
assert.equal(placeBid(batch, { id: 'high', buyer: 'market-b', amount: 15000, placedAt: 3, expiresAt: 100 }), true); settleAuction(batch, 10);
assert.equal(batch.status, 'awarded'); assert.equal(batch.winner.buyer, 'market-b'); assert.equal(completeDelivery(batch, 11).amount, 15000); assert.equal(completeDelivery(batch, 12), null);
const farm = createCatchBatch({ id: 'aquaculture:test', source: 'aquaculture', catchRows: [{ species: '전복', kg: 3 }, { species: '전복', kg: 2 }], totalKg: 5 });
assert.deepEqual(farm.rows, [{ species: '전복', kg: 5 }]);
assert.throws(() => createCatchBatch({
  id: 'bad', source: 'aquaculture', totalKg: 5,
  catchRows: [{ species: '전복', kg: 6 }, { species: '전복', kg: -1 }]
}), RangeError);
const sale = settleCatchBatch(farm, { base: 8000, now: 20 }); assert.equal(sale.base, 8000); assert.equal(farm.status, 'delivered'); assert.equal(sale.batch.rows.reduce((n, row) => n + row.kg, 0), 5); assert.equal(settleCatchBatch(farm, { base: 1, now: 21 }).base, 8000);
const state = {}; assert.equal(recordBatch(state, farm), farm); assert.equal(recordBatch(state, { ...farm }), farm); assert.throws(() => recordBatch(state, { ...farm, totalKg: 6 }));
const cancelled = createCatchBatch({ id: 'cancel:test', source: 'wild', totalKg: 1 }); assert.equal(cancelBatch(cancelled, 30), true); assert.equal(placeBid(cancelled, { id: 'late', buyer: 'market', amount: 100 }), false);
console.log('fishery settlement tests passed');
