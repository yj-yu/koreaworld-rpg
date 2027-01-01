// Signs in the colours seen on the road view (public/props-ext/street-boards.js) and keepers beside goods outside (public/props-ext/street-keepers.js). Run: node tests/street-boards.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BOARDS } from '../public/props-ext/street-areas-list.js';
import { add, paintAt } from '../public/props-ext/street-boards.js';
import { boardsOf } from '../scripts/streets/build.mjs';
import { check, src } from '../scripts/snu-station/fronts.mjs';
import { streetKeepers } from '../public/props-ext/street-keepers.js';
import { planChunkSigns, setSignBoards, setSignBrands, buildSignChunkMesh } from '../src/signs.js';
const json = p => JSON.parse(fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8'));

// Colours: three digits, no pure white or black, letters that can be told from the board
const lum = c => [1, 2, 3].reduce((s, i) => s + parseInt(c[i], 16) * 17 * [0, .3, .59, .11][i], 0);
assert.ok(BOARDS.length >= 8);
for (const k of BOARDS) {
  const B = boardsOf(k); assert.ok(B.length > 100, k);
  for (const [, , , b, l] of B) { assert.match(b + l, /^#[2-9a-e]{3}#[2-9a-e]{3}$/); assert.ok(Math.abs(lum(b) - lum(l)) > 20, `${k} ${b} ${l}`); }
}

// Found by place and by the way the front faces
add('test', { boards: [[100, 200, 180, '#248', '#ddd'], [103.5, 200, 180, '#dc4', '#333', 1], [100, 198.5, 0, '#a22', '#eee']] });
assert.deepEqual(paintAt(100.5, 200.3, 0, 1).slice(0, 2), ['#248', '#ddd']);
assert.deepEqual(paintAt(103, 200, 0, 1), ['#dc4', '#333', 1]);
assert.equal(paintAt(100, 199, 0, -1)[0], '#a22');
assert.equal(paintAt(100, 200, 1, 0), undefined); assert.equal(paintAt(107, 200, 0, 1), undefined);

// A shop whose front has colours gets them on its board and its side sign. A brand and a shop elsewhere keep their own
{
  const { brands, look } = json('public/data/sign-brands.json'); setSignBrands(brands, look);
  const pip = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
  const pts = [100, 200, 130, 200, 130, 212, 100, 212], ctx = { blds: [{ pts, x0: 100, x1: 130, z0: 200, z1: 212, y: 0, base: 0, top: 13, h: 13, k: 2 }], pip, heightAt: () => 0 };
  const draw = (rows, on) => {
    setSignBoards(on ? (x, z, nx, nz) => nz < -.9 && x < 113 ? ['#248', '#ddd'] : undefined : null);
    assert.ok(planChunkSigns(rows, ctx).some(i => i[8] === rows[0][4]), rows[0][4]);
    const a = buildSignChunkMesh(rows, () => 0, .08, ctx).geometry.attributes;
    return Object.fromEntries(Object.entries(a).filter(([, v]) => v?.array).map(([k, v]) => [k, Array.from(v.array)]));
  };
  const differ = rows => { const a = draw(rows, false), b = draw(rows, true); return Object.keys(a).filter(k => a[k].join() !== b[k].join()); };
  assert.ok(differ([[108, 199.6, 0, 0, '보문청과']]).some(k => /col/i.test(k)), 'the front gives its colours to the board');
  assert.ok(brands.CU); assert.deepEqual(differ([[108, 199.6, 0, 1, 'CU']]), [], 'a brand keeps its own');
  setSignBoards(null);
}

// Keepers: in front of a shop, a known trade. They join the crowd by day and leave at night
{
  const files = BOARDS.map(k => [k, JSON.parse(fs.readFileSync(src(k), 'utf8'))]), all = files.flatMap(([, j]) => j.keepers || []);
  assert.ok(all.length > 60);
  const [k, j] = files.find(([, j]) => j.keepers?.length);
  assert.match(check(k, { ...j, keepers: [{ ...j.keepers[0], trade: 'gold' }] }).join(), /trade gold/);
  assert.match(check(k, { ...j, keepers: [{ ...j.keepers[0], at: [j.keepers[0].at[0] + 9, j.keepers[0].at[1] + 9] }] }).join(), /not in front/);
  let hour = 12; const coll = { kindAt: () => 0 }, [x, z] = j.keepers[0].at;
  globalThis.__game = { st: { pos: { x: x + 5, y: 3, z } }, heightAt: () => 3, surfaceAt: () => 3.15, streamer: { collider: coll }, interact: { metroHour: () => hour } };
  const real = performance.now; let now = 1e6; performance.now = () => now;
  try {
    const men = streetKeepers(); men.set(j.keepers);
    const run = () => { for (let i = 0; i < 12; i++) { now += 200; men.step(); } };
    run();
    const who = men.list.find(q => Math.hypot(q.x - x, q.z - z) < .1), f = j.keepers[0].face * Math.PI / 180;
    assert.ok(coll.outdoorVisitors?.includes(who)); assert.equal(who.y, 3.15); assert.ok(Math.abs(Math.sin(who.yaw) - Math.sin(f)) < 1e-6, 'looks away from the shop');
    assert.ok(men.list.filter(q => q.y > 0).length <= 5);
    hour = 23; run(); assert.ok(who.y < -1e3, 'closed'); assert.ok(!coll.outdoorVisitors);
    hour = 12; run(); assert.ok(who.y > 0);
    men.dispose(); assert.ok(!coll.outdoorVisitors);
  } finally { performance.now = real; }
}
console.log('street boards ok:', BOARDS.map(k => `${k} ${boardsOf(k).length}`).join(', '));
