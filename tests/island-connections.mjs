import assert from 'node:assert/strict';
import { PORTS } from '../public/harbours/ports.js';
import { lines, stateAt } from '../public/harbours/service.js';
import { liveBoard } from '../public/journey/islands/view.js';
import { mount } from '../public/journey/islands/index.js';
import { departureBoard } from '../public/journey/islands/port-board.js';
import { optionsFor, matches } from '../public/journey/islands/atlas.js';
import { piers } from '../public/journey/islands/piers.js';
import { distance, itineraries, nearest } from '../public/journey/islands/network.js';
import { openBook, readBook, KEY } from '../public/journey/islands/log.js';
import {
  validPlan, remaining, prepare, dayReturn, nearby, displayTime, counterLocation,
} from '../public/journey/islands/connections.js';

// Even after the last departure, the nearest road port is still the
// starting point for each disconnected group. An island departure
// takes priority within its own group and never suggests itself.
for (const [id, p] of Object.entries(piers)) {
  const entries = optionsFor(p, 1439, { deliveries: {}, visits: {} });
  const local = itineraries(id, 1439);
  for (const row of entries) {
    if (row.id === id) {
      assert.equal(row.route, undefined);
      continue;
    }
    const trip = local.find(q => q.to === row.id);
    assert.equal(row.route.local, Boolean(trip));
    if (trip) {
      assert.equal(row.route.origin, id);
      assert.equal(row.route.end, trip.end);
      assert.equal(row.route.legs, trip.legs.length);
    } else {
      const first = nearby(p).find(({ id }) => !piers[id].island &&
        itineraries(id, 1439).some(q => q.to === row.id));
      assert.equal(row.route.origin, first.id);
    }
  }
}

const direct = itineraries('wando', 370).find(q => q.to === 'cheong').legs[0];
assert.ok(dayReturn(direct).last.start >= direct.end + 15);
assert.equal(dayReturn({ ...direct, end: 1080 }), null);
assert.equal(displayTime(1505), '+1 01:05');
assert.equal(nearby(piers.jeo)[0].id, 'jeo');
assert.equal(nearby(null).length, 0);
const game = { manifest: { origin: { lat: 37, lon: 127, kx: 1e5, kz: 1e5 } } };
for (const key of Object.keys(piers)) for (const time of [0, 433, 890, 1439]) {
  const board = departureBoard(key, time);
  assert.equal(board.outgoing.length, board.incoming.length);
  for (const row of board.outgoing) {
    assert.ok(row.start >= time);
    assert.ok(row.end > row.start);
    assert.ok(row.following > row.start);
  }
  for (const row of board.incoming) assert.ok(row.end >= time);
  assert.deepEqual(board.outgoing.map(r => r.start), board.outgoing.map(r => r.start).sort((a, b) => a - b));
  assert.deepEqual(board.incoming.map(r => r.end), board.incoming.map(r => r.end).sort((a, b) => a - b));
}
assert.equal(departureBoard('jeo', 800, { mode: 'wind' }).stopped, 'wind');
assert.ok(departureBoard('udo', 800).overland.some(x => x.destination === 'udo2'));
const port = { quay: { pl: { x: 100, z: 200, s: 1, c: 0 }, at: { counter: [20, 2, -30] } } };
assert.deepEqual(counterLocation(game, port), { lat: 36.9982, lon: 127.0007 });
assert.equal(counterLocation(game, null), null);
assert.equal(validPlan({ stops: ['wando', 'jeo'], index: 0 }), false);
assert.equal(validPlan({ stops: ['wando', 'jeju', 'wando'], index: 0 }), false);
assert.equal(validPlan({ stops: ['wando', 'jeju'], index: 1 }), false);
const old = JSON.stringify({ version: 1, actors: { 'id:A': { trip: { from: 'mokpo', to: 'jeju' } } } });
assert.ok(readBook(old, 'A').state.trip);
assert.equal(readBook(old, 'A').state.plan, null);

