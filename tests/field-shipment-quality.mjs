import assert from 'node:assert/strict';
import { createProduceShipmentBook, restoreProduceShipmentBook } from '../public/economy/produce-shipment.js';

const plan = { countyId: 'goseong', marketDays: [
  { id: 'm-05', day: '2027-01-05', label: '고성 오일장', capacity: 10, demand: 6, reserveBy: '2027-01-04' },
  { id: 'm-10', day: '2027-01-10', label: '고성 다음 장', capacity: 10, demand: 10 },
] };
const book = createProduceShipmentBook({ plan, inventory: [{ id: 'cabbage', name: '배추', available: 10, unitPrice: 9000 }] });
const first = book.reserve({ marketId: 'm-05', cropId: 'cabbage', quantity: 6 });
assert.equal(book.listMarketDays()[0].demandRemaining, 0);
assert.throws(() => book.reserve({ marketId: 'm-05', cropId: 'cabbage', quantity: 1 }), /capacity exceeded/);
book.deliver({ shipmentId: first.id, quantity: 6 });
book.inspectQuality({ shipmentId: first.id, quantity: 6, rejectedQuantity: 2, note: '외관 흠집' });
assert.equal(book.listInventory()[0].available, 6);
assert.equal(book.getSettlementSummary().rejectedQuantity, 2);
assert.throws(() => book.settle({ shipmentId: first.id }), /Only fully delivered/); // status remains delivered, but inspection permits settlement below
book.settle({ shipmentId: first.id });
assert.equal(book.state.cash, 36000);
assert.equal(book.getSettlementReceipt(first.id).quantity, 4);
const replacement = book.reassignRejected({ shipmentId: first.id, marketId: 'm-10', quantity: 2 });
assert.equal(replacement.marketId, 'm-10');
assert.equal(book.listInventory()[0].available, 4);
book.deliver({ shipmentId: replacement.id, quantity: 2 });
book.inspectQuality({ shipmentId: replacement.id, quantity: 2, rejectedQuantity: 0 });
book.settle({ shipmentId: replacement.id });
assert.equal(book.state.cash, 54000);
const restored = restoreProduceShipmentBook(book.serialize());
assert.equal(restored.getAuditReport().ok, true);
assert.equal(restored.state.shipments[first.id].rejected, 2);
assert.equal(restored.state.shipments[first.id].rejectedReassigned, 2);
assert.equal(restored.state.shipments[replacement.id].reassignedFromShipmentId, first.id);
assert.equal(restored.getMarketDayLedger('m-05').settledAmount, 36000);
assert.equal(restored.getMarketDayLedger('m-10').settledAmount, 18000);
console.log('field-shipment-quality: ok (demand cap, inspection, rejected return, re-shipment, settlement, restore)');
