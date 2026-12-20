import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const listeners = new Map(), intervals = new Set(), cards = [];
globalThis.window = globalThis;
globalThis.addEventListener = (name, handler) => listeners.set(name, handler);
globalThis.removeEventListener = name => listeners.delete(name);
globalThis.setInterval = fn => { intervals.add(fn); return fn; };
globalThis.clearInterval = fn => intervals.delete(fn);
globalThis.requestAnimationFrame = fn => fn();
globalThis.matchMedia = () => ({ matches: true });
globalThis.document = {
  baseURI: new URL('../public/', import.meta.url).href,
  body: { appendChild: bd => cards.push(bd.child), classList: { contains: () => false } },
  head: { appendChild() {} },
  createElement: () => ({
    buttons: [{}, {}], append(el) { this.child = el; },
    querySelectorAll() { return this.buttons; }, setAttribute() {}, remove() {},
    classList: { add() {}, remove() {} },
  }),
};
const { run } = await import('../public/npc/npc-spawn.js');
const data = k => JSON.parse(readFileSync(new URL('../public/data/npc/' + k + '.json', import.meta.url)));
const { citizens } = data('seoul-citizens'), { plans, plansRest } = data('routines');
const pool = data('spawn-pool').c;
for (const [u] of pool) {
  assert.ok(citizens.some(n => n.uuid === u));
  assert.ok(plans[u]?.length && plansRest[u]?.length);
}
const person = index => {
  const u = pool[index][0];
  return { ...citizens.find(n => n.uuid === u), plan: plans[u] };
};
const selected = person(0), other = person(1);
const pick = { u: selected.uuid, h: 12, hd: 0, lon: 0, lat: 0 };
function setup(found) {
  const calls = [], notices = [];
  const npc = {
    citizens: [other, selected], who: () => found,
    liveAs(n) { calls.push(n?.uuid); this.life = n ? { n } : null; },
  };
  const game = {
    ensureNpc: async () => npc, npc,
    manifest: { origin: { lon: 0, lat: 0, kx: 1, kz: 1 } },
    st: { pos: { x: 0, z: 0 } },
  };
  return { game, npc, calls, notices, start: ready => run(game, pick, msg => notices.push(msg), ready) };
}

// The citizen data can still be loading when navigation is requested.
// A transient failure can retry and a late result cannot pick a body.
{
  const { prepareLifeControls } = await import('../public/npc/npc-ui.js');
  const original = globalThis.fetch;
  let tries = 0, unblock, signal;
  const started = new Promise(resolve => { signal = resolve; });
  globalThis.fetch = async url => {
    if (url !== 'data/npc/life.json') return original(url);
    if (++tries === 1) throw Error('offline');
    signal();
    return { json: () => data('life') };
  };
  try {
    const first = prepareLifeControls();
    assert.equal(first, prepareLifeControls());
    await assert.rejects(first,/offline/);
    const f = setup(selected);
    // The real ensureNpc waits for the manager, not just for its JS module.
    const waitForModels = new Promise(resolve => { unblock = resolve; });
    f.game.ensureNpc = async () => { await waitForModels; return f.npc; };
    const opening = f.start(() => assert.fail('stale selection signalled ready'));
    await started;
    const [walking, nav, labels] = await prepareLifeControls();
    assert.equal(typeof walking.create,'function');
    assert.equal(typeof nav.walker,'function');
    assert.ok(labels.ap.btn[0]);
    assert.equal(tries,2);
    assert.deepEqual(f.calls,[]);
    f.npc.liveAs(other);
    unblock();
    await opening;
    assert.deepEqual(f.calls,[other.uuid]);
    assert.equal(cards.length,0);
  } finally {
    globalThis.fetch = original;
  }
}

