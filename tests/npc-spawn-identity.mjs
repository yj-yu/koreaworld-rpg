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
const { citizens } = data('seoul-citizens'), routines = data('routines'), { plans, plansRest } = routines;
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

// The street and the wallet have distinct IDs. Only the issuing world
// can turn the wallet key back into this representative, even off tile.
{
  const { create } = await import('../public/npc/npc-sim.js');
  const cap = readFileSync(new URL('../public/data/citizens/capacity.bin',import.meta.url));
  const A = 'a'.repeat(32), B = 'b'.repeat(32);
  const agent = {id:44,archetype:0,activity:'shop',x:20,z:20,hx:60,hz:80,wx:5,wz:6,age:5};
  const reply = {id:44,archetype:{id:0},now:{act:'shop',x:20,z:20},home:[60,80],work:[5,6],age_band:{band:5}};
  let world = A, here = true, answer = reply, asks = 0;
  const feed = {
    communityId:()=>world, clock:()=>({hour:12}), agent:()=>here ? agent : null,
    async ask(id) { assert.equal(id,44); asks++; return answer; },
  };
  document.getElementById = id => id === 'sim-btn' ? {} : null;
  const sim = create(cap.buffer.slice(cap.byteOffset,cap.byteOffset+cap.byteLength),
    {sync:true,econ:false,nationsim:true,feed:()=>feed,toLL:()=>[37.55,126.98]});
  delete document.getElementById;
  const street = sim.nsAgent(44,1).npc, slot = sim.visitingId(street);
  assert.equal(slot,'nsim:44:1@'+A);
  async function resume(ok,u=slot) {
    const f = setup(street);
    f.npc.who = () => assert.fail('a matching street number is insufficient');
    f.npc.resolveCitizen = id => sim.resumeVisitor(id,[selected]);
    let ready = 0;
    await run(f.game,{...pick,u,cont:1},msg=>f.notices.push(msg),()=>ready++);
    assert.deepEqual(f.calls,ok ? [u] : []);
    assert.equal(ready,+ok);
    if (ok) {
      const n = f.npc.life.n;
      assert.equal(sim.visitingId(n),slot);
      assert.equal(n.streetId,'nsim:44:1');
      assert.equal(n.displayName,street.displayName);
      assert.equal(street.uuid,n.streetId);
      assert.notEqual(n,street);
    }
  }
  await resume(true);
  here = false;
  world = B;
  await resume(false);
  world = null;
  await resume(false);
  world = A;
  await resume(false,street.uuid);
  await resume(false,'nsim:044:1@'+A);
  assert.equal(asks,0);
  await resume(true);
  const { resumeRecord } = await import('../public/npc/resume-spot.js');
  const { resume: fromDeck } = await import('../public/npc/who-deck.js');
  const slotFor = n => fromDeck(resumeRecord({n,moving:{lat:37.55,lon:126.98}},null,{h:12}));
  here = true;
  answer = {...reply,ko_persona:{name:'김은하',age:39,sex:'여자',ksic16:'교육',ksco7:'사무'}};
  const primary = sim.nsAgent(44).npc, detailed = (await sim.nsTalk(44)).npc;
  const cardSlot = slotFor({...detailed,uuid:sim.visitingId(detailed)});
  assert.equal(cardSlot.nsCard,true);
  assert.ok(!JSON.stringify(cardSlot).includes('ko_persona'));
  const restored = await sim.resumeVisitor(cardSlot.u,[],cardSlot.nm,cardSlot.nsCard);
  assert.equal(restored.displayName,detailed.displayName);
  assert.equal(restored.occupation,detailed.occupation);
  assert.equal((await sim.resumeVisitor(cardSlot.u,[],cardSlot.nm)).displayName,detailed.displayName);
  here = false;
  const ordinary = await sim.resumeVisitor(cardSlot.u,[],primary.displayName,false);
  assert.equal(ordinary.displayName,primary.displayName);
  assert.equal(ordinary.occupation,primary.occupation);
  answer = null;
  assert.equal(await sim.resumeVisitor(cardSlot.u,[],cardSlot.nm,true),null);
  await resume(false);
  answer = {...reply,id:45};
  await resume(false);
  feed.ask = async () => { world = B; return reply; };
  await resume(false);
  sim.dispose();
  delete globalThis.__seoulsim;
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

// Let the real spawn wait on a visible loading layer without a 3D renderer.
// A frame runs all currently queued callbacks, then the promise continuations.
{
  const raf = globalThis.requestAnimationFrame, get = document.getElementById;
  const contains = document.body.classList.contains, tip = globalThis.__tipOnce;
  const frames = [], loading = { isConnected: true, style: {} };
  document.getElementById = id => id === 'loading' ? loading : null;
  globalThis.requestAnimationFrame = fn => frames.push(fn);
  const frame = async () => {
    for (const fn of frames.splice(0)) fn();
    await new Promise(resolve => setImmediate(resolve));
  };
  try {
    for (const action of ['drift', 'teleport', 'walk', 'stick', 'exit', 'inside', 'menu']) {
      const f = setup(selected), pos = f.game.st.pos;
      document.body.classList.contains = name => action === 'inside' && name === 'hm-in' && loading.style.display === 'none';
      loading.style.display = 'block';
      const pending = f.start();
      await frame();
      assert.ok(listeners.has('pointerdown'), 'spawn waiting for loading');
      pos.x = 40; pos.z = -16;
      await frame();
      assert.equal(cards.length, 0);
      loading.style.display = 'none';
      if (action === 'menu') {
        f.game.ui = { isOpen: true };
        await frame();
        assert.equal(cards.length, 0, 'do not cover an open menu');
        f.game.ui.isOpen = false;
      }
      if (action === 'exit') f.npc.liveAs(null);
      if (action === 'teleport') pos.z += 45;
      if (action === 'walk') listeners.get('keydown')({ code: 'KeyW' });
      if (action === 'stick') listeners.get('pointerdown')({ target: { closest: () => true } });
      await frame();
      await pending;
      const shown = action === 'drift' || action === 'menu';
      assert.equal(cards.length, shown ? 1 : 0, action);
      if (shown) {
        await frame();
        const card = cards.pop();
        for (const tick of intervals) tick();
        assert.equal(intervals.size, 1, 'card stays open at the settled position');
        if (action === 'menu') f.game.ui.isOpen = true;
        else pos.x += 31;
        for (const tick of intervals) tick();
        assert.equal(intervals.size, 0, 'leaving or opening the menu closes the card');
        assert.ok(card.innerHTML.includes(selected.displayName));
      }
      assert.equal(listeners.size, 0);
      assert.equal(frames.length, 0);
      f.npc.liveAs(null);
    }
  } finally {
    globalThis.requestAnimationFrame = raf;
    document.body.classList.contains = contains;
    if (tip === undefined) delete globalThis.__tipOnce;
    else globalThis.__tipOnce = tip;
    if (get) document.getElementById = get;
    else delete document.getElementById;
  }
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
  const changed = [], homeMeals = [], possessed = Promise.withResolvers();
  globalThis.dispatchEvent = e => {
    if (e.type === 'koop:body') changed.push(e.detail.id);
    if (e.type === 'koop:act' && e.detail.fx === 'eat') homeMeals.push(e.detail);
    if (e.type === 'koop:act' && e.detail.fx === 'possess') possessed.resolve(e.detail);
  };
  document.getElementById = id => id === 'start' ? { addEventListener() {} } : null;
  globalThis.localStorage = {
    getItem(k) { return this[k] ?? null; }, setItem(k, v) { this[k] = String(v); }, removeItem(k) { delete this[k]; },
  };
  const applied = [], warnings = [];
  globalThis.__game = { avatar: { apply: p => applied.push(p) } };
  const { create } = await import('../public/npc/npc-ui.js');
  const core = await import('../public/npc/core.js');
  const { attachRoutine, offDay } = await import('../public/npc/work-day.js');
  const night = attachRoutine(structuredClone(citizens.find(c => c.uuid === '054a0825e8e14fa5bd87c36117058d51')), routines);
  const { lat, lon } = night.anchors.home;
  const S = { open: false, active: [], speedMult: 1 };
  const st = { mode: 'walk', onGround: true, pos: { x: 0, y: 0, z: 0 } };
  const remembered = { soc: 43, ene: 72, fun: 56, hun: 87, hyg: 65 };
  const ui = create({
    ...core, S, st, KEY: 'test', T: { soc: { tp: [] } }, ui: { ir: [], st: [], lv: {}, ak: {} },
    drawerEl: {}, NID: [], NK: [], getKey() {}, el: () => ({}), esc: String,
    toX: x => (x - lon) * core.SEOUL_ORIGIN.kx, toZ: z => (lat - z) * core.SEOUL_ORIGIN.kz, toLL: () => [lat, lon],
    d2: (x, z, a, b) => Math.hypot(x - a, z - b), onToast: s => warnings.push(s),
    findAg() {}, getMem() {}, saveMem() {}, svJ() {}, effW() {},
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
  const game = Object.assign(__game, setup(me).game, { st, npc, ensureNpc: () => npc });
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
  // 27차 비평: 카드를 기다리는 동안 몇 걸음(3 m 넘게) 걸은 사람에게 늦은 카드를 띄우지 않는다
  for (const action of ['close', 'walk', 'nudge', 'switch']) {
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
    if (action === 'nudge') game.st.pos.x = 5;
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

  // Amsa-dong, 18:15 to sunrise. The 06:30 wage and 07:15 breakfast
  // both fall in the last frame. Deferring them used to show 142,100 won
  // spent instead of 16,400, even though the wallet eventually balanced.
  const charges = [], wages = [], frames = [], state = { won: 300000 };
  const wallet = {
    state,
    addWon(v) { state.won += v; charges.push(-v); return true; },
    addXp(_xp, v) { if (v) { state.won += v; wages.push(v); } return true; },
  };
  Object.assign(game, { life: { state: {} }, ensureQuests: async () => wallet });
  const now = Date.now, raf = globalThis.requestAnimationFrame;
  try {
    Date.now = () => Date.parse('2027-01-04T12:00:00+09:00');
    globalThis.requestAnimationFrame = f => frames.push(f);
    await ui.liveAs(night, 1, 18.25);
    ui.lifeStep(0, 0, 0);
    const pinned = ui.life.sg = { key: '11lunch_local', s: { name: '어제 식당', held: 1 } };
    ui.lifeStep(0, 0, 0);
    assert.equal(ui.life.sg, pinned, 'keep the same destination through this day');
    await tick();
    // 33차 비평: 시계 한 번은 다음에 집을 나설 일과 30분 전에 멈추고, 밤 근무는 한 번 더 눌러야 통째로 넘긴다.
    // 19:30(운동 전), 21:15(출근길 전), 22:00(근무 전), 근무 확인, 06:30(퇴근), 07:15(해 뜰 무렵) 순서다.
    const w0 = warnings.length, stops = [];
    for (let k = 0; k < 8 && S.simClockH !== 7.25; k++) {
      assert.equal(ui.skipBand(), 1);
      for (let i = 0; frames.length && i < 120; i++) { await tick(); frames.shift()(); }
      assert.equal(frames.length, 0, 'each skip must finish');
      await tick();
      stops.push(S.simClockH);
    }
    assert.deepEqual(stops, [19.5, 21.25, 22, 22, 6.5, 7.25]);
    assert.ok(warnings.slice(w0).some(s => s.includes('근무(06:30까지)를 통째로 넘길까요')), 'the night shift needs its own tap');
    assert.ok(warnings.slice(w0).some(s => s.includes('다음: 22:30')), 'the stop names the shift ahead');
    assert.notEqual(ui.life.sg, pinned, 'the same lunch slot tomorrow must recheck weekly closures');
    const days = warnings.slice(w0).filter(s => s.includes('앞당겼어요')), summary = days.join(' '), reported = state.won;
    await tick();
    assert.equal(S.simClockH, 7.25);
    const dayCost = body.dailyHousing(night, 300000, Date.parse('2027-01-04T12:00:00+09:00'));
    assert.ok(dayCost > 5000 && dayCost < 20000, 'a day of housing costs: ' + dayCost);
    assert.deepEqual(charges, [3000, dayCost, 3000]);
    assert.equal(homeMeals.filter(e => e.fullMeal).length, 2, 'both skipped home meals fill hunger without a second effect');
    assert.equal(wages.length, 2);
    const earned = wages[0] + wages[1], spent = 6000 + dayCost;
    assert.equal(state.won, 300000 + earned - spent);
    assert.ok(summary.includes('번 돈 +' + earned.toLocaleString() + '원'), summary);
    const sum = re => days.reduce((a, d) => a + +((d.match(re) || [, '0'])[1].replace(/,/g, '')), 0);
    assert.equal(sum(/쓴 돈 ([\d,]+)원/), spent, summary);
    assert.equal(sum(/집밥 (\d+)끼/), 2, summary);
    assert.equal(reported, state.won, 'nothing may post after the summary');

    // 자정 정산이 마지막 프레임보다 늦어도 같은 하루에 포함된다.
    await ui.liveAs(null);
    await ui.liveAs(night, 1, 23);
    ui.lifeStep(0, 0, 0);
    await tick();
    const housing = Promise.withResolvers();
    game.ensureQuests = () => housing.promise;
    charges.length = 0;
    const summaries = () => warnings.filter(s => s.includes('앞당겼어요'));
    const before = summaries().length;
    assert.equal(ui.skipBand(), 1); // 근무 중: 통째로 넘길지 먼저 묻는다
    assert.equal(frames.length, 0);
    assert.equal(ui.skipBand(), 1);
    for (let i = 0; frames.length && i < 120; i++) { await tick(); frames.shift()(); }
    assert.equal(frames.length, 0);
    await tick();
    assert.equal(S.simClockH, 6.5);
    assert.equal(summaries().length, before, 'wait for the outstanding housing payment');
    assert.deepEqual(charges, []);
    assert.equal(ui.skipBand(), 1);
    assert.equal(frames.length, 0, 'ignore a second skip while settling the first');
    housing.resolve(wallet);
    await tick();
    assert.deepEqual(charges, [dayCost]);
    assert.equal(summaries().length, before + 1);
    assert.ok(summaries().at(-1).includes('쓴 돈 ' + dayCost.toLocaleString() + '원'));
    game.ensureQuests = async () => wallet;

    // 식당에서 직접 결제한 직후 시간을 넘겨도 12:30에 집밥을 다시 사지 않는다.
    const diner = attachRoutine(structuredClone(citizens.find(c => c.uuid === '016f4231c7174896ac75720ce874aa11')), routines);
    assert.ok(diner.plan.some(b => b[0] === 11.75 && b[1] === 13 && b[2] === 'lunch_local'));
    await ui.liveAs(diner, 1, 11.85);
    charges.length = 0;
    st.pos.x = (diner.anchors.shelter.lon - lon) * core.SEOUL_ORIGIN.kx;
    st.pos.z = (lat - diner.anchors.shelter.lat) * core.SEOUL_ORIGIN.kz;
    ui.lifeStep(0, st.pos.x, st.pos.z);
    wallet.addWon(-9000);
    ui.life.manual('food', ['김치찌개 백반'], '식당', 9000);
    assert.ok(ui.life.done.has('11.75lunch_local'));
    assert.equal(ui.skipBand(), 1);
    for (let i = 0; frames.length && i < 120; i++) { await tick(); frames.shift()(); }
    assert.ok(S.simClockH > 13);
    assert.equal(charges.filter(v => v === 9000).length, 1);
    assert.ok(!charges.includes(3000), 'no fallback lunch after a paid meal');

    // 김승익은 18:20에 귀가하고 18:45에 저녁을 먹는다. 점심을 거른 날에도 귀가하자마자 한 끼 더 청구하지 않는다.
    const worker = attachRoutine(structuredClone(citizens.find(c => c.uuid === '046fc221ea2f4f38b0e00bd3d5b97d58')), routines);
    await ui.liveAs(worker, 1, 12.5);
    charges.length = 0;
    const visit = async (h, place) => {
      const a = worker.anchors[place];
      st.pos.x = (a.lon - lon) * core.SEOUL_ORIGIN.kx;
      st.pos.z = (lat - a.lat) * core.SEOUL_ORIGIN.kz;
      S.simClockH = h;
      ui.lifeStep(0, st.pos.x, st.pos.z);
      await tick();
    };
    await visit(12.5, 'work');
    await visit(13.25, 'work');
    await visit(18.4, 'home');
    assert.deepEqual(charges, [], 'wait for the imminent home dinner');
    await visit(18.75, 'shelter');
    listeners.get('koop:act')({ detail: { fx: 'talk' } });
    await visit(18.9, 'home');
    await visit(19.5, 'home');
    assert.deepEqual(charges, [3000], 'one meal covers a late return');
    assert.equal(homeMeals.at(-1).fullMeal, true, 'returning for dinner has the same hunger effect as skipping');

    // 저녁을 놓치면 귀가 때 한 번만 차린다. 실제 외식 영수증이 있으면 그 끼니를 다시 사지 않는다.
    for (const paid of [false, true]) {
      await ui.liveAs(null);
      delete game.life.state.autoOrders;
      await ui.liveAs(worker, 1, 18.75);
      charges.length = 0;
      await visit(18.75, 'shelter');
      ui.life.manual('cafe', ['아메리카노'], '카페', 3800);
      assert.ok(!ui.life.done.has('18.75dinner_local'));
      if (paid) {
        wallet.addWon(-9000);
        ui.life.manual('food', ['김치찌개 백반'], '식당', 9000);
        assert.ok(ui.life.done.has('18.75dinner_local'));
      }
      await visit(19.5, 'home');
      await visit(19.6, 'home');
      assert.deepEqual(charges, paid ? [9000] : [3000]);
    }

    // 강강민의 평일 휴무. 점심을 집에서 먹고 장을 보는 12:15~16:30에 식당값을 청구하지 않는다.
    Date.now = () => Date.parse('2027-01-08T12:00:00+09:00');
    const rest = attachRoutine(structuredClone(citizens.find(c => c.uuid === '009f15a42537445ab7fad126081390f1')), routines);
    rest.plan = offDay(rest, '2027-01-08');
    // 33차 비평: 집을 나설 일과(15:00 장보기) 30분 전에 한 번 멈추므로 두 번 누른다.
    const skipLunch = async (citizen, at, taps = 1, until = 0) => {
      await ui.liveAs(citizen, 1, at);
      charges.length = homeMeals.length = 0;
      st.pos.x = (citizen.anchors.home.lon - lon) * core.SEOUL_ORIGIN.kx;
      st.pos.z = (lat - citizen.anchors.home.lat) * core.SEOUL_ORIGIN.kz;
      ui.lifeStep(0, st.pos.x, st.pos.z);
      await tick();
      const w0 = warnings.length;
      for (let k = 0; k < taps || (S.simClockH < until && k < 6); k++) {
        const c0 = warnings.length;
        assert.equal(ui.skipBand(), 1);
        if (warnings.slice(c0).some(w => w.includes('통째로 넘길까요'))) assert.equal(ui.skipBand(), 1); // 근무 중이면 확인 한 번 더
        for (let i = 0; frames.length && i < 120; i++) { await tick(); frames.shift()(); }
        assert.equal(frames.length, 0);
        await tick();
      }
      return warnings.slice(w0).join(' ');
    };
    const restLog = await skipLunch(rest, 12.25, 2);
    assert.ok(restLog.includes('다음: 15:00'), restLog);
    assert.deepEqual(charges, [3000, 12000], 'a home lunch and one shopping trip');
    assert.ok(restLog.includes('집밥 1끼'));
    assert.equal(homeMeals.filter(e => e.fullMeal).length, 1);

    // 12:20에서 15분씩 넘기면 12:30과 12:35 점심이 같은 틱에 처리된다.
    // 15:30에 3시간이 지난 첫 경우만 간식 값이 든다. 대체 점심은 12:30에 먹는다.
    const { plannedMeal } = await import('../public/npc/daily-life.js');
    const friday = citizens.map(c => attachRoutine(structuredClone(c), routines));
    for (const c of friday) c.plan = offDay(c, '2027-01-08') || c.planW;
    for (const [minute, price, snacks] of [[30, 9000, 1], [35, 9000, 0], [null, 3000, 1]]) {
      const who = friday.find(n => minute == null ? !plannedMeal(n.plan, 12.5)
        : n.plan.some(r => r[6] === 'work_lunch' && Math.round(r[0] * 60) === 720 + minute));
      assert.ok(who);
      await skipLunch(who, 12 + 20 / 60, 1, 15.6); // 간식 판정(15:30)까지 넘긴다
      assert.equal(charges.filter(v => v === price).length, 1, who.displayName);
      assert.equal(charges.filter(v => v === 2000).length, snacks, who.displayName);
    }
  } finally {
    Date.now = now;
    if (raf === undefined) delete globalThis.requestAnimationFrame;
    else globalThis.requestAnimationFrame = raf;
    await ui.liveAs(null);
  }
}
console.log('[PASS] Slow clothing, interrupted introductions and the phone preserve the committed life');
{ // ahead(): what run() waits for, behind the start screen. It never moves or changes anyone, a failure does not end it, a press does.
  const { ahead } = await import('../public/npc/npc-spawn.js');
  const seen = [], bs = { u: 'x' }, G = { ensureNpc: async () => { seen.push('npc'); throw Error('offline'); }, npc: { liveAs: () => assert.fail('nobody is entered') }, teleport: () => assert.fail('nobody is moved') };
  const warn = console.warn; console.warn = () => {};
  let pressed = false;
  try {
    await ahead(G, bs, { avatar: async () => ({ preload: async () => {} }), places: [async () => seen.push('zones'), async () => { seen.push('landmarks'); pressed = true; }, async () => seen.push('late')] }, () => pressed);
  } finally { console.warn = warn; }
  assert.deepEqual(seen, ['npc', 'zones', 'landmarks']);
}
console.log('[PASS] Rejected switches preserve the active citizen, clock, appearance and save');
