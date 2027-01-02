import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createGuide } from '../public/skywalks/guide.js';
import { createRental, PRICE } from '../public/beaches/rental.js';
import { frame, read } from '../public/beaches/places.js';
import { surfSpot } from '../public/beaches/plan.js';
import { BEAT } from '../public/beaches/waves.js';
import { mountNearby } from '../public/ui/nearby.js';
import { makeKit } from '../public/visit/kit.js';
import { interruptVisitors } from '../public/lib/visitor.js';
import { gameDay, nextGameDay, setGameDay } from '../public/lib/game-day.js';

const list = read(JSON.parse(fs.readFileSync(new URL('../public/data/country/beaches.json', import.meta.url))));
const beach = list.find(b => b.id === 'songjiho');
const before = [globalThis.__game, globalThis.__god, Date.now];
let date = Date.parse('2027-08-14T12:00:00+09:00');
const pos = { x: 0, y: 0, z: 0 };
const game = {
  st: { mode: 'walk', pos }, weather: { mode: 'clear' }, clockH: () => 12,
  manifest: { origin: { lat: 37, lon: 128, kx: 88000, kz: 111000 } },
};
try {
  globalThis.__game = game;
  Date.now = () => date;
  for (const id of ['beach', 'bridge']) {
    let won = 100000, charges = 0, saves = 0, messages = [], active = true;
    const price = id === 'beach' ? PRICE : 2000;
    globalThis.__god = { s: {}, sv() { saves++; } };
    game.toast = message => messages.push(message);
    let gate;
    game.ensureQuests = async () => {
      await gate;
      return { stats: () => ({ won }), addWon(n) { charges++; won += n; } };
    };
    const K = makeKit({ place: { id } });
    const rental = createRental({ K, b: beach, piece: () => active ? [0, 0] : null, hide() {} });
    const guide = createGuide(K, { len: 100, fee: price, form: true },
      { x: 0, z: 0, yaw: 0 }, [[0, 0, 3]]);
    const ask = () => {
      const out = [];
      if (id === 'beach') rental.near(0, 0, out);
      else guide.offers(0, 0, out);
      return out.find(o => o.label.includes('원')).run;
    };
    const buy = ask();
    const again = ask();
    await Promise.all([buy(), again(), buy()]);
    assert.equal(charges, 1, id);
    assert.equal(won, 100000 - price);
    assert.equal(saves, 1);
    await buy();
    assert.equal(charges, 1);
    date += 864e5;
    guide.step(1);
    messages = [];
    const cancel = async change => {
      const blocked = Promise.withResolvers();
      gate = blocked.promise;
      const payment = ask()();
      change();
      blocked.resolve();
      await payment;
      assert.deepEqual([charges, saves, messages.length], [1, 1, 0], id);
    };
    await cancel(() => { pos.x = 50; });
    pos.x = 0;
    await cancel(() => interruptVisitors(game.st));
    await cancel(() => { game.st.mode = 'drive'; });
    game.st.mode = 'walk';
    await cancel(() => { active = false; game.weather.mode = 'storm'; });
    active = true;
    game.weather.mode = 'clear';
    guide.step(1);
    await cancel(() => { date += 864e5; });
    guide.step(1);
    won = 0;
    await ask()();
    assert.equal(messages.length, 1);
    won = 100000;
    await ask()();
    assert.deepEqual([won, charges, saves], [100000 - price, 2, 2]);
    date += 864e5;
    guide.step(1);
    messages = [];
    {
      const blocked = Promise.withResolvers();
      gate = blocked.promise;
      const pending = ask()();
      rental.dispose();
      K.clear();
      blocked.resolve();
      await pending;
      assert.deepEqual([charges, saves, messages.length], [2, 2, 0]);
    }
  }
  // A cave pass is offered by the gate, including after a jump from the activities app.
  {
    const { createSite } = await import('../public/caves/site.js');
    const cave = JSON.parse(fs.readFileSync(new URL('../public/data/caves/caves.json', import.meta.url))).find(c => c.id === 'hwanseon');
    date = Date.parse('2027-06-12T12:00:00+09:00');
    let hour = 12, saves = 0;
    const charges = [], person = { uuid: 'a' }, here = { x: cave.gate.x, z: cave.gate.z };
    const st = { pos: here, mode: 'walk', activityTrip: {} };
    globalThis.__god = { s: {}, sv() { saves++; } };
    globalThis.__game = {
      st, clockH: () => hour, npc: { life: { n: person } },
      ensureQuests: async () => ({ stats: () => ({ won: 100000 }), addWon(n) { charges.push(n); } }),
    };
    const site = createSite({}, cave);
    const ask = () => { const out = []; site.near(here.x, here.z, out); return out[0]; };
    const stale = ask();
    person.uuid = 'b';
    await stale.run();
    assert.deepEqual(charges, [], 'do not charge another visitor');
    const away = ask().run();
    here.x += 6;
    await away;
    here.x -= 6;
    assert.deepEqual(charges, [], 'left the gate');
    const replaced = ask().run();
    st.activityTrip = {};
    await replaced;
    assert.deepEqual(charges, [], 'changed trips');
    const late = ask().run();
    hour = 23;
    await late;
    hour = 12;
    site.step(1);
    assert.deepEqual([charges, saves], [[], 0]);
    const ticket = ask();
    await Promise.all([ticket.run(), ask().run()]);
    await ticket.run();
    assert.deepEqual([charges, saves], [[-cave.fee], 1]);
    assert.match(ask().label, /들어가기/);
    const visit = h => { hour = h; site.step(1); return ask(); };
    visit(23);
    const later = visit(10);
    assert.match(later.label, /입장권/);
    await later.run();
    globalThis.__god.s = JSON.parse(JSON.stringify(globalThis.__god.s));
    assert.match(visit(12).label, /들어가기/, 'no second fee for the first day');
    visit(23);
    assert.match(visit(10).label, /들어가기/, 'tomorrow remains paid too');
    assert.deepEqual([charges, saves], [[-cave.fee, -cave.fee], 2]);
    site.dispose();
    globalThis.__game = game;
  }
  // A walk belongs to the same player at both ends. Staying on the deck
  // still opens the way out when the weather changes or a ticket expires.
  {
    const person = { uuid: 'a' }, p = { x: 0, y: 0, z: 0 }, st = { mode: 'walk', pos: p };
    const world = globalThis.__game = { ...game, st, npc: { life: { n: person } }, weather: {} };
    let saves = 0, fun = 0, xp = 0, lines = 0;
    globalThis.__god = { s: {}, sv() { saves++; } };
    world.life = { act(action) { assert.equal(action, 'fun'); fun++; } };
    world.toast = () => lines++;
    const K = makeKit({ place: { id: 'walk' } });
    K.reward = n => { xp += n; };
    const b = { ko: '다리', len: 100, form: true, fee: 0 };
    const guide = createGuide(K, b, { x: 0, z: 0, yaw: 0 }, [[0, 0, 3]]);
    const step = z => { p.z = z; assert.ok(guide.step(1, () => 0)); };
    const board = () => { const out = []; guide.offers(0, 0, out); return out.at(-1).run; };
    const old = board();
    person.uuid = 'b';
    await old();
    assert.equal(lines, 0, 'a board offer cannot follow a new visitor');
    const reading = board()();
    assert.equal(lines, 1);
    person.uuid = 'c';
    const again = board()();
    assert.equal(lines, 2, 'the new reader does not have to wait');

    step(-49);
    const interrupted = change => {
      step(0); change(); step(49);
      assert.deepEqual([fun, xp, saves], [0, 0, 0]);
      p.z = 52; guide.step(1);
      st.mode = 'walk'; world.weather = {}; b.fee = 0;
      step(-49);
    };
    interrupted(() => { person.uuid = 'd'; });
    interrupted(() => { st.tpFrom = [0, 0]; });
    interrupted(() => interruptVisitors(st));
    interrupted(() => { globalThis.__god.s = {}; });
    interrupted(() => { st.mode = 'fly'; });
    interrupted(() => { world.weather.mode = 'storm'; });
    interrupted(() => { b.fee = 2000; });
    step(0); step(49); step(49);
    assert.deepEqual([fun, xp, saves], [1, 20, 1]);
    step(0); step(-49);
    assert.deepEqual([fun, xp, saves], [2, 20, 1], 'fun on return, one daily entry');
    K.clear();
    await Promise.all([reading, again]);
    assert.equal(lines, 3, 'two first lines and one crossing notice');
    globalThis.__game = game;
  }

  // A free clock can already be on tomorrow while the real Korean date
  // stays put. Noon returns to the real date. Each day has its own pass.
  {
    date = Date.parse('2028-02-28T15:00:00+09:00');
    const real = Date.parse('2028-02-28') / 864e5;
    let hour = 12, charges = 0, rewards = 0;
    game.clockH = () => hour;
    globalThis.__god = { s: {}, sv() {} };
    game.ensureQuests = async () => ({ stats: () => ({ won: 100000 }), addWon(n) {
      assert.equal(n, -2000);
      charges++;
    } });
    const K = makeKit({ place: { id: 'bridge' } });
    K.reward = xp => { assert.equal(xp, 20); rewards++; };
    const guide = createGuide(K, { len: 100, fee: 2000, form: true },
      { x: 0, z: 0, yaw: 0 }, [[0, 0, 3]]);
    const visit = h => {
      hour = h;
      pos.z = 0;
      guide.step(1);
      const out = [];
      guide.offers(0, 0, out);
      return out.find(o => o.label.includes('원'))?.run;
    };
    const cross = () => {
      for (const z of [-49, 49, 0]) { pos.z = z; guide.step(1); }
    };
    const buy = visit(12);
    await buy();
    cross();
    assert.deepEqual(K.kept, { ticket: real, crossed: real });
    visit(23);
    await visit(1)();
    cross();
    assert.equal(guide.day.n, real + 1);
    globalThis.__god.s = JSON.parse(JSON.stringify(globalThis.__god.s));
    assert.equal(visit(12), undefined, 'no second ticket when returning to the real date');
    assert(!guide.closed);
    await buy();
    cross();
    visit(23);
    assert.equal(visit(1), undefined, 'the later ticket survives the earlier visit');
    assert(!guide.closed);
    cross();
    assert.deepEqual([charges, rewards], [2, 2]);

    date += 2 * 864e5;
    const fresh = visit(12);
    assert(guide.closed, 'no pass for an unpaid day');
    await fresh();
    cross();
    assert.deepEqual([charges, rewards], [3, 3]);
    assert.deepEqual(K.kept, { ticket: real + 2, crossed: real + 2 });
    K.clear();
  }

  // The activity list lands on sand near the surfing lane, away from the rack.
  game.clockH = () => 12;
  game.heightAt = game.surfaceAt = () => 0;
  pos.set = (x, y, z) => Object.assign(pos, { x, y, z });
  const tested = new Set();
  for (const b of list.filter(b => b.has('surf'))) {
    tested.add(b.id);
    let gate, charges = 0, draws = 0, ready = false;
    globalThis.__god = { s: {}, sv() {} };
    game.ensureQuests = async () => {
      await gate;
      return { stats: () => ({ won: PRICE }), addWon(n) { assert.equal(n, -PRICE); charges++; } };
    };
    const K = makeKit({ place: { id: b.id } });
    const place = (s, d) => {
      const f = frame(b, s);
      return { x: f.x + f.nx * d, z: f.z + f.nz * d, sea: Math.atan2(-f.nx, -f.nz) };
    };
    const water = { dry: false, surge: .5, gap: 0, beatAt: () => 0 };
    const at = place(surfSpot(b) + 5, 15);
    pos.set(at.x, 0, at.z);
    const v = { flag: 'green', t: { hour: 12 }, sun: { rise: 6, set: 18 }, sea: { wave: .6, wind: 3, temp: 18 }, weather: 'clear' };
    const rental = createRental({ K, b, place, env: { H: () => 0 }, water, now: () => v,
      piece: () => null, ready: () => ready, board() { draws++; }, hide() {} });
    const ask = () => {
      const out = [];
      rental.near(pos.x, pos.z, out);
      return out.find(o => o.quick);
    };
    game.st.activityTrip = null;
    assert(!ask());
    const trip = game.st.activityTrip = { id: b.id, close: () => Math.hypot(pos.x - at.x, pos.z - at.z) < 24 };
    assert(!ask(), 'no charge before the board mesh is ready');
    ready = true;
    trip.id = 'other';
    assert(!ask());
    trip.id = b.id;
    const buy = ask();
    assert(buy?.label.includes(PRICE.toLocaleString()), b.id + ' discloses the fee before payment');
    assert.deepEqual([buy.low, buy.d, buy.r], [-4, 0, 1]);
    pos.x += 25;
    assert(!ask());
    await buy.run();
    pos.x = at.x;
    for (const stop of [() => { v.flag = 'red'; }, () => { v.t.hour = 23; }, () => { water.dry = true; }, () => { v.sea.wave = 0; }]) {
      let open;
      gate = new Promise(resolve => { open = resolve; });
      const paying = ask().run();
      stop();
      open();
      await paying;
      const info = ask();
      assert(!info.label.includes(PRICE.toLocaleString()));
      v.flag = 'green'; v.t.hour = 12; v.sea.wave = .6; water.dry = false;
      await info.run(); // a report never turns into a purchase
      assert.equal(charges, 0);
      assert(!rental.ride);
    }
    let finish;
    gate = new Promise(resolve => { finish = resolve; });
    const away = buy.run();
    game.st.activityTrip = { ...trip };
    finish();
    await away;
    assert.equal(charges, 0, 'a new visit cancels the pending purchase');
    date += 864e5;
    game.st.activityTrip = trip;
    await buy.run();
    assert.equal(charges, 0, 'a previous day’s offer expired');
    // A move within the 24 m activity area can leave the button's
    // 1 m reach while the wallet is loading. Do not debit a stale offer.
    const loading = Promise.withResolvers();
    gate = loading.promise;
    const paying = ask().run();
    pos.x += 2;
    loading.resolve();
    await paying;
    assert(!rental.ride && charges === 0);
    pos.x = at.x;
    const offer = ask();
    await Promise.all([offer.run(), ask().run()]);
    assert.equal(charges, 1);
    assert.equal(rental.ride.s, surfSpot(b));
    assert(game.st.seat(.05));
    assert(game.st.swimP.board && draws === 1);
    game.st.seat(.05);
    game.st.mode = 'car';
    game.st.seat(.05);
    game.st.mode = 'walk';
    pos.set(at.x, 0, at.z);
    assert.equal(ask().label, K.L('서핑 시작'));
    // A paid pass bypasses daySale. Its queued launch still belongs
    // to the same visitor and spot, even after a trip back to that pin.
    const who = { uuid: 'rider' };
    game.npc = () => ({ life: { n: who } });
    const stale = async (change, restore = () => {}) => {
      const pending = ask();
      assert.equal(pending.label, K.L('서핑 시작'));
      change();
      await pending.run();
      assert(!rental.ride && !game.st.seat, b.id + ': the old start action expired');
      restore();
    };
    await stale(() => { who.uuid = 'other'; }, () => { who.uuid = 'rider'; });
    await stale(() => { globalThis.__god.s.visit[b.id] = { ...K.kept }; });
    await stale(() => interruptVisitors(game.st));
    await stale(() => { game.st.tpFrom = {}; });
    await stale(() => { pos.x += 2; }, () => { pos.x = at.x; });
    await stale(() => { ready = false; }, () => { ready = true; });
    await stale(() => { v.flag = 'red'; }, () => { v.flag = 'green'; });
    delete game.npc;
    // The city prompt shows one action. Keep paddling available and leave
    // the board with a deliberate pull back, even on the mobile stick (KeyS).
    const frames = n => { for (let i = 0; i < n && game.st.seat; i++) game.st.seat(.1); };
    game.keys = new Set(['KeyS']);
    await ask().run();
    frames(10);
    assert.equal(rental.ride.mode, 'out', b.id + ' ignores a key held while boarding');
    game.keys.clear(); frames(1);
    game.keys.add('KeyS'); frames(2);
    game.keys.add('KeyA'); frames(8);
    game.keys.clear(); frames(500);
    assert.equal(rental.ride.mode, 'wait', b.id + ' ignores taps and diagonal steering');
    game.keys.add('ArrowDown'); frames(6);
    assert.equal(rental.ride.mode, 'home');
    frames(520);
    assert(!rental.ride && !game.st.seat && !game.st.swimP);
    pos.set(at.x, 0, at.z);
    game.keys.clear(); await ask().run(); frames(1);
    game.keys.add('KeyS'); frames(6);
    assert.equal(rental.ride.mode, 'home');
    frames(100);
    assert(!game.st.seat);
    pos.set(at.x, 0, at.z);
    game.keys.clear(); await ask().run(); frames(500);
    const prompts = [];
    rental.near(pos.x, pos.z, prompts);
    prompts[0].run();
    assert.equal(rental.ride.mode, 'paddle', b.id + ' the first action still takes a wave');
    assert.equal(charges, 1, 'same-day pass starts another ride without paying');
    if (b.id === 'songjiho') {
      standOnWave(game, rental, water);
      interruptVisitors(game.st);
      frames(1);
      pos.set(at.x, 0, at.z);
      await ask().run(); frames(500);
      prompts[0].run();
      assert.equal(rental.ride.mode, 'wait', 'an earlier ride cannot paddle for a new one');
      assert.equal(charges, 1);
    }
    // Replay the last metre of a successful ride. Switch from a later
    // solo day to the real Korean date and back, restoring the saved visit.
    let awards = 0;
    K.reward = n => { assert.equal(n, 40); awards++; };
    const finishWave = () => {
      Object.assign(rental.ride, { mode: 'up', d: 4, metres: 12 });
      frames(1);
      assert.equal(rental.ride.mode, 'out');
      interruptVisitors(game.st);
      frames(1);
      assert(!rental.ride && !game.st.seat);
      pos.set(at.x, 0, at.z);
    };
    finishWave();
    const first = gameDay();
    assert.deepEqual([K.kept.board, K.kept.day], [first, first], 'keep ISO dates for older saves');
    const second = nextGameDay();
    await ask().run();
    finishWave();
    assert.deepEqual([charges, awards], [2, 2]);
    for (const online of [true, false]) {
      globalThis.__god.s = JSON.parse(JSON.stringify(globalThis.__god.s));
      if (online) game.online = { hour: 12 };
      else delete game.online;
      assert.equal(gameDay(), online ? first : second);
      const replay = ask();
      assert.equal(replay.label, K.L('서핑 시작'), b.id + ' keeps both paid days');
      await replay.run();
      finishWave();
      assert.deepEqual([charges, awards], [2, 2], 'one rental and one first wave per date');
    }
    const skipped = nextGameDay();
    nextGameDay();
    await ask().run();
    finishWave();
    assert.deepEqual([charges, awards], [3, 3]);
    setGameDay(skipped, true);
    assert(ask().label.includes(PRICE.toLocaleString()), 'an unvisited day is still unpaid');
    setGameDay(null, true);
    rental.dispose();
    K.clear();
  }
  for (const id of ['songjiho', 'gisamun', 'mangsang', 'yonghan', 'wolpo', 'namyeol']) assert(tested.has(id), id);
} finally {
  [globalThis.__game, globalThis.__god, Date.now] = before;
}
console.log('Daily board rental and bridge ticket charge once at the current counter');