const data = new Map();
const store = { getItem: k => data.get(k), setItem: (k, v) => data.set(k, v) };
const book = a => openBook(a, store);
const env = (id, at = 10000) => ({ position: piers[id], at, mode: 'foot' });
const plan = prepare(itineraries('wando', 0).find(q => q.to === 'udo'));
assert.ok(validPlan(plan));
assert.deepEqual(plan.stops, ['wando', 'jeju', 'seong', 'udo']);
const first = book('A').apply({ type: 'board', to: 'jeju', plan }, env('wando')).state;
assert.ok(first.trip);
assert.equal(book('B').current().plan, null);
const second = book('A').apply({ type: 'interrupted', revision: first.revision }, env('wando')).state;
assert.ok(second.plan && !second.trip);
book('A').apply({ type: 'board', to: 'jeju' }, env('wando'));
assert.equal(book('A').apply({ type: 'interrupted', revision: first.revision }, env('wando')).error, 'stale');
assert.ok(book('A').current().trip);
const transfer = book('A').apply({ type: 'land' }, env('jeju')).state;
assert.equal(remaining(transfer.plan, 1400).to, 'udo');
assert.equal(remaining(transfer.plan, 1400).legs[0].land, true);
assert.equal(remaining(transfer.plan, 1400).legs[1].start > 1440, true);
assert.equal(book('A').apply({ type: 'cancel' }, env('jeju')).state.plan, null);
assert.ok(data.get(KEY));

// Exercise the real panel through repeated opens. A transfer always needs a
// new landing confirmation, even when the traveller returns as another body.
class Element {
  style = {};
  children = [];
  attrs = {};
  constructor(tag) { this.tag = tag; }
  setAttribute(k, v) { this.attrs[k] = v; }
  removeAttribute(k) { delete this.attrs[k]; }
  append(el) { this.children.push(el); }
  replaceChildren(...kids) { this.children = kids; }
  all() { return [this, ...this.children.flatMap(item => item.all())]; }
}
const panel = new Element('div');
globalThis.document = { createElement: tag => new Element(tag) };
globalThis.localStorage = store;
let actor = 'player', pos = piers.wando, dispose, opened;
const stamps = [], warnings = [], arrivals = [];
const context = {
  active: () => actor, position: () => pos, mode: () => 'foot', t: s => s,
  now: () => new Date(2026, 0, 1, 7), notify: s => warnings.push(s),
  arrived: (...args) => arrivals.push(args),
  stamp: (...row) => stamps.push(row), openSection: id => { opened = id; },
  go: async (lat, lon) => { pos = { lat, lon }; return true; },
};
const show = extras => {
  dispose?.();
  dispose = mount(panel, { ...context, ...extras });
};
const button = text => {
  const b = panel.all().find(n => n.tag === 'button' && n.textContent.startsWith(text));
  assert.ok(b, text);
  return b.onclick;
};
const intent = { from: 'wando', to: 'udo', cargo: true };
show({ intent });
button('이 여정 저장')();
for (const id of ['jeju', 'seong', 'udo']) {
  show();
  assert.equal(book(actor).current().plan.stops.at(-1), 'udo');
  await button(id === 'seong' ? '섬 안 빠른 이동' : '승선 후 빠른 이동')();
  assert.equal(book(actor).current().trip.to, id);
  if (id === 'seong') assert.deepEqual(pos, { lat: 33.472708, lon: 126.935001 });
  show({ intent: { from: 'pohang', to: 'jeo' } });
  button(id === 'seong' ? '현재 선착장 방문 확인' : '하선하고 방문 기록')();
  assert.equal(stamps.at(-1)[2], id);
}
assert.equal(book(actor).current().plan, null);
button('산지 장터에서 배송 확인')();
assert.equal(opened, 'rural');
assert.equal(warnings.length, 4);
assert.deepEqual(arrivals.map(row => row[1]), ['wando', 'jeju', 'jeju', 'seong', 'seong', 'udo']);
show({ isNext: (kind, id) => kind === 'islands' && id === 'udo' });
button('현재 선착장 방문 확인')();
assert.deepEqual(arrivals.at(-1), ['islands', 'udo']);
assert.equal(stamps.length, 3);
button('온 길로 돌아가기')();
assert.deepEqual(book(actor).current().plan.stops, ['udo', 'seong', 'jeju', 'wando']);
button('항구 출발과 도착 보기')();
button('배편으로 돌아가기')();
button('육지로 긴급 복귀')();
button('여행 계속하기')();
assert.ok(book(actor).current().plan);
const beforeRescue = arrivals.length;
show({ go: async () => false });
button('육지로 긴급 복귀')();
await button('복귀 확정')();
assert.ok(book(actor).current().plan);
show({ game: { weather: { mode: 'wind' }, st: { swimP: { on: true } } }, mode: () => 'other' });
button('육지로 긴급 복귀')();
await button('복귀 확정')();
assert.equal(book(actor).current().plan, null);
assert.equal(arrivals.length, beforeRescue);
assert.equal(stamps.length, 3);
assert.deepEqual(pos, { lat: piers.wando.lat, lon: piers.wando.lon });

