// Fitting the ground roads outside Seoul to their surveyed lanes (scripts/lib/road-fit/): the rules on small streets, then what the
// committed tiles must show: surveyed lanes on asphalt, roads that still meet, whole arms for the zebras.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chainIndex, chainsOf, keyOf, mayFit, placeAt } from '../scripts/lib/road-fit/chains.mjs';
import { claimLanes } from '../scripts/lib/road-fit/claim.mjs';
import { sections, smoothLine, steadyWidths } from '../scripts/lib/road-fit/section.mjs';
import { followed, meetings, movePoints, passOn, shiftAt, solve } from '../scripts/lib/road-fit/nodes.mjs';
import { crowded, doubled, planChain } from '../scripts/lib/road-fit/plan.mjs';
import { rewrite, widthSteps } from '../scripts/lib/road-fit/apply.mjs';
import { looseEnds, sideBySide } from '../scripts/lib/road-fit/check.mjs';
import { lanePoints } from '../scripts/lib/road-fit/lanes.mjs';
import { heldPlaces } from '../scripts/lib/road-fit/held.mjs';
import { readPacks } from '../scripts/lib/regional-packs.mjs';

const close = (a, b, e, m) => assert.ok(Math.abs(a - b) <= e, `${m}: ${a} against ${b}`);
const road = (pts, w = 10, c = 2, fl = 0) => ({ c, fl, w10: w * 10, pts });
// Lanes of a straight street heading east at z = mid, n a side, 3.2 m each. Traffic keeps right: eastbound lies south, +z.
const lanes = (x0, x1, mid, n) => { const out = []; for (let x = x0 + 5; x < x1; x += 10) for (let k = 0; k < n; k++) for (const s of [1, -1]) out.push({ x, z: mid + s * (1.6 + 3.2 * k), ux: s, uz: 0, l: 10 }); return out; };
const open = (p, half, side, want) => want;
const plan = (ch, claims, more = {}) => planChain(ch, { claims, nodeNear: () => false, pinned: () => false, held: () => false, free: open, why: {}, ...more });

