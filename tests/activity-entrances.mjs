// App destinations to on-foot actions. Real public map and offer handlers,
// flat test elevations, no rendering or chunk streaming.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from '../src/three-ns.js';
import { setGameDay, nextGameDay } from '../public/lib/game-day.js';
import { THINGS, goThing } from '../public/ui/things-to-do.js';
import { nearbyActions } from '../public/ui/nearby.js';
import { createSite as cave } from '../public/caves/site.js';
import { createSite as museum } from '../public/museums/site.js';
import { PLACES } from '../public/museums/places.js';
import { createLife, worth } from '../public/mountains/life.js';
import * as courses from '../public/nature/mountain-courses.js';
import { sculpt } from '../public/nature/kit.js';
import { inBuilding, wet } from './helpers/east-world.mjs';
import { near, segD } from '../scripts/lib/korea-cells.mjs';

const file = f => JSON.parse(readFileSync(new URL('../public/' + f, import.meta.url)));
const data = f => file('data/' + f + '.json');
const scene = new THREE.Scene(), pos = new THREE.Vector3(), st = { mode: 'walk', pos };
const game = globalThis.__game = { THREE, scene, st, manifest: file('chunks/manifest.json'),
  clockH: () => 12, weather: { mode: 'clear' }, heightAt: () => 900, surfaceAt: () => 900,
  ensureSearch: async () => ({ visit(row) { pos.set(row[3], 900, row[4]); } }) };
globalThis.__god = { s: {}, sv() {} };
const rows = THINGS.flatMap(([, list]) => list);
async function visit(title, count, fn) {
  const pins = rows.find(([key]) => key === title)[2];
  assert.equal(pins.length, count, title);
  assert.equal(new Set(pins.map(p => p[0])).size, count, title);
  for (const pin of pins) {
    pos.set(NaN, 0, NaN);
    assert.ok(await goThing(game, title, pin), title + ' ' + pin[0]);
    await fn(pin[0], pos.x, pos.z);
  }
}

const now = Date.now;
Date.now = () => Date.parse('2027-06-12T12:00:00+09:00'); // open Saturday
try {
  for (const [title, site, list, icon] of [
    ['동굴 탐험', cave, data('caves/caves'), '🎫'],
    ['국립박물관 관람', museum, PLACES.map(([id]) => data('museums/' + id)), '🏛️'],
  ]) await visit(title, 13, async (name, x, z) => {
    const place = list.find(p => p.ko === name), it = site({ THREE, scene }, place), out = [];
    it.near(x, z, out);
    assert.ok(out.some(a => a.icon === icon && a.label.includes(name) && a.run), name);
    const trip = st.activityTrip;
    const other = { kind: 'visit', d: 0, r: 2, label: 'Other counter', run: assert.fail };
    const wait = trip.select([other]);
    assert.equal(wait?.icon, '⌛', 'never fall through to the other counter during streaming');
    wait.run();
    assert.ok(trip.preparing());
    const a = trip.select([other, ...out]);
    assert.equal(a.icon, icon, 'the activity offers the open door, not the notice board');
    const prompt = { style: { display: 'block' }, childNodes: [{ textContent: a.label }] };
    const doc = { querySelector: () => prompt, getElementById: k => k === 'cj-prompt' ? prompt : null };
    const hud = { st, interact: { current: { ...a, activity: true } }, cj: { nearCar: { motion: [0, 0, 0, 0, x, 0, z] } } };
    const actions = () => nearbyActions(hud, doc);
    const hand = actions();
    assert.deepEqual(hand.map(b => b.id), ['city', 'board', 'vehicle']);
    assert.ok(hand[1].text.includes(name));
    let note;
    game.toast = text => { note = text; };
    pos.x += 10;
    hand[1].run();
    assert.equal(note, undefined, 'a delayed tap outside the gate cannot read its board');
    pos.x = x;
    hand[1].run();
    assert.ok(note?.includes(name), name);
    assert.equal(trip.pending(), false);
    assert.equal(actions()[0].text, a.label);
    // The free board also belongs to a visit reached on foot without the app.
    st.activityTrip = null;
    const walk = [];
    it.near(x, z, walk);
    hud.interact.current = walk.find(a => a.icon === icon);
    const board = actions().find(b => b.id === 'board');
    assert.ok(board?.text.includes(name), 'the walk-up entrance also offers its board');
    note = undefined;
    hand[1].run();
    assert.equal(note, undefined, 'the old activity must not take over');
    board.run();
    assert.ok(note?.includes(name));
    st.activityTrip = trip;
    hud.interact.current = { ...a, activity: true };
    delete game.toast;
    if (site === cave) {
      assert.ok(a.label.includes('바로 입장') && a.label.includes(place.fee.toLocaleString('en-US')), name + ': ' + a.label);
    }
    const g = place.gate;
    if (g.mouth) { // In front of the portal, beyond the 40 cm walking clearance.
      const front = (x - g.x) * Math.sin(g.yaw) + (z - g.z) * Math.cos(g.yaw);
      assert.ok(front > .2, name + ' arrival in rock');
    }
    if (site === cave) assert.ok(!wet(x, z), name + ' arrival in water');
    // The room or the purse loads asynchronously. Dispose before either
    // resolves, just as the streamer can unload a cancelled visit.
    const entering = a.run();
    assert.ok(trip.pending(), name + ' keeps control during admission');
    assert.deepEqual(actions(), [], name + ' hides the board and car during admission');
    it.dispose();
    await entering;
    assert.equal(trip.pending(), false, name + ' releases control on cancellation');
  });

  // Keep the real Saturday fixed. A saved citizen can still sleep through
  // Sunday. A pass and an offer must belong to the day on the sign.
  st.activityTrip = null;
  setGameDay(null, true);
  const tunnel = cave({ THREE, scene }, data('caves/caves').find(p => p.ko === '환선굴'));
  pos.set(tunnel.at.x, 900, tunnel.at.z);
  const charges = [], wallet = { stats: () => ({ won: 100000 }), addWon: v => charges.push(-v) };
  let pay;
  game.ensureQuests = () => new Promise(resolve => { pay = resolve; });
  const first = tunnel.buy();
  nextGameDay();
  pay(wallet);
  await first;
  assert.deepEqual(charges, [], 'the Saturday offer expired while payment was pending');
  assert.equal(tunnel.day.md, '0613');
  game.ensureQuests = async () => wallet;
  await tunnel.buy();
  assert.deepEqual(charges, [4500]);
  const gongju = museum({ THREE, scene }, data('museums/gongju'));
  assert.equal(gongju.state, 'open');
  nextGameDay();
  tunnel.step(.6);
  const gate = [];
  tunnel.near(pos.x, pos.z, gate);
  assert.equal(gate[0].icon, '🎫', 'a new day needs a new ticket');
  tunnel.dispose();
  pos.set(gongju.at.x, 900, gongju.at.z);
  gongju.step(.6);
  assert.equal(gongju.state, 'rest', 'Monday in the saved world');
  await gongju.enter();
  assert.equal(gongju.room, null);
  game.online = { hour: 12 };
  gongju.step(.6);
  assert.equal(gongju.state, 'open', 'online play follows real Saturday');
  gongju.dispose();
} finally { delete game.online; delete game.ensureQuests; setGameDay(null, false); Date.now = now; }

