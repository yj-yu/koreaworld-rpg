import assert from 'node:assert/strict';
import test from 'node:test';
import { withCalendar } from '../public/phone/transit/calendar.js';
import { connections, nearbyConnections } from '../public/phone/transit/connections.js';
import { checkpoint } from '../public/phone/transit/resume.js';
import { roadDiagram } from '../public/phone/transit/ride.js';
import { screens } from '../public/phone/transit/screens.js';
import { createPlanner } from '../public/app-ext/regional-transit/planner.js';

// Scope the missing APIs to synchronous calls. Restore them before assertions
// or test reporting, which may themselves use modern built-ins.
function legacy(run) {
  const array = Array.prototype.at, typed = Uint16Array.prototype.at;
  const own = Object.hasOwn;
  const prototype = Object.getPrototypeOf(Uint16Array.prototype);
  try {
    Array.prototype.at = prototype.at = Object.hasOwn = undefined;
    return run();
  } finally {
    Array.prototype.at = array;
    prototype.at = typed;
    Object.hasOwn = own;
  }
}

const stops = ['시장', '역', '부두'].map((name, index) =>
  ({ name, id: String(index), index, x: index * 500, z: 0, lat: 34.7, lon: 127.7 + index / 200 }));
const line = { name: '1', stops: [0, 1, 2], offsets: [0, 4, 8], service: { wd: ['06:00', '07:00', 3] } };
const pack = { id: 'coast', stops, routes: [line] };
const dates = { yesterday: 1, today: 2, tomorrow: 3 };

test('published endpoints survive interpolated service days', () => {
  const day = legacy(() => withCalendar(pack, dates));
  assert.deepEqual(day.routes[0].publishedOrigins, [360, 420, -1080, -1020]);
});

test('both packed and ordinary route sequences retain the destination', () => {
  const text = x => x;
  const ui = { btn: text, card: (title, body) => title + body, row: (_, name) => name,
    note: text, arr: text, esc: text, nm: text, dist: text, dir: text, P: stops[0] };
  for (const sequence of [line.stops, Uint16Array.from(line.stops)]) {
    const day = withCalendar({ ...pack, routes: [{ ...line, stops: sequence }] }, dates);
    const state = { pack: day, planner: createPlanner(day), screen: 'board', origin: 0, page: 0 };
    const result = legacy(() => screens(ui, state, { minute: () => 360 }));
    assert.match(result, /1 → 부두/);
  }
});

test('transfer checkpoint retains the bus target after a walking leg', () => {
  const journey = { legs: [{ type: 'walk' }, { type: 'bus', route: 0, from: 1, to: 2 }] };
  const saved = legacy(() => checkpoint({ pack, originArea: pack.id, origin: 0, journey, dest: 2 }, 123));
  assert.equal(saved.board.name, '역');
  assert.equal(saved.target.name, '부두');
});

test('route diagram marks both endpoints', () => {
  const svg = legacy(() => roadDiagram({ points: [[0, 0], [10, 0]] }));
  assert.match(svg, /cx="15" cy="44"/);
  assert.match(svg, /cx="225" cy="44"/);
});

test('coach directions and rail calls still reject inherited keys', () => {
  const hubs = [['coach', '여수종합버스터미널', 65176, 311522], ['coach', 'constructor', 1, 2]];
  const points = legacy(() => connections((x, z) => [x, z], hubs));
  assert.match(points.find(p => p.name === hubs[0][1]).detail, /^→ /);
  assert.equal(points.find(p => p.name === 'constructor').detail, '');
  const station = { kind: 'station', name: '가평', x: 47013, z: -27516, detail: '' };
  const [call] = legacy(() => nearbyConnections(station, [station]));
  assert.match(call.point.detail, /ITX/);
  const [unknown] = legacy(() => nearbyConnections(station, [{ ...station, name: 'toString' }]));
  assert.equal(unknown.point.detail, '');
});
