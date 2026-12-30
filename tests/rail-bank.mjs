// 지방 선로의 둑(public/structs/rail-bank): 흙은 쌓기만 하고, 도로와 승강장과 터널 입구에서는 땅 높이를 지키며, 이어진 선로는 단차가 없다.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { decodeCrossings, encodeCrossings } from '../public/structs/rail-bank/codec.js';
import { crossingIndex } from '../public/structs/rail-bank/table.js';
import { createHeap } from '../public/structs/rail-bank/heap.js';
import { network } from '../public/structs/rail-bank/network.js';
import { GRADE, HIGHEST, RAMP, raise } from '../public/structs/rail-bank/raise.js';
import { drawSide, FOOT, section, SHOULDER } from '../public/structs/rail-bank/shape.js';
import { blocksOf, createSolids } from '../public/structs/rail-bank/solids.js';
import { createRailBanks, mastFoot } from '../public/structs/rail-bank/layer.js';
import { crossings, joinNear } from '../scripts/lib/rail-bank/crossings.mjs';

const run = g => { let r; do r = g.next(); while (!r.done); return r.value; }, near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, `${a} is not ${b}`);

// 자료: 되읽으면 같고, 잘린 파일은 거절한다
const some = [{ x: -5000, z: 12, r: 6 }, { x: 30, z: -70000, r: 14 }, { x: 31, z: 5, r: 200 }], bytes = encodeCrossings(some);
assert.deepEqual(decodeCrossings(bytes), some);
assert.throws(() => decodeCrossings(bytes.subarray(0, -1)));
assert.throws(() => decodeCrossings(new Uint8Array(20)));
const real = decodeCrossings(readFileSync(new URL('../public/data/rail-crossings.bin', import.meta.url)));
assert.ok(real.length > 4000 && real.every(c => c.r >= 6 && c.r < 80), 'crossings of the whole country');
const find = crossingIndex(some);
assert.ok(find(0, 0, 500).includes(some[2]) && !find(0, 0, 500).includes(some[1]));

// 만나는 곳: 건널목과 위로 지나는 도로는 세고, 도로 터널과 철도 다리는 세지 않는다
const roadAt = (x, fl) => ({ pts: [x, -40, x, 40], fl, w10: 80 }), met = crossings([[[0, 0, 0], [300, 0, 0], [600, 0, 1], [900, 0, 1]]], [roadAt(50, 0), roadAt(150, 1), roadAt(250, 64), roadAt(700, 0)]);
assert.deepEqual(met.map(c => [Math.round(c.x), c.deck]), [[50, false], [150, true]]);
const joined = joinNear([{ x: 0, z: 0, w: 8 }, { x: 0, z: 4, w: 8 }, { x: 90, z: 0, w: 4 }]);
assert.equal(joined.length, 2); near(joined[0].r, 11); near(joined[1].r, 6);

// 힙: 큰 값부터
const heap = createHeap(4), given = Array.from({ length: 300 }, (_, i) => (i * 7919) % 1009);
given.forEach((v, i) => heap.push(v, i));
const got = []; while (heap.size) { const i = heap.pop(); near(heap.value, given[i]); got.push(heap.value); }
assert.deepEqual(got, given.slice().sort((a, b) => b - a));

// 선로망: 끝이 같은 조각은 이어지고, 나란한 두 선로는 묶이고, 엇갈려 지나는 선로는 묶이지 않는다
const line = (x0, z0, x1, z1, n = 10, state = 0) => Array.from({ length: n + 1 }, (_, i) => [x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n, 0, state]);
const a = line(0, 0, 200, 0), b = line(200, 0, 400, 0), twin = line(0, 4.5, 400, 4.5), across = line(100, -80, 100, -10);
const web = run(network([a, b, twin, across]));
assert.equal(web.at.get(a).ids.at(-1), web.at.get(b).ids[0]);
const tied = i => { const L = web.E[i]; for (let k = 0; k < L.length; k += 2) if (L[k + 1] === 0) return L[k]; return -1; };
assert.ok(web.at.get(a).ids.every(i => web.at.get(twin).ids.includes(tied(i))));
assert.ok(web.at.get(across).ids.every(i => tied(i) < 0));

