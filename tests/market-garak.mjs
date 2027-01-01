// Garak Market: the halls stand open in place of the map's boxes, the ways through are free, nothing stands in a wall, the auctions keep their hours,
//   the forklift lanes are clear, a guess is scored fairly.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { decodeChunk } from '../src/chunk-format.js';
import * as P from '../public/structs/garak-plan.js';
import { garakHall, lowerShops } from '../public/structs/garak-halls.js';
import { heap } from '../public/markets/garak-goods.js';
import { lay, DRIVES, SALE } from '../public/markets/garak-lay.js';
import { SALES, saleAt, nextSale, lotAt, score, LOT } from '../public/markets/garak-auction.js';

// ---- plan
for (const [s, t] of [[0, 0], [-217, 98], [290, -30]]) { const [a, b] = P.toLocal(...P.toWorld(s, t)); assert.ok(Math.hypot(a - s, b - t) < .01, 'plan and world agree'); }
assert.equal(P.BAYS.length, P.ROWS.reduce((n, r) => n + r.runs.reduce((k, e) => k + e.length - 1, 0), 0));

// ---- the worker: every hall of the map is replaced once, near and far, and the walls it adds are solid
const solidWalls = []; let sheds = 0;
for (const near of [true, false]) for (const key of ['23,15', '23,16', '24,15', '24,16']) {
  const [tx, tz] = key.split(',').map(Number), b = fs.readFileSync(`public/chunks/c_${tx}_${tz}.bin`), ch = decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  const pos = [], B = { p: pos, v: (x, y, z, nx, ny, nz) => { assert.ok([x, y, z, nx, ny, nz].every(Number.isFinite), 'no broken corner'); assert.ok(Math.abs(Math.hypot(nx, ny, nz) - 1) < .02, 'normals of length one'); return pos.push(x, y, z) / 3 - 1; }, q() {} }, coll = near ? [] : null;
  lowerShops(ch); let gone = 0; for (const b of ch.buildings) if (garakHall(key, b, B, coll)) gone++;
  if (near) { sheds += gone; solidWalls.push(...coll); }
  assert.ok(pos.length / 12 < (near ? 19000 : 7500), `${key}: ${pos.length / 12} faces`);
  for (let i = 0; i < pos.length; i += 3) { const [s, t] = P.toLocal(pos[i], pos[i + 2]); assert.ok(s > P.SITE.s0 - 5 && s < P.SITE.s1 + 5 && t > P.SITE.t0 - 5 && t < P.SITE.t1 + 5, 'everything on the site'); }
}
assert.ok(sheds > 90, `${sheds} buildings of the map replaced`);
assert.equal(garakHall('0,0', { pts: new Float32Array(8) }, null, null), false, 'other tiles are left alone');

// ---- goods, people, solids
const H = heap(P.yard, P.toWorld, P.SOUTH), plan = lay(H), again = lay(heap(P.yard, P.toWorld, P.SOUTH));
assert.deepEqual(plan, again, 'the same market for every player');
assert.ok(H.list.length > 8000 && H.list.length < 24000, `${H.list.length} boxes`);
for (const b of H.list) assert.ok([...b.P, ...b.S, ...b.C, ...b.D].every(Number.isFinite), 'finite numbers');
const rect = plan.solids, inRect = (s, t, r = 0) => rect.some(([a, b, c, d]) => s > a - r && s < b + r && t > c - r && t < d + r);
const walls = solidWalls.map(c => { const Q = []; for (let i = 0; i < c.pts.length; i += 2) Q.push(P.toLocal(c.pts[i], c.pts[i + 1])); return Q; });
const inWall = (s, t) => walls.some(Q => { let k = false; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) { const [a, b] = Q[i], [c, d] = Q[j]; if (b > t !== d > t && s < (c - a) * (t - b) / (d - b) + a) k = !k; } return k; });
for (const [s0, s1, t0, t1] of rect) { assert.ok(s1 > s0 && t1 > t0); if (s0 < 230 && s1 - s0 > .5) assert.ok(!inWall((s0 + s1) / 2, (t0 + t1) / 2), 'goods outside the walls of the stores'); }
for (const p of plan.people) { assert.ok(!inWall(p.s, p.t), p.id + ' is not in a wall'); if (p.s < 230) assert.ok(!inRect(p.s, p.t, .05), p.id + ' does not stand in goods'); }
const free = (name, a, b, r = .45) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .4); for (let i = 0; i <= n; i++) { const s = a[0] + (b[0] - a[0]) * i / n, t = a[1] + (b[1] - a[1]) * i / n; assert.ok(!inRect(s, t, r) && !inWall(s, t), `${name} is blocked at ${s.toFixed(1)}, ${t.toFixed(1)}`); } };
for (const b of P.BAYS) { const m = (b.s0 + b.s1) / 2; free('bay ' + b.row.id + b.i, [m, b.row.t0 - 1], [m, b.row.t1 + (b.row.id === 'C' ? 1.2 : 1)]); }
for (const [i, [a, b]] of DRIVES.entries()) free('forklift lane ' + i, a, b, .7);
free('lane between hall and row C', [-210, 109], [210, 109]); free('lane south of row C', [-210, 180], [215, 180]);
free('way to the auction', [0, 100.5], [0, 87]); free('west lane through the hall', [-110.2, -100], [-110.2, 100]); free('east lane through the hall', [110.5, -100], [110.5, 100]); free('middle lane to the auction floor', [0, -100], [0, 32]);
P.MALL.doors.forEach(([a, b], i) => free('mall lane ' + i, [225, (a + b) / 2], [274, (a + b) / 2]));
assert.equal(new Set(plan.people.map(p => p.id)).size, plan.people.length); assert.ok(plan.people.length > 120, 'merchants everywhere');
for (const q of plan.shops) { assert.ok(plan.people.some(p => p.id === q.id), q.id + ' has a merchant'); assert.ok(SALE[q.line].every(([, won]) => won > 0)); assert.ok(!inRect(q.s, q.t), q.id + ' can be reached'); }

