import * as THREE from 'three';
import { createHarbours } from '../public/harbours/runtime.js';
import { poseAt, OUT } from '../public/harbours/service.js';
import { journeySession } from '../public/journey/regional/session.js';
import assert from 'node:assert/strict';
import { mount } from '../public/journey/islands/index.js';
import { piers } from '../public/journey/islands/piers.js';
import { openBook } from '../public/journey/islands/log.js';

class Element {
  constructor(tag) {
    this.tag = tag;
    this.style = {};
    this.children = [];
    this.attrs = {};
    this.textContent = '';
  }
  append(child) { this.children.push(child); }
  replaceChildren(...children) { this.children = children; }
  setAttribute(k, v) { this.attrs[k] = v; }
  removeAttribute(k) { delete this.attrs[k]; }
  all() { return [this, ...this.children.flatMap(c => c.all())]; }
}

const root = new Element('div');
const data = new Map();
globalThis.document = { createElement: tag => new Element(tag) };
globalThis.localStorage = {
  getItem: key => data.get(key) ?? null,
  setItem: (key, value) => data.set(key, value),
};
const labels = () => root.all().map(c => c.textContent);
const has = label => labels().some(text => text.startsWith(label));
const button = label => {
  const el = root.all().find(c => c.tag === 'button' && c.textContent.startsWith(label));
  assert.ok(el, label);
  return el.onclick;
};

let actor = 'A', time = 360, pos = piers.udo, dispose;
const nav = [], notices = [], arrivals = [];
const ctx = {
  t: s => s, mode: () => 'foot', active: () => actor,
  position: () => pos, now: () => new Date(2026, 0, 1, 0, time),
  game: { weather: { mode: 'clear' } },
  notify: text => notices.push(text),
  arrived: (...args) => arrivals.push(args),
  navigate: (...args) => nav.push(args),
  go: async (lat, lon) => { pos = { lat, lon }; return true; },
};
const show = (intent = null) => {
  dispose?.();
  dispose = mount(root, { ...ctx, intent });
};
const book = (id = actor) => openBook(id, localStorage);
const unmodified = () => {
  assert.equal(data.size, 0);
  assert.equal(arrivals.length, 0);
};

// Review time on the island without altering the destination or charging
// for a trip. Long visits cross a midnight before the next sailing.
pos = piers.paeng;
show({ from: 'paeng', to: 'gwan' });
assert.ok(!has('육지로 가는 길'));
button('당일치기 계산')();
assert.ok(has('오늘 안에 복귀 가능'));
assert.ok(has('오늘 복귀할 수 있는 마지막 출발 15:45'));
const stay = root.all().find(c => c.attrs['aria-label'] === '머무는 시간');
assert.ok(stay);
stay.value = '240';
stay.onchange();
assert.ok(has('돌아갈 준비 완료 14:15'));
time = 620;
button('위치와 시간 새로고침')();
assert.ok(has('다음 날 이후 도착'));
assert.ok(labels().some(s => s.includes('+1 ')));
button('배편으로 돌아가기')();
assert.ok(has('배편으로 돌아가기') === false);
unmodified();

// The 17:00 boat leaves 30 minutes on Udo. One minute later the
// next sailing arrives as the last return boat leaves. The calculator
// must agree with the departure board even when refreshed in place.
pos = piers.seong;
time = 17 * 60;
show({ from: 'seong', to: 'udo' });
button('당일치기 계산')();
assert.ok(has('최대 체류 시간 30 분'));
assert.ok(has('부족한 시간 30 분'));
time++;
button('위치와 시간 새로고침')();
assert.ok(has('다음 날 이후 도착'));
assert.ok(has('도착 후 오늘 안에 출발지로 돌아갈 연결편이 없어요.'));
assert.ok(!has('오늘 복귀할 수 있는 마지막 출발'));
assert.ok(!has('최대 체류 시간'));
button('배편으로 돌아가기')();
assert.ok(has('오늘 안에 돌아오는 배가 없을 수 있어요.'));
unmodified();

// The nearest pier by straight line at Jongdal is on Udo, across the water.
// Use the same shore for a new departure, the return planner and navigation.
pos = { lat: 37.5665 - 451472 / 110950, lon: 126.978 - 5893 / 88237.38064104556 };
time = 360;
show();
const departure = () => root.all().find(c => c.attrs['aria-label'] === '출발 선착장')
  .children.find(c => c.selected).textContent;