// When the existing manager is already reachable its data may still be loading.
{
  const f = setup(selected);
  let unblock, reached;
  const pending = new Promise(resolve => { reached = resolve; });
  f.npc.readyPromise = new Promise(resolve => { unblock = resolve; });
  f.game.ensureNpc = async () => { reached(); return f.npc; };
  const opening = f.start(() => assert.fail('stale selection signalled ready'));
  await pending;
  await Promise.resolve();
  assert.deepEqual(f.calls, []);
  f.npc.liveAs(other);
  unblock();
  await opening;
  assert.deepEqual(f.calls, [other.uuid]);
  assert.equal(cards.length, 0);
}

// A missing schedule or stale lookup must never redirect the player to a different citizen.
for (const found of [null, other, { ...selected, plan: null }, { ...selected, plan: [] }]) {
  const f = setup(found);
  await f.start(() => assert.fail('invalid spawn signalled ready'));
  assert.deepEqual(f.calls, []);
  assert.equal(f.notices.length, 1);
  assert.equal(cards.length, 0);
}

// If the spawn script itself loads late, keep the life the player already chose.
{
  const f = setup(selected);
  f.npc.liveAs(other);
  await f.start(() => assert.fail('old spawn ran again'));
  assert.deepEqual(f.calls, [other.uuid]);
  assert.equal(cards.length, 0);
}

// A citizen chosen while the body moves to its activity spot (12th round: liveAs places the body) cancels the old card.
{
  const f = setup(selected), first = f.npc.liveAs.bind(f.npc);
  f.npc.liveAs = n => { first(n); if (n === selected) first(other); };
  await f.start(() => assert.fail('cancelled spawn signalled ready'));
  assert.deepEqual(f.calls, [selected.uuid, other.uuid]);
  assert.equal(cards.length, 0);
}

// A regional selection must resolve by its own id and reach the selected stop.
// The Seoul template is never a fallback when the regional roster is missing.
for (const valid of [false, true]) {
  const f = setup(selected);
  const n = { ...selected, uuid: 'national:area:' + selected.uuid };
  const transfers = [];
  f.npc.resolveCitizen = async id => {
    assert.equal(id, n.uuid);
    return valid ? n : selected;
  };
  f.game.safeTeleport = async (...args) => transfers.push(args);
  await run(f.game, { ...pick, u: n.uuid, lon: 129, lat: 35, stn: '부산' },
    msg => f.notices.push(msg), () => {
      assert.equal(f.npc.life.n, n);
      queueMicrotask(() => f.npc.liveAs(other));
    });
  assert.deepEqual(transfers, []); // 12차: 역 출구로 먼저 옮기지 않는다. liveAs가 그 시각 일과 자리로 옮긴다
  assert.deepEqual(f.calls, valid ? [n.uuid, other.uuid] : []);
  assert.equal(f.notices.length, valid ? 0 : 1);
}

// The handoff is complete before the cinematic. A switch while it loads cancels the old card.
{
  const f = setup(selected);
  let ready = 0;
  await f.start(() => {
    ready++;
    assert.equal(f.npc.life.n, selected);
    queueMicrotask(() => f.npc.liveAs(other));
  });
  assert.equal(ready, 1);
  assert.deepEqual(f.calls, [selected.uuid, other.uuid]);
  assert.equal(cards.length, 0);
}

// A returning player must still be able to click the minimap after the card.
{
  const f = setup(selected), media = globalThis.matchMedia;
  globalThis.matchMedia = () => ({ matches: false });
  f.game.ui = { settings: { guide: 1 } };
  f.game.renderer = { domElement: { requestPointerLock: () => assert.fail('unexpected mouse capture') } };
  try {
    await f.start();
    cards.pop().buttons[1].onclick();
  } finally {
    globalThis.matchMedia = media;
  }
}
for (const next of [other, selected, null]) {
  const f = setup(selected);
  await f.start();
  assert.equal(cards.length, 1);
  const card = cards.pop();
  assert.ok(card.innerHTML.includes(selected.displayName));
  if (next) f.npc.liveAs(next);
  card.buttons[1].onclick();
  assert.equal(f.npc.life?.n, next ?? undefined);
  assert.equal(listeners.size, 0);
  assert.equal(intervals.size, 0);
}
console.log('[PASS] Spawn identity, unavailable plans, handoff, stale and active citizen cards');