// Hold the real action button across one 150 ms city scan on a moving board.
function standOnWave(game, rental, water) {
  const { st } = game, seat = st.seat;
  const offer = () => {
    const out = [];
    rental.near(st.pos.x, st.pos.z, out);
    return out[0];
  };
  let beat = 0;
  water.beatAt = () => beat;
  const step = () => { beat += BEAT * .05; assert(seat(.05)); };
  const paddling = offer();
  for (let i = 0; i < 200 && rental.ride.mode === 'paddle'; i++) step();
  assert.equal(rental.ride.mode, 'lift');
  paddling.run();
  assert.equal(rental.ride.mode, 'lift', 'a stale paddling prompt cannot stand up');
  const interact = { current: offer() };
  st.seat = () => true;
  interact.current.run();
  assert.equal(rental.ride.mode, 'lift', 'a replacement seat cancels the last ride control');
  st.seat = seat;
  const here = st.pos.x;
  st.pos.x += 45;
  interact.current.run();
  assert.equal(rental.ride.mode, 'lift', 'a previous tap cannot follow a jump before the next frame');
  st.pos.x = here;
  const el = () => ({ classList: { toggle() {} }, style: { setProperty() {} }, dataset: {},
    append() {}, matches: () => false, querySelector: () => ({}), setAttribute() {} });
  const nodes = { 'use-action': el(), 'use-list': el(), 'use-more': el() }, button = nodes['use-action'];
  const sign = { style: { display: 'block' }, childNodes: [{ textContent: interact.current.label }], click: () => interact.current.run() };
  const before = [globalThis.window, globalThis.document];
  try {
    globalThis.window = { addEventListener() {} };
    globalThis.document = { body: el(), createElement: el, addEventListener() {},
      getElementById: k => nodes[k], querySelector: k => k === '.ci-prompt' ? sign : null };
    const hud = mountNearby({ st, interact, map: {} });
    button.onpointerdown({ button: 0 });
    step(); step(); step();
    const next = offer();
    assert.equal(next.label, interact.current.label);
    assert(Math.hypot(next.x - interact.current.x, next.z - interact.current.z) > .01);
    interact.current = next;
    hud.update(.15); button.onpointerup(); button.onclick({ detail: 1 });
    assert.equal(rental.ride.mode, 'up', 'the same wave still accepts the tap after the scan');
  } finally { [globalThis.window, globalThis.document] = before; }
}
