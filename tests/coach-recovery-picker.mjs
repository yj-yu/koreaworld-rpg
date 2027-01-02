import assert from 'node:assert/strict';
import { createRecoveryPicker } from '../public/traffic-ext/coach-recovery-picker.js';

class Element {
  constructor() { this.children = []; this.attrs = {}; this.hidden = false; }
  append(...items) { this.children.push(...items); }
  setAttribute(key, value) { this.attrs[key] = String(value); }
  remove() { this.removed = true; }
}
const events = new Map();
globalThis.document = {
  head: new Element(),
  body: new Element(),
  createElement: () => new Element(),
  getElementById: id => document.head.children.find(node => node.id === id),
};
globalThis.addEventListener = (type, fn) => {
  if (!events.has(type)) events.set(type, new Set());
  events.get(type).add(fn);
};
globalThis.removeEventListener = (type, fn) => events.get(type)?.delete(fn);

const picked = [];
const picker = createRecoveryPicker({
  tr: text => text,
  choose: candidate => picked.push(candidate.bus),
  cancel: () => picked.push('cancelled'),
  refresh: () => [{ bus: 'CJU-6', target: '김해공항', min: 2, available: true }],
});
const list = [
  { bus: 'CJU-2', target: '김해공항', min: 5, available: true },
  { bus: 'CJU-3', target: '김해공항', min: 8, available: false },
  { bus: 'CJU-2', target: '김해공항', min: 7, available: true },
  { bus: 'CJU-4', target: '제주공항', min: 1, available: true },
];
picker.open(list, '김해공항');
const dialog = document.body.children.at(-1);
assert.equal(dialog.attrs.role, 'dialog');
assert.equal(dialog.children[1].textContent, '{to}행 결행 대체편을 고르세요'.replace('{to}', '김해공항'));
const rows = dialog.children[2];
assert.equal(rows.children.length, 1, 'unavailable, wrong-target, and duplicate vehicles never enter the rebooking screen');
const button = rows.children[0].children[0];
assert.match(button.textContent, /CJU-2/);
button.onclick();
assert.deepEqual(picked, ['CJU-2']);
assert.equal(picker.active, false);
assert.equal(events.get('keydown').size, 0);
assert.equal(events.get('pointerdown').size, 0);

picker.open([{ bus: 'CJU-5', target: '김해공항', available: true }], '김해공항');
const cancelDialog = document.body.children.at(-1);
assert.equal(cancelDialog.children.length, 4, 'rebooking exposes an explicit cancel action');
cancelDialog.children[3].onclick();
assert.equal(picked.at(-1), 'cancelled');
assert.equal(picker.active, false);

picker.open([], '김해공항');
const emptyDialog = document.body.children.at(-1);
assert.match(emptyDialog.children[2].children[0].textContent, /선택할 수 있는/);
assert.equal(emptyDialog.children[2].children.length, 2, 'an empty board offers an in-place refresh action');
emptyDialog.children[2].children[1].onclick();
const refreshedDialog = document.body.children.at(-1);
assert.match(refreshedDialog.children[2].children[0].children[0].textContent, /CJU-6/,
  'refresh reopens the same recovery screen with newly available timetable data');
picker.close();
console.log('coach recovery picker filters unavailable alternatives, selects a vehicle and tears down listeners');
