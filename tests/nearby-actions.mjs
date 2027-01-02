// Validate the outdoor actions independently of WebGL and OS touch synthesis.
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import assert from 'node:assert/strict';
import { Quaternion, Vector3 } from 'three';
import { createSeat } from '../public/rides/everland/seat.js';
import { arrive } from '../public/ui/activity-arrival.js';
import { createSite } from '../public/visit/east/site.js';
import { startRide } from '../public/visit/east/ride.js';
import { interruptVisitors, visitor } from '../public/lib/visitor.js';
import { mountNearby, nearbyActions } from '../public/ui/nearby.js';

const calls = [], station = { labelName: 'Central' }, pos = new Vector3();
const game = {
  st: { pos, car: { pos: new Vector3(6, 0, 0) } }, fleet: { currentSpec: {} },
  interact: {}, npc: {}, cj: { nearest() { return this.nearCar; } }, toggleCar: () => calls.push('own'),
  subway: { nearestStation: station, nearestDist: 42, toggleModal: on => calls.push(on) },
};
const prompts = {};
const doc = { querySelector: key => prompts[key], getElementById: key => prompts[key] };
const read = () => nearbyActions(game, doc);
function prompt(id, label) {
  return prompts[id] = {
    childNodes: [{ nodeName: 'KBD', textContent: 'E' }, { textContent: label }],
    textContent: label, style: { display: 'block' }, click: () => calls.push(id),
  };
}

assert.deepEqual(read(), []);
const metro = prompt('seoul-metro-prompt', 'Central');
metro.querySelector = () => ({ textContent: station.labelName });
assert.equal(read()[0].text, 'Central');
read()[0].run();
assert.deepEqual(calls, [true]);
game.subway.nearestDist = 8;
game.interact.current = { kind: 'subway', s: station, x: 0, z: 0, d: 8 };
const city = prompt('.ci-prompt', '🚇 Enter Central');
assert.deepEqual(read().map(a => a.text), ['Enter Central', '노선도']);
game.interact.current.x++;
assert.equal(read()[0].target, station);
read()[0].run();
assert.equal(calls.at(-1), '.ci-prompt');
game.subway.nearestDist = 46;
city.style.display = 'none';
assert.deepEqual(read(), []);