pos = piers.wando;
show({ intent, go: async () => { throw Error('offline'); } });
await button('승선 후 빠른 이동')();
assert.equal(book(actor).current().trip, null);
assert.ok(book(actor).current().plan);
let finish;
show({ go: () => new Promise(resolve => { finish = resolve; }) });
const inFlight = button('승선 후 빠른 이동')();
actor = 'visitor';
show();
finish(false);
await inFlight;
assert.equal(book('player').current().trip, null);
assert.equal(book('visitor').current().plan, null);
assert.equal(stamps.length, 3);
const selected = () => panel.all().filter(e => e.tag === 'option' && e.selected).map(e => e.value);
const via = { via: 'wando', from: 'cheong' };
show({ intent: via });
assert.deepEqual(selected(), ['wando', 'cheong']);
pos = piers.cheong;
show({ intent: via });
assert.deepEqual(selected(), ['cheong', 'wando']);
pos = piers.wando;
const entries = optionsFor(pos, 450, book('visitor').current());
assert.equal(entries.length, Object.values(piers).filter(p => p.island).length);
const byId = id => entries.find(e => e.id === id);
assert.equal(byId('udo').route.origin, 'wando');
assert.equal(byId('udo').route.local, true);
assert.equal(byId('udo').route.legs, 3);
assert.equal(byId('jeo').route.local, false);
assert.ok(['gang', 'pohang'].includes(byId('jeo').route.origin));
assert.ok(matches(byId('udo'), 'new', '성 산 항', id => piers[id].name));
const korean = id => piers[id].name;
for (const q of ['영광 이도', '이도 영광']) assert.ok(matches(byId('songi'), 'all', q, korean));
assert.ok(matches(byId('udo'), 'local', '완도항 ㅊㅈㅎ', korean));
assert.ok(matches(byId('udo'), 'new', '성산항 천진항', korean));
assert.ok(!matches(byId('udo'), 'all', '완도항 성산항', korean), 'two origins cannot substitute for an island');
assert.ok(!matches(byId('udo'), 'all', '송이도 천진항', korean));
assert.ok(!matches(byId('udo'), 'seen', '완도항 천진항', korean));
assert.ok(matches(byId('songi'), 'all', 'HYANGHWA ㅅㅇㄷ', id => id === 'hyang' ? 'Hyanghwa' : 'Songi'));
assert.ok(!matches(byId('udo'), 'seen', '', id => piers[id].name));
assert.ok(!matches(byId('jeo'), 'local', '', id => piers[id].name));
show();
button('섬 도감')();
const search = panel.all().find(e => e.tag === 'input');
search.value = '울릉';
search.oninput();
const visible = () => panel.all().filter(e => e.tag === 'section' && !e.hidden);
assert.equal(visible().length, 2);
for (const id of ['jeo', 'sadong']) {
  assert.ok(visible().some(card => card.all().some(e => e.textContent === piers[id].name)));
}
for (const input of ['향화도 송이도', 'ㅎㅎㄷ ㅅㅇㄷ', '송이도 향ㅎ도', 'ᄒᄒᄃ 송이도']) {
  search.value = input;
  search.oninput();
  assert.equal(visible().length, 1, input);
  assert.ok(visible()[0].all().some(e => e.textContent === piers.songi.name), input);
  assert.equal(panel.all().find(e => e.tag === 'input'), search);
}
search.value = 'nonexistent';
search.oninput();
assert.equal(visible().length, 0);
button('검색 초기화')();
const pageButton = label => panel.all().find(e => e.tag === 'button' && e.textContent === label);
const titles = () => visible().map(e => e.all().find(c => c.tag === 'strong').textContent);
assert.equal(visible().length, 6);
assert.ok(pageButton('이전').disabled);
const allNames = titles();
for (let i = 6; i < entries.length; i += 6) {
  assert.ok(!pageButton('다음').disabled);
  pageButton('다음').onclick();
  assert.ok(visible().length <= 6);
  allNames.push(...titles());
}
assert.ok(pageButton('다음').disabled);
assert.deepEqual(allNames.sort(), entries.map(e => piers[e.id].name).sort());
pageButton('이전').onclick();
assert.ok(!pageButton('다음').disabled);
search.value = '향화도';
search.oninput();
assert.equal(panel.all().find(e => e.tag === 'input'), search);
assert.deepEqual(titles().sort(), [piers.songi.name, piers.nak.name].sort());
assert.ok(pageButton('이전').disabled && pageButton('다음').disabled);
button('검색 초기화')();
button('다음 미방문 섬으로')();
assert.equal(selected()[0], 'wando');
assert.ok(piers[selected()[1]].island);
assert.equal(book('visitor').current().plan, null);
// The road transfer and the waiting hall are separate stops. A saved
// trip can resume at either, without making the whole strip boardable.
for (const point of [{ lat: 33.470367, lon: 126.930074 }, { lat: 33.472708, lon: 126.935001 }]) {
  assert.deepEqual(nearest(point), { id: 'seong', metres: 0 });
  assert.deepEqual(nearby(point)[0], { id: 'seong', metres: 0 });
}
assert.equal(nearest({ lat: 33.471538, lon: 126.932538 }), null);
assert.ok(distance(piers.seong, { lat: 33.472708, lon: 126.935001 }) > 480);

