import assert from 'node:assert/strict';
import { createProduceShipmentBook, restoreProduceShipmentBook } from '../src/economy/produce-shipment.js';

const plan = { countyId: 'goseong', marketDays: [
  { id: 'm5', day: '2027-01-05', label: '고성 오일장', capacity: 8 },
  { id: 'm10', day: '2027-01-10', label: '고성 오일장', capacity: 8 },
] };
const book = createProduceShipmentBook({
  plan,
  inventory: [{ id: 'cabbage', cropId: 'cabbage', name: '배추', unit: '상자', available: 10, unitPrice: 9000 }],
});
const shipment = book.reserve({ marketId: 'm5', cropId: 'cabbage', quantity: 6 });
assert.equal(book.audit().ok, true);
book.deliver({ shipmentId: shipment.id, quantity: 2 });
book.reassign({ shipmentId: shipment.id, marketId: 'm10' });
book.deliver({ shipmentId: shipment.id, quantity: 4 });
assert.equal(book.getSettlementSummary().deliveredUnsettledAmount, 54000);
assert.equal(book.audit().ok, true);
book.settle({ shipmentId: shipment.id });
const afterSettle = book.state.cash;
book.settle({ shipmentId: shipment.id });
assert.equal(book.state.cash, afterSettle, 'settlement must be idempotent');
const restored = restoreProduceShipmentBook(book.serialize());
assert.equal(restored.state.cash, 54000);
assert.equal(restored.audit().ok, true);
assert.equal(restored.audit().conservation[0].conserved, 10);

const cancelled = restored.reserve({ marketId: 'm5', cropId: 'cabbage', quantity: 2 });
restored.deliver({ shipmentId: cancelled.id, quantity: 1 });
restored.cancel({ shipmentId: cancelled.id, reason: 'rain' });
assert.equal(restored.listInventory()[0].available, 3);
assert.equal(restored.audit().ok, true);
assert.equal(restored.getSettlementSummary().cancelledQuantity, 2);
console.log('kw23-settlement-audit: ok (audit, reassign, restore, idempotent settle, partial cancel)');
