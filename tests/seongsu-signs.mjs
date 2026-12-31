// The gallery and the store at Seongsui-ro 78 keep their names and
// first-floor rooms. Correct two misplaced boards without a new search
// radius for the rest of Seoul. Independent of the optional mill model.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pointInPoly } from '../src/streamer.js';
import { decodeTerrainOverview } from '../src/chunk-format.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { planChunkSigns, setSignBrands, signMount, setSignFaces, bakeGlyphSign, countSignVerts, shopFrontInfo } from '../src/signs.js';
import { heightAt } from '../scripts/bake-props.mjs';
import '../scripts/lib/world-static.mjs';

const read = p => readFileSync(new URL('../' + p, import.meta.url));
const bin = name => new Uint8Array(read('public/chunks/' + name + '.bin')).buffer;
const json = name => JSON.parse(read(name + '.json'));
let result;
const worker = new URL('../src/chunk-worker.js', import.meta.url);
globalThis.self = { location: { href: worker.href }, postMessage: m => { result = m; } };
await import(worker.href);
await self.onmessage({ data: { type: 'init', tables: WORKER_TABLES, overview: decodeTerrainOverview(bin('terrain_overview')) } });
await self.onmessage({ data: { type: 'build', lod: 'near', buffer: bin('c_13_5'), demBuf: bin('height_6_2'),
  extraDemBufs: ['7_2', '6_3', '7_3'].map(p => bin('height_' + p)) } });
assert.equal(result.type, 'built', result.message);
const { brands, look } = json('public/data/sign-brands');
setSignBrands(brands, look);
const { coll, shop } = result;
const names = ['성수동대림창고갤러리', '무신사무신사스토어성수'];
const shops = json('public/chunks/s_13_5'), signMountCm = json('public/chunks/manifest').signMountCm?.['13,5'];
const anchors = [[6900.05, 2746.7], [6896.7, 2756.15]];
const source = names.map(name => shops.find(row => row[4] === name));
const other = p => !names.includes(p[8]);
const shape = ([q, t, w, h, lo, hi, floor, cat, name, ...form]) =>
  [name, cat, q[0] + t * q[8], q[1] + t * q[9], q[6], q[7], w, h, lo, hi, floor, q[18], q[19], q[20], ...form];
let checked = 0;
for (const faces of [false, true]) for (const maxSigns of [400, 1200]) for (const plain of [() => true, () => false]) {
  setSignFaces(faces);
  function run(rows) {
    let rooms;
    const plans = planChunkSigns(rows, { shop, blds: coll, pip: pointInPoly, heightAt, plain, maxSigns, signMountCm,
      rooms: (colors, open) => { rooms = { colors, open }; } });
    return { plans, rooms };
  }
  // Move only the two source points by one decimetre. They remain deep
  // inside the same lots, now using ordinary placement in the same order.
  const baseline = run(shops.map(s => names.includes(s[4]) ? [s[0] + .1, ...s.slice(1)] : s));
  const { plans, rooms } = run(shops);
  const adjacent = plans.filter(other).map(shape);
  assert.deepEqual(adjacent, baseline.plans.filter(other).map(shape));
  assert.equal(plans.length, adjacent.length + 2);
  assert.deepEqual(rooms.open, baseline.rooms.open);
  checked += adjacent.length;
  const changed = new Set(baseline.plans.filter(p => !other(p)).map(p => p[0][18]));
  names.forEach((name, i) => {
    const it = plans.find(p => p[8] === name);
    const [q, t, hw, h, lo, hi, floor, cat] = it, [x, z] = anchors[i], [sx, sz, , expected] = source[i];
    assert.equal(cat, expected);
    if (!faces) {
      const letters = [], dry = { dry: 1, v: 0, i: 0 };
      bakeGlyphSign(dry, it, { glyph(c) { letters.push(c); return 1; }, adv: () => .9, uv() {}, solidUv() {} });
      assert.equal(letters.join(''), i ? '무신사스토어성수' : name);
      assert.equal(shopFrontInfo(it, x, z)[3], name);
      assert.deepEqual([dry.v, dry.i], countSignVerts([it]));
    }
    assert.ok(q[12] && q[6] < -.94 && q[7] < -.25 && floor === 1 && signMount(it) >= .11);
    assert.ok(Math.hypot(q[0] + t * q[8] - x, q[1] + t * q[9] - z) < .01);
    assert.ok(pointInPoly(sx, sz, q[11].pts) && pointInPoly(x - q[6] * .15, z - q[7] * .15, q[11].pts));
    assert.ok(t > hw + .3 && t + hw + .3 < q[10] && h > .4 && hi < q[11].top && lo > q[2] + 2.82);
    assert.ok(rooms.colors[3 * q[18]] < 0);
    changed.add(q[18]);
  });
  for (let i = 0; i < rooms.colors.length; i++) if (rooms.colors[i] !== baseline.rooms.colors[i])
    assert.ok(changed.has(Math.floor(i / 12) * 4), 'unrelated shop window ' + i);
}
setSignFaces(true);
console.log('[PASS] Seongsu mill signs. Other placements compared', checked);