assert.equal(departure(), piers.seong.name);
assert.ok(!has('승선 후 빠른 이동'));
button('육지로 가는 길')();
assert.ok(has('제주 성산항 → 제주항 → 완도항'));
assert.ok(!has('우도 하우목동항'));
button('출발지 길 안내')();
assert.deepEqual(nav.pop().slice(0, 2), [piers.seong.hall.lat, piers.seong.hall.lon]);
unmodified();

// In the island interior the panel offers walking navigation rather
// than granting a boarding or a stamp.
time = 360;
pos = { ...piers.udo, lat: piers.udo.lat + .003 };
show();
button('육지로 가는 길')();
assert.ok(has('선착장까지 걸리는 시간은 포함하지 않았어요.'));
assert.ok(has('오늘 복귀할 수 있는 마지막 출발 12:15'));
button('출발지 길 안내')();
assert.deepEqual(nav[0].slice(0, 2), [piers.udo.lat, piers.udo.lon]);
unmodified();

// Old controls cannot change another actor or overwrite the route after
// a refresh, changed weather, a missed connection or a move to a new pier.
const old = button('귀항 경로 저장');
actor = 'B';
old();
actor = 'A';
button('위치와 시간 새로고침')();
old();
unmodified();
ctx.game.weather.mode = 'wind';
button('귀항 경로 저장')();
assert.ok(!has('귀항 경로 저장'));
assert.ok(has('높은 파도'));
ctx.game.weather.mode = 'clear';
button('위치와 시간 새로고침')();
time = 1420;
button('귀항 경로 저장')();
assert.ok(has('오늘 도착할 수 있는 육지 연결편이 없어요.'));
assert.ok(has('이동이 막히면'));
pos = piers.jeo;
button('귀항 경로 저장')();
assert.ok(has('울릉도 저동항'));
unmodified();

// A planned return still requires a separate physical boarding and
// landing. Carry the saved plan through Seongsan and across Jeju Island.
time = 360;
pos = piers.udo;
show();
button('육지로 가는 길')();
button('귀항 경로 저장 → 완도항')();
assert.deepEqual(book().current().plan.stops, ['udo', 'seong', 'jeju', 'wando']);
assert.equal(book('B').current().plan, null);
assert.equal(arrivals.length, 0);
button('육지로 가는 길')();
assert.ok(has('저장된 여정이 있어요.'));
assert.ok(!has('귀항 경로 저장'));
button('배편으로 돌아가기')();
for (const to of ['seong', 'jeju', 'wando']) {
  const land = to === 'jeju';
  assert.ok(has(land ? '이동 후 섬과 항구를 다시 열어 도착을 확인하세요.' : '이동 후 섬과 항구를 다시 열어 하선하세요.'));
  await button(land ? '섬 안 빠른 이동' : '승선 후 빠른 이동')();
  assert.equal(book().current().trip.to, to);
  show();
  assert.ok(!has('육지로 가는 길'));
  assert.equal(has('승선 취소'), !land);
  assert.equal(has('하선하고 방문 기록'), !land);
  button('섬 도감')();
  assert.equal(has('먼저 현재 여정에서 하선하세요.'), !land);
  assert.equal(has('도착 선착장 반경 180m 안에서 방문을 확인하세요.'), land);
  button('배편으로 돌아가기')();
  button(land ? '현재 선착장 방문 확인' : '하선하고 방문 기록')();
  assert.deepEqual(arrivals.at(-1), ['islands', to]);
}
assert.equal(book().current().plan, null);
assert.equal(book().current().home, 'wando');
assert.ok(!has('육지로 가는 길'));

// A cargo claim is never implicitly surrendered. The display still
// shows the next sailings even though saving another route is blocked.
pos = piers.cheong;
book().apply({ type: 'collect', to: 'wando' },
  { at: ctx.now().getTime(), position: pos, mode: 'foot' });
