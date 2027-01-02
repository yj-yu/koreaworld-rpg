// Use the actual movement boundary. The phone charges at onMove, after the last
// ground and landmark loads but before the rest of the scenery. An aborted taxi must not move.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mock } from 'node:test';
import { runInNewContext } from 'node:vm';
import { interruptVisitors } from '../public/lib/visitor.js';
import { arrive as atActivity, requestActivity } from '../public/ui/activity-arrival.js';

const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
const code = main.slice(main.indexOf('let changingWorld ='), main.indexOf('\n// A place that is not on screen'));
const noop = () => {};
async function arrive(wait, action, subway = false) {
  const ac = new AbortController(), gate = Promise.withResolvers(), entered = Promise.withResolvers();
  const st = { mode: 'walk', flyVel: { set: noop } }, P = { x: 3, z: 8, set(x,y,z) { Object.assign(this, { x, y, z }); } };
  let paid = 0, stops = 0, checks = 0, valid;
  function hold(live) { valid = live; entered.resolve(); return gate.promise; }
  const ctx = {
    st, P, performance, console, R: { landmarks: { prepareFar: () => wait === 'skyline' ? hold() : undefined } },
    camera: {}, coll: {}, inCore: () => false,
    border: { needed: () => wait === 'border', travel: () => hold() },
    streamer: { groundReady: () => wait !== 'ground', ensureArrivalGround: () => hold(), update: noop },
    scene: { userData: { prepareCoast: (x,z,live) => wait === 'coast' ? hold(live) : null } },
    trip: { stop: () => stops++ }, autoFly: {}, fleet: { stowParachute: noop }, Mh: Math.hypot,
    settleArrival: noop, surfaceAt: noop, syncP: noop, velVec: { set: noop }, updateHud: noop,
    traffic: { onTeleport: noop }, zones: { update: noop }, quests: null, subway: {},
    ensureZones: () => wait === 'zones' ? hold() : undefined, ensureLandmarks: noop,
    landmarks: { update: noop }, clock: {}, map: { drawMini: noop },
  };
  const [go, next] = runInNewContext(code + '\n[teleport, () => ++travelId]', ctx);
  if (action === 'already') ac.abort();
  const train = { cancel() { st.metro = null; } };
  if (subway) st.metro = train;
  const request = subway && requestActivity({ st });
  const moving = go(20, 40, wait === 'coast', {
    signal: ac.signal, beforeRelease: request?.beforeRelease,
    beforeMove: () => { checks++; return request ? request.beforeMove() : action !== 'refuse'; },
    onMove: () => paid++,
  });
  if (wait) {
    await entered.promise;
    if (wait === 'skyline') assert.deepEqual([checks, paid, P.x, P.z], [0, 0, 3, 8], 'no travel while loading landmarks');
    if (subway) {
      interruptVisitors(st);
      if (action === 'transfer') st.metro = { ...train };
    }
    if (action === 'replace') next();
    else if (action === 'cancel') ac.abort();
    gate.resolve(true);
  }
  const result = await moving;
  if (subway) assert.equal(!!st.metro, !!action, 'only leave the originally selected train');
  const moved = !action || wait === 'zones';
  assert.deepEqual([P.x, P.z, !!st.tpFrom, paid], moved ? [20,40,true,1] : [3,8,false,0], [wait,action].join(' '));
  assert.equal(result === false, !!action);
  assert.equal(checks, +(moved || action === 'refuse'), 'only check the pass at actual departure');
  if (valid) assert.equal(valid(), !action, 'coast placement still belongs to this ride');
  if (action === 'already' || wait === 'border' && action) assert.equal(stops, 0);
}

await arrive('border', null, true);
await arrive('border', 'transfer', true);
await arrive(null, 'already');
await arrive('ground', 'refuse');
await arrive('skyline', 'refuse');
for (const wait of ['coast', 'ground', 'border', 'skyline', 'zones'])
  for (const action of ['cancel', 'replace', null]) await arrive(wait, action);
console.log('Taxi cancellation and supersession around ground, coast, landmarks and movement commit OK');

// The city scans every 150 ms. Revisit a loaded site between scans, while
// E could still talk to the previous citizen and F could summon a vehicle.
{
  const pos = { x: 3, z: 8 }, st = { pos, mode: 'walk' }, site = { on: true };
  const person = { uuid: 'first' }, notes = [];
  const g = { st, npc: { life: { n: person } }, visit: { get: () => site }, toast: s => notes.push(s) };
  const land = id => atActivity(g, id, id, pos);
  for (const id of ['surf', 'icefish', 'zip']) {
    const trip = land(id);
    assert.ok(trip.pending(), id + ' holds E until the first scan');
    assert.ok(trip.preparing(), id + ' holds F even when the site is ready');
    const action = { placeId: id, quick: true, d: 0, r: 1, run: assert.fail };
    assert.equal(trip.select([action]), action, 'the first offer needs no extra scan');
    assert.ok(!trip.pending() && !trip.preparing(), 'no automatic activation or input lock');
  }
  const empty = land('zip');
  assert.equal(empty.select([]), undefined, 'a ready but empty site is not loading');
  assert.ok(!empty.pending() && !empty.preparing());
  const step = land('surf');
  pos.x += 1.1;
  assert.ok(!step.pending() && !step.preparing(), 'walking away restores ordinary inputs');
  const swap = land('zip');
  person.uuid = 'next';
  assert.ok(!swap.pending() && !swap.preparing(), 'the new visitor is free to act');
  site.on = false;
  const cold = land('icefish'), wait = cold.select([]);
  assert.equal(wait.icon, '⌛');
  wait.run();
  assert.equal(notes.length, 1, 'the loading prompt still explains the wait');
  const hot = land('surf');
  site.on = true;
  const later = performance.now() + 15001, clock = mock.method(performance, 'now', () => later);
  try { assert.ok(!hot.pending() && !hot.preparing(), 'a missed scan cannot trap the player'); }
  finally { clock.mock.restore(); }
}