// Revisit Seongsan with a parcel for the hall, then walk outside both
// meeting points before delivery. Guidance must not sail back to Udo or
// replace the next leg to Jeju with the completed crossing.
for (const from of ['udo', 'udo2']) {
  actor = 'recipient-' + from;
  pos = piers[from];
  show({ intent: { from, to: 'jeju' } });
  button('배송 맡기')();
  await button('승선 후 빠른 이동 → 제주 성산항')();
  show();
  button('하선하고 방문 기록')();
  const state = book(actor).current();
  assert.deepEqual(state.plan, { stops: [from, 'seong', 'jeju'], index: 1 });
  assert.equal(state.parcel.crossed, true);
  pos = { lat: 33.471538, lon: 126.932538 };
  const target = [];
  show({ navigate: (...point) => target.push(point) });
  const guide = button('도착지 길 안내');
  actor = 'another citizen';
  guide();
  actor = 'recipient-' + from;
  button('위치와 시간 새로고침')();
  guide();
  assert.equal(target.length, 0);
  button('도착지 길 안내')();
  assert.deepEqual(target, [[33.472708, 126.935001, piers.seong.name]]);
  assert.deepEqual(book(actor).current(), state);
  pos = piers.seong.hall;
  show();
  button('짐 전달하기')();
  assert.ok(book(actor).current().deliveries[from + '/seong']);
  await button('섬 안 빠른 이동 → 제주항')();
  show();
  button('현재 선착장 방문 확인')();
  assert.ok(book(actor).current().deliveries[from + '/seong']);
  assert.deepEqual(book(actor).current().back.stops, ['jeju', 'seong', from]);
}

// Independent points on the two public approaches to ferry-seongsanpo,
// not derived from piers. A return should bring the citizen back to the
// building used on the way out, not to the old roadside meeting point.
for (const [to, lon, lat] of [
  ['udo', 126.934893, 33.472737],  // east entrance
  ['udo2', 126.934178, 33.472731], // dome
]) {
  actor = 'seong-' + to;
  pos = { lat, lon };
  const start = stamps.length;
  show({ intent: { from: 'seong', to } });
  await button('승선 후 빠른 이동 → ' + piers[to].name)();
  assert.equal(book(actor).current().trip.to, to);
  show();
  button('하선하고 방문 기록')();
  button('온 길로 돌아가기 → 제주 성산항')();
  await button('승선 후 빠른 이동 → 제주 성산항')();
  assert.ok(distance(pos, { lat, lon }) < 80, 'return to the terminal forecourt');
  show();
  button('하선하고 방문 기록')();
  assert.equal(book(actor).current().trip, null);
  assert.deepEqual(stamps.slice(start).map(row => row[2]), ['seong', to]);
}
dispose();

