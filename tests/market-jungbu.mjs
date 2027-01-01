// Jungbu dried fish market and Bangsan packaging market (public/markets/jungbu*.js): the aisles stay free, nothing stands in a house, merchants have room, hours and days off,
// buying takes the money once, the errand counts, the packed picture sheet stays close to the drawn one, and nothing stays behind.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { decodeChunk } from '../src/chunk-format.js';
import * as lane from '../public/markets/jungbu-lane.js';
import * as bang from '../public/markets/jungbu-bangsan.js';
import { GATES, gate, mouth } from '../public/markets/jungbu-gates.js';
import { builder } from '../public/markets/jungbu-art.js';
import { GOODS, isOpen, STOCK } from '../public/markets/jungbu-rules.js';
import { bc1, etc1 } from '../public/markets/jungbu-pack.js';
import { EDGE, H, SPOT, W } from '../public/markets/jungbu/spots.js';

// ---- places
const A = lane.plan(), B = bang.plan(), man = JSON.parse(fs.readFileSync(new URL('../public/chunks/manifest.json', import.meta.url))), houses = [];
for (const k of ['3,-1', '3,0', '4,-1', '4,0']) { const b = fs.readFileSync(new URL('../public/chunks/' + man.chunks[k].file, import.meta.url)); houses.push(...decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)).buildings); }
const inside = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if ((P[i + 1] > z) !== (P[j + 1] > z) && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c; };
const hit = (x, z) => houses.some(b => inside(x, z, b.pts));
assert.ok(A.filter(q => q.lane === 'mid').length >= 30 && A.length > 150 && B.length > 40, `${A.length} and ${B.length} places`);
assert.deepEqual(A.map(q => q.seed), lane.plan().map(q => q.seed), 'the same market on every device');
const boxes = [];
for (const [list, art] of [[A, lane], [B, bang]]) for (const q of list) {
  const s = art.solid(q), k = art.keeper(q), c = art.counter(q); if (!s) continue; boxes.push({ q, s });
  for (const [x, z] of s.pts) assert.ok(!hit(x, z), `goods in a house at ${x.toFixed(1)}, ${z.toFixed(1)} (${q.lane} ${q.s})`);
  assert.ok(!k || !hit(k.x, k.z), `merchant in a house, ${q.lane} ${q.s}`); assert.ok(!hit(c.x, c.z), `buyer in a house, ${q.lane} ${q.s}`);
}
// the two aisles of the main street: 1.5 m free or more between the middle row and the tables; half a metre round the middle of the narrow lanes
const main = boxes.filter(b => b.q.lane === 'main'), mid = boxes.filter(b => b.q.lane === 'mid');
const flat = b => b.s.pts.flat(), clear = (x, z) => boxes.every(b => !inside(x, z, flat(b)));
for (let s = 14; s < 222; s += .5) for (const e of [1.35, 2.1, 2.8]) for (const d of [-1, 1]) { const p = lane.at(lane.LINE, s); assert.ok(clear(p.x - p.uz * e * d, p.z + p.ux * e * d), `aisle blocked ${s} m along, ${e * d} m from the middle`); }
assert.ok(main.length > 40 && mid.length >= 30);
for (const b of boxes) for (const o of boxes) if (o !== b && b.q.lane !== o.q.lane) for (const [x, z] of b.s.pts) assert.ok(!inside(x, z, flat(o)), `two stalls in one place: ${b.q.lane} ${b.q.s}, ${o.q.lane} ${o.q.s}`);
for (const [list, art] of [[A, lane], [B, bang]]) for (const q of list) { const k = art.keeper(q); if (k && art.solid(q)) assert.ok(boxes.every(b => b.q === q || !inside(k.x, k.z, flat(b))), `a merchant inside a neighbour's table, ${q.lane} ${q.s}`); }

