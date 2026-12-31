import assert from 'node:assert/strict';
import { showDistricts } from '../public/journey/waterways/districts.js';

class Box {
  children = [];
  selectedIndex = 0;
  appendChild(child) { this.children.push(child); }
  replaceChildren() { this.children = []; }
  contains(child) { return child === this || this.children.some(box => box.contains(child)); }
  focus() { this.focused = true; }
  querySelector() { return null; }
}

const district = new Box(), game = new Box(), controls = new Box();
const status = { textContent: 'Facility records' }, dialog = { scrollTop: 85 };
const fields = [];
function field(parent) {
  const box = new Box();
  parent.appendChild(box);
  fields.push(box);
  return box;
}
const groups = [
  ['고성군', [['태봉', 'M', 5, 7, 2], ['태봉', 'S', 9, 4, 5]]],
  ['양양군', [['송천', 'M', 4, 1, 7]]],
];
const requests = [], rounds = [];
function load() {
  return new Promise((resolve, reject) => requests.push({ resolve, reject }));
}
function showBoard(holder, area, row, active, leave) {
  rounds.push({ row, active, leave });
}
let valid = true;
globalThis.window = {};
globalThis.document = { createElement: () => new Box() };
showDistricts({ district, controls, game, status, dialog, field, valid: () => valid }, groups, load);
const [county, picker] = fields;
const body = district.children[1];
const openButton = () => body.children.find(box => box.className === 'cw-open');
const open = openButton();
function choose(index) {
  picker.selectedIndex = index;
  picker.onchange();
}

// A -> B -> A without another click cancels the original intent.
const first = open.onclick();
choose(1);
choose(0);
requests.shift().resolve({ showBoard });
await first;
assert.equal(rounds.length, 0);
assert.equal(open.disabled, false);

// A late failure cannot re-enable a newer pending action or replace its status.
const stale = open.onclick();
choose(1);
const next = open.onclick();
requests.shift().reject(Error('offline'));
await stale;
assert.equal(status.textContent, 'Facility records');
assert.equal(open.disabled, true);
await open.onclick();
assert.equal(requests.length, 1);
requests.shift().resolve({ showBoard });
await next;
assert.equal(rounds[0].row, groups[0][1][1]);
rounds[0].leave();
assert.equal(dialog.scrollTop, 85);
assert.equal(open.focused, true);

// An error on the current selection offers a retry; successful return must
// restore the register notice, not the last import error.
const failed = open.onclick();
requests.shift().reject(Error('offline'));
await failed;
assert.equal(status.textContent, '물길 퍼즐을 불러오지 못했습니다.');
assert.equal(open.disabled, false);
const retry = open.onclick();
requests.shift().resolve({ showBoard });
await retry;
rounds[0].leave();
assert.equal(rounds[1].active(), true);
rounds[1].leave();
assert.equal(status.textContent, 'Facility records');
assert.equal(controls.hidden, false);

const retired = open.onclick();
county.selectedIndex = 1;
county.onchange();
requests.shift().reject(Error('late'));
await retired;
assert.equal(status.textContent, 'Facility records');
const closing = openButton().onclick();
valid = false;
requests.shift().resolve({ showBoard });
await closing;
assert.equal(rounds.length, 2);
assert.equal(game.children.length, 0);
