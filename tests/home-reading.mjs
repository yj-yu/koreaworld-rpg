// Reading at home: every place to read has room for the book, and the player's hands bring it up, hold it and put it away.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { createMotion } from '../public/avatar/avatar-motion.js';
import { gesture } from '../public/people/gestures.js';
import { personDouble } from './helpers/person-double.mjs';

const ctx = new Proxy({ measureText: () => ({ width: 60 }), createLinearGradient: () => ({ addColorStop() {} }) },
  { get: (o, k) => o[k] ?? (() => {}) });
const element = () => ({
  style: {}, classList: { add() {}, toggle() {}, contains: () => false }, children: [],
  querySelector: element, appendChild() {}, remove() {}, addEventListener() {}, getContext: () => ctx,
});
globalThis.window = globalThis;
globalThis.addEventListener = () => {};
globalThis.document = { baseURI: new URL('../public/', import.meta.url).href, getElementById: element, body: element(), head: element(), createElement: element, addEventListener() {} };
const read = p => fs.readFileSync(new URL(p, document.baseURI));
globalThis.fetch = async p => new Response(read(p));
const { homeGeometry, homeHit, homeReadingAt } = await import('../public/home/home.js');
const catalog = JSON.parse(read('data/life-ui.json'));
const items = Object.fromEntries(catalog.items.map(row => [row[0], row]));
const { build } = homeGeometry(THREE, items, () => new THREE.MeshBasicMaterial());
const spots = new Map();
for (const type of ['studio', 'villa', 'apt59', 'apt84']) {
  const home = build({ type, items: Object.keys(items) });
  for (const sp of home.spots.filter(s => s.acts.includes('read'))) {
    const at = homeReadingAt(sp);
    spots.set(type + '/' + sp.id, at);
    const sx = Math.sin(at.yaw), sz = Math.cos(at.yaw);
    if (sp.lie) {
      assert.equal(at.h, sp.lie.h, type + ' mattress height');
      assert(homeHit(home, at.x, at.z, .061));
      assert(!homeHit(home, at.x + sx * .26, at.z + sz * .26, .061), type + ' knees face the aisle');
    }
    // Sample the open book from near corner to far corner against the furniture footprint.
    for (const side of [-.21, 0, .21]) for (const d of [.36, .55, .74]) {
      assert(!homeHit(home, at.x + side * sz + d * sx, at.z - side * sx + d * sz, .061), type + '/' + sp.id);
    }
  }
}
assert.equal(spots.size, 7);

// people/player.js shows the book once the hands are a fifth of the way up
const dt = 1 / 30, motion = createMotion(), mo = motion.mo; let held = 0;
for (const [sex, key] of [['m', 'studio/bed'], ['f', 'apt59/bed2'], ['f', 'apt84/bed2'], ['m', 'apt84/shelf'], ['f', 'villa/shelf']]) {
  const at = spots.get(key), body = personDouble({ body: sex }), st = { home: { room: {} }, mode: 'walk', onGround: true, vy: 0, yaw: at.yaw }, c = { sit: false, gaitMode: 0, st: { seatHeight: .45 } }; let on = false;
  const advance = (n, seat) => { for (let j = 0; j < n; j++) { if (seat) motion.sit(seat); motion.step(dt, st, null, 0, true); const want = mo.readF > .2; if (want) body.acts.start('book'); else if (on) body.acts.stop('book'); on = want; c.sit = mo.sitW > .02 && !!mo.seatHeight; c.st.seatHeight = mo.seatHeight; body.step(dt, 0, undefined, c); if (st.home.room.act) st.home.room.act.t += dt; } body.obj.updateMatrixWorld(true); };
  const where = n => body.obj.getObjectByName(n).getWorldPosition(new THREE.Vector3());
  advance(14, at.h); const rest = (where('WristL').y + where('WristR').y) / 2; st.home.room.act = { book: true, k: 'read', dur: 6, t: 0 };
  advance(3, at.h); assert(!body.acts.playing('book'), 'no book before the hands are on their way');
  advance(45, at.h); assert(body.acts.playing('book') && mo.readF === 1 && !mo.fid);
  const L = where('WristL'), R = where('WristR'), head = where('Head'); assert(L.x > 0 && R.x < 0 && L.distanceTo(R) < .4 && Math.abs(L.y - R.y) < .08, 'both hands on one book ' + [L.toArray(), R.toArray()]);
  assert(head.y - L.y > .15 && head.y - L.y < .75 && L.z > head.z - .05, 'in front, below the eyes'); assert((L.y + R.y) / 2 > rest - .05); held++;
  st.home.room.act = null; advance(40, at.h); assert(!body.acts.playing('book') && mo.readF === 0); body.dispose(); motion.step(dt, { mode: 'walk', onGround: true }, null, 2, false); for (let i = 0; i < 30; i++) motion.step(dt, { mode: 'walk', onGround: true }, null, 0, false);
}
assert(gesture('book'));
console.log('[PASS] home reading', spots.size, 'places,', held, 'readers');
