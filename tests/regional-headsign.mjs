import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { screens } from '../public/phone/transit/screens.js';
import { t } from '../public/phone/transit/labels.js';

const pack = JSON.parse(readFileSync(new URL(
  '../public/data/regional-transit/kr-chungcheong-cheongju.json', import.meta.url
)));
const route = pack.routes.findIndex(r => r.id === 'cheongju-CJB270004500');
const line = pack.routes[route];
const names = line.stops.map(i => pack.stops[i].name);
assert.equal(names[0], '송암');
assert.equal(names.at(-1), names[0]);
assert.equal(names[line.turn], '일신여자고등학교');

function render(index, overrides = {}) {
  const selected = { route, index, depart: 600, last: 1220 };
  const routes = pack.routes.slice();
  routes[route] = { ...line, ...overrides };
  const planner = {
    board: () => [selected],
    offsets: () => line.stops.map((_, i) => i * 2),
  };
  const state = { pack: { ...pack, routes }, planner, page: 0, origin: line.stops[index], screen: 'board' };
  let board, endpoints;
  const ui = {
    P: pack.stops[state.origin], nm: String, dir: () => '', dist: () => '',
    esc: s => String(s).replaceAll('<', '&lt;'),
    btn: () => '', card: (_, body) => body, arr: () => '', note: () => '',
    row: (icon, title, hint, time, choose) => {
      if (icon === '→') board = { title, hint, time, choose };
      return '';
    },
    m: text => { endpoints = text; return ''; },
  };
  const actions = { minute: () => 580, show: screen => { state.screen = screen; } };
  screens(ui, state, actions);
  board.choose();
  assert.equal(state.screen, 'sequence');
  assert.equal(state.selected, selected);
  screens(ui, state, actions);
  return { ...board, endpoints };
}

const start = render(0);
assert.equal(start.title, '217 → 일신여자고등학교');
assert.equal(start.endpoints, '송암 → 일신여자고등학교 → 송암');
assert.ok(start.hint.includes(names[1]));
assert.ok(start.time.includes('10:00'));
// The same place name occurs on both sides of the turn.
assert.equal(names[6], names[14]);
assert.equal(render(6).title, start.title);
assert.equal(render(14).title, '217 → 송암');
assert.equal(render(14).endpoints, names[14] + ' → 송암');
assert.equal(render(line.turn).title, '217 → 송암');
assert.equal(render(line.turn - 1).title, start.title);
for (const turn of [0, null, undefined, 1.5, line.stops.length - 1, 999]) {
  assert.equal(render(0, { turn }).title, '217 → 송암');
}
assert.ok(render(0, { orderEstimated: true }).hint.includes(t('estimate')));
console.log('PASS Cheongju 217 outbound, turnaround, return, repeated stop and estimated order');