// ---- the auctions
assert.equal(saleAt(13), null); assert.equal(saleAt(20).id, 'leaf'); assert.equal(saleAt(22.7).id, 'root'); assert.equal(saleAt(.2).id, 'cabbage'); assert.equal(saleAt(3).id, 'fruit'); assert.equal(saleAt(8.5).id, 'apple');
assert.equal(nextSale(13)[1].id, 'leaf'); assert.equal(nextSale(13)[0], 6); assert.equal(lotAt(13, 5), null);
for (const s of SALES) for (let n = 0; n < 60; n++) {
  const h = s.from % 24, t = n * LOT, ask = lotAt(h, t + 1), call = lotAt(h, t + 11), sold = lotAt(h, t + 16);
  assert.deepEqual([ask.stage, call.stage, sold.stage], ['ask', 'call', 'sold']); assert.equal(ask.price, sold.price); assert.equal(sold.shown, sold.price); assert.ok(call.shown <= sold.price && ask.shown <= call.shown);
  const [, lo, hi] = s.lots.find(l => l[0] === ask.name); assert.ok(ask.price >= lo && ask.price <= hi); assert.equal(ask.choices.filter(c => c === ask.price).length, 1); assert.ok(ask.choices.every(c => c > 0));
  assert.deepEqual(ask.choices.map(c => score(c, ask.price)).filter(v => v === 15).length, 1);
}

