import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mount } from '../public/journey/islands/index.js';
import { openBook } from '../public/journey/islands/log.js';
import { piers } from '../public/journey/islands/piers.js';

class Element {
  style = {};
  children = [];
  attrs = new Map();
  constructor(tag) { this.tag = tag; }
  append(child) { this.children.push(child); }
  replaceChildren() { this.children = []; }
  setAttribute(name, value) { this.attrs.set(name, value); }
  removeAttribute(name) { this.attrs.delete(name); }
  find(label) {
    if (this.textContent?.startsWith(label)) return this;
    for (const child of this.children) {
      const result = child.find(label);
      if (result) return result;
    }
  }
}

function phone() {
  globalThis.document = { createElement: tag => new Element(tag) };
  const storage = new Map();
  globalThis.localStorage = {
    getItem: key => storage.get(key),
    setItem: (key, value) => storage.set(key, value),
  };
  const root = new Element('div');
  const trip = { actor: 'resident', pos: piers.cheong, date: new Date(2026, 2, 1, 10) };
  const notices = [];
  const ctx = {
    t: label => label, active: () => trip.actor, mode: () => 'foot',
    now: () => trip.date, position: () => trip.pos, game: {},
    notify: msg => notices.push(msg),
    go: () => new Promise(resolve => { trip.finish = resolve; }),
  };
  const book = openBook('resident', localStorage);
  const click = label => {
    const el = root.find(label);
    assert.equal(el?.tag, 'button', label);
    return el.onclick();
  };
  return { root, trip, click, book, notices, open: intent => mount(root, { ...ctx, intent }) };
}

// At Wando the board offers a direct crossing as well as the itinerary
// through Chuja. A different phone may save a transfer after this choice.
function directToJeju() {
  const session = phone();
  const { root, trip, open, click } = session;
  trip.pos = piers.wando;
  const dispose = open();
  click('항구 출발과 도착 보기');
  const row = root.children.find(el => el.tag === 'section' && el.find(piers.jeju.name));
  row.find('이 구간 선택').onclick();
  assert.ok(root.find('승선 후 빠른 이동 → ' + piers.jeju.name));
  return { ...session, dispose };
}

for (const trigger of ['refresh', 'boarding', 'failed jump']) {
  test('resume the newer Wando transfer after ' + trigger, async () => {
    const { root, trip, click, book, dispose, notices, open } = directToJeju();
    const env = { at: trip.date.getTime(), mode: 'foot', position: trip.pos };
    const plan = { stops: ['wando', 'chuja', 'jeju'], index: 0, freight: true };
    let pending;
    if (trigger === 'failed jump') {
      pending = click('승선 후 빠른 이동');
      assert.equal(book.current().trip.to, 'jeju');
      book.apply({ type: 'interrupted' }, env);
    }
    const saved = book.apply({ type: 'plan', plan }, env).state;
    assert.deepEqual(saved.plan, plan);
    if (pending) {
      trip.finish(false);
      await pending;
    } else if (trigger === 'boarding') {
      await click('승선 후 빠른 이동');
      assert.equal(trip.finish, undefined);
      assert.match(notices.at(-1), /배편 기록이 바뀌어/);
    } else click('위치와 시간 새로고침');
    assert.deepEqual(book.current(), saved);
    assert.ok(root.find('승선 후 빠른 이동 → ' + piers.chuja.name));
    assert.ok(root.find('산지 화물 운송 중'));

    const crossing = click('승선 후 빠른 이동');
    trip.pos = piers.chuja;
    trip.finish(true);
    await crossing;
    dispose();
    const close = open();
    click('하선하고 방문 기록');
    assert.deepEqual(book.current().plan, { ...plan, index: 1 });
    assert.deepEqual(book.current().back.stops, ['chuja', 'wando']);
    assert.ok(root.find('승선 후 빠른 이동 → ' + piers.jeju.name));
    close();
  });
}