// 1. Chains: straight on through shared points, whatever way a record runs, never into another class or width.
{
  const a = road([0, 0, 500, 0]), b = road([1000, 0, 500, 0]), c = road([1000, 0, 1500, 0], 12), side = road([500, 0, 500, 300]);
  const all = chainsOf([a, side, b, c]), main = all.find(q => q.parts.some(p => p.r === a));
  assert.equal(all.length, 3); assert.equal(main.L, 1000); assert.deepEqual(main.parts.map(p => p.r === b ? p.back : null).filter(v => v !== null), [main.P[0][0] === 0]);
  assert.deepEqual(placeAt(main, 250).slice(0, 2).map(Math.round), [main.P[0][0] ? 750 : 250, 0]);
  assert.ok(mayFit(a) && !mayFit(road([0, 0, 9, 0], 10, 2, 1)) && !mayFit(road([0, 0, 9, 0], 10, 2, 50)) && !mayFit(road([0, 0, 9, 0], 10, 4)), 'no decks, no ramps, no lanes');
}
// 2. A street of 10 m where the survey has three lanes a side, 2 m south of the drawn line.
{
  const [ch] = chainsOf([road([0, 0, 600, 0])]), index = chainIndex([ch]), claims = claimLanes(lanes(0, 600, 2, 3), index).get(ch);
  assert.equal(claims.length, 60 * 6);
  const S = Array.from({ length: 61 }, (_, k) => k * 10), rows = sections(ch, S, claims);
  close(rows[30][0], 5 * 3.2 + 4.4, .01, 'width'); close(rows[30][1], 2, .01, 'middle');
  const p = plan(ch, claims);
  close(p.W[30], 20.4, .3, 'steady width'); close(p.C[30], 2, .01, 'shift'); assert.equal(new Set(p.W).size, 1);
  // Room: a wall 9 m south of the line holds the street back, and it never gets narrower for it.
  const tight = plan(ch, claims, { free: (at, half, side, want) => side > 0 ? Math.min(want, 9) : Math.min(want, 5.5) });
  assert.ok(tight.W[30] <= 14.6 && tight.W[30] >= 10 && tight.C[30] + tight.W[30] / 2 <= 9.05, JSON.stringify([tight.W[30], tight.C[30]]));
  // A held place in the middle keeps its width and its line, and the road comes back to it gently.
  const held = plan(ch, claims, { held: x => x > 280 && x < 320 });
  assert.equal(held.W[30], 10); assert.equal(held.C[30], 0); close(held.C[5], 2, .01, 'far from it');
  for (let k = 1; k < held.C.length; k++) assert.ok(Math.abs(held.C[k] - held.C[k - 1]) <= .61, 'no bend sharper than 6 cm a metre');
  // Only one direction surveyed: nothing is known about the other half.
  assert.equal(plan(ch, claims.filter(c => c[2] > 0)), null);
  // Lanes of another road 30 m off are not ours, nor are those of a cross street.
  assert.equal(claimLanes(lanes(0, 600, 30, 2), index).size, 0);
  assert.equal(claimLanes([{ x: 300, z: 1, ux: 0, uz: 1, l: 10 }], index).size, 0);
}
// 3. Steady widths: a turning pocket of 40 m does not widen the street, a real change does, at a junction if there is one.
{
  const row = (k, a, b) => Array.from({ length: k }, () => [a, b]), W = steadyWidths(10, [...row(30, 14, 0), ...row(4, 17, 0), ...row(30, 14, 0), ...row(40, 21, 0)], []);
  assert.deepEqual([...new Set(W)], [14, 21]); assert.equal(W[32], 14);
  const line = smoothLine([...row(20, 10, 3), ...Array(20).fill(null)], Array(40).fill(-9), Array(40).fill(9), Array(40).fill(false));
  close(line[10], 3, .01, 'on the survey'); assert.equal(line[39], 0, 'back to the old line without it');
  const steps = widthSteps({ S: [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120], W: [10, 10, 10, 10, 10, 10, 14, 14, 14, 14, 14, 14, 14] }, 120, [70]);
  assert.deepEqual(steps, [[0, 10], [70, 14]], 'on the junction');
  const taper = widthSteps({ S: [0, 100, 200], W: [10, 10, 14] }, 200, []);
  assert.ok(taper.length === 6 && taper.every((q, i) => !i || q[1] - taper[i - 1][1] <= .81 && q[0] - taper[i - 1][0] >= 2), JSON.stringify(taper));
}
// 4. Shared points: a crossing meets both wishes, side streets and the streets behind them follow and stay joined.
{
  assert.deepEqual(solve([[0, 1, 2], [1, 0, -3]]).map(v => Math.round(v * 100) / 100), [-3, 2]);
  close(Math.hypot(...solve([[0, 1, 2], [0, 1, 4]])), 3, .01, 'two wishes on one line are averaged');
  const main = road([0, 0, 300, 0, 600, 0]), side = road([300, 0, 300, 20], 6, 4), next = road([300, 20, 300, 200], 6, 4), stop = road([450, 2, 450, 90], 6, 4), all = [main, side, next, stop];
  const fit = chainsOf([main]), other = chainsOf([side, next, stop]), index = chainIndex([...fit, ...other]), [ch] = fit, p = plan(ch, claimLanes(lanes(0, 600, 2, 3), index).get(ch));
  const ends = all.flatMap(r => [0, 1].map(e => { const q = r.pts, x = e ? q.at(-2) : q[0], z = e ? q.at(-1) : q[1]; return [keyOf(x, z), x, z, e ? 0 : 0, 1]; }));
  const moves = movePoints(new Map([[ch, p]]), index, new Set(), ends), meets = new Set(ends.map(e => e[0]));
  for (let k = 0; k < 4; k++) for (const r of [side, next, stop]) passOn(r.pts, moves, meets, new Set());
  close(moves.get(keyOf(300, 0))[1], 2, .01, 'junction'); close(moves.get(keyOf(450, 2))[1], 2, .01, 'an end on the asphalt without a shared point');
  const arms = meetings(ch, index); assert.deepEqual(arms.map(Math.round), [300, 450]);
  const shared = new Map([[keyOf(300, 0), 3]]), made = rewrite(ch, p, moves, shared, arms).get(main), dm = v => Math.round(v * 10) / 10;
  const now = [...made, ...[side, next, stop].map(r => ({ ...r, pts: (followed(r.pts, moves) || r.pts).map(dm) }))];
  assert.equal(looseEnds(all, now, moves).loose, 0);
  assert.equal(made.length, 1); assert.equal(made[0].w10, 205); assert.ok(made[0].pts.length <= 8, 'no needless points: ' + made[0].pts);
  const far = followed(next.pts, moves); close(far.at(-1), 200, .01, 'the far end stays');
  close(shiftAt(p, 300), 2, .01, 'shift');
}
// 5. Two lines for one street: one is fitted. Two streets that would run into each other are seen.
{
  const a = road([0, 0, 600, 0], 14), b = road([0, 5, 600, 5], 14), [A, B] = chainsOf([a, b]), index = chainIndex([A, B]), P = { S: [0, 300, 600], W: [14, 14, 14], C: [0, 0, 0] };
  const twins = doubled(new Map([[A, P], [B, P]]), index, new Map([[A, [1, 2, 3]], [B, [1]]]));
  assert.deepEqual([...twins], [B]);
  const c = road([0, 16, 600, 16], 14), [C, D] = chainsOf([a, c]), wide = { S: [0, 300, 600], W: [22, 22, 22], C: [0, 0, 0] };
  assert.equal(crowded(new Map([[C, wide]]), chainIndex([C, D])).size, 1); assert.equal(crowded(new Map([[C, P]]), chainIndex([C, D])).size, 0);
  assert.ok(sideBySide([a, b]) > 100 && sideBySide([a, c]) === 0);
}
// 6. The committed tiles, one city each side of the country: lanes on asphalt, and whole roads.
const { origin } = JSON.parse(readFileSync('public/chunks/manifest.json')), { rTiles } = JSON.parse(readFileSync('public/data/korea-atlas.json')), have = new Set();
for (let i = 0; i < rTiles.length; i += 2) have.add(rTiles[i] + '_' + rTiles[i + 1]);
for (const [name, x, z, least] of [['Gwangju', -11400, 268400, .81], ['Daejeon', 33500, 134600, .72]]) {
  const gx = Math.floor(x / 16000), gz = Math.floor(z / 16000), idx = [], recs = [];
  for (let i = gx - 1; i <= gx + 1; i++) for (let j = gz - 1; j <= gz + 1; j++) if (have.has(i + '_' + j)) idx.push(i, j);
  for (const t of readPacks('public/korea', idx).values()) for (const r of t.roads) { assert.ok(r.w10 >= 20 && r.w10 <= 700, name + ' width ' + r.w10); if (r.c <= 4 && !(r.fl & 65)) recs.push(r); }
  const index = chainIndex(chainsOf(recs)); let all = 0, on = 0;
  for (let i = Math.floor(x / 2000) - 1; i <= Math.floor(x / 2000) + 1; i++) for (let j = Math.floor(z / 2000) - 1; j <= Math.floor(z / 2000) + 1; j++) for (const p of lanePoints('public/data/hd', i, j)) {
    all += p.l; for (const e of index.near(p.x, p.z, 24)) { if (Math.abs(e.ux * p.ux + e.uz * p.uz) < .9) continue; const dx = p.x - e.ax, dz = p.z - e.az, t = dx * e.ux + dz * e.uz; if (t > -1 && t < e.l + 1 && Math.abs(dz * e.ux - dx * e.uz) < e.ch.w / 2) { on += p.l; break; } }
  }
  console.log(`[info] ${name}: ${(100 * on / all).toFixed(1)} % of ${(all / 1000).toFixed(0)} km of surveyed lanes lie on asphalt`);
  assert.ok(on / all > least, `${name}: ${(on / all).toFixed(3)} of the surveyed lanes on asphalt`);
}
// 7. Hand-fitted and modelled places are known.
{ const h = heldPlaces(origin); assert.ok(h.held(31000, 133300) && h.held(30400, 119066) && !h.held(-11412, 268480)); }
console.log('[PASS] regional roads fitted to their surveyed lanes');
