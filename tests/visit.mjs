// 집으로 찾아가기 (public/god/visit.js): 문을 열어 줄 확률(모형 추정), 관계, 늦은 시각, 공동현관, 영어 문구
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { OPEN, tie, opens, late, shared, TEXTS, NEAR, MIN, backList } from '../public/god/visit.js';

assert.ok(OPEN.knows > OPEN.met && OPEN.met > OPEN.stranger, 'people open more for those they know');
assert.ok(OPEN.stranger <= 0.3, 'strangers mostly get the intercom in a Korean city');
// 같은 사람, 같은 날에는 같은 결과 (다시 눌러 운을 바꿀 수 없다), 많은 사람에서 비율이 표의 값에 가깝다
assert.equal(opens('u1', '2026-12-19', 'stranger'), opens('u1', '2026-12-19', 'stranger'));
for (const k of Object.keys(OPEN)) {
  let y = 0; const N = 4000; for (let i = 0; i < N; i++) y += opens('c' + i, '2026-12-19', k);
  assert.ok(Math.abs(y / N - OPEN[k]) < 0.03, `${k} ${y / N}`);
}
const me = { uuid: 'me', rel: [['f1', 'f']] };
assert.equal(tie({ uuid: 'f1' }, me, false), 'knows');
assert.equal(tie({ uuid: 'x', rel: [['me', 'n']] }, me, false), 'knows');
assert.equal(tie({ uuid: 'me:fam:sp0' }, me, false), 'knows', 'own family');
assert.equal(tie({ uuid: 'y' }, me, true), 'met');
assert.equal(tie({ uuid: 'y' }, null, false), 'stranger');
assert.ok(late(23) && late(6.5) && !late(8) && !late(20));
assert.ok(shared('아파트') && shared('다세대주택') && shared('주택 이외의 거처') && !shared('단독주택'));
for (const k of Object.keys(TEXTS.TALK)) assert.ok(MIN[k] > 0 && MIN[k] <= 60, 'talk minutes ' + k);
assert.ok(MIN.lonely > MIN.busy);
assert.ok(NEAR >= 15 && NEAR <= 40);
// 영어: 화면에 나오는 모든 문구 (이름 자리 {n}은 {0}으로 바뀌어 번역된다)
const en = JSON.parse(fs.readFileSync('public/i18n/en.json', 'utf8'));
for (const t of Object.values(TEXTS.T)) assert.ok(en[t.replace('{n}', '{0}')], t);
for (const t of Object.values(TEXTS.TALK)) assert.ok(en[t.replace('{n}', '{0}')], t);
const src = fs.readFileSync('public/god/visit.js', 'utf8');
for (const m of src.matchAll(/trace\(n, '([^']+)'\)/g)) assert.ok(en[m[1]], m[1]);
const pf = JSON.parse(fs.readFileSync('public/data/phone-feed.json', 'utf8'));
assert.ok(en[pf.ui.gohome], 'feed gohome');
for (const k of ['door', 'apt']) { assert.ok(pf.nt?.[k]?.length >= 2, 'note posts ' + k); for (const t of pf.nt[k]) assert.ok(en[t], t); }
assert.ok(!/[\u2014\u2013\u00B7]/.test(src));
// 다시 온 날: 어제까지 도운 사람만, 최근 순, 식구(':' uuid) 빼고, 5명까지
const bs = { b: { a: [1, '2026-12-17'], b: [2, '2026-12-18'], c: [1, '2026-12-19'], 'd:fam:sp0': [1, '2026-12-18'], e: [1, '2026-12-10'], f: [1, '2026-12-11'], g: [1, '2026-12-12'], h: [1, '2026-12-13'] } };
assert.deepEqual(backList(bs, '2026-12-19'), ['b', 'a', 'h', 'g', 'f']);
assert.deepEqual(backList({}, '2026-12-19'), []);
assert.ok(en['마음이 버거움']);
// A choice can outlive the walk or the person who rang the bell.
// Use the real door and its payment callback with a delayed wallet.
{
  const pos = { x: 3, z: 0 }, target = { age: 40, uuid: 'next-door', anchors: { home: { lat: 37, lon: 127 } } };
  let tick, pending, charges = 0, xp = 0, elapsed = 0, card;
  const wallet = { addWon(w, opt) { if (w < 0) assert.equal(opt?.requireSave, true); charges -= w; return true; }, addXp(v) { xp += v; } };
  const n = { uuid: 'visitor' };
  const game = { st: { mode: 'walk', pos }, npc: { life: { n }, active: [], advClock(m) { elapsed += m; } },
    manifest: { origin: { lat: 37, lon: 127, kx: 90000, kz: 110000 } },
    ensureQuests: () => pending?.promise || Promise.resolve(wallet), clockH: () => 13 };
  const saved = new Map();
  const set = (key, value) => {
    saved.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  };
  set('window', globalThis);
  set('__god', { s: {}, sv() {} });
  set('__game', game);
  const blank = () => ({ setAttribute() {}, style: { setProperty() {} }, classList: { add() {}, remove() {} }, querySelector() { return this; }, remove() {} });
  set('document', { baseURI: 'file:///none/', getElementById() {}, querySelector() {}, createElement: blank, body: { appendChild(el) { card = el; } } });
  set('fetch', async () => { throw Error('offline'); });
  set('setInterval', fn => { tick = fn; return 1; });
  for (const key of ['addEventListener', 'removeEventListener', 'requestAnimationFrame', 'setTimeout']) set(key, () => 1);
  try {
    const { arm, kday, countHelp } = await import('../public/god/visit.js?door');
    const flush = () => new Promise(r => setImmediate(r));
    const offer = async (i = 1) => {
      card = null; const order = pending = Promise.withResolvers(); arm(target); tick();
      for (let i = 0; i < 20 && !card; i++) await flush();
      assert.match(card?.innerHTML || '', /귤/);
      const pick = card.onclick;
      pick({ target: { closest: () => ({ dataset: { i } }) } });
      return async () => { order.resolve(wallet); await flush(); };
    };
    // Leaving while the choice is open must also remove the keyboard shortcut.
    arm(target); tick();
    for (let i = 0; i < 20 && !card; i++) await flush();
    const firstCard = card;
    assert.match(firstCard?.innerHTML || '', /귤/);
    pos.x = NEAR + 1; tick(); pos.x = 3;
    firstCard.onclick({ target: { closest: () => ({ dataset: { i: 1 } }) } });
    await flush();
    assert.equal(charges, 0, 'stale choice after coming back');
    const moved = await offer();
    pos.x = NEAR + 1; await moved(); pos.x = 3;
    assert.equal(charges, 0, 'left before paying');
    const changed = await offer();
    game.npc.life.n = { uuid: 'other' }; await changed(); game.npc.life.n = n;
    assert.equal(charges, 0, 'a different citizen got the bill');
    const noLongerHome = await offer();
    game.npc.active.push({ npc: { ...target } }); await noLongerHome(); game.npc.active.pop();
    assert.deepEqual([charges, elapsed, xp], [0, 0, 0], 'the recipient is outside');
    assert.equal(__god.s.vt, undefined);
    const backLater = await offer();
    game.st.mode = 'drive'; tick(); game.st.mode = 'walk';
    await backLater();
    assert.equal(charges, 0, 'the walk already ended');
    const guest = await offer();
    game.npc.guestOnly = true; await guest(); game.npc.guestOnly = false;
    assert.equal(charges, 0, 'inside a different room');
    const falling = await offer();
    game.st.onGround = false; await falling(); game.st.onGround = true;
    assert.equal(charges, 0, 'no purchase in flight');
    const missed = await offer();
    game.npc.whereNow = () => ({ home: false });
    await missed(); delete game.npc.whereNow;
    assert.equal(charges, 0, 'the resident is at work');
    const out = await offer();
    game.npc.crowd = [{ npc: { ...target } }]; await out(); game.npc.crowd = [];
    assert.equal(charges, 0, 'the resident is in the street crowd');
    const shift = await offer();
    game.interact = { shopWorkers: () => new Set([target.uuid]) };
    await shift(); delete game.interact;
    assert.equal(charges, 0, 'still serving at the other counter');
    const full = await offer();
    __god.sv = () => false;
    await full();
    assert.deepEqual([charges, elapsed, xp], [0, 0, 0], 'visit storage full');
    assert.equal(__god.s.vt?.[target.uuid], undefined);
    assert.equal(__god.s.vs?.[target.uuid], undefined);
    const originalId = target.uuid;
    for (const letsIn of [false, true]) {
      let i = 0;
      while (opens('door-' + i, kday(), 'stranger') !== letsIn) i++;
      target.uuid = 'door-' + i;
      const failedRing = await offer(0); await failedRing();
      assert.deepEqual([elapsed, xp], [0, 0], 'a failed save cannot finish a visit');
      assert(!__god.s.vt && !__god.s.vn && !__god.s.vs && !__god.s.b);
    }
    target.uuid = originalId;
    __god.sv = () => true;
    const earlier = await offer();
    const stayed = await offer();
    await earlier();
    assert.equal(charges, 0, 'a newer offer replaced the old one');
    await stayed();
    assert.deepEqual([charges, elapsed, xp], [3000, 5, 20]);
    assert.deepEqual(__god.s.wd, { [kday()]: 1 }, 'an offline gift counts on the day it was saved');
    __god.s.w = { other: kday() };
    await countHelp(game, 'other');
    assert.equal(__god.s.wd[kday()], 1, 'already helped this neighbour by doing a wish');
    const { neighborUpdates } = await import('../public/phone/feed.js');
    const { addDays, gameNow } = await import('../public/lib/game-day.js');
    const next = addDays(kday(), 1);
    const u = target.uuid, v = __god.s.vt[u];
    assert(v[3] <= gameNow());
    assert.deepEqual(neighborUpdates(__god.s).notes, [[u, v]]);
    // Helping someone leaves both a trace and a bond. On the next game
    // day only a new story, never yesterday's trace, can replace the update.
    const state = { t: { [u]: [kday(), 'home'], other: [next, 'talk'] },
      b: { [u]: [1, kday()], other: [2, kday()], future: [2, addDays(next, 1)] } };
    assert.deepEqual(neighborUpdates(state, next).later, [[u, [1, kday()]]]);
    assert.deepEqual(neighborUpdates(state, kday()).later, []);
    assert.equal(state.t[u][1], 'home');
    const later = { vt: { ...__god.s.vt, a: [next, 'open'], b: [next, 'note', n.uuid] },
      rp: { last: [kday()], new: [next] }, sg: { old: [kday()], seen: [next] } };
    assert.deepEqual(neighborUpdates(later, next), {
      later: [], notes: [[u, v], ['b', later.vt.b]], ripples: [['new', [next]]], sightings: [['seen', [next]]],
    });
    assert.deepEqual(neighborUpdates(__god.s, addDays(next, 1)).notes, []);
    assert.deepEqual(__god.s.vt[target.uuid].slice(0, 3), [kday(), 'note', n.uuid]);
  } finally {
    for (const [key, desc] of saved) {
      if (desc) Object.defineProperty(globalThis, key, desc);
      else delete globalThis[key];
    }
  }
}
console.log('visit ok');
