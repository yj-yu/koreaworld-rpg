import assert from 'node:assert/strict';
import { createProduceShipmentBook, restoreProduceShipmentBook, STATUS, normalizeFieldPlan } from '../src/economy/produce-shipment.js';

const plan = { countyId: 'goseong', marketDays: [
  { id: 'goseong-5-10', day: '2027-01-05', label: '고성 오일장 / Goseong market', capacity: 100 },
  { id: 'goseong-5-15', day: '2027-01-10', label: '고성 오일장 / Goseong market', capacity: 100 },
  { id: 'goseong-5-20', day: '2027-01-15', label: '고성 오일장 / Goseong market', capacity: 100 },
] };
const fresh = () => createProduceShipmentBook({ plan, inventory: [{ id: 'radish-01', cropId: 'radish', name: '무 / Radish', unit: 'crate', available: 30, unitPrice: 12000 }] });
assert.equal(normalizeFieldPlan({ markets: plan.marketDays }).length, 3);

const book = fresh();
const reserved = book.reserve({ marketId: 'goseong-5-10', cropId: 'radish-01', quantity: 20 });
assert.equal(reserved.status, STATUS.RESERVED);
assert.equal(book.listInventory()[0].available, 10);

let current = book.deliver({ shipmentId: reserved.id, quantity: 8 });
assert.equal(current.status, STATUS.PARTIAL);
assert.equal(current.remaining, 12);
current = book.reassign({ shipmentId: reserved.id, marketId: 'goseong-5-15' });
assert.equal(current.marketId, 'goseong-5-15');
assert.equal(current.reassignedFrom, 'goseong-5-10');

current = book.deliver({ shipmentId: reserved.id, quantity: 12 });
assert.equal(current.status, STATUS.DELIVERED);
assert.equal(book.settle({ shipmentId: reserved.id }).status, STATUS.SETTLED);
const cashAfterFirstSettle = book.state.cash;
assert.equal(book.settle({ shipmentId: reserved.id }).status, STATUS.SETTLED);
assert.equal(book.state.cash, cashAfterFirstSettle);
assert.equal(book.state.cash, 240000);

const cancelled = book.reserve({ marketId: 'goseong-5-10', cropId: 'radish-01', quantity: 5 });
book.cancel({ shipmentId: cancelled.id, reason: 'weather' });
assert.equal(book.listInventory()[0].available, 30 - reserved.reserved);
assert.equal(book.getMarketDayCard('goseong-5-10').actions.reserve.ko, '물량 예약');

const restored = restoreProduceShipmentBook(book.serialize());
assert.equal(restored.state.cash, 240000);
assert.equal(restored.state.shipments[reserved.id].status, STATUS.SETTLED);
assert.equal(restored.getMarketDayCard('goseong-5-15').shipments[0].status, STATUS.SETTLED);

const unlimited = createProduceShipmentBook({ plan: { marketDays: [{ id: 'unlimited', day: '2027-01-20', capacity: Infinity }] }, inventory: [{ id: 'x', available: 2, unitPrice: 1 }] });
const unlimitedRestored = restoreProduceShipmentBook(unlimited.serialize());
assert.equal(unlimitedRestored.listMarketDays()[0].remainingCapacity, Infinity);

assert.throws(() => fresh().reserve({ marketId: 'goseong-5-10', cropId: 'radish-01', quantity: 31 }), /Insufficient/);
assert.throws(() => fresh().deliver({ shipmentId: 'missing', quantity: 1 }), /Unknown/);
assert.throws(() => fresh().reserve({ marketId: 'missing', cropId: 'radish-01', quantity: 1 }), /Unknown market/);
console.log('produce-shipment: ok (reserve → partial delivery → reassign → settle → cancel → restore)');

const summary = restored.getSettlementSummary();
assert.equal(summary.cash, 240000);
assert.equal(summary.settledAmount, 240000);
assert.equal(summary.deliveredUnsettledAmount, 0);
assert.equal(restored.listLedger().filter(x => x.type === 'settled').length, 1);

const report = restored.getInventoryReport()[0];
assert.equal(report.available + report.delivered + report.reserved, 30);
assert.equal(report.delivered, 20);
assert.equal(report.reserved, 0);
assert.equal(restored.getMarketDayReport('goseong-5-15').settledAmount, 240000);
assert.equal(restored.getMarketDayReport('goseong-5-15').dueAmount, 0);
assert.equal(restored.getAuditReport().ok, true);
const synced = fresh();
const syncEvents = synced.syncInventory([{ id: 'radish-01', name: '무 / Radish', unit: 'crate', available: 35, unitPrice: 12500 }]);
assert.deepEqual(syncEvents, [{ id: 'radish-01', delta: 5, available: 35 }]);
assert.equal(synced.getInventoryReport()[0].available, 35);
assert.equal(synced.getConservationReport()[0].conserved, 35);
assert.equal(synced.getAuditReport().ok, true);
assert.equal(restored.getMarketDayCard('goseong-5-15').report.settledAmount, 240000);
assert.equal(restored.getMarketDayCard('goseong-5-15').summary.cash, 240000);
assert.equal(restored.getSettlementSummary().settledQuantity, 20);
assert.equal(restored.getSettlementSummary().reservedAmount, 0);
assert.equal(restored.getInventoryReport()[0].settledValue, 240000);
assert.equal(restored.getMarketDayCard('goseong-5-15').inventory[0].delivered, 20);
