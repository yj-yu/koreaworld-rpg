import assert from 'node:assert/strict';
import { createProduceShipmentBook, restoreProduceShipmentBook } from '../public/economy/produce-shipment.js';

const plan = { countyId: 'goseong', marketDays: [
  { id: 'm-05', day: '2027-01-05', label: '고성 오일장', capacity: 12 },
  { id: 'm-10', day: '2027-01-10', label: '고성 오일장', capacity: 12 },
] };
const book = createProduceShipmentBook({ plan, inventory: [{ id: 'cabbage', name: '배추', available: 10, unitPrice: 9000 }] });
const a = book.reserve({ marketId: 'm-05', cropId: 'cabbage', quantity: 8 });
assert.equal(book.listMarketDays()[0].remainingCapacity, 4);
assert.equal(book.getConservationReport()[0].conserved, 10);
const weekly = createProduceShipmentBook({ plan: {
  marketDays: [
    { id: 'small', day: '2027-01-11', capacity: 2 },
    { id: 'next', day: '2027-01-12', capacity: 3 },
    { id: 'closed', day: '2027-01-13', capacity: 9, open: false },
  ],
}, inventory: [{ id: 'potato', available: 10, unitPrice: 2000 }] });
const allocation = weekly.reserveAcrossMarketDays({ marketIds: ['small', 'closed', 'next'], cropId: 'potato', quantity: 7 });
assert.equal(allocation.allocated, 5);
assert.equal(allocation.unallocated, 2);
assert.deepEqual(allocation.shipments.map(x => [x.marketId, x.reserved]), [['small', 2], ['next', 3]]);
assert.equal(weekly.getWeeklyPlanReport()[0].reservedQuantity, 2);
assert.equal(weekly.getWeeklyPlanReport()[1].remainingCapacity, 0);
assert.equal(weekly.getConservationReport()[0].conserved, 10);

book.deliver({ shipmentId: a.id, quantity: 3 });
book.reassign({ shipmentId: a.id, marketId: 'm-10' });
book.cancel({ shipmentId: a.id, reason: 'rain' });
assert.equal(book.listInventory()[0].available, 7);
assert.equal(book.getConservationReport()[0].conserved, 10);
assert.equal(book.getShipmentTimeline(a.id).at(-1).type, 'cancelled');
assert.equal(book.state.shipments[a.id].reassignments.length, 1);
const saved = restoreProduceShipmentBook(book.serialize());
assert.equal(saved.state.shipments[a.id].status, 'cancelled');
assert.equal(saved.state.cash, 0);
assert.equal(saved.getSettlementSummary().cancelledQuantity, 8);
const settled = createProduceShipmentBook({ plan, inventory: [{ id: 'cabbage', available: 5, unitPrice: 1000 }] });
const s = settled.reserve({ marketId: 'm-05', cropId: 'cabbage', quantity: 2 });
settled.deliver({ shipmentId: s.id, quantity: 2 });
settled.settle({ shipmentId: s.id });
settled.settle({ shipmentId: s.id });
assert.equal(settled.state.cash, 2000);
assert.equal(settled.getConservationReport()[0].conserved, 5);
assert.equal(settled.getSettlementReceipt(s.id).amount, 2000);
assert.equal(settled.getShipmentTimeline(s.id).filter(x => x.type === 'settled').length, 1);
assert.equal(settled.settleMarketDay({ marketId: 'm-05' }).receiptCount, 0);
assert.equal(settled.getMarketDayLedger('m-05').settledAmount, 2000);
assert.equal(settled.getAuditReport().ok, true);
const tampered = JSON.parse(settled.serialize());
tampered.lots.cabbage.available += 1;
assert.equal(restoreProduceShipmentBook(tampered).getAuditReport().ok, false);
const unlimited = createProduceShipmentBook({ plan: { marketDays: [{ id: 'u', day: '2027-01-20' }] }, inventory: [{ id: 'x', available: 1 }] });
assert.equal(restoreProduceShipmentBook(unlimited.serialize()).listMarketDays()[0].remainingCapacity, Infinity);
console.log('field-shipment-browser-core: ok');
