import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { platformRef, restoreTransfer } from '../public/phone/transit/resume.js';
import { createRide, directLeg, exitPositions } from '../public/phone/transit/ride.js';
import { createRegional } from '../public/phone/transit/controller.js';
import { findStops, matchesLine } from '../public/phone/transit/directory.js';
import { preparePack } from '../public/phone/transit/catalog.js';
import { withCalendar } from '../public/phone/transit/calendar.js';
import { createPlanner } from '../public/app-ext/regional-transit/planner.js';

const project = (lat, lon) => [(lon - 126.978) * 88237.38064104556, (37.5665 - lat) * 110950];
const read = id => JSON.parse(readFileSync(new URL('../public/data/regional-transit/' + id + '.json', import.meta.url)));
const match = (s, q) => s.toLowerCase().replace(/\s+/g, '').includes(q);
const text = s => String(s);
const monday = { date: '2026-12-28', yesterday: 0, today: 1, tomorrow: 2 };

test('busy county terminals: keep the selected services and all their indexed return visits', () => {
  for (const [id, stop, query, key] of [
    ['kr-jeolla-muan', '무안버스터미널', '2대대 방면', '2대대방면'],
    ['kr-jeolla-jangseong', '장성터미널', '비아100번', '비아100'],
    ['kr-gyeongbuk-gimcheon', '시외버스터미널', '15-2번', '15-2'],
    ['kr-gangwon-inje', '신남버스터미널', '신남-수산리', '신남-수산리']
  ]) {
    const pack = withCalendar(preparePack(read(id), id, project), monday);
    const planner = createPlanner(pack);
    const selected = r => matchesLine(r, key);
    const at = pack.stops.find(s => s.name === stop &&
      planner.board(s.index, 480).findIndex(e => selected(pack.routes[e.route]) && !e.ended) >= 12);
    assert.ok(at, id);
    const hits = findStops(pack, at, query, text, match, '', 'board', 480, true);
    assert.equal(hits.find(([s]) => s === at)?.[2], key, id);
    const all = planner.board(at.index, 480);
    const entries = planner.board(at.index, 480, selected);
    assert.deepEqual(entries, all.filter(e => selected(pack.routes[e.route])));
    assert.ok(!entries[0].ended);
    assert.deepEqual(planner.board(at.index, 480), all);
  }
});

test('exact sign, platform code and destination hits never restrict departures', () => {
  const stops = ['인제-01', 'Name', '다른 마을', '종점'].map((name, i) =>
    ({ index: i, name, id: i === 2 ? '인제-01' : 'n' + i, x: i, z: 0 }));
  const pack = { stops, routes: [{ name: '인제-01', stops: [0, 1, 2, 3, 0] }] };
  const names = s => s === 'Name' ? '인제-01' : s;
  const hits = role => findStops(pack, stops[0], '인제-01', names, match, '', role, 480, true);
  assert.deepEqual(hits('board').map(([s,, line]) => [s.index, line]),
    [[2, undefined], [0, undefined], [1, undefined], [3, '인제-01']]);
  assert.ok(hits('exit').every(row => row.length === 2));
});

test('phone form to departure, stop selection, back and all services without another area load', async t => {
  const id = 'kr-gangwon-inje', raw = read(id);
  const origin = preparePack(raw, id, project).stops[raw.routes.find(r => r.name === '인제-01').stops[0]];
  const saved = globalThis.__game;
  globalThis.__game = { weekday: 1 };
  t.after(() => { globalThis.__game = saved; });
  let loads = 0, rows, buttons, html;
  const ui = {
    G: { manifest: { origin: { lat: 37.5665, lon: 126.978, kx: 88237.38, kz: 110950 } },
      st: { mode: 'walk' }, clockH: () => 8 },
    P: origin, sv: {}, toXZ: project, nm: text, match, esc: text, dist: text,
    dir: () => '', busy: () => false, note: text, m: text,
    card: (s, b) => s + b, arr: (s, b) => s + b,
    btn(name, run) { buttons.set(name, run); return name; },
    row(icon, name, info, d, run) { rows.push({ icon, name, run }); return name; },
    async json(path) {
      if (path.endsWith('index.json')) return { regions: [{ id, name: '인제', bbox: [126, 36, 129, 39] }] };
      if (path.includes('korea-bus-stops')) return { k: [] };
      assert.ok(path.endsWith(id + '.json')); loads++;
      return raw;
    },
    redraw() { rows = []; buttons = new Map(); html = phone.render(); }
  };
  const phone = createRegional(ui);
  t.after(() => phone.dispose());
  await phone.reload();
  await rows.find(r => r.icon === '↗').run();
  assert.match(html, /form data-regional/);
  const form = { elements: { stop: { value: '인제 - 01' } } };
  phone.bind({ querySelector: () => form });
  form.onsubmit({ preventDefault() {} });
  rows.find(r => r.name === origin.name).run();
  assert.ok(rows.length && rows.every(r => r.name.startsWith('인제-01 →')));
  rows[0].run();
  rows.find(r => r.icon === '↓').run();
  assert.match(html, /인제-01/);
  phone.back();
  assert.ok(rows.every(r => r.name.startsWith('인제-01 →')));
  buttons.get('전체')();
  assert.ok(rows.some(r => r.name.startsWith('인제-02 →')));
  phone.back();
  form.elements.stop.value = '인제-01번 합강2리 -> 서호교';
  form.onsubmit({ preventDefault() {} });
  assert.deepEqual(rows.map(r => r.name), ['합강2리']);
  rows[0].run();
  assert.ok(rows.length && rows.every(r => r.name.startsWith('인제-01 →')));
  rows[0].run();
  assert.ok(rows.some(r => r.icon === '↓' && r.name.includes('서호교')));
  phone.back();
  assert.ok(rows.length && rows.every(r => r.name.startsWith('인제-01 →')));
  assert.equal(loads, 1);
});