// A single F or touch offer must expose all three prices and no payment.
// Keep the real clock out of this test, including the closing bell.
{
  const { auctionGame, counterSales } = await import('../public/markets/garak.js');
  const { THINGS } = await import('../public/ui/things-to-do.js');
  const { xz } = await import('../public/visit/places.js');
  const pins = THINGS.flatMap(([, rows]) => rows.flatMap(row => row[2] ?? [])).filter(p => p[3] === 'market-garak');
  assert.equal(pins.length, 2);
  const [x, z] = P.toWorld(plan.auction.s, plan.auction.t);
  const point = ([, lat, lon]) => xz(lat, lon);
  const [ax, az] = point(pins[1]);
  assert(Math.hypot(ax - x, az - z) < 9);
  const [s, t] = P.toLocal(...point(pins[0]));
  assert(plan.shops.some(q => Math.hypot(Math.max(0, Math.abs(s - q.s) - q.w + .4), t - q.t) <= 1.7));
  const g = { st: { pos: { x: ax, z: az } }, npc: { life: { n: { uuid: 'a' } } }, interact: { show(_, lines, rows) { hint = lines; buttons = rows; } } };
  const kept = {}, points = [], before = Date.now;
  let hour = 13, hint, buttons, seconds = 180002;
  const K = { G: () => g, L: (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => v[k]), kept, onFoot: () => true,
    reward: n => points.push(n), save() {}, say() {}, kst: () => new Date('2027-07-03'), hour: () => hour };
  {
    const source = plan.shops.find(q => Math.hypot(Math.max(0, Math.abs(s - q.s) - q.w + .4), t - q.t) <= 1.7);
    const q = { ...source, turn: 0 }, alt = { ...q, id: 'next' }, items = SALE[q.line];
    const stock = new Map([q, alt].map(o => [o.id, { hours: [0, 24] }]));
    const paid = [], awarded = [];
    let funds = 1, now = 0;
    const shop = counterSales({ ...K, kept: {}, reward: n => awarded.push(n),
      async pay(n, valid) {
        await Promise.resolve();
        if (!valid() || funds < n) return false;
        funds -= n;
        paid.push(n);
        return true;
      },
    }, { by() {}, busy() {}, say() {} }, stock, () => true);
    const clock = performance.now;
    try {
      performance.now = () => now;
      [g.st.pos.x, g.st.pos.z] = point(pins[0]);
      await shop(q);
      assert.equal(q.turn, 0, 'a failed sale does not lock a retry');
      funds = 100000;
      await Promise.all([shop(q), shop(q)]);
      for (now of [250, 500]) await shop(q);
      assert.deepEqual(paid, [items[0][1]], 'the next offer is not a second receipt');
      await shop(alt);
      now = 700;
      await shop(q, 0);
      await shop(q);
      assert.deepEqual(paid, [items[0][1], items[0][1], items[1][1]]);
      assert.deepEqual(awarded, [20]);
    } finally {
      performance.now = clock;
      g.st.pos = { x: ax, z: az };
    }
  }
  const board = auctionGame(K, x, z);
  const offer = () => { const out = []; board.near(out); assert.equal(out.length, 1); return out[0]; };
  const bell = () => board.update(lotAt(hour, seconds));
  try {
    Date.now = () => seconds * 1000;
    assert.equal(offer().label, '경매 시간표 보기');
    hour = 20;
    for (const i of [2, 0, 1]) {
      const lot = lotAt(hour, seconds);
      offer().run();
      assert(hint[0].includes('예상 낙찰가'));
      assert.deepEqual(buttons.map(([t, fee]) => [t, fee]), lot.choices.map(w => [w.toLocaleString('ko-KR') + '원', null]));
      buttons[i][2](); buttons[(i + 1) % 3][2]();
      assert(offer().label.includes(lot.choices[i].toLocaleString('ko-KR')));
      seconds += 9; assert(!offer().label.includes('무료'));
      seconds += 5; bell(); bell();
      seconds += 4;
    }
    assert.equal(kept.guesses, 3);
    assert(hint[1].includes('2번 중'));
    const first = points.slice();
    for (const change of [() => { g.st.tpFrom = []; }, () => { g.npc.life.n.uuid += 'x'; }, () => { hour = 23; }]) {
      hour = 20;
      offer().run(); buttons[0][2](); change(); seconds += 14; bell(); seconds += 4;
      assert.equal(kept.guesses, 3, 'same lot number is insufficient after travel, another customer or a different sale');
    }
    hour = 20;
    offer().run(); seconds += 10; buttons[0][2](); seconds += 4; bell();
    assert.equal(kept.guesses, 3, 'bids were already visible');
    assert.deepEqual(points, first);
    // The first frame after restoring a background tab can be the next
    // lot. Score the previous entry once even if near runs before update.
    for (const scanFirst of [true, false]) {
      seconds = (Math.floor(seconds / LOT) + 1) * LOT + 1;
      const l = lotAt(hour, seconds), n = kept.guesses;
      offer().run(); buttons[l.choices.indexOf(l.price)][2]();
      seconds += LOT;
      if (scanFirst) assert(offer().label.includes('무료'));
      bell(); offer(); bell();
      assert.equal(kept.guesses, n + 1);
      assert(hint.some(line => line.includes(n + '번 중')));
    }
    const n = kept.guesses;
    for (const leave of [
      () => { g.st.tpFrom = []; seconds += LOT; },
      () => { g.st.pos.x += 30; seconds += LOT; },
      () => { seconds += 2 * LOT; },
    ]) {
      offer().run(); buttons[0][2]();
      leave(); bell(); g.st.pos.x = ax;
      assert.equal(kept.guesses, n, 'discard stale or abandoned guesses');
    }
  } finally { Date.now = before; }
}
console.log(`market-garak ok: ${sheds} halls opened, ${H.list.length} pieces, ${plan.people.length} people, ${rect.length} solids`);
