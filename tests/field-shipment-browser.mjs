import assert from 'node:assert/strict';
import { createProduceShipmentBook, restoreProduceShipmentBook } from '../public/economy/produce-shipment.js';

const plan = { countyId: 'goseong', marketDays: [
  { id: 'm-05', day: '2027-01-05', label: '고성 오일장', capacity: 12 },
  { id: 'm-10', day: '2027-01-10', label: '고성 오일장', capacity: 12 },
] };
const book = createProduceShipmentBook({ plan, inventory: [{ id: 'cabbage', name: '배추', available: 10, unitPrice: 9000 }] });
const a = book.reserve({ marketId: 'm-05', cropId: 'cabbage', quantity: 8 });
assert.equal(book.listMarketDays()[0].remainingCapacity, 4);
book.deliver({ shipmentId: a.id, quantity: 3 });
book.reassign({ shipmentId: a.id, marketId: 'm-10' });
book.cancel({ shipmentId: a.id, reason: 'rain' });
assert.equal(book.listInventory()[0].available, 7);
const saved = restoreProduceShipmentBook(book.serialize());
assert.equal(saved.state.shipments[a.id].status, 'cancelled');
assert.equal(saved.state.cash, 0);
assert.equal(saved.getSettlementSummary().cancelledQuantity, 8);
const unlimited = createProduceShipmentBook({ plan: { marketDays: [{ id: 'u', day: '2027-01-20' }] }, inventory: [{ id: 'x', available: 1 }] });
assert.equal(restoreProduceShipmentBook(unlimited.serialize()).listMarketDays()[0].remainingCapacity, Infinity);
console.log('field-shipment-browser-core: ok');