// The physical counter can stop service while the phone stays open.
for (const [origin, route] of [['incheon', 'baengnyeong'], ['sammok', 'jangbong'], ['jangbong', 'jangbong']]) {
  const l = lines.find(line => line.id === route);
  const ports = [l.a, l.b].map((id, e) => ({ id, e, l, name: PORTS[id].name, quay: port.quay }));
  const from = ports.find(p => p.id === origin);
  let running = true, click;
  const harbours = { ports, now: line => stateAt(line, line.shift + 10),
    goes: p => p === from && running };
  const nav = [], alerts = [];
  liveBoard({ game: { ...game, harbours }, t: s => s, navigate: (...args) => nav.push(args),
    notify: message => alerts.push(message) }, origin, () => {}, (_, go) => { click = go; }, () => true);
  running = false;
  click();
  assert.equal(nav.length, 0, origin);
  assert.deepEqual(alerts, ['운항 중지']);
  running = true;
  click();
  const { lat, lon } = counterLocation(game, from);
  assert.deepEqual(nav, [[lat, lon, '매표소 길 안내']]);
  ports.find(p => p !== from).ok = false;
  click();
  assert.equal(nav.length, 1, 'the other pier has closed');
}

// The two counters at the same port lead to different destinations. Use
// the actual ship endpoints, including reverse sailings from island piers.
for (const [origin, pairs] of [
  ['yeosu', [['yeosu', 'yeondo']]],
  ['yeokpo', [['yeondo', 'yeosu']]],
  ['jeo', [['jeodong', 'pohang'], ['jeodong2', 'hupo']]],
  ['incheon', [['incheon', 'baengnyeong'], ['incheon2', 'jawol']]],
]) {
  const ports = pairs.flatMap(([id, to]) => {
    const l = lines.find(r => (r.a === id && r.b === to) || (r.b === id && r.a === to));
    return [l.a, l.b].map((key, e) => {
      const [x, z] = PORTS[key].at;
      return { id: key, e, l, name: PORTS[key].name, quay: { ...port.quay, pl: { x, z, s: 0, c: 1 } } };
    });
  }).reverse();
  let active = true;
  const nav = [], alerts = [], signs = [], actions = [];
  const harbours = { ports, now: l => stateAt(l, l.shift + 10), goes: p => !p.stopped };
  const ctx = { game: { ...game, harbours }, t: s => s, navigate: (...args) => nav.push(args),
    notify: msg => alerts.push(msg) };
  const render = () => {
    signs.length = actions.length = 0;
    liveBoard(ctx, origin, s => signs.push(s), (label, go) => actions.push({ label, go }), () => active);
  };
  render();
  assert.equal(signs.length, pairs.length, origin);
  assert.equal(new Set(actions.map(a => a.label)).size, pairs.length, 'distinguish counters by destination');
  for (const [id, to] of pairs) {
    const i = signs.findIndex(s => s.includes(PORTS[to].name));
    assert.notEqual(i, -1, to);
    const from = ports.find(p => p.id === id);
    const { lat, lon } = counterLocation(game, from);
    const { go } = actions[i];
    go();
    assert.deepEqual(nav.pop().slice(0, 2), [lat, lon]);
    from.stopped = true;
    go();
    assert.equal(alerts.pop(), '운항 중지');
    from.stopped = false;
    const quay = from.quay;
    from.quay = null;
    go();
    from.quay = quay;
    const detached = ports.filter(p => p.id !== to);
    harbours.ports = detached;
    go();
    harbours.ports = ports;
    ctx.game.harbours = { ...harbours };
    go();
    ctx.game.harbours = harbours;
    active = false;
    go();
    active = true;
    assert.equal(nav.length, 0, 'never navigate using stale counter coordinates');
  }
  if (pairs.length > 1) {
    ports.find(p => p.id === pairs[0][0]).ok = false;
    render();
    assert.equal(actions.length, 1);
    assert.ok(signs[0].includes(PORTS[pairs[1][1]].name));
  }
}


console.log('Island transfer, counter navigation and interruption checks passed');