game.st.car.pos.x = 3;
game.npc.nearest = { x: 1, z: 0 };
const npc = prompt('npc-prompt', 'Mina');
npc.childNodes.push({ classList: { contains: key => key === 'np-sub' }, textContent: 'Artist' });
assert.deepEqual(read().map(a => a.text), ['Mina', '차 타기']);
// F and tap must honour the chosen activity, even with a nearer pedestrian.
city.style.display = 'block';
game.interact.current = { kind: 'visit', x: 1.5, z: 0, d: 1.5, activity: true };
assert.equal(read()[0].id, 'city');
game.interact.current.activity = false;
assert.equal(read()[0].id, 'npc');
city.style.display = 'none';
read()[1].run();
assert.equal(calls.at(-1), 'own');
const car = prompt('cj-prompt', 'F  Enter car');
game.cj.nearCar = { motion: [0, 0, 0, 0, 2, 0, 0] };
const original = read()[1];
assert.equal(original.text, 'Enter car');
game.cj.nearCar = { motion: [0, 0, 0, 0, .5, 0, 0] };
original.run();
assert.equal(calls.at(-1), 'own', 'ignore delayed click on old vehicle');
read()[0].run();
assert.equal(calls.at(-1), 'cj-prompt');
car.style.display = 'none';
game.cj.busy = true;
assert.deepEqual(read().map(a => a.id), ['npc']);
// Hold a finger down across a re-scan of the same counter, or press
// F just as a free practice session changes to a paid opening.
{
  const el = () => ({ classList: { toggle() {}, contains: () => false }, style: { setProperty() {} }, dataset: {},
    append() {}, matches: () => false, querySelector: () => ({}), setAttribute() {} });
  const nodes = { 'use-action': el(), 'use-list': el(), 'use-more': el() };
  const button = nodes['use-action'], sign = { ...city, style: { display: 'block' } };
  globalThis.window = { addEventListener() {} };
  globalThis.document = { body: el(), createElement: el, addEventListener() {},
    getElementById: k => nodes[k], querySelector: k => k === '.ci-prompt' ? sign : null };
  const st = { pos, mode: 'walk' }, person = { uuid: 'first' };
  const g = { st, interact: {}, map: {}, npc: { life: { n: person } } };
  let paid = 0;
  function offer(free) {
    const label = free ? 'Practice' : '25,000';
    sign.childNodes = [{ textContent: label }];
    sign.click = () => { if (!free) paid++; };
    g.interact.current = { kind: 'visit', x: 0, z: 0, label, activity: true };
  }
  offer(true);
  const hud = mountNearby(g);
  offer(false);
  assert.ok(hud.use());
  assert.equal(paid, 0, 'F cannot accept a price that was not visible');
  assert.equal(button.title, '25,000');
  for (const interrupt of [() => { person.uuid = 'next'; }, () => { st.tpFrom = []; }, () => interruptVisitors(st)]) {
    button.onpointerdown({ button: 0 });
    interrupt();
    offer(false); hud.update(.15); button.onpointerup(); button.onclick({ detail: 1 });
    assert.equal(paid, 0, 'the new visitor did not press the button');
  }
  assert.ok(hud.use());
  assert.equal(paid, 1, 'fresh input works on the new visit');
  // City hides the used offer until the next scan. F must not switch
  // to a vehicle during that interval or during a ride with no prompts.
  const clear = () => { g.interact.current = null; sign.style.display = 'none'; };
  const seat = startRide({ G: () => g }, { doing: 'rod', place() {} });
  sign.click = clear;
  assert.ok(hud.use());
  assert.ok(hud.use(), 'a second F between fishing prompts must not call the car');
  let pulls = 0;
  sign.style.display = 'block';
  offer(true);
  sign.click = () => { pulls++; clear(); };
  hud.update(.16);
  assert.ok(hud.use());
  assert.equal(pulls, 1, 'the next fishing prompt still works');
  seat.stop();
  assert.equal(hud.use(), false, 'vehicle shortcut returns on foot');
  // A park ride owns F, but unlike a boat it cannot be left by map.
  const cycle = { on: false, left: 10 };
  g.keys = new Set();
  const ride = createSeat({
    THREE: { Vector3, Quaternion }, g: () => g, say() {}, pose() {}, now: () => cycle,
    park: { LENGTH: { train: 30 }, seats: { train: [0] }, isWay: () => true },
    ticket: { has: () => true, rider: () => visitor({ G: () => g }) }, riders: { taken: () => false }, gateOf: { train: pos },
    seat: () => ({ p: pos.clone(), q: new Quaternion() }),
  });
  sign.style.display = 'block';
  offer(false); hud.update(.16); button.onpointerdown({ button: 0 });
  await ride.board('train');
  button.onpointerup(); button.onclick({ detail: 1 });
  assert.equal(paid, 1, 'a ticket tap released after boarding cannot charge again');
  clear();
  assert.ok(st.seat && !st.seat.jump && hud.use(), 'a second F while waiting cannot call the car');
  g.keys.add('KeyW');
  assert.equal(st.seat(), false, 'moving before departure still gets off');
  g.keys.clear();
  assert.equal(hud.use(), false);
  await ride.board('train');
  cycle.on = true;
  st.airView.next();
  assert.ok(st.seat() && hud.use(), 'F in the outside view cannot interrupt a moving ride');
  ride.leave();
  assert.equal(hud.use(), false, 'a released park seat no longer holds F');
  // E clears the current offer immediately. While the wallet is loading a
  // second press must not switch to a car or the next person in the scan.
  const site = createSite({ G: () => g, place: { id: 'zip' }, onFoot: () => true }, { at: [pos.x, pos.z] });
  site.on = true;
  g.visit = { get: id => id === 'zip' && site };
  const trip = arrive(g, 'zip', 'Zip', pos);
  trip.select([{ quick: true, d: 0, r: 1, placeId: 'zip' }]);
  assert.equal(trip.preparing(), false);
  let finish;
  let timed = 0;
  await site.act(() => timed++, () => true);
  assert.equal(timed, 0, 'a timed activity waits for the calendar');
  const pending = site.act(() => new Promise(resolve => { finish = resolve; }));
  assert.ok(hud.use(), 'hold F while the transaction owns the action');
  assert.ok(trip.preparing(), 'do not switch to the carjacking shortcut while waiting');
  offer(false); sign.style.display = 'block';
  hud.update(.16);
  assert.ok(hud.use()); assert.equal(paid, 1, 'a fresh scan cannot take another payment');
  person.uuid = 'someone else';
  assert.ok(!trip.preparing(), 'another visitor is not locked');
  finish(); await pending;
  clear(); hud.update(.16);
  assert.equal(hud.use(), false);
  // A local jump can replace tpFrom before the new terrain is ready.
  const move = arrive(g, 'zip', 'Zip', pos);
  const target = { x: pos.x + 20, z: pos.z, r: 2, label: 'counter' };
  g.visit.get = () => ({ destination: () => target });
  g.teleport = (x, z, prepared, options) => new Promise(resolve => { st.tpFrom = []; options?.onMove?.(); finish = resolve; });
  const jump = move.select([]).run();
  assert.ok(hud.use(), 'F cannot call a car during the move to the sign');
  finish(false); await jump;
  assert.equal(hud.use(), false, 'a failed move releases control');
  // Caves and museums remove their offer while the room opens. Unlike a
  // zip line, they have no visit ID from which to read the busy state.
  let entries = 0, room;
  for (const interrupt of ['finish', 'cancel', 'leave']) {
    const visit = arrive(g, null, '환선굴', pos);
    const door = visit.select([{ kind: 'visit', x: pos.x, z: pos.z, d: 0, r: 6, label: '환선굴 바로 입장',
      run: () => new Promise(resolve => { entries++; finish = resolve; }) }]);
    sign.childNodes = [{ textContent: door.label }];
    sign.style.display = 'block';
    sign.click = () => { clear(); room = door.run(); };
    g.interact.current = { ...door, activity: true };
    hud.update(.16);
    const n = entries;
    assert.ok(hud.use());
    assert.equal(entries, n + 1);
    hud.update(.20);
    assert.ok(hud.use(), 'second F during admission cannot board a car');
    assert.ok(visit.pending(), 'E is also held until the door opens');
    const another = door.run();
    assert.equal(entries, n + 1, 'do not admit twice');
    if (interrupt === 'leave') {
      st.tpFrom = [];
      assert.ok(!visit.pending(), 'a map jump releases the previous entrance');
    }
    finish(interrupt === 'finish');
    await Promise.all([room, another]);
    assert.equal(visit.pending(), false);
    assert.equal(hud.use(), false, 'release the shortcut on success or cancellation');
  }
  g.st.activityTrip = { preparing: () => true };
  assert.ok(hud.use(), 'an early press cannot call a car before the activity prompt appears');
  g.st.activityTrip = null;
  assert.equal(hud.use(), false);
  // A crossing ends on the opposite quay, outside the app's arrival area.
  g.visit = { settling: true };
  assert.ok(hud.use(), 'F cannot summon a vehicle midway through paying on foot');
  offer(false); sign.style.display = 'block';
  hud.update(.16);
  assert.ok(hud.use());
  assert.equal(paid, 1, 'ignore another offer while paying the outward fare');
  g.visit.settling = false;
  clear(); hud.update(.16);
  assert.equal(hud.use(), false, 'ordinary F is restored ashore');
  // Route F through the actual shortcut, not just hud.use(): a vehicle
  // beside the door can otherwise intercept the displayed action.
  {
    const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
    const handlers = main.slice(main.indexOf('const kH = ['), main.indexOf('const keyActions ='));
    const toggle = main.slice(main.indexOf('function toggleCar('), main.indexOf('const syncP ='));
    const keyMap = JSON.parse(readFileSync(new URL('../data/shaders/streamer-shaders/index.json', import.meta.url), 'utf8')).ui.kMap;
    const log = [], coll = {}, car = { motion: [0,0,0,0,2.5,0,0] };
    const take = () => { log.push(st.mode === 'drive' ? 'exit' : 'car'); return true; };
    const R = { fleet: {}, cj: { nearCar: car, nearest: () => car, f: take } };
    g.cj = R.cj;
    g.streamer = { collider: coll };
    const press = runInNewContext(toggle + handlers + '\nkH[' + keyMap.indexOf('KeyF') + ']', {
      R, coll, st, exploration: { useNearby: hud.use }, triggerActionG() {}, phoneT() {},
      setMode() {}, streamer: {}, fleet: { board() { log.push('summon'); } },
    });
    nodes['cj-prompt'] = { style: { display: 'block' }, childNodes: [{ textContent: 'F  Car' }], click: take };
    sign.style.display = 'block';
    sign.childNodes = [{ textContent: 'Home' }];
    sign.click = () => log.push('door');
    g.interact.current = { kind: 'home', label: 'Home', d: 1 };
    press();
    assert.deepEqual(log, [], 'first F after a scan shows the home instead of calling the car');
    hud.update(.2);
    assert.equal(button.title, 'Home');
    press();
    button.onpointerdown({ button: 0 }); button.onpointerup(); button.onclick({ detail: 1 });
    assert.deepEqual(log, ['door', 'door'], 'F and tap both enter the home, even beside a parked bike');
    // The neighbours can have the same name and live on the same block.
    g.interact.current.homeId = 'hm-a';
    hud.update(.2);
    button.onpointerdown({ button: 0 });
    g.interact.current = { ...g.interact.current, homeId: 'hm-b' };
    hud.update(.2);
    button.onpointerup(); button.onclick({ detail: 1 });
    assert.equal(log.length, 2, 'a held tap is never transferred to a different home');
    button.onpointerdown({ button: 0 });
    g.interact.current = { ...g.interact.current };
    hud.update(.2);
    button.onpointerup(); button.onclick({ detail: 1 });
    assert.equal(log.pop(), 'door', 'a new scan of the same address keeps the tap');
    g.interact.current.d = 9;
    hud.update(.2);
    assert.equal(button.title, 'Car');
    press();
    assert.equal(log.pop(), 'car');
    // Walking up without an app pin, the 150 ms city scan can publish a
    // ticket before the 100 ms action button catches up. F must neither
    // take the old car nor purchase the unseen offer on that first press.
    for (const offer of [{kind:'ride'}, {kind:'gate', rideGate:true}, {kind:'place', placeId:'gate'}, {kind:'visit', board:{}}]) {
      clear();
      hud.update(.2);
      assert.equal(button.title, 'Car');
      sign.style.display = 'block';
      sign.childNodes = [{ textContent: 'Ticket' }];
      g.interact.current = { ...offer, label:'Ticket', d:1, x:0, z:0 };
      press();
      assert.equal(log.length, 2, offer.kind + ': old car and unseen price are off limits');
      assert.equal(button.title, 'Ticket');
      press();
      assert.equal(log.pop(), 'door');
      clear();
      sign.style.display = nodes['cj-prompt'].style.display = 'none';
      hud.update(.1);
      sign.style.display = 'block';
      g.interact.current = { ...offer, label:'Ticket', d:1, x:0, z:0 };
      assert.ok(hud.use(), offer.kind + ': a scan between keypresses cannot summon a car');
      assert.equal(log.length, 2);
      nodes['cj-prompt'].style.display = 'block';
    }
    clear();
    hud.update(.2);
    R.cj.nearest = () => ({ ...car });
    press(); // the vehicle changed before the next prompt scan
    R.cj.nearest = () => car;
    for (const veil of ['.ui-modal', '.ui-quiet', '.photo-mode']) {
      document.body.matches = selector => selector.includes(veil);
      press();
    }
    document.body.matches = () => false;
    assert.equal(log.length, 2, 'a stale or covered offer cannot board a different car');
    coll.airport = { inside: true, cabin: () => station };
    g.toggleCar = () => log.push('airport');
    press();
    assert.equal(log.pop(), 'airport');
    coll.airport = null;
    hud.update(.2);
    st.seat = { reservesKey: true };
    press();
    st.seat = null;
    assert.equal(log.length, 2, 'a newly reserved seat takes precedence over a stale vehicle offer');
    st.mode = 'drive';
    press();
    assert.equal(log.pop(), 'exit');
    st.mode = 'walk';
    clear();
    R.cj.nearCar = null;
    R.cj.f = () => false;
    hud.update(.2);
    press();
    assert.equal(log.pop(), 'summon', 'the ordinary vehicle shortcut remains available on an empty street');
  }
}
console.log('[PASS] Nearby actions, station options, priority and delayed activation');