test('a missing game time leaves a usable refresh action on Cheongsando', () => {
  const { trip, root, click, book, open } = phone();
  trip.date = new Date(NaN);
  const dispose = open();
  assert.ok(root.find('게임 시각을 확인하세요.'));
  assert.ok(!root.find('승선 후 빠른 이동'));
  trip.date = new Date(2026, 2, 1, 11);
  click('위치와 시간 새로고침');
  assert.ok(root.find('승선 후 빠른 이동'));
  assert.equal(book.current().revision, 0);
  dispose();
});

for (const outcome of ['actor change', 'closed phone', 'new revision', 'wrong shore']) {
  test('emergency return to Wando with ' + outcome, async () => {
    const { trip, root, click, book, open } = phone();
    const dispose = open();
    click('배송 맡기');
    const saved = book.current();
    assert.equal(saved.parcel.to, 'wando');
    click('육지로 긴급 복귀');
    const pending = click('복귀 확정');
    assert.equal(root.attrs.get('aria-busy'), 'true');
    if (outcome === 'actor change') trip.actor = 'visitor';
    if (outcome === 'closed phone') dispose();
    if (outcome === 'new revision') book.apply({ type: 'returnParcel' }, { at: Date.now() });
    const before = book.current();
    trip.pos = outcome === 'wrong shore' ? piers.mokpo : piers.wando;
    trip.finish(true);
    await pending;
    if (outcome === 'closed phone') {
      assert.equal(book.current().home, 'wando');
      assert.equal(book.current().parcel, null);
      assert.equal(root.children.length, 0);
    } else {
      assert.deepEqual(book.current(), before);
    }
    if (outcome === 'actor change') assert.equal(openBook('visitor', localStorage).current().revision, 0);
    if (outcome === 'new revision') assert.ok(!root.find('의뢰 반납'));
    if (outcome !== 'closed phone') dispose();
    assert.equal(root.attrs.has('aria-busy'), false);
  });
}

test('a refresh keeps a deliberate direct crossing when the book is unchanged', () => {
  const { root, click, book, dispose } = directToJeju();
  const saved = book.current();
  click('위치와 시간 새로고침');
  assert.ok(root.find('승선 후 빠른 이동 → ' + piers.jeju.name));
  assert.deepEqual(book.current(), saved);
  dispose();
});

test('a rescue warning cannot be transferred to a replacement itinerary', () => {
  const { root, trip, open, click, book } = phone();
  const dispose = open();
  click('배송 맡기');
  const env = { at: trip.date.getTime(), mode: 'foot', position: trip.pos };
  book.apply({ type: 'returnParcel' }, env);
  const saved = book.apply({ type: 'plan', plan: { stops: ['cheong', 'wando'], index: 0 } }, env).state;
  assert.ok(saved.plan);
  click('육지로 긴급 복귀');
  assert.ok(!root.find('복귀 확정'));
  assert.deepEqual(book.current(), saved);
  assert.equal(trip.finish, undefined);
  click('육지로 긴급 복귀');
  assert.ok(root.find('복귀 확정'));
  dispose();
});

test('a retired Cheongsando panel cannot discard the next parcel or route', () => {
  const { root, click, book, open } = phone();
  const dispose = open();
  click('배송 맡기');
  const returnFirst = root.find('의뢰 반납').onclick;
  const eraseFirst = root.find('여정 지우기').onclick;
  returnFirst();
  click('여정 지우기');
  click('배송 맡기');
  const next = book.current();
  assert.equal(next.parcel.to, 'wando');
  assert.deepEqual(next.plan.stops, ['cheong', 'wando']);
  returnFirst();
  assert.deepEqual(book.current(), next);
  eraseFirst();
  assert.deepEqual(book.current(), next);
  click('의뢰 반납');
  assert.equal(book.current().parcel, null);
  dispose();
});

test('cancelling a prior crossing cannot cancel a later boarding', async () => {
  const { root, trip, click, book, open } = phone();
  const dispose = open();
  const board = async () => {
    const move = click('승선 후 빠른 이동');
    trip.finish(true);
    await move;
    click('위치와 시간 새로고침');
  };
  await board();
  const cancel = root.find('승선 취소').onclick;
  cancel();
  await board();
  const next = book.current();
  assert.deepEqual(next.trip, { from: 'cheong', to: 'wando' });
  cancel();
  assert.deepEqual(book.current(), next);
  trip.pos = piers.wando;
  click('위치와 시간 새로고침');
  click('하선하고 방문 기록');
  assert.equal(book.current().home, 'wando');
  dispose();
});