// ---- shapes: everything draws, with pictures that exist, light enough
const F = { x: 1985, y: 0, z: 8, sx: 100 / 32000, sy: 14 / 32000, sz: 220 / 32000 }, count = (list, art, far) => { let n = 0; for (const q of list) { const b = builder(); art.draw(b, q, 0, far); const g = b.done(F); n += g.n; for (const l of [g.I.both, g.I.open, g.I.shut]) for (const i of l) assert.ok(i < g.n); } return n / list.length; };
for (const [list, art, near, far] of [[A, lane, 1000, 200], [B, bang, 320, 150]]) { const a = count(list, art, false), b = count(list, art, true); assert.ok(a < near && b < far, `corners per place: ${a | 0} near, ${b | 0} far`); }
{ const b = builder(); for (const g of GATES) gate(b, g, () => 0, false); mouth(b, () => 0, false); assert.ok(b.done(F).n < 900); }
for (const [n, [x, y, w, h]] of Object.entries(SPOT)) assert.ok(x >= 0 && y >= 0 && x + w <= W && y + h <= H, n); assert.ok(W <= 2048 && H <= 2048 && Object.keys(EDGE).length > 1);

// ---- the real signs: every number belongs to a front, the letters fill their boards without leaving them, and no telephone number is one that somebody could have
{ const { hangUp } = await import('../public/markets/jungbu-board.js'), { SIGNS, AWN } = await import('../public/markets/jungbu-signs.js'); let n = 0, m = 0;
  for (const [k, l] of Object.entries(SIGNS)) for (const i of [...Object.keys(l), ...Object.keys(AWN[k])]) assert.ok([...A, ...B].some(q => q.lane === k && q.n === +i), `no front ${k} ${i}`);
  for (const q of [...A, ...B].filter(q => q.signs?.length)) for (const b of (m++, hangUp(q, 0, q.signs, q.foot, .2, q.inside))) { n++; assert.ok(b.y - b.h / 2 > 1.4 && b.y + b.h / 2 < 7.5, `height of a board, ${q.lane} ${q.n}`);
    for (const [t, ...p] of b.parts) { assert.ok(p.every(v => typeof v === 'string' || Number.isFinite(v)), `a piece without a size, ${q.lane} ${q.n}`); if (t !== 'print' && t !== 'raise') continue; assert.ok(Math.abs(p[1]) + p[3] / 2 < b.w / 2 + .12, `letters beside the board: ${p[0]}, ${q.lane} ${q.n}`); for (const s of p[0].match(/\d{3,4}-\d{4}/g) || []) assert.match(s, /^0{3,4}-/, 'telephone number ' + p[0]); } }
  assert.ok(m > 150 && n > 280, `${m} fronts, ${n} boards`); }

// ---- hours
const d = (y, m, n) => new Date(Date.UTC(y, m - 1, n));
assert.ok(isOpen('jungbu', 9, d(2026, 12, 30)) && !isOpen('jungbu', 4, d(2026, 12, 30)) && !isOpen('jungbu', 20, d(2026, 12, 30)));
assert.deepEqual([6, 13, 20, 27].map(n => isOpen('jungbu', 10, d(2026, 12, n))), [false, true, false, true], 'closed on the first and third Sunday');
assert.deepEqual([[13, 10], [12, 10], [12, 16], [14, 16]].map(([n, h]) => isOpen('bangsan', h, d(2026, 12, n))), [false, true, false, true]);

