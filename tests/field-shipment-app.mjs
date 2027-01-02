import assert from 'node:assert/strict';
import { createFieldShipmentPhoneApp, FIELD_SHIPMENT_APP_ID, installFieldShipmentPhoneApp } from '../public/economy/field-shipment-app.js';

const calls = [];
const fakeShipment = { book: {
  getSettlementSummary: () => ({ cash: 12000, deliveredUnsettledQuantity: 2 }),
  getInventoryReport: () => [{ available: 7 }],
} };
const ui = {
  card: (title, body) => { calls.push(['card', title, body]); return '<card>'; },
  m: text => text,
  btn: (label, action) => { calls.push(['btn', label, action]); return '<button>'; },
  note: text => { calls.push(['note', text]); return '<note>'; },
  close: () => calls.push(['close']),
};
let opened = 0;
const app = createFieldShipmentPhoneApp({ shipment: fakeShipment, open: () => { opened += 1; } });
assert.equal(app.id, FIELD_SHIPMENT_APP_ID);
assert.equal(FIELD_SHIPMENT_APP_ID, 'shipment');
assert.match(app.render(ui), /<card><button><note>/);
const button = calls.find(row => row[0] === 'btn');
button[2]();
assert.equal(opened, 1);
assert.equal(calls.some(row => row[0] === 'close'), true);
assert.equal(calls.some(row => row[0] === 'note'), true);

const game = { st: {}, phoneApps: [] };
const installed = installFieldShipmentPhoneApp({ game, shipment: fakeShipment });
assert.equal(installed.app.id, FIELD_SHIPMENT_APP_ID);
assert.equal(game.phoneApps.length, 1);
assert.equal(installFieldShipmentPhoneApp({ game, shipment: fakeShipment }).app, installed.app);
assert.equal(game.phoneApps.length, 1);
console.log('field-shipment-app: ok (phone registration, render, open action, duplicate guard)');