test('an unfinished overland leg uses the saved piers even without an itinerary', () => {
  const { root, trip, click, book, notices, open } = phone();
  trip.pos = piers.jeju;
  book.apply({ type: 'board', to: 'seong' },
    { at: trip.date.getTime(), position: trip.pos, mode: 'foot' });
  assert.equal(book.current().plan, null);
  const dispose = open({ from: 'wando', to: 'cheong' });
  assert.ok(root.find('도착 선착장 반경 180m 안에서 방문을 확인하세요.'));
  assert.ok(!root.find('현재 선착장 방문 확인'));
  assert.ok(!root.find('승선 취소'));
  click('여정 지우기');
  assert.equal(book.current().trip, null);
  assert.equal(notices.at(-1), '여정을 지웠어요.');
  dispose();
});

const freight = { from: 'jeju', to: 'cheong', cargo: true };

test('changing to the current pier never assigns Jeju freight to a Gopado crossing', () => {
  const { trip, root, click, book, open } = phone();
  trip.pos = piers.gopa;
  const dispose = open(freight);
  assert.ok(root.find('산지 화물 운송 중'));
  click('이 여정 저장');
  const saved = book.current();
  assert.equal(saved.plan.freight, true);
  const previous = root.find('현재 선착장 선택');
  click('현재 선착장 선택');
  assert.ok(!root.find('산지 화물 운송 중'));
  assert.ok(root.find('배송 맡기'));
  assert.deepEqual(book.current(), saved);
  click('저장한 여정 보기');
  const restored = root.find('현재 선착장 선택');
  previous.onclick();
  assert.equal(root.find('현재 선착장 선택'), restored);
  assert.ok(root.find('산지 화물 운송 중'));
  click('현재 선착장 선택');
  click('배송 맡기');
  const local = book.current();
  assert.deepEqual(local.plan, { stops: ['gopa', 'gudo'], index: 0 });
  assert.deepEqual(local.parcel, { from: 'gopa', to: 'gudo', crossed: false });
  dispose();
});

test('a journey cancelled elsewhere does not leave the local trip in freight mode', () => {
  const { trip, root, click, book, open } = phone();
  const dispose = open(freight);
  click('이 여정 저장');
  book.apply({ type: 'cancel' }, { at: trip.date.getTime() });
  const cancelled = book.current();
  click('출발지 길 안내');
  assert.deepEqual(book.current(), cancelled);
  assert.ok(!root.find('산지 화물 운송 중'));
  assert.ok(root.find('배송 맡기'));
  dispose();
});

test('a successful rescue clears the cancelled freight restriction at Wando', async () => {
  const { trip, root, click, book, open } = phone();
  const dispose = open(freight);
  click('이 여정 저장');
  click('육지로 긴급 복귀');
  const pending = click('복귀 확정');
  trip.pos = piers.wando;
  trip.finish(true);
  await pending;
  assert.equal(book.current().home, 'wando');
  assert.equal(book.current().plan, null);
  assert.ok(!root.find('산지 화물 운송 중'));
  click('배송 맡기');
  assert.equal(book.current().parcel.from, 'wando');
  dispose();
});

test('a stale local save restores freight accepted in a second panel', () => {
  const { trip, root, click, book, open } = phone();
  const dispose = open();
  assert.ok(root.find('배송 맡기'));
  const plan = { stops: ['cheong', 'wando'], index: 0, freight: true };
  book.apply({ type: 'plan', plan }, { at: trip.date.getTime() });
  const saved = book.current();
  assert.deepEqual(saved.plan, plan);
  click('이 여정 저장');
  assert.deepEqual(book.current(), saved);
  assert.ok(root.find('산지 화물 운송 중'));
  assert.ok(!root.find('배송 맡기'));
  dispose();
});