test('Wonju keeps its exit and both boarding bays distinct on each lap', () => {
  const id = 'kr-gangwon-wonju';
  const pack = withCalendar(preparePack(read(id), id, project), monday);
  const planner = createPlanner(pack);
  const bay = suffix => pack.stops.find(s => s.id === 'wonju-WJWJB251068' + suffix);
  const exit = bay(639), outbound = bay(585), inbound = bay(586);
  const route = pack.routes.find(r => r.id === 'wonju-WJ5-2-1');
  const end = route.stops.indexOf(exit.index);
  const prev = route.stops[end - 1], after = route.stops[end + 2];
  assert.equal(route.stops[end + 1], outbound.index);
  assert.deepEqual(planner.board(exit.index, 480), []);
  for (const s of [exit, outbound, inbound]) {
    for (const q of [s.name, '5-2번']) {
      for (const use of ['board', 'exit']) {
        const hits = findStops(pack, s, q, text, match, '', use, 480);
        assert.equal(hits.some(([p]) => p === s), use === (s === exit ? 'exit' : 'board'), s.name + q + use);
      }
    }
  }
  assert.equal(planner.plan(exit.index, after, 480).status, 'unreachable');
  assert.equal(planner.plan(prev, outbound.index, 480).status, 'unreachable');
  assert.equal(planner.plan(prev, after, 480, { maxTransfers: 0 }).status, 'ok');
  const entry = planner.board(prev, 480).find(e => pack.routes[e.route] === route && e.index === end - 1);
  assert.equal(directLeg(pack, planner, entry, end + 1), null);
  const leg = directLeg(pack, planner, entry, end + 3);
  const ride = createRide(pack, planner, leg);
  ride.advance();
  assert.equal(ride.current, exit);
  ride.requestStop();
  assert.equal(ride.target.index, after);
  assert.equal(ride.remaining, 2);
  const transfer = planner.plan(exit.index, after, 480, { transferArrival: 480 });
  assert.equal(transfer.status, 'ok');
  assert.equal(transfer.legs[0].type, 'walk');
  const board = transfer.legs[1].from;
  assert.ok([outbound.index, inbound.index].includes(board));
  assert.deepEqual(exitPositions(pack, route, end - 1).slice(0, 3), [end, end + 2, end + 3]);
  const ref = i => ({ area: id, ...platformRef(pack, id, i) });
  const pending = { arrival: 480, plannedAt: 480, serviceDate: pack.serviceDate,
    from: ref(exit.index), board: ref(board), target: ref(after) };
  assert.ok(restoreTransfer(pack, pending, 480));
  assert.equal(restoreTransfer(pack, { ...pending, board: ref(exit.index) }, 480), null);
  assert.equal(restoreTransfer(pack, { ...pending, from: ref(board) }, 480), null);
  assert.equal(restoreTransfer(pack, { ...pending, target: ref(outbound.index) }, 480), null);
});

test('signed exits in Seosan and Gyeongju stay reachable but offer no departures', () => {
  for (const [id, name, line] of [
    ['osm-ec849cec82b0', '서산공용버스터미널 하차장', '320'],
    ['osm-eab2bdeca3bc', '부영2단지 하차', '600']
  ]) {
    const pack = preparePack(read(id), id, project);
    const at = pack.stops.find(stop => stop.name === name);
    const route = pack.routes.find(r => r.name === line && r.stops.includes(at.index));
    const pos = route.stops.indexOf(at.index);
    assert.ok(pos > 0 && pos + 1 < route.stops.length);
    const before = route.stops[pos - 1], after = route.stops[pos + 1];
    const planner = createPlanner(pack);
    assert.deepEqual(planner.board(at.index, 480), []);
    const hits = role => findStops(pack, at, name, text, match, '', role, 480).some(([s]) => s === at);
    assert.ok(hits('exit'));
    assert.ok(!hits('board'));
    const direct = (a, b) => planner.plan(a, b, 480, { maxTransfers: 0 });
    assert.equal(direct(at.index, after).status, 'unreachable');
    assert.ok(Number.isFinite(direct(before, at.index).arrive));
    assert.ok(Number.isFinite(direct(before, after).arrive));
  }
});

test('a combined boarding sign, an underpass and a village name keep normal service', () => {
  const stops = ['시점', '영광군청 시외버스 승하차', '지하차도', '하차면', '종점']
    .map((name, i) => ({ name, lat: 36, lon: 127 + i * 0.01 }));
  const planner = createPlanner({ stops, routes: [{ stops: [0, 1, 2, 3, 4], departures: [500] }] });
  for (let i = 1; i < 4; i++) assert.ok(planner.board(i, 480).length);
});