// Exercise the real drawer transition. A rejected target must not eject the active
// citizen, change their appearance, or clear the save used for the next session.
{
  // A real life also starts the one shared family clock in famout.js.
  // Wait for its callback before counting the transient introduction timers.
  const household = Promise.withResolvers(), track = globalThis.setInterval;
  globalThis.setInterval = (fn, ms) => {
    if (ms === 1000) household.resolve(fn);
    return track(fn);
  };
  const changed = [], possessed = Promise.withResolvers();
  globalThis.dispatchEvent = e => {
    if (e.type === 'koop:body') changed.push(e.detail.id);
    if (e.type === 'koop:act' && e.detail.fx === 'possess') possessed.resolve(e.detail);
  };
  document.getElementById = id => id === 'start' ? { addEventListener() {} } : null;
  globalThis.localStorage = {
    getItem(k) { return this[k] ?? null; }, setItem(k, v) { this[k] = String(v); }, removeItem(k) { delete this[k]; },
  };
  const applied = [], warnings = [];
  globalThis.__game = { avatar: { apply: p => applied.push(p) } };
  const { create } = await import('../public/npc/npc-ui.js');
  const S = { open: false };
  const remembered = { soc: 43, ene: 72, fun: 56, hun: 87, hyg: 65 };
  const ui = create({
    S, KEY: 'test', T: { soc: { tp: [] } }, ui: { ir: [], st: [], lv: {} },
    drawerEl: {}, NID: [], getKey() {}, el: () => ({}), esc: s => s, fmtTpl: s => s,
    toX: x => x, toZ: z => z, onToast: s => warnings.push(s),
    isKid: n => n.age < 18, effH: () => 12, cls() {},
    ldJ: key => key === 'seoulworld-rpg.needs.v1' ? { [selected.uuid]: { t: Date.now(), n: remembered } } : null,
  });
  const me = { ...selected, profile: { face: 1 } };
  // Cancel while the dynamic body module is loading. No temporary wallet swaps.
  const pending = ui.liveAs(me, 1);
  await ui.liveAs(null);
  await pending;
  assert.deepEqual(changed, []);
  const body = await import('../public/god/body.js');
  // Body selection must still reach the life module when the optional
  // psychology data is offline. Wait for the real asynchronous event.
  const fetchAsset = globalThis.fetch;
  let unavailable = false;
  globalThis.fetch = async url => {
    if (String(url).endsWith('/npc/stories.json')) return { json: async () => data('stories') };
    if (String(url).endsWith('/npc/psyche.json')) unavailable = true;
    throw Error('offline');
  };
  __game.life = {};
  try {
    await ui.liveAs(me, 1);
    const event = await possessed.promise;
    assert.ok(unavailable);
    assert.equal(event.t, '');
    assert.equal(event.quiet, true);
    assert.deepEqual(event.need, remembered);
    assert.notEqual(event.need, remembered, 'life must get a copy of stored needs');
  } finally {
    globalThis.fetch = fetchAsset;
    delete __game.life;
  }
  assert.equal(body.current(), me.uuid);
  assert.equal(ui.life?.n, me);
  const life = ui.life;
  for (const bad of [{ ...other, plan: null }, { ...other, plan: [] }, { ...other, age: 8 }, { ...other, uuid: 'x:fam:1' }]) {
    await ui.liveAs(bad, 1);
    assert.equal(ui.life === life, true, 'rejected switch lost the active citizen');
    assert.equal(localStorage['test.life'], me.uuid);
    assert.equal(S.simClockH, 12);
    assert.equal(applied.length, 1);
  }
  const write = localStorage.setItem;
  localStorage.setItem = function (k, v) {
    if (k === body.STORE) throw new DOMException('Full', 'QuotaExceededError');
    write.call(this, k, v);
  };
  await ui.liveAs({ ...other, profile: { face: 2 } }, 1);
  assert.equal(warnings.length, 1);
  assert.equal(ui.life.n, me);
  assert.equal(body.current(), me.uuid);
  assert.equal(localStorage['test.life'], me.uuid);
  assert.deepEqual(changed, [me.uuid]);
  assert.deepEqual(applied, [me.profile]);
  localStorage.setItem = write;
  await ui.liveAs(null);
  assert.equal(ui.life, null);
  assert.equal(localStorage['test.life'], undefined);
  assert.equal(body.current(), 'me');
  assert.deepEqual(changed, [me.uuid, 'me']);

  const family = await household.promise;
  globalThis.setInterval = track;
  assert.deepEqual([...intervals], [family]);
  // The city has already opened on its normal fallback while clothing is
  // delayed. Exercise the actual saved body, not a substitute chosen by a test.
  const npc = { who: () => me, liveAs: ui.liveAs, get life() { return ui.life; } };
  const game = Object.assign(__game, setup(me).game, { npc, ensureNpc: () => npc });
  const tick = () => new Promise(setImmediate);
  let release, ready = 0;
  game.avatar = { apply(p, save) {
    assert.equal(save, false);
    if (p === me.profile) return new Promise(resolve => { release = resolve; });
  } };
  const opening = run(game, pick, null, () => { ready++; });
  await tick();
  assert.equal(body.current(), me.uuid);
  assert.equal(localStorage['test.life'], me.uuid);
  assert.equal(ready, 0, 'the normal first frame still waits for the selected outfit');
  assert.equal(cards.length, 1, 'an open city still waits for clothing to show the citizen choice');
  const card = cards.pop();
  assert.ok(card.innerHTML.includes(me.displayName));
  card.buttons[1].onclick();
  await tick();
  assert.equal(body.current(), 'me');
  assert.equal(localStorage['test.life'], undefined);
  release(true);
  await opening;
  assert.equal(ready, 0, 'late clothing must not re-open a cancelled life');
  assert.equal(cards.length, 0);

  // A player who opened the phone first keeps control until they close it.
  // While waiting, a walk into town accepts the choice, and re-entering the
  // same citizen must never let the old card act on a new wallet.
  for (const action of ['close', 'walk', 'switch']) {
    const frames = [], raf = globalThis.requestAnimationFrame;
    globalThis.requestAnimationFrame = fn => frames.push(fn);
    let phone = true;
    document.getElementById = id => id === 'ph' ? { classList: { contains: () => phone } } : null;
    game.st.pos.x = 0;
    const start = run(game, pick, null, () => { ready++; });
    await tick();
    assert.equal(cards.length, 0);
    assert.equal(frames.length, 1);
    const life = ui.life;
    assert.deepEqual([...intervals], [family]);
    release(true);
    await tick();
    assert.equal(ready, 1);
    ready = 0;
    if (action === 'walk') game.st.pos.x = 31;
    if (action === 'switch') {
      await ui.liveAs(null);
      const again = ui.liveAs(me, 1);
      await tick();
      release(true);
      await again;
      assert.notEqual(ui.life, life);
    }
    phone = false;
    globalThis.requestAnimationFrame = raf;
    frames.shift()();
    await start;
    assert.equal(cards.length, action === 'close' ? 1 : 0);
    assert.equal(body.current(), me.uuid);
    if (cards.length) cards.pop().buttons[1].onclick();
    else await ui.liveAs(null);
    await tick();
    assert.equal(body.current(), 'me');
    assert.deepEqual([...intervals], [family], 'the family clock alone should remain');
  }
}
console.log('[PASS] Slow clothing, interrupted introductions and the phone preserve the committed life');
console.log('[PASS] Rejected switches preserve the active citizen, clock, appearance and save');