// 높이: 땅보다 낮아지지 않고, 정해진 곳은 그대로, 나머지는 완만하게
const chain = n => Array.from({ length: n }, (_, i) => [...(i ? [i - 1, 10] : []), ...(i < n - 1 ? [i + 1, 10] : [])]);
const ground = Float64Array.from({ length: 200 }, (_, i) => 6 * Math.sin(i / 9) + 2 * Math.sin(i / 2.3)), none = new Float64Array(200).fill(NaN), free = run(raise(ground, none, chain(200)));
free.forEach((y, i) => { assert.ok(y >= ground[i] - 1e-9 && y <= ground[i] + HIGHEST + 1e-9); });
const steep = Y => { let n = 0; for (let i = 1; i < Y.length; i++) if (Math.abs(Y[i] - Y[i - 1]) > 10 * RAMP + 1e-6) n++; return n; };
assert.ok(steep(ground) > 60 && steep(free) < steep(ground) / 4, `${steep(ground)} steep steps became ${steep(free)}`);
for (let i = 1; i < 200; i++) if (free[i] > ground[i] + .01 && free[i] < ground[i] + HIGHEST - .01) assert.ok(free[i] >= free[i - 1] - 10 * GRADE - 1e-6);
const road = none.slice(); road[42] = ground[42];
const kept = run(raise(ground, road, chain(200)));
near(kept[42], ground[42]);
for (let i = 0; i < 200; i++) assert.ok(kept[i] <= Math.max(ground[i], ground[42] + RAMP * 10 * Math.abs(i - 42)) + 1e-6, 'the ramp to a road is even');
const holed = ground.slice(); holed[90] = NaN;
assert.ok(run(raise(holed, none, chain(200))).every((y, i) => i === 90 ? Number.isNaN(y) : Number.isFinite(y)), 'missing terrain does not spread');

// 옆면: 낮으면 비탈만, 높으면 비탈 아래 옹벽. 언제나 땅 밑까지 닿는다
for (const h of [.4, 1.5, 2, 5, 8]) { const s = section(h); near(s.at(-1)[1], h + .3); assert.ok(s.every(([o]) => o > SHOULDER && o <= FOOT + 1e-9)); assert.equal(s.length, h > (FOOT - SHOULDER) / 1.4 ? 2 : 1); }