show();
button('육지로 가는 길')();
assert.ok(has('섬 배송을 마치거나'));
assert.ok(has('완도항 / 마지막 육지 항구'));
assert.ok(!has('귀항 경로 저장'));
assert.equal(book().current().parcel.to, 'wando');
// Compare a direct transfer with a walk around the island and a return
// to the phone for directions. Preserve the same reverse itinerary.
async function cross(to) {
  await button('승선 후 빠른 이동')();
  show();
  assert.equal(book().current().trip.to, to);
  button('하선하고 방문 기록')();
}
const away = id => ({ ...piers[id], lat: piers[id].lat + .0021 });
const write = localStorage.setItem;
for (const [from, via, to] of [['gang', 'jeo', 'pohang'], ['tong', 'somae', 'jeogu']]) {
  for (const walk of [false, true]) {
    actor = from + '/' + walk;
    pos = piers[from];
    show({ from, to });
    button('이 여정 저장')();
    await cross(via);
    const saved = book().current();
    assert.deepEqual(saved.plan, { stops: [from, via, to], index: 1 });
    if (walk) {
      pos = away(via);
      show();
      const guide = button('출발지 길 안내');
      const n = nav.length;
      actor = 'someone else';
      guide();
      assert.equal(nav.length, n);
      assert.equal(book().current().plan, null);
      actor = from + '/' + walk;
      time = 1435;
      show();
      button('출발지 길 안내')();
      assert.deepEqual(book().current(), saved);
      time = 360;
      show();
      localStorage.setItem = () => { throw new Error('full'); };
      try { button('출발지 길 안내')(); }
      finally { localStorage.setItem = write; }
      assert.equal(nav.length, n + 2);
      assert.deepEqual(nav.at(-1).slice(0, 2), [piers[via].lat, piers[via].lon]);
      assert.deepEqual(book().current(), saved);
      pos = piers[via];
      show();
    }
    await cross(to);
    button('온 길로 돌아가기 → ' + piers[from].name)();
    assert.deepEqual(book().current().plan.stops, [to, via, from]);
    await cross(via);
    await cross(from);
    assert.equal(book().current().home, from);
  }
}

// Someone can board the physical Mokpo ferry inside the island log's 180 m circle.
// Tickets, the ship's passenger detection and phone actions run against the same player.
{
  const previous = globalThis.__game;
  const pos = new THREE.Vector3(), debits = [], messages = [];
  const origin = { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 };
  const game = globalThis.__game = {
    st: { mode: 'walk', pos, yaw: 0, camYaw: 0 }, manifest: { origin }, clockH: () => 12,
    ensureQuests: async () => ({
      stats: () => ({ won: 1000000 }), addWon(n) { debits.push(n); return true; },
    }),
    streamer: { hasTerrainAt: () => true },
  };
  const session = journeySession({
    G: game, actor: () => 'passenger', t: s => s, toast: s => messages.push(s),
    close() {}, record() {}, safeTeleport: async (x, z) => { pos.set(x, 0, z); return true; },
  });
  const api = createHarbours({ THREE, scene: new THREE.Scene(),
    boats: { find: () => 0, steer() {}, clear: () => [], free() {} } });
  const state = () => book('passenger').current();
  const open = intent => { dispose?.(); dispose = mount(root, { ...session.context(), intent }); };
  const check = (point, aboard) => {
    pos.copy(point);
    api.update(.016, pos, 12);
    assert.equal(!!api.ride, aboard);
    open();
  };
  try {
    pos.set((piers.jeju.lon - origin.lon) * origin.kx, 0, (origin.lat - piers.jeju.lat) * origin.kz);
    open({ from: 'jeju', to: 'mokpo' });
    button('배송 맡기')();
    await button('승선 후 빠른 이동')();
    const pier = pos.clone();
    assert.equal(state().trip.to, 'mokpo');
    const port = api.ports.find(p => p.id === 'mokpo');
    api.clock.now = () => (port.l.shift + 5 * port.l.P + OUT + 10) * 1000;
    assert.ok(api.now(port.l).open);
    await api.buy(port);
    const { x, z } = poseAt(port.l, port.e, api.now(port.l));
    const deck = new THREE.Vector3(x, 3, z);
    for (const action of ['하선하고 방문 기록', '짐 전달하기']) {
      check(deck, true);
      assert.equal(api.ride.P, port);
      const before = state();
      button(action)();
      assert.deepEqual(state(), before, action + ' while standing on the ship');
      assert.equal(messages.at(-1), '탈것에서 내려 선착장까지 걸어오세요.');
      check(pier, false);
      button(action)();
    }
    assert.ok(state().deliveries['jeju/mokpo']);
    assert.equal(debits.length, 1);
    assert.ok(debits[0] < 0);
  } finally {
    api.dispose();
    globalThis.__game = previous;
  }
}

