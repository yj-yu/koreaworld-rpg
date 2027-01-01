// The frame loop stops in a hidden tab, but the ride timetable follows Date.now().
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setImmediate as tick } from 'node:timers/promises';
import * as THREE from 'three';
import { interruptVisitors } from '../public/lib/visitor.js';
import { createRides } from '../public/rides/index.js';

const old = ['__game','localStorage','dispatchEvent','matchMedia','fetch'].map(k => [k,Object.getOwnPropertyDescriptor(globalThis,k)]);
const real = Date.now, scene = new THREE.Scene(), pos = new THREE.Vector3(), person = new THREE.Object3D();
const st = { pos, mode: 'walk', camPitch: .1, camYaw: 0, camDist: 5, onGround: true };
const providers = [], bills = [], events = [];
const game = globalThis.__game = {
  manifest: JSON.parse(readFileSync('public/chunks/manifest.json')), st, keys: new Set(), heightAt: () => 70,
  getPerson: () => person, streetlights: { glow: 1, areaFronts: new Map() },
  interact: { register: p => providers.push(p) },
  ensureQuests: async () => ({ stats: () => ({ won: 1e6 }), addWon: n => bills.push(n) }),
};
Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw Error('private'); } });
globalThis.fetch = async url => new Response(readFileSync('public/' + url));
globalThis.matchMedia = () => ({ matches: false });
globalThis.dispatchEvent = event => events.push(event.detail.fx);
let ms = Date.UTC(2026,11,26,3);
Date.now = () => ms;

const manager = createRides({ THREE, scene, assetUrl: p => p });
const step = () => manager.update(1 / 60, pos);
try {
  step();
  for (const p of manager.parks) {
    game.clockH = 2; pos.set(p.place[0], 70, p.place[1]); step();
    const limit = performance.now() + 5000;
    while (!p.live) { assert.ok(performance.now() < limit, p.name); await tick(); }
    step();
    // Some parks build their gates on the terrain after the first update.
    // Keep stepping like the game until the ride mesh is ready for input.
    while (p.live.mesh?.visible === false) { assert.ok(performance.now() < limit, p.name); await tick(); step(); }
    const live = p.live, gate = live.gates?.[0];
    if (gate) pos.set(gate.x, gate.y, gate.z);
    else {
      const { DOORS } = await import('../public/rides/magic-island.js');
      const [x, z] = DOORS[0], doors = [];
      pos.set(live.X + x, live.Y + 3, live.Z + z); step();
      providers[0].near(pos.x, pos.z, doors);
      const entrance = doors.find(o => o.rideGate);
      assert.ok(entrance?.kind === 'gate' && entrance.label.includes('종합이용권'));
      const spot = pos.clone(), paid = bills.length;
      interruptVisitors(st);
      await entrance.run();
      assert.ok(pos.equals(spot) && bills.length === paid, 'expired bridge entrance');
      pos.set(live.X + 57.55, live.Y + 2, live.Z + 51.2);
    }
    step();
    const origin = pos.clone(), n = bills.length;
    // A loader error must not issue a fake day pass. Retry the same
    // live ride below with a real wallet, then reuse the paid pass.
    const wallet = game.ensureQuests, offers = [];
    game.ensureQuests = async () => { throw Error('wallet unavailable'); };
    providers[0].near(pos.x, pos.z, offers);
    await offers.find(x => x.kind === 'ride').run();
    assert.ok(!st.seat, 'a failed payment did not start a ride');
    assert.equal(bills.length, n);
    game.ensureQuests = wallet;
    // The ticket desk did not move, but another citizen now sees this control.
    const visitor = { life: { n: { uuid: 'one' } } };
    game.npc = () => visitor;
    const offer = () => {
      const out = []; providers[0].near(pos.x, pos.z, out);
      return out.find(x => x.kind === 'ride');
    };
    const stale = offer();
    visitor.life.n.uuid = 'two';
    await stale.run();
    assert.ok(!st.seat && bills.length === n, p.name + ' stale ticket');
    // Metro travel can put the same citizen back at the same gate before payment.
    const wait = Promise.withResolvers();
    game.ensureQuests = () => wait.promise;
    const sale = offer().run();
    interruptVisitors(st);
    wait.resolve(await wallet()); await sale;
    assert.ok(!st.seat && bills.length === n, p.name + ' interrupted fare');
    game.ensureQuests = wallet;
    const board = async () => {
      const gate = offer(), first = bills.length === n;
      await gate.run();
      // The after-hours launch costs the same day pass as a normal boarding.
      if (first) assert.ok(gate.label.includes('종합이용권 ' + (-bills[n]).toLocaleString() + '원'), p.name);
      else assert.ok(!gate.label.includes('종합이용권'), p.name);
      assert.ok(st.seat && st.airView && !person.visible, p.name);
      return (live.player || live).ride.kind;
    };
    function landed() {
      const seat = st.seat;
      assert.equal(seat(), false, p.name); assert.equal(seat(), false, p.name);
      assert.ok(!st.seat && !st.airView && person.visible && pos.equals(origin), p.name);
      assert.equal(st.camDist, 5);
    }
    // The entire after-hours run passed while the tab was hidden, including its five-second countdown.
    const kind = await board(), before = events.length;
    ms += 600000;
    assert.ok(live.now(kind).shut);
    landed(); assert.equal(events.length, before);

    // Miss the end and the next boarding interval during a daytime run.
    game.clockH = 14;
    const advance = k => { ms += Math.ceil(live.now(k).left * 1000) + 1000; };
    if (live.now(kind).on) advance(kind);
    const k = await board();
    advance(k); assert.ok(live.now(k).on && st.seat());
    const count = events.length;
    advance(k); advance(k); assert.ok(live.now(k).on);
    landed(); assert.equal(events.length, count + 1);

    // Closing while still waiting for departure must release the seat without granting a ride.
    if (live.now(kind).on) advance(kind);
    await board(); game.clockH = 23; landed();
    assert.equal(events.length, count + 1); assert.equal(bills.length, n + 1);

    // A valid pass bypasses the wallet, but the seat still belongs to its rider.
    game.clockH = 2;
    await board(); ms += 6000;
    assert.ok(st.seat() && (live.player || live).ride.went, p.name);
    const last = st.seat, at = pos.clone();
    visitor.life.n.uuid = 'three'; st.camDist = 7;
    ms += 600000;
    assert.equal(last(), false, p.name);
    assert.ok(!st.seat && !st.airView && person.visible, p.name);
    assert.ok(pos.equals(at) && st.camDist === 7, p.name + ' new visitor kept their view');
    assert.equal(events.length, count + 1, p.name + ' no fun for another rider');
    assert.equal(bills.length, n + 1);
    delete game.npc; st.camDist = 5;
    pos.set(0,0,0); step();
    assert.equal(scene.children.length,0);
  }
} finally {
  manager.dispose(); Date.now = real;
  for (const [k,d] of old) if (d) Object.defineProperty(globalThis,k,d); else delete globalThis[k];
}
console.log('ride-resume ok');
