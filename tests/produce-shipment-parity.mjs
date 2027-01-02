import assert from 'node:assert/strict';
import * as source from '../src/economy/produce-shipment.js';
import * as browser from '../public/economy/produce-shipment.js';

const plan = { countyId: 'goseong', marketDays: [
  { id: 'm-05', day: '2027-01-05', label: '고성 오일장', capacity: 12 },
  { id: 'm-10', day: '2027-01-10', label: '고성 오일장', capacity: 12 },
] };

function play(mod) {
  const book = mod.createProduceShipmentBook({ plan, inventory: [{ id: 'cabbage', name: '배추', unit: '상자', available: 10, unitPrice: 9000 }] });
  const shipment = book.reserve({ marketId: 'm-05', cropId: 'cabbage', quantity: 3 });
  book.deliver({ shipmentId: shipment.id, quantity: 1 });
  book.reassign({ shipmentId: shipment.id, marketId: 'm-10', reason: 'rain' });
  book.cancel({ shipmentId: shipment.id, reason: 'road-closure' });
  const paid = book.reserve({ marketId: 'm-05', cropId: 'cabbage', quantity: 2 });
  book.deliver({ shipmentId: paid.id, quantity: 2 });
  book.settle({ shipmentId: paid.id });
  const restored = mod.restoreProduceShipmentBook(book.serialize());
  return {
    state: restored.state,
    summary: restored.getSettlementSummary(),
    inventory: restored.getInventoryReport(),
    conservation: restored.getConservationReport(),
    card: restored.getMarketDayCard('m-05'),
    audit: restored.getAuditReport(),
  };
}

const left = play(source);
const right = play(browser);
assert.deepEqual(right.summary, left.summary);
assert.deepEqual(right.inventory, left.inventory);
assert.deepEqual(right.conservation, left.conservation);
assert.equal(right.card.report.settledAmount, 18000);
assert.equal(right.card.summary.cash, 18000);
assert.equal(right.audit.ok, true);
assert.equal(left.audit.ok, true);
console.log('produce-shipment-parity: ok (src ↔ public reservation, cancel, settlement, restore, audit)');