// Returning to a mainland transfer without boarding must leave a saved
// freight route intact, including after a failed jump or a closed screen.
actor = 'mainland transfer';
pos = piers.jeju;
show({ from: 'jeju', to: 'cheong', cargo: true });
await cross('wando');
pos = away('wando');
const connecting = book().current(), originalGo = ctx.go;
assert.deepEqual(connecting.plan, { stops: ['jeju', 'wando', 'cheong'], index: 1, freight: true });
let finish, jumps = 0;
ctx.go = () => new Promise(resolve => { finish = resolve; jumps++; });
show();
const jump = button('출발 항구로 빠른 이동');
const waiting = jump();
const duplicate = jump();
assert.equal(jumps, 1);
await duplicate;
dispose();
finish(false);
await waiting;
ctx.go = originalGo;
show();
assert.deepEqual(book().current(), connecting);
await button('출발 항구로 빠른 이동')();
assert.equal(pos.lat, piers.wando.lat);
assert.deepEqual(book().current(), connecting);

// A different route still requires a successful save. A replaced plan
// cannot let a stale directions button navigate or overwrite progress.
pos = away('wando');
show();
const oldGuide = button('출발지 길 안내');
const nextRoute = { stops: ['wando', 'jeju'], index: 0 };
book().apply({ type: 'plan', plan: nextRoute }, { at: ctx.now().getTime(), position: pos, mode: 'foot' });
const oldCount = nav.length;
oldGuide();
assert.equal(nav.length, oldCount);
assert.deepEqual(book().current().plan, nextRoute);
show({ from: 'wando', to: 'cheong' });
localStorage.setItem = () => { throw new Error('full'); };
try {
  button('출발지 길 안내')();
  assert.equal(nav.length, oldCount);
  assert.deepEqual(book().current().plan, nextRoute);
  assert.ok(has('다시 읽기'));
} finally { localStorage.setItem = write; }
show({ from: 'wando', to: 'cheong' });
button('출발지 길 안내')();
assert.equal(nav.length, oldCount + 1);
assert.deepEqual(book().current().plan, { stops: ['wando', 'cheong'], index: 0 });

// Re-selecting the same final sailing on the departure board is
// still a transfer. Preserve the completed calls and the freight flag.
function pickDeparture(to) {
  button('항구 출발과 도착 보기')();
  const row = root.all().find(el => el.tag === 'section' &&
    el.children.some(c => c.tag === 'strong' && c.textContent === piers[to].name));
  assert.ok(row, to);
  row.children.find(c => c.tag === 'button' && c.textContent === '이 구간 선택').onclick();
}
actor = 'board transfer';
pos = piers.jeju;
show({ from: 'jeju', to: 'cheong', cargo: true });
await cross('wando');
const transferred = book().current();
pos = away('wando');
show();
pickDeparture('cheong');
button('출발지 길 안내')();
assert.deepEqual(book().current(), transferred);
pos = piers.wando;
show();
pickDeparture('cheong');
assert.ok(has('산지 화물 운송 중') && !has('배송 맡기'));
await cross('cheong');
button('온 길로 돌아가기 → 제주항')();
assert.deepEqual(book().current().plan.stops, ['cheong', 'wando', 'jeju']);

const selectDestination = id => {
  const field = root.all().find(el => el.attrs['aria-label'] === '목적지와 환승');
  assert.ok(field.children.some(c => c.value === id));
  field.value = id;
  field.onchange();
};
// Use the actual destination picker, then the departures board at a transfer.
// Repeating the next sailing should preserve the rest of the trip. Explicitly
// selecting the intermediate port as the destination should still end it there.
for (const shorten of [false, true]) {
  actor = 'onward ' + shorten;
  pos = piers.mokpo;
  show();
  selectDestination('cheong');
  button('이 여정 저장')();
  if (!shorten) pickDeparture('jeju');
  await cross('jeju');
  const stops = ['mokpo', 'jeju', 'wando', 'cheong'];
  assert.deepEqual(book().current().plan, { stops, index: 1 });
  if (shorten) selectDestination('wando');
  pickDeparture('wando');
  pickDeparture('wando');
  await cross('wando');
  if (shorten) {
    assert.equal(book().current().plan, null);
    assert.deepEqual(book().current().back.stops, ['wando', 'jeju']);
  } else {
    assert.deepEqual(book().current().plan, { stops, index: 2 });
    await cross('cheong');
    const home = stops.slice().reverse();
    assert.deepEqual(book().current().back.stops, home);
    button('온 길로 돌아가기 → ' + piers.mokpo.name)();
    pickDeparture('wando');
    await cross('wando');
    assert.deepEqual(book().current().plan, { stops: home, index: 1 });
  }
}

