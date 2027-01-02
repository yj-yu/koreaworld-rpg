import assert from 'node:assert/strict';
import { createProduceShipmentBook } from '../public/economy/produce-shipment.js';
import { reconcileShipmentPlan } from '../public/economy/shipment-plan-sync.js';

const firstPlan = { countyId: 'goseong', marketDays: [{ id: 'm-05', day: '2027-01-05', label: '고성 오일장 5일', capacity: 8 }, { id: 'm-10', day: '2027-01-10', label: '고성 오일장 10일', capacity: 8 }] };
const book = createProduceShipmentBook({ plan: firstPlan, inventory: [{ id: 'cabbage', name: '배추 / Cabbage', unit: '상자', available: 10, unitPrice: 9000 }] });
const moved = book.reserve({ marketId: 'm-05', cropId: 'cabbage', quantity: 6 });
book.deliver({ shipmentId: moved.id, quantity: 2 });
const update = reconcileShipmentPlan(book, { countyId: 'goseong', marketDays: [{ id: 'm-10', day: '2027-01-10', label: '고성 오일장 10일', capacity: 8 }, { id: 'm-15', day: '2027-01-15', label: '고성 오일장 15일', capacity: 8 }] }, { fallbackMarketId: 'm-15' });
assert.deepEqual(update.changes.map(x => x.kind), ['reassigned']);
assert.equal(update.book.state.shipments[moved.id].marketId, 'm-15');
assert.equal(update.book.state.shipments[moved.id].remaining, 4);
assert.equal(update.book.getMarketDayCard('m-05').shipments[0].status, 'partial');
assert.equal(update.book.getMarketDayCard('m-05').open, false);
update.book.deliver({ shipmentId: moved.id, quantity: 4 });
update.book.settle({ shipmentId: moved.id });
assert.equal(update.book.state.cash, 54000);

const noCapacity = createProduceShipmentBook({ plan: firstPlan, inventory: [{ id: 'cabbage', available: 5, unitPrice: 1000 }] });
const cancelled = noCapacity.reserve({ marketId: 'm-05', cropId: 'cabbage', quantity: 5 });
const result = reconcileShipmentPlan(noCapacity, { marketDays: [{ id: 'm-10', day: '2027-01-10', capacity: 0 }] });
assert.deepEqual(result.changes.map(x => x.kind), ['cancelled']);
assert.equal(result.book.state.shipments[cancelled.id].status, 'cancelled');
assert.equal(result.book.listInventory()[0].available, 5);
assert.equal(result.book.getMarketDayCard('m-05').open, false);
assert.equal(JSON.parse(result.book.serialize()).shipments[cancelled.id].status, 'cancelled');
console.log('shipment-plan-sync: ok (reassign, historical card, cancel fallback, restore)');