// ---- buying
const said = [], paid = [], won = []; let up = true, money = 60000, now = d(2026, 12, 30);
globalThis.__game = { st: { pos: { x: 0, y: 0, z: 0 } } };
const { play } = await import('../public/markets/jungbu-play.js');
const buyer = { st: {}, npc: { life: { n: { uuid: 'a' } } } };
const K = { place: { id: 'market-jungbu' }, G: () => buyer, onFoot: () => true, kept: {}, kst: () => now, L: (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => v?.[k] ?? ''), say: (s, v) => said.push(K.L(s, v)), save() {}, signal: new AbortController().signal, hour: () => 10, async pay(n, ok) { await 0; if (!ok() || money < n) return false; money -= n; paid.push(n); return true; }, async reward(xp, w) { won.push([xp, w]); } };
const men = { list: [], busy() {}, say() {} }, fun = play(K, { stalls: [...A.map(q => ({ ...q, part: 'jungbu', art: lane })), ...B.map(q => ({ ...q, part: 'bangsan', art: bang }))], men, open: () => up });
const s = fun.list[0];
for (const stall of [s, fun.list.find(b => b.q.part === 'bangsan')]) {
  buyer.st.pos = { x: stall.x, z: stall.z };
  const pending = fun.buy(stall, stall.q.kind.buy); buyer.st.pos.x += 9; await pending;
  buyer.st.pos.x = stall.x;
  const { visitor } = await import('../public/lib/visitor.js'), here = visitor(K);
  buyer.npc.life.n.uuid += 'b'; await fun.buy(stall, stall.q.kind.buy, here);
  assert.deepEqual(paid, [], 'left during payment or another person chose from an old card');
  assert.equal(K.kept.jungbu?.bag, undefined);
}
buyer.st.pos = { x: s.x, z: s.z }; await Promise.all([fun.buy(s, 'anchovy'), fun.buy(s, 'anchovy')]); assert.deepEqual(paid, [GOODS.anchovy.won], 'two quick presses pay once');
for (const id of STOCK) await fun.buy(s, id); await fun.buy(s, 'kelp'); assert.equal(won.length, 1, 'one reward a day'); assert.ok(money >= 0);
now = d(2026, 12, 31); assert.deepEqual(fun.errand().stock, [], 'a new day, a new errand'); up = false; const had = money; await fun.buy(s, 'kelp'); assert.equal(money, had, 'nothing is sold after closing');
{
  const out = []; fun.near(s.x, s.z, out); assert.equal(out.length, 0);
  for (const part of ['jungbu', 'bangsan']) {
    const at = fun.list.find(b => b.q.part === part), near = [];
    buyer.st.activityTrip = { id: K.place.id, close: () => true };
    fun.near(at.x, at.z, near);
    assert.equal(near[0].label, '영업시간 보기'); near[0].run();
    assert(said.at(-1).includes(part === 'jungbu' ? '05:00' : '15:00')); assert.equal(money, had);
  }
  buyer.st.activityTrip = null; up = true; fun.near(s.x, s.z, out); assert.equal(out.length, 1); }
for (const id of STOCK) assert.ok(fun.list.some(q => ({ anchovy: ['anchovy', 'shrimp'], pollack: ['pollack', 'gulbi'], laver: ['laver'] })[id === 'kelp' ? 'laver' : id].includes(q.q.kind.buy)), id + ' is sold somewhere');

// ---- the sheet, four bits a texel: decoded again it must look like the drawn picture
const w = 64, h = 64, img = new Uint8ClampedArray(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = (y * w + x) * 4, t = x > 20 && x < 30 && y % 24 < 18; img.set(t ? [196, 30, 36, 255] : [150 + 60 * Math.sin(x / 9), 140 + 50 * Math.sin(y / 11), 110 + 40 * Math.sin((x + y) / 13), 255], o); }
const c5 = v => [(v >> 11) * 255 / 31, (v >> 5 & 63) * 255 / 63, (v & 31) * 255 / 31], MOD = [[2, 8], [5, 17], [9, 29], [13, 42], [18, 60], [24, 80], [33, 106], [47, 183]];
const un = { bc1(D) { const V = new DataView(D.buffer), o = new Float32Array(w * h * 3); for (let b = 0; b < w * h / 16; b++) { const p = V.getUint16(b * 8, true), q = V.getUint16(b * 8 + 2, true), a = c5(p), c = c5(q), s = p > q ? [a, c, a.map((v, i) => (2 * v + c[i]) / 3), a.map((v, i) => (v + 2 * c[i]) / 3)] : [a, c, a.map((v, i) => (v + c[i]) / 2), [0, 0, 0]], bits = V.getUint32(b * 8 + 4, true); for (let i = 0; i < 16; i++) o.set(s[bits >>> 2 * i & 3], (((b / 16 | 0) * 4 + (i >> 2)) * w + b % 16 * 4 + i % 4) * 3); } return o; },
  etc1(D) { const o = new Float32Array(w * h * 3); for (let b = 0; b < w * h / 16; b++) { const q = D.subarray(b * 8, b * 8 + 8), diff = q[3] & 2, flip = q[3] & 1, s3 = v => v > 3 ? v - 8 : v, base = [0, 1].map(k => [0, 1, 2].map(i => { if (!diff) return (k ? q[i] & 15 : q[i] >> 4) * 17; const v = (q[i] >> 3) + (k ? s3(q[i] & 7) : 0); assert.ok(v >= 0 && v < 32); return v << 3 | v >> 2; })), t = [q[3] >> 5, q[3] >> 2 & 7], hi = q[4] << 8 | q[5], lo = q[6] << 8 | q[7];
    for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) { const n = x * 4 + y, k = flip ? +(y > 1) : +(x > 1), m = MOD[t[k]], v = (hi >> n & 1 ? -1 : 1) * m[lo >> n & 1]; o.set(base[k].map(c => Math.max(0, Math.min(255, c + v))), (((b / 16 | 0) * 4 + y) * w + b % 16 * 4 + x) * 3); } } return o; } };