// A second scan is not guaranteed between a new choice and the last
// movement check. Keep the new trip and do not pause a different bike.
for (const change of ['walk', 'body', 'replace', 'bike', 'door', 'new', 'before', 'fall']) {
  const pos = { x: 3, z: 4 }, st = { pos, mode: 'walk', bike: true };
  let stops = 0, moves = 0;
  st.parkBike = () => { stops++; st.bike = false; return true; };
  const door = { x: 9, z: 4, r: 1, label: '문', pauseBike: true };
  const g = { st, visit: { get: () => ({ destination: () => door }) },
    async teleport(x, z, _, opts) {
      if (change === 'walk') pos.x += 40;
      if (change === 'body') g.npc = { life: { n: { uuid: 'new' } } };
      if (change === 'replace') atActivity(g, 'surf', 'surf', pos);
      if (change === 'bike') st.parkBike = () => { stops++; return true; };
      if (change === 'door') door.x += 10;
      if (change === 'new') requestActivity(g);
      if (change === 'fall') st.bike = false;
      if (opts.beforeMove() === false) return false;
      moves++;
    } };
  const trip = atActivity(g, 'dcc', 'DCC', pos);
  const step = trip.select([]);
  if (change === 'before') requestActivity(g);
  await step.run();
  assert.deepEqual([moves, stops, st.bike], [0, 0, change !== 'fall'], change);
  if (change === 'replace') assert.equal(st.activityTrip.id, 'surf');
}

// A visit from Activities waits for the skyline inside the normal search
// jump. A superseded visit may neither move the player nor enter recents.
{
  const { default: makeSearch } = await import('../public/app-ext/search.js');
  const { goThing } = await import('../public/ui/things-to-do.js');
  const element = () => ({ dataset: { k: 'recent' }, style: {}, classList: { toggle: noop, contains: () => false, remove: noop },
    addEventListener: noop, querySelector() { return this; }, querySelectorAll: () => [],
    previousElementSibling: {}, nextElementSibling: {}, setAttribute: noop, replaceChildren: noop });
  globalThis.document = { body: element(), getElementById: element, createElement: element };
  globalThis.window = {};
  globalThis.addEventListener = noop;
  for (const change of ['person', 'seat', 'walk', 'request', 'train', 'transfer', 'board', 'exit', 'second', 'none']) {
    const st = { mode: 'walk', pos: { x: 1, z: 2 } }, g = { st };
    const train = {};
    if (['train', 'transfer', 'exit', 'second'].includes(change)) st.metro = train;
    let records = 0, moves = 0;
    const { createSearchManager } = makeSearch({
      getSh: () => ({ ui: { srch: { ids: 'srch,inp,list,c,n,k,t' } } }), ldJ: () => [], svJ: () => records++,
    });
    const search = createSearchManager({
      st, manifest: { origin: { lat: 37.5665, lon: 126.978, kx: 88237.38, kz: 110950 } }, map: {},
      async teleport(x, z, name, lat, lon, opts) {
        assert.ok(opts.search && opts.approach);
        if (change === 'person') g.npc = { life: { n: { uuid: 'other' } } };
        if (change === 'seat') st.seat = () => true;
        if (change === 'walk') st.pos.x += 40;
        if (change === 'request') requestActivity(g);
        // An underground scan invalidates visits every time the surrounding
        // blocks stream. Keep the current train until the jump can release it.
        if (st.metro) interruptVisitors(st);
        if (change === 'transfer' || change === 'board') st.metro = {};
        if (change === 'exit') st.metro = null;
        if (opts.beforeRelease?.() === false) return false;
        assert.ok(!st.metro || st.metro === train, 'do not cancel a new train');
        st.metro = null;
        if (change === 'second') interruptVisitors(st);
        if (opts.beforeMove() === false) return false;
        st.pos = { x, z }; st.tpFrom = []; moves++;
        return true;
      },
    });
    g.ensureSearch = async () => search;
    const ok = await goThing(g, '전시 관람', ['벡스코', 35.1687, 129.1352, 'bexco']);
    const proceed = change === 'none' || change === 'train';
    assert.deepEqual([ok, moves, records, !!st.activityTrip], [proceed, +proceed, +proceed, proceed], change);
  }
}