// At 14:40 the planner proposes Chuja. A direct sailing from the first
// port must remain a valid alternative before the first boarding.
actor = 'origin shortcut';
time = 880;
pos = piers.wando;
show();
selectDestination('jeju');
button('이 여정 저장')();
assert.deepEqual(book().current().plan.stops, ['wando', 'chuja', 'jeju']);
pickDeparture('jeju');
await cross('jeju');
assert.deepEqual(book().current().back.stops, ['jeju', 'wando']);
time = 360;

// A non-stop ticket can also replace a saved route via another island
// even when the same port is the final destination.
actor = 'board shortcut';
pos = piers.cheong;
book().apply({ type: 'plan', plan: { stops: ['cheong', 'wando', 'chuja', 'jeju'], index: 0 } },
  { at: ctx.now().getTime(), position: pos, mode: 'foot' });
show();
await cross('wando');
pickDeparture('jeju');
await cross('jeju');
assert.deepEqual(book().current().back.stops, ['jeju', 'wando']);

// The fastest itinerary can change after collection, but a receipt is
// for one crossing. Removing a plan explicitly keeps the active parcel.
const destination = () => root.all().find(c => c.attrs['aria-label'] === '목적지와 환승')
  .children.find(c => c.selected).textContent;
for (const [from, to, via, departure] of [
  ['wando', 'jeju', 'chuja', 870],
  ['jeju', 'wando', 'chuja', 885],
  ['chuja', 'jeju', 'wando', 690],
]) {
  actor = from + '-' + to;
  pos = piers[from];
  time = departure;
  show({ from, to });
  button('배송 맡기')();
  button('여정 지우기')();
  const collected = book().current();
  assert.deepEqual(collected.parcel, { from, to, crossed: false });
  assert.equal(collected.plan, null);
  time++;
  show({ from, to });
  assert.ok(has('승선 후 빠른 이동 → ' + piers[via].name));
  assert.equal(destination(), piers[to].name + ' / 환승');
  button('배송 구간 보기')();
  assert.ok(has('승선 후 빠른 이동 → ' + piers[to].name), actor);
  assert.equal(destination(), piers[to].name);
  assert.deepEqual(book().current(), collected, 'preview does not alter the travel book');
  ctx.game.weather.mode = 'wind';
  await button('승선 후 빠른 이동')();
  assert.deepEqual(book().current(), collected, 'weather rechecked on boarding');
  ctx.game.weather.mode = 'clear';
  await button('승선 후 빠른 이동')();
  assert.deepEqual(book().current().trip, { from, to });
  show();
  button('하선하고 방문 기록')();
  assert.deepEqual(book().current().deliveries, {});
  button('짐 전달하기')();
  assert.deepEqual(Object.keys(book().current().deliveries), [from + '/' + to]);
  assert.equal(book().current().parcel, null);
}

// Reopen the saved journey after landing at Deokjeok. A return to
// Deokjeok is still possible, but it misses the boat
// to the starting pier at Daebu unless the visit is shortened.
actor = 'day-return-transfer';
pos = piers.daebu;
time = 390;
show({ from: 'daebu', to: 'incheon' });
button('이 여정 저장')();
await cross('deok');
time = 515;
show();
const atTransfer = book().current();
assert.ok(has('오늘 복귀할 수 있는 마지막 출발 11:30 → ' + piers.daebu.name));
assert.ok(!has('오늘 돌아오는 마지막 배 추정'));
button('당일치기 계산')();
assert.ok(has('다음 날 이후 도착'));
assert.ok(has('오늘 복귀할 수 있는 마지막 출발 11:30'));
assert.ok(has('부족한 시간 15 분'));
assert.ok(has([piers.incheon.name, piers.deok.name, piers.daebu.name].join(' → ')));
const shorter = root.all().find(c => c.attrs['aria-label'] === '머무는 시간');
shorter.value = '30';
shorter.onchange();
assert.ok(has('오늘 안에 복귀 가능'));
assert.ok(!has('부족한 시간'));
assert.deepEqual(book().current(), atTransfer);
button('배편으로 돌아가기')();
time = 556;
button('위치와 시간 새로고침')();
assert.ok(has('도착 후 오늘 안에 출발지로 돌아갈 연결편이 없어요.'));
assert.ok(!has('오늘 돌아오는 마지막 배 추정'));
assert.deepEqual(book().current(), atTransfer);