// Use the nearest public trailhead for the selected park, then build the
// actual roadside board. A nearby point on the trail isn't the board.
const road = (x, z, r) => near(x, z, c => c.r.some(([half, p]) => {
  for (let i = 0; i + 3 < p.length; i += 2)
    if (segD(x, z, p[i], p[i + 1], p[i + 2], p[i + 3]) < half + r) return true;
  return false;
}));
const env = { H: game.heightAt, cover: (x, z) => wet(x, z) ? 3 : 0, road,
  free: (x, z, r) => !inBuilding(x, z, r + .1) && !road(x, z, r),
  json: f => file('data/' + f), markers: new Map(), low: true };
const life = createLife({ THREE, scene, env });
const heads = (await courses.load(env)).P.filter(h => h.t === 'h');
await visit('등산', 8, (name, x, z) => {
  const dist = h => Math.hypot(h.x - x, h.z - z);
  const head = heads.filter(h => h.rows[0].park.startsWith(name)).sort((a, b) => dist(a) - dist(b))[0];
  const signs = { near: sculpt(), far: sculpt(), solid() {}, text() {} };
  for (const _ of courses.build(head, env, signs)) { /* finish building */ }
  assert.ok(signs.marker, name);
  env.markers.set(head.k, signs.marker);
  assert.ok(worth(x, z, 800, env.markers), name);
  const offers = [];
  life.tick(pos);
  life.near(x, z, offers);
  assert.ok(offers.some(o => o.s === signs.marker && o.run), name + ' out of reach');
  env.markers.clear();
});
life.dispose();

// A loaded, buildable site should produce a clickable launch button on arrival.
await visit('로켓 발사와 우주 비행', 1, async () => {
  let button;
  document.createElement = () => ({ getContext: () => ({ fillText() {} }) });
  document.head.appendChild = () => {};
  document.body.appendChild = el => { if (el.id === 'sp-btn') button = el; };
  document.body.classList.remove = globalThis.addEventListener = globalThis.removeEventListener = () => {};
  game.streamer = { isChunkLoaded: () => true, collider: { roofAt: () => -Infinity } };
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async url => new Response(readFileSync(url));
  const space = await import('../public/space/space.js');
  try {
    space.init(game);
    assert.equal(typeof button?.onclick, 'function', 'launch button');
  } finally { globalThis.fetch = originalFetch; space.disposeSpace(); }
});
console.log('Activity arrivals: 13 ticket counters, 13 museums, 8 trailhead boards and the launch pad');
