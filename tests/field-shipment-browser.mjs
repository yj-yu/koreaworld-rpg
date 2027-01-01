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
book.deliver({ shipmentId: a.id, quantity: 3 });
book.reassign({ shipmentId: a.id, marketId: 'm-10' });
book.cancel({ shipmentId: a.id, reason: 'rain' });
assert.equal(book.listInventory()[0].available, 7);
assert.equal(book.getConservationReport()[0].conserved, 10);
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
assert.equal(settled.getOperationalSummary().readyToSettle, 0);
const flow = createProduceShipmentBook({ plan, inventory: [{ id: 'cabbage', available: 10, unitPrice: 9000 }] });
const moved = flow.reserve({ marketId: 'm-05', cropId: 'cabbage', quantity: 4 });
flow.deliver({ shipmentId: moved.id, quantity: 1 });
flow.reassign({ shipmentId: moved.id, marketId: 'm-10', reason: 'rain-route' });
flow.reassign({ shipmentId: moved.id, marketId: 'm-05', reason: 'route-restored' });
flow.cancel({ shipmentId: moved.id, reason: 'seller-delay' });
assert.equal(flow.listShipments()[0].reassignedFrom, 'm-10');
assert.equal(flow.listShipments()[0].reassignments.length, 2);
assert.equal(flow.listInventory()[0].available, 9);
assert.equal(flow.getConservationReport()[0].conserved, 10);
assert.deepEqual(flow.listLedger().map(x => x.type), ['reserved', 'delivered', 'reassigned', 'reassigned', 'cancelled']);
assert.equal(flow.getOperationalSummary().cancelled, 1);
assert.equal(flow.getOperationalSummary().reassigned, 2);
const unlimited = createProduceShipmentBook({ plan: { marketDays: [{ id: 'u', day: '2027-01-20' }] }, inventory: [{ id: 'x', available: 1 }] });
assert.equal(restoreProduceShipmentBook(unlimited.serialize()).listMarketDays()[0].remainingCapacity, Infinity);
console.log('field-shipment-browser-core: ok');
