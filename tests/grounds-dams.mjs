// Dams outside Seoul: every kind stands between lake and valley on smooth, rough and bent ground, people can walk over the crest and not through the body, coarse ground
// that is refined later has a dam built anew.
import assert from 'node:assert/strict';
import { fitOf, settle, slopeOf } from '../public/grounds/dams/fit.js';
import { KINDS, encodeDam } from '../public/grounds/dams/format.js';
import { createLine } from '../public/grounds/dams/line.js';
import { FAR } from '../public/grounds/dams/plan.js';
import { strip } from '../public/nature/index.js';
import { createSolids } from '../public/traffic-ext/moving-solids.js';
import { checkSite, outward, testEnv } from './lib/countryside.mjs';
import { damOf, fieldsOf, moduleOf, valleyOf } from './lib/dam-valley.mjs';

// the ruler: the valley lies to the right of the way along the crest
const ruler = createLine([[0, 0], [10, 0], [20, 0]]);
assert.deepEqual(ruler.at(1, 5), [10, 5]);
assert.equal(ruler.station(15), 1.5);
assert.equal(ruler.yaw(0, 2), 0);

const CASES = {
  fill: { intake: 1, name: '시험저수지', spill: 2, wide: 2, run: 60 },
  tunnel: { kind: 'fill', intake: 2, spill: 15, wide: 2, mouth: 46, run: 78 },
  road: { kind: 'fill', road: 3, intake: 1, spill: 15, wide: 2, mouth: 46, run: 78 },
  rock: { intake: 2, town: 1, name: '시험댐', spill: 2, wide: 4, run: 70, bays: 4, bay: 9.5, gate: 6 },
  faced: { inward: 1.4, outward: 1.4, town: 1 },
  dike: { level: 0, freeboard: 5, floor: 0 },
  wall: { spill: 7, wide: 6, run: 60, bays: 6, bay: 10, gate: 6, town: 1, intake: 2 },
  open: { kind: 'wall', spill: 8, wide: 4, run: 60 },
  weir: { crest: 1.5, freeboard: 0 },
  sluice: { crest: 3, freeboard: 0, valley: Array(5).fill(20), lake: Array(5).fill(20) },
};
const built = new Set();
for (const [name, { kind = name, ...more }] of Object.entries(CASES)) {
  const river = kind === 'weir' || kind === 'sluice';
  const at = kind === 'dike' ? { level: 1.15, deep: 1 } : {};
  for (const [rough, bend] of [[0, 0], [1.2, 0], [.6, 14]]) {
    const env = await testEnv({ ...valleyOf({ rough, river, ...at }), day: 200 });
    const dam = settle(damOf(kind, more, bend), env);
    let far = 0;
    for (const p of dam.parts) {
      const a = checkSite(moduleOf(p), p, env, { high: 34, deep: 8 });
      for (const g of a.shapes) assert(outward(g) > .94, `${name} ${p.kind} ${rough}: ${outward(g)}`);
      if (a.tris[0] + a.tris[1]) built.add(p.kind);
      far += FAR.has(p.kind) ? a.tris[0] : 0;
      assert(a.steps < 40);
    }
    assert(far > 40 && far < 2600, `${name}: ${far} triangles of the whole body`);
    assert.equal(new Set(dam.parts.map(p => p.k)).size, dam.parts.length, name + ': keys');
  }
}
assert.deepEqual([...built].sort(), ['bank', 'buoy', 'chute', 'gauge', 'intake', 'lamp', 'name', 'over', 'rail', 'sluice', 'stairs', 'tower', 'wall', 'warning', 'weir']);

// levels: the crest stands above the lake that is there, and a slope never dips under the ground
{
  const env = await testEnv({ ...valleyOf({ rough: 1 }), day: 200 });
  const dam = damOf('fill');
  const fit = fitOf(dam, env);
  assert(Math.abs(fit.water - 50) < .3, String(fit.water));
  assert(fit.crest >= fit.water + dam.freeboard - 1e-6);
  for (let i = 2; i < 19; i++) {
    const rows = slopeOf(dam, fit, i, 1, { slope: 2, limit: 80, rows: 5, berm: 3 });
    for (const [k, [d, y]] of rows.entries()) {
      if (k) assert(d > rows[k - 1][0] && y <= rows[k - 1][1] + .2);
      if (k < rows.length - 1) assert(y > fit.ground(i, d), `station ${i}, ${d} m`);
    }
  }
  // the lake of the bake is only believed where no water is found
  assert.equal(fitOf(damOf('fill'), { ...env, H: env.H, cover: () => 11 }).water, 50);
}