// 조립: 골짜기를 건너는 선로
const valley = x => -7 * Math.exp(-(((x - 200) / 60) ** 2)), points = p => { let d = 0; return p.map((q, i) => { if (i) d += Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]); return [q[0], q[1], valley(q[0]) + .25, q[3], d]; }); };
const bin = encodeCrossings([{ x: 330, z: 2, r: 8 }]); let calls = 0, ready = 0;
globalThis.fetch = async () => { calls++; return { ok: true, arrayBuffer: async () => bin.slice().buffer }; };
const held = []; const collider = { addExtra: l => held.push(l), removeExtra: l => held.splice(held.indexOf(l), 1) };
const banks = createRailBanks({ url: 'x', onReady: () => ready++, collider: () => collider }), gnd = x => valley(x);
const build = (pieces, ...rest) => { run(banks.begin(200, 0, 500, pieces, gnd, ...rest)); return pieces.map(p => { const S = points(p); banks.lift(S, p, gnd); banks.solid(S); return S; }); };
const pair = line(0, 4.5, 400, 4.5, 20);
const before = build([a, b, pair]);
assert.ok(before.flat().every(s => !s.high), 'no bank before the crossings are known');
await new Promise(r => setTimeout(r, 5));
assert.equal(ready, 1);
const [A, B, W] = build([a, b, pair]); banks.show();
assert.equal(calls, 1);
near(A.at(-1)[2], B[0][2]);
assert.ok(A.at(-1)[2] - valley(200) > 3, 'the dip is filled');
for (const s of [...A, ...B]) near(s[2], W.reduce((m, t) => Math.hypot(t[0] - s[0]) < Math.hypot(m[0] - s[0]) ? t : m)[2], .25);
assert.ok(held.length === 1 && banks.count === held[0].length && banks.count > 5);
for (const o of held[0]) { let area = 0; for (let i = 0; i < 8; i += 2) area += o.pts[i] * o.pts[(i + 3) % 8] - o.pts[(i + 2) % 8] * o.pts[i + 1]; assert.ok(area > 0 && o.x1 > o.x0 && o.z1 > o.z0 && o.walkableRoof); }
const old = held[0]; build([a, b]); banks.show();
assert.ok(held.length === 1 && held[0] !== old, 'the blocks of the last build are gone');
// 모양: 나란한 선로 사이는 평평하게 메우고, 바깥쪽은 땅까지, 자료가 끝나는 곳은 막는다
assert.ok(A.filter(s => s.high).every(s => s.twin[1] === 0 ? s.twin[0] > 2 : s.twin[1] > 2), 'the next track is on one side');
const lone = build([line(140, 0, 260, 0, 12)])[0]; assert.ok(lone[0].cap && !lone[6].cap && lone[6].high);
const drawn = (S, i, sd) => { const F = [], [m, n] = [S[i], S[i + 1]]; drawSide({ quad: (...q) => F.push(q.slice(0, 4)), conc: () => [0, 0] }, (s, o, dy) => [s[0], s[2] + dy, s[1] + o], m, n, sd, .1); return F; };
const mid = A.findIndex(s => s[0] === 180), inner = A[mid].twin[1] ? 1 : -1;
assert.equal(drawn(A, mid, inner).length, 1);
assert.ok(Math.min(...drawn(A, mid, -inner).flat().map(q => q[1])) < valley(180), 'the outer side reaches the ground');
const closed = Object.assign([0, 0, 5, 0, 0], { bank: [0, 0], twin: [0, 0], high: true, cap: true }), next = Object.assign([10, 0, 5, 0, 10], { bank: [0, 0], twin: [0, 0] });
assert.equal(drawn([closed, next], 0, 1).length, drawn([Object.assign(closed.slice(), { bank: [0, 0] }), next], 0, 1).length + 2);

// 비탈에 걸친 선로는 쌓지 않아도 낮은 쪽을 받친다. 도로와 만나는 곳은 막지 않는다
const hill = (x, z) => z * .5, slant = [line(0, 0, 400, 0, 40)]; run(banks.begin(200, 0, 500, slant, hill));
const S1 = points(slant[0]).map(s => { s[2] = 1.4; return s; }); banks.lift(S1, slant[0], hill); banks.solid(S1);
assert.ok(S1.filter(s => Math.abs(s[0] - 330) > 20).every(s => s.high) && !S1.find(s => s[0] === 330).high && banks.count > 0);

// 승강장과 터널 입구, 다리 끝
const [P1] = build([a, b], [[150, 4, 190, 4]]);
P1.filter(s => s[0] > 150 && s[0] < 190).forEach(s => near(s[2], valley(s[0]) + .25, .3));
const [H1] = build([a, b], [], (p, d) => p === a && d < 60 ? -2 : null);
assert.ok(H1.every(s => s[2] >= valley(s[0]) + .25 - 1e-9), 'the cutting itself is dug elsewhere');
const deck = line(200, 0, 400, 0, 10, 1);
build([a, deck]);
assert.ok(banks.end(deck, 0) > valley(200) + 3 && Number.isNaN(banks.end(deck, 1)), 'a bridge starts where the bank ends');
banks.close(); assert.equal(held.length, 0);
assert.deepEqual(blocksOf(points(a)), []);
createSolids(() => null).show([1]);
near(mastFoot(3, null), 3); near(mastFoot(3, 1), 1); near(mastFoot(3, 3.4), 3); near(mastFoot(3, 6), 5.7);
console.log(`rail-bank: ${real.length} crossings, ${steep(ground)} steep steps down to ${steep(free)}, joints level, blocks released`);