for (const [n, f] of [['bc1', bc1], ['etc1', etc1]]) { const o = un[n](f(img, w, h)); let e = 0; for (let i = 0; i < w * h; i++) for (let c = 0; c < 3; c++) e += (o[i * 3 + c] - img[i * 4 + c]) ** 2; const db = 10 * Math.log10(255 ** 2 / (e / w / h / 3)); assert.ok(db > 30, `${n}: ${db.toFixed(1)} dB`); }

// Late paving under a stationary visitor. The shops, merchants and signs all have to move together.
{
  const THREE = await import('three'), { create } = await import('../public/markets/jungbu.js');
  const scene = new THREE.Scene(), game = { st: { pos: { x: 1973, z: 100 } }, streamer: {}, renderer: { getContext: () => ({ getExtension: () => true }) } };
  let floor = 12, market;
  const worker = globalThis.Worker;
  globalThis.Worker = class { postMessage() {} terminate() {} }; // leave the optional picture sheet pending
  try {
    market = create({ ...K, THREE, scene, G: () => game, ground: () => floor, show: m => (scene.add(m), m), drop: m => m.removeFromParent() });
    market.step(.41);
    // One stretch is rebuilt per step. Stop as soon as the new batch is on screen.
    const heights = () => {
      const ys = market.mesh.geometry.attributes.position;
      return Array.from({ length: ys.count }, (_, i) => ys.getY(i) * market.mesh.scale.y + market.mesh.position.y);
    };
    const rebuild = old => {
      for (let i = 0; i <= market.parts.length && market.mesh?.geometry === old; i++) market.step(.41);
      assert.ok(market.mesh && market.mesh.geometry !== old);
      return heights();
    };
    const y = rebuild();
    const before = market.mesh.geometry, signs = market.stalls.filter(q => q.signs?.length && Math.hypot(q.x - 1973, q.z - 100) < 78);
    assert.ok(signs.length && signs.every(q => q.y === floor));
    floor += .5;
    market.step(.41);
    floor += 1;
    market.step(.41);
    assert.equal(market.mesh.geometry, before);
    market.step(.41);
    assert.ok(signs.every(q => q.y === floor), 're-hang nearby signs without waiting for the visitor to walk away');
    assert.ok(market.men.list.length && market.men.list.every(q => q.floor === floor));
    const shifted = (points, by) => points.length === y.length && points.every((h, i) => Math.abs(h - y[i] - by) < .001);
    assert.ok(shifted(heights(), 1.5), 'carry the old batch with a uniform rise while the new one loads');
    assert.ok(shifted(rebuild(before), 1.5));
    const after = market.mesh.geometry;
    market.step(.41);
    assert.equal(market.mesh.geometry, after);
    // A flat fallback can be much lower than the street. Check all packed heights, including the high signs.
    floor += 18; market.step(.41); market.step(.41);
    assert.ok(shifted(rebuild(after), 19.5), 'no Int16 wrap after a large terrain correction');
  } finally {
    market?.dispose();
    if (worker === undefined) delete globalThis.Worker; else globalThis.Worker = worker;
  }
}

// ---- the ground is handed back to the map when the place closes (markets/floor.js), and the shared shops of these lanes stay away
const src = fs.readFileSync(new URL('../public/markets/jungbu.js', import.meta.url), 'utf8'); assert.match(src, /holdFloor\(/); assert.match(src, /dispose\(\) \{[^\n]*off\?\.\(\)/); assert.ok(!/keepers\(/.test(src));
console.log(`ok jungbu and bangsan: ${A.length} and ${B.length} places, ${boxes.length} with goods outside`);