/** Highest floor under a place, as the game asks its registry of walkable things */
async function floors(kind, more) {
  const env = await testEnv({ ...valleyOf(), day: 200 });
  const dam = settle(damOf(kind, more), env);
  const solids = createSolids();
  const blocks = [];
  for (const p of dam.parts.filter(q => FAR.has(q.kind))) {
    const out = checkSite(moduleOf(p, blocks), p, env, { high: 34, deep: 8 });
    for (const [x, z, y, yaw, P, hw, rail] of out.ways) {
      const [fx, fz] = [Math.cos(yaw), -Math.sin(yaw)];
      for (const { t, parts } of strip(P, hw, rail)) solids.move(solids.add(parts), x + fx * t, y, z + fz * t, fx, fz);
    }
  }
  return { dam, env, fit: fitOf(dam, env), blocks, top: (i, d) => Math.max(env.H(...dam.line.at(i, d)), solids.top(...dam.line.at(i, d), 90)) };
}

for (const kind of ['fill', 'rock', 'faced']) {
  const { dam, fit, top } = await floors(kind, {});
  let last = null;
  // across the dam from the lake to the valley: no hole, no step that a walker could not take
  for (let d = -9; d < 60; d += .5) {
    const y = top(6.4, d);
    if (last !== null) assert(Math.abs(y - last) < .6, `${kind}: a step of ${(y - last).toFixed(2)} m at ${d} m`);
    last = y;
  }
  // and along the crest
  for (let i = 2; i < 18; i += .13) assert(Math.abs(top(i, 0) - fit.top(i)) < .3, `${kind} ${i}: ${top(i, 0)} ${fit.top(i)}`);
  assert(dam.line.last === 20);
}
{
  const { dam, fit, top, blocks } = await floors('wall', { spill: 7, wide: 6, run: 60, bays: 6, bay: 10, gate: 6 });
  for (let i = 2; i < 18; i += .13) assert(Math.abs(top(i, 1) - fit.top(i)) < .5, `wall ${i}: ${top(i, 1)} ${fit.top(i)}`);
  const hit = ([x, z], y) => blocks.some(b => y < b.top && insideOf(b.pts, x, z));
  for (let i = 3; i < 17; i += .3) {
    assert(hit(dam.line.at(i, 0), fit.water), 'a way through the wall at ' + i);
    assert(!hit(dam.line.at(i, 1), fit.top(i)), 'the crest is blocked at ' + i);
  }
}
function insideOf(P, x, z) {
  let c = false;
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if ((P[i + 1] > z) !== (P[j + 1] > z) && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c;
  return c;
}

// nothing stands where a road crosses, and there the body is closed by a wall
{
  const env = await testEnv({ ...valleyOf(), day: 200 });
  const valley = Array(21).fill(80);
  valley[10] = 0;
  const dam = settle(damOf('fill', { valley }), env);
  const banks = dam.parts.filter(p => p.kind === 'bank');
  assert(banks.every(p => p.to < 10 || p.from > 10));
  const [S, inner] = [9, 4].map(to => banks.find(p => p.to === to)).map(p => checkSite(moduleOf(p), p, env, { high: 34, deep: 8 }));
  assert(S.tris[0] > inner.tris[0] / 2 + 4, 'the open end has its wing wall');
}

// a dam is built anew when the ground under it is refined or the season turns, and only then
{
  let up = 0;
  let day = 200;
  const land = valleyOf();
  const env = await testEnv({ H: (x, z) => land.H(x, z) + up, cover: land.cover });
  const now = Object.create(env, { day: { get: () => day } });
  const dam = settle(damOf('fill'), now);
  assert.equal(dam.version, 0);
  assert.equal(settle(dam, now).version, 0);
  up = 1.5;
  assert.equal(settle(dam, now).version, 1);
  assert(dam.parts.every(p => p.version === 1));
  assert(Math.abs(fitOf(dam, now).water - 51.5) < .3);
  day = 10;
  assert.equal(settle(dam, now).version, 2);
}

// rows keep what they are given
{
  const dam = damOf('rock', CASES.rock);
  const fields = fieldsOf('rock', CASES.rock);
  for (const k of ['level', 'freeboard', 'crest', 'inward', 'outward', 'bay', 'gate', 'run']) assert(Math.abs(dam[k] - fields[k]) < .06, k);
  assert.equal(dam.name, '시험댐');
  assert.equal(encodeDam(fields, []).length, 1 + 17 + 1 + 3 + 1 + 42);
  assert.equal(KINDS.length, 7);
}
console.log('[PASS] dams stand on made up ground, can be walked on, and follow the ground');