// Board each new western crossing from the island and the road side.
// No physical gate has to be loaded for the phone itinerary to work.
for (const [a, b] of [
  ['incheon', 'deok'], ['daebu', 'deok'], ['sammok', 'jangbong'],
  ['gudo', 'gopa'], ['sinjin', 'gaui'], ['daecheon', 'janggo'],
  ['hyang', 'songi'], ['hyang', 'nak'], ['docho', 'ui'],
]) {
  for (const [from, to] of [[a, b], [b, a]]) {
    actor = 'west-' + from + '-' + to;
    pos = piers[from];
    time = 390;
    show({ from, to });
    assert.equal(destination(), piers[to].name);
    await button('승선 후 빠른 이동 → ' + piers[to].name)();
    assert.deepEqual(book().current().trip, { from, to });
    show();
    button('하선하고 방문 기록')();
    assert.ok(book().current().visits[to]);
    assert.equal(book().current().trip, null);
  }
}

// Resuming a shipment on the first leg must not truncate the rest of
// an already saved trip to Seongsan.
actor = 'onward';
time = 871;
pos = piers.wando;
const onward = { stops: ['wando', 'jeju', 'seong'], index: 0 };
book().apply({ type: 'collect', to: 'jeju', plan: onward },
  { at: ctx.now().getTime(), position: pos, mode: 'foot' });
show();
button('배송 구간 보기')();
await button('승선 후 빠른 이동 → 제주항')();
show();
button('하선하고 방문 기록')();
assert.deepEqual(book().current().plan, { ...onward, index: 1 });

// A failed save replaces the panel with a way out, not permission to
// cancel the delivery if the storage quota recovers during the crossing.
const beforeRescue = book().current();
assert.ok(beforeRescue.parcel?.crossed);
localStorage.setItem = () => { throw new Error('full'); };
try { button('짐 전달하기')(); }
finally { localStorage.setItem = write; }
assert.ok(has('섬 기록을 열거나 저장할 수 없어요.'));
const fallback = button('육지로 긴급 복귀');
await fallback();
assert.deepEqual(pos, { lat: piers.mokpo.lat, lon: piers.mokpo.lon });
assert.deepEqual(book().current(), beforeRescue);

// A different panel can change the contract between opening the warning
// and confirming it. Stay ashore until the player sees the current state.
pos = piers.jeju;
button('다시 읽기')();
await fallback();
assert.equal(pos, piers.jeju, 'the old storage fallback expired after retry');
button('육지로 긴급 복귀')();
const confirmReturn = button('복귀 확정');
book().apply({ type: 'returnParcel', revision: beforeRescue.revision },
  { at: ctx.now().getTime(), position: pos, mode: 'foot' });
const revised = book().current();
assert.equal(revised.parcel, null);
await confirmReturn();
assert.equal(pos, piers.jeju);
assert.deepEqual(book().current(), revised);
assert.ok(notices.at(-1).startsWith('배편 기록이 바뀌어'));
await confirmReturn();
assert.equal(pos, piers.jeju, 'the previous confirmation cannot approve a new contract');
button('육지로 긴급 복귀')();
await button('복귀 확정')();
assert.equal(book().current().plan, null);
assert.equal(book().current().home, 'wando');
assert.deepEqual(book().current().visits, revised.visits);

// A mainland shortcut cannot follow the mutable origin into an island.
// A queued event from a retired selector must not change the current trip.
actor = 'retired-port-controls';
pos = piers.tong;
show({ from: 'wando', to: 'jeju' });
const quick = button('출발 항구로 빠른 이동');
const guide = button('출발지 길 안내');
const portChoice = () => root.all().find(c => c.attrs['aria-label'] === '출발 선착장');
const previous = portChoice();
previous.value = 'udo';
previous.onchange();
assert.ok(!has('출발 항구로 빠른 이동'));
const navBefore = nav.length;
await quick();
assert.equal(pos, piers.tong);
guide();
assert.equal(nav.length, navBefore);
assert.equal(book().current().plan, null);
const current = portChoice();
previous.value = 'wando';
previous.onchange();
assert.equal(portChoice(), current);
assert.ok(!has('출발 항구로 빠른 이동'));
current.value = 'wando';
current.onchange();
await button('출발 항구로 빠른 이동')();
assert.deepEqual(pos, { lat: piers.wando.lat, lon: piers.wando.lon });
assert.equal(book().current().plan.stops[0], 'wando');

dispose();
assert.deepEqual(root.children, []);
console.log('Island day trip, changing conditions, guided return and cargo checks passed');
