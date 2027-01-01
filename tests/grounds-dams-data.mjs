// The baked dams outside Seoul: every row keeps off roads, houses and what others draw, stands on the real heights of the ground, and the bake writes the same again.
import assert from 'node:assert/strict';
import { hash } from '../public/nature/kit.js';
import { fitOf, settle } from '../public/grounds/dams/fit.js';
import { BANKS, KINDS, decodeDam } from '../public/grounds/dams/format.js';
import { edgeOf } from '../public/grounds/dams/line.js';
import { FAR } from '../public/grounds/dams/plan.js';
import { partsNear, store } from '../public/grounds/dams/real.js';
import { createStore } from '../public/grounds/store.js';
import { bake } from '../scripts/bake-grounds-dams.mjs';
import { rows } from '../scripts/lib/grounds/barriers/drawn.mjs';
import { isFree } from '../scripts/lib/grounds/clear.mjs';
import { createWorks } from '../scripts/lib/grounds/dams/drawn.mjs';
import { FIGURES } from '../scripts/lib/grounds/dams/figures.mjs';
import { DIR } from '../scripts/lib/grounds/pack.mjs';
import { O } from '../scripts/lib/korea-cells.mjs';
import { readFileSync } from 'node:fs';
import { checkSite, outward, testEnv } from './lib/countryside.mjs';
import { moduleOf } from './lib/dam-valley.mjs';

const { differ, kept, count } = bake({ check: true });
assert.deepEqual(differ, [], 'run node scripts/bake-grounds-dams.mjs');

const dams = rows('dams', decodeDam);
assert.equal(dams.length, kept.length);
assert(dams.length > 450, String(dams.length));
assert.equal(new Set(dams.map(d => d.k)).size, dams.length);
for (const kind of KINDS) assert(dams.some(d => d.kind === kind), kind);
assert(count['in waterworks'] >= 50, 'the great dams are drawn by public/waterworks');

const works = createWorks();
for (const d of dams) {
  const { line } = d;
  assert(!works(line.P), d.k + ' is drawn already');
  assert(line.last >= 2 && d.valley.length === line.last + 1 && d.lake.length === d.valley.length);
  assert(d.valley.some((v, i) => v && d.valley[i + 1]), d.k + ' stands nowhere');
  assert(!(O.lon + d.x / O.kx > 128.95 && O.lat - d.z / O.kz < 34.75), 'a dam in Japan');
  // free of houses, rails and roads, but for the road that is its crest
  if (!d.road) line.P.forEach((p, i) => { if (d.valley[i]) assert(isFree(...p, .5, 6), `${d.k}: station ${i} on a road or in a house`); });
  if (BANKS.has(d.kind)) {
    assert(d.crest >= 3 && d.crest <= 10 && d.outward >= 1.4 && d.outward <= 3.1 && d.freeboard >= .9 && d.freeboard <= 35, d.k);
    for (const v of d.valley) assert(!v || v > edgeOf(d), d.k + ': no room for its crest');
  }
  if (d.wide) {
    assert(d.spill >= 0 && d.spill + d.wide <= line.last && d.run > d.mouth + 10, d.k + ': spillway');
    assert(d.valley.slice(d.spill, d.spill + d.wide + 1).every(v => v >= d.run - .5), d.k + ': something in the way of the chute');
    if (d.road) assert(d.mouth > d.road, 'a road goes over its spillway');
  }
  assert(d.name.length < 12 && /^[가-힣0-9 ]*$/.test(d.name), d.name);
}
// the lakes of the game lie near their published levels, within what the survey of 2000 saw of them: most within 5 m, the Gachang dam 10 m lower
const off = kept.filter(k => k.figures.full).map(({ dam, figures }) => Math.abs(dam.level - figures.full));
assert(off.length > 5 && Math.max(...off) < 11 && off.filter(v => v < 5).length > off.length * .7, off.join(' '));
assert.equal(kept.filter(k => k.figures.source).length, Object.keys(FIGURES).length, 'every published dam is there');
for (const f of Object.values(FIGURES)) assert(f.source.length > 10 && f.name);

// on the real ground: the part limits, faces that look outwards, and a body that covers the survey's ridge
const day = 200;
let parts = 0;
let most = 0;
const under = [];
const nations = await testEnv({ day });
for (const [n, { dam, land }] of kept.entries()) {
  if (n % 5 && !dam.bays && BANKS.has(dam.kind) && dam.kind === 'fill') continue;
  // beyond the heights of the test there is none, and the elevation data have holes tens of metres deep
  const H = (x, z) => Math.max(Number.isFinite(land.H(x, z)) ? land.H(x, z) : dam.level, dam.floor - 12);
  const env = Object.create(nations, { H: { value: H }, cover: { value: land.cover }, day: { value: day } });
  const own = settle(dams.find(d => d.k === `${Math.round(dam.x * 10)},${Math.round(dam.z * 10)}`), env);
  let far = 0;
  for (const p of own.parts) {
    const a = checkSite(moduleOf(p), p, env, { high: 75, deep: 60 });
    for (const g of a.shapes) assert(outward(g) > .9, `${p.k}: ${outward(g)}`);
    if (FAR.has(p.kind)) far += a.tris[0];
    parts++;
  }
  most = Math.max(most, far);
  if (!BANKS.has(own.kind) || own.road) continue;
  const fit = fitOf(own, env);
  for (let i = 0; i <= own.line.last; i++) if (fit.stands(i)) under.push(fit.top(i) - fit.ground(i, 0));
}
assert(parts > 1500 && most < 4000, `${parts} parts, ${most} triangles of one dam`);
assert(Math.min(...under) >= .05, 'the ground shows through a crest');

// the store of the game reads them, and keeps the same objects
const file = async name => (name.endsWith('.json') ? JSON.parse(readFileSync(DIR + '/' + name)) : new Uint8Array(readFileSync(DIR + '/' + name)));
const own = createStore('dams', decodeDam, { get: file });
const one = dams[Math.floor(hash(1, 2) * dams.length)];
own.near(one.x, one.z, 10);
await new Promise(done => setTimeout(done, 20));
own.near(one.x, one.z, 10);
await new Promise(done => setTimeout(done, 50));
const [again] = own.near(one.x, one.z, 10).filter(d => d.k === one.k);
assert(again && again === own.near(one.x, one.z, 10).find(d => d.k === one.k));
assert.equal(again.parts.length, one.parts.length);
assert(store && partsNear.length === 5);
console.log(`[PASS] ${dams.length} dams, ${parts} parts on their real ground, at most ${most} triangles for a whole dam from afar`);
