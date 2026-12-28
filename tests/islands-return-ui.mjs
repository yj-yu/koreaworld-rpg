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
  await button(to === 'jeju' ? '섬 안 빠른 이동' : '승선 후 빠른 이동')();
  assert.equal(book().current().trip.to, to);
  show();
  assert.ok(!has('육지로 가는 길'));
  button('하선하고 방문 기록')();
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

dispose();
assert.deepEqual(root.children, []);
console.log('Island day trip, changing conditions, guided return and cargo checks passed');
