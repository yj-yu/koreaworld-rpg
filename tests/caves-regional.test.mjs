import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createSite } from '../public/caves/site.js';
import { placeEye } from '../public/caves/camera.js';
import { planRoute } from '../public/caves/route.js';
import { interruptVisitors } from '../public/lib/visitor.js';

const caves = JSON.parse(readFileSync(new URL('../public/data/caves/caves.json', import.meta.url)));
const cave = { ...caves.find(row => row.id === 'hwanseon'), rest: null, hours: [[101, 1231, 9, 18]], last: 1, flood: true };

function gate(t) {
  const game = globalThis.__game, god = globalThis.__god;
  const st = { mode: 'walk', pos: { ...cave.gate } };
  const charges = [], messages = [];
  const wallet = { stats: () => ({ won: 100000 }), addWon: won => { charges.push(won); } };
  const g = globalThis.__game = { st, toast: text => messages.push(text), ensureQuests: async () => wallet };
  globalThis.__god = { s: {}, sv() {} };
  const site = createSite({}, cave);
  t.after(() => {
    site.dispose();
    globalThis.__game = game;
    globalThis.__god = god;
  });
  function offer() {
    const out = [];
    site.near(st.pos.x, st.pos.z, out);
    return out[0];
  }
  return { site, g, charges, messages, wallet, offer, buy: offer().run };
}

test('rapid presses and a replayed offer only debit one admission', async t => {
  const { site, buy, charges } = gate(t);
  await Promise.all([buy(), buy(), buy()]);
  await buy();
  assert.deepEqual(charges, [-cave.fee]);
  assert.equal(site.K.kept.ticket, site.day.n);
});

test('an old gate offer cannot follow a subway round trip', async t => {
  const { g, buy, charges } = gate(t);
  interruptVisitors(g.st);
  await buy();
  assert.deepEqual(charges, []);
});

for (const [reason, change] of Object.entries({
  departure: g => { g.st.pos.x += 6; },
  boarding: g => { g.st.seat = {}; },
  storm: g => { g.weather = { mode: 'storm' }; },
  cutoff: g => { g.clockH = () => 17; },
  teleport: g => { g.st.tpFrom = {}; },
  possession: g => { g.npc = { life: { n: { uuid: 'different' } } }; },
  replacement: () => { globalThis.__god.s = {}; },
})) {
  test('no debit or insufficient funds message if awaiting the wallet at ' + reason, async t => {
    const { g, buy, charges, messages, site } = gate(t);
    const pending = buy();
    change(g);
    await pending;
    assert.deepEqual(charges, []);
    assert.deepEqual(messages, []);
    assert.equal(site.K.kept.ticket, undefined);
  });
}

test('insufficient funds allow a later attempt', async t => {
  const { wallet, buy, charges, messages } = gate(t);
  wallet.stats = () => ({ won: 0 });
  await buy();
  assert.equal(messages.length, 1);
  wallet.stats = () => ({ won: cave.fee });
  await buy();
  assert.deepEqual(charges, [-cave.fee]);
});

test('a saved offer cannot charge a replaced record, but a new offer still works', async t => {
  const { site, offer, buy, charges } = gate(t);
  globalThis.__god.s = {};
  await buy();
  assert.deepEqual(charges, []);
  await offer().run();
  assert.deepEqual(charges, [-cave.fee]);
  assert.equal(site.K.kept.ticket, site.day.n);
});

test('a change during debit cannot save or announce the ticket to a different visitor', async t => {
  const { site, wallet, buy, messages } = gate(t), receipt = site.K.kept;
  let saves = 0;
  globalThis.__god.sv = () => { saves++; };
  wallet.addWon = () => { globalThis.__god.s = {}; return true; };
  await buy();
  assert.equal(receipt.ticket, site.day.n);
  assert.equal(site.K.kept.ticket, undefined);
  assert.equal(saves, 0);
  assert.deepEqual(messages, []);
});

test('an old entry cannot consume the next visitor’s matching paid offer', async t => {
  const { site, offer, buy, charges } = gate(t);
  await buy();
  const pass = offer();
  globalThis.__god.s = structuredClone(globalThis.__god.s);
  const stale = pass.run();
  const fresh = offer(); // must not be locked out by a pending entry
  site.dispose();
  await stale;
  assert.equal(fresh?.label, pass.label);
  assert.deepEqual(charges, [-cave.fee]);
});

test('the selected gate explains a closure and restores its one-tap price after reopening', async t => {
  const { site, g, offer, charges } = gate(t);
  g.st.activityTrip = { id: null, name: cave.ko, close: () => true };
  const first = offer();
  assert.match(first.label, /바로 입장/);
  assert.ok(first.label.includes(cave.fee.toLocaleString('en-US')));
  g.weather = { mode: 'storm' };
  await first.run();
  site.step(1);
  assert.equal(offer().icon, '🚧');
  g.weather.mode = 'clear';
  site.step(1);
  assert.equal(offer().label, first.label);
  assert.deepEqual(charges, []);
});

test('a steady viewpoint reuses the ray while camera easing and changes still match fresh probes', () => {
  for (const row of caves) {
    const route = planRoute(row);
    let probes = 0;
    const R = { ...route, find(...args) { probes++; return route.find(...args); } };
    const s = 10;
    const c = { s, x: R.x(s), y: R.y(s), z: R.z(s), back: .4 };
    const look = { yaw: R.yaw(s) + Math.PI, pitch: .1, dist: 3.6 };
    const frame = () => {
      const eye = {}, target = {}, fresh = { ...c }, expected = {}, aim = {};
      assert.equal(placeEye(R, c, look, eye, target), placeEye(route, fresh, look, expected, aim));
      assert.deepEqual([eye, target, c.back], [expected, aim, fresh.back], row.id);
    };
    frame();
    const first = probes;
    for (let i = 0; i < 10; i++) frame();
    assert.equal(probes, first);
    if (!first) continue; // a low roof forces first-person mode
    for (const move of [
      () => { look.yaw += .7; }, () => { look.pitch += .2; }, () => { look.dist = 2; },
      () => { c.x += .1; }, () => { c.y += .1; }, () => { c.z += .1; }, () => { c.s += .1; },
    ]) {
      const before = probes;
      move();
      frame();
      assert.ok(probes > before, row.id);
    }
  }
});
