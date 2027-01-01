// Validate the outdoor actions independently of WebGL and OS touch synthesis.
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { arrive } from '../public/ui/activity-arrival.js';
import { createSite } from '../public/visit/east/site.js';
import { startRide } from '../public/visit/east/ride.js';
import { interruptVisitors } from '../public/lib/visitor.js';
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
  const el = () => ({ classList: { toggle() {} }, style: { setProperty() {} }, dataset: {},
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
}
console.log('[PASS] Nearby actions, station options, priority and delayed activation');
