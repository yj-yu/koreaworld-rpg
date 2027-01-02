// Shop signs as they really hang (data/street-signs/, public/props-ext/street-signs.js). Run: node tests/street-signs.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SIGNED } from '../public/props-ext/street-signs-list.js';
import * as real from '../public/props-ext/street-signs.js';
import { faceOf, outputs, partsOf, LIMIT, sign, SIGNED as KEYS, wallsOf } from '../scripts/street-signs/build.mjs';
import { bakeGlyphSign, planChunkSigns, countSignVerts, buildSignChunkMesh, setRealSigns } from '../src/signs.js';
import { getSignAtlas } from '../src/sign-glyphs.js';
const at = p => new URL('../' + p, import.meta.url), json = p => JSON.parse(fs.readFileSync(at(p), 'utf8'));

// What the game reads is what was recorded
for (const [p, body] of outputs()) assert.equal(fs.readFileSync(at(p), 'utf8'), body, `${p}: run node scripts/street-signs/build.mjs`);
assert.ok(KEYS.includes('myeongdong')); assert.deepEqual(fs.readdirSync(at('public/data/street-signs/')).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5)).sort(), Object.keys(SIGNED).sort());
const files = new Set(fs.readdirSync(at('public/data/street-signs/fonts/')).filter(f => f.endsWith('.woff2'))), used = new Set();
for (const k of KEYS) {
  const parts = partsOf(k).map(([name, box]) => { assert.deepEqual(SIGNED[name], box); return name; }), signs = [];
  for (const name of parts) {
    const { fonts, tiles } = json(`public/data/street-signs/${name}.json`); signs.push(...Object.values(tiles).flat().flatMap(w => w[5]));
    for (const [, f] of fonts) { assert.ok(files.has(f), `${k} ${f}`); used.add(f); }
    const size = fs.statSync(at(`public/data/street-signs/${name}.json`)).size; assert.ok(size <= LIMIT, `${name} ${size}`);
  }
  assert.equal(signs.length, wallsOf(k).reduce((s, w) => s + w.signs.length, 0)); assert.ok(k === 'cartoon' ? signs.length === 0 : signs.length > 40, k); // the cartoon street only records painted walls that stay free
  for (const s of signs) for (const p of s[11]) if (p[0] === 'T') assert.ok(!/0\d{1,2}[-. ]?\d{3,4}[-. ]?\d{4}/.test(p[1].replace(/[\x00-\x1f]/g, '')), 'no telephone number');
}
for (const f of used) files.delete(f);
assert.deepEqual([...files].filter(f => f.includes('-')), [], 'no letters of an older record left');

// Writing it down: shares become metres, letters go to the face that has them, mistakes are named
{
  const row = sign({ b: [1, 3, 5, 4], k: 'lit', bg: 'fff', t: [['CAFE', '222', 'sans', .25, .5, .5, .4]], shop: '카페' }, new Map());
  assert.deepEqual(row.slice(0, 9), [3, 3, 4, 1, 0, 0, '카페', 5, '카페']);
  const t = row[11].find(p => p[0] === 'T'); assert.deepEqual([t[2], t[3], t[4]], [-1, 0, 1.6]);
  assert.deepEqual(faceOf('가', 'sans'), ['gothic', false]); assert.deepEqual(faceOf('鍋', 'brush')[0], 'ming'); assert.deepEqual(faceOf('A', 'cond'), ['cond', false]);
  for (const [bad, what] of [[{ b: [1, 3, 5, 4], bg: 'fff', t: [['A', 'fff']] }, /one colour/], [{ b: [5, 3, 1, 4], bg: 'fff' }, /width/], [{ b: [1, 3, 5, 4], bg: 'zzz' }, /colour/], [{ b: [1, 3, 5, 4], bg: 'fff', t: [['02 777-1234', '222']] }, /lettering/], [{ b: [1, 3, 5, 4], bg: 'fff', size: 2 }, /unknown/], [{ k: 'lit' }, /kind/]]) assert.throws(() => sign(bad, new Map()), what);
}

// Two rows of name boards on a low shop storey come down together and never into each other
{
  const two = sign({ b: [1, 2, 5, 3], bg: 'fff', t: [['아래', '222']] }, new Map()), up = sign({ b: [1, 3.1, 5, 4.1], bg: 'fff', t: [['위', '222']] }, new Map());
  real.add('rows', { tiles: { '9,9': [[4510, 4500, 0, -20, 0, [two, up]]] } });
  const got = real.place('9,9', [[4500, 4500, 0, 2.4, 2.4, 9, 0, -1, 1, 0, 20, {}, 1]], [], () => null).map(i => i[4]).sort();
  assert.ok(got.length === 2 && got[0] >= 1.6 && Math.abs(got[1] - got[0] - 1.1) < .01, String(got));
}

// A fascia, a plate on it and a smaller plaque. Draw the actual front
// and text depths. A neighbouring shop and an upper row do not move.
{
  const plate = (t, y, w, h, name) => [t, y, w, h, 0, 0, name, 5, name, 0, 1, [
    ['B', 0, .07, '#222', 0, .08], ['T', name, 0, 0, w / 2, .3, .077, '#eee', .5]
  ]];
  const row = [plate(6, 2.3, 2, .8, '상패'), plate(4, 2.2, 7, 1, '가게'), plate(9, 2.2, 3, 1, '옆집'),
    plate(4, 3.4, 5, 1, '윗집'), plate(6, 2.5, 1, .4, '작은판')];
  const source = JSON.stringify(row);
  real.add('overlap', { tiles: { '8,9': [[4210, 4500, 0, -20, 0, row]] } });
  const draw = () => {
    const face = [4200, 4500, 0, 3.4, 3.2, 9, 0, -1, 1, 0, 20, {}, 1];
    const plan = real.place('8,9', [face], [[4205, 4500, 0, 2, '가게']], () => null);
    assert.deepEqual(plan.map(i => i[8]), row.map(q => q[6]));
    assert.deepEqual(plan[1].tenant, [4205, 4500, 0, 2, '가게']);
    return plan.map(it => {
      let tray, ink;
      real.draw({}, it, { run: s => s }, {
        lin: () => 0,
        box(_, x, z, nx, nz, hw, lo, hi, d) { assert.equal(z, 4500); tray = z + nz * d; },
        line(_, x, z, nx, nz, d) { ink = z + nz * d; },
      });
      assert.ok(Math.abs(tray - ink - .007) < 1e-6);
      return [tray, ink];
    });
  };
  const result = draw(), [small, shop, beside, above, tiny] = result;
  assert.ok(small[0] < shop[1] && tiny[0] < small[1], 'no shared face or ink depth');
  assert.deepEqual(beside, shop);
  assert.deepEqual(above, shop);
  assert.deepEqual(draw(), result, 'no drift after unloading');
  assert.equal(JSON.stringify(row), source);
}

// A tile of two thousand signs is placed in short steps
{
  const row = sign({ b: [1, 2, 5, 3], bg: 'fff', t: [['가게', '222']], shop: '가게' }, new Map()), W = [], F = [], shops = [];
  for (let i = 0; i < 400; i++) { const x = 5000 + i % 20 * 12, z = 5000 + (i / 20 | 0) * 12; W.push([x, z, 0, -10, 0, Array(5).fill(row)]); F.push([x - 5, z, 0, 3.6, 3.6, 9, 0, -1, 1, 0, 10, {}, 1]); shops.push([x, z, 0, 0, '가게']); }
  real.add('many', { tiles: { '10,10': W } });
  const g = real.placeGen('10,10', F, shops, () => null); let step = 0, steps = 0, r;
  do { const t = performance.now(); r = g.next(); step = Math.max(step, performance.now() - t); steps++; } while (!r.done);
  assert.ok(r.value.length === 2000 && !shops.length && steps > 40 && step < 25, `${r.value.length} ${shops.length} ${steps} ${step}`);
}

// In the game: a wall of 30 m, recorded from u 0 to 20. The list has one shop that hangs there, one that does not and one further on
const row = s => sign(s, new Map());
real.add('test', { tiles: { '0,0': [[115, 200, 0, 0, [0, 20], [
  row({ b: [1, 3, 5, 3.9], k: 'lit', bg: 'f6f6f0', t: [['바른약국', '2a6', 'gothic']], shop: '바른약국' }),
  row({ b: [6, 3, 9, 3.9], k: 'letters', t: 'COFFEE', ink: 'eee', face: 'wide' }),
  row({ b: [6, 5, 9, 8], bg: '335', ad: 1, p: [['disc', .5, .5, .3, 'fa3']] }),
  row({ s: [12, 4, 6, .8], k: 'lit', f: 'soft', bg: 'c22', t: [['PHARMACY', 'fff', 'sans', .5, .5, .6, .9, { turn: 1 }]] })]],
  [140, 250, 90, 6, 0, [row({ s: [3, 2.1, 2.6, .5], f: 'disc', bg: '432', t: [['차', 'eee', 'brush']] })]]] } });
const pip = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
const pts = [100, 200, 130, 200, 130, 212, 100, 212], ctx = { tileKey: '0,0', blds: [{ pts, x0: 100, x1: 130, z0: 200, z1: 212, y: 0, base: 0, top: 13, h: 13, k: 2 }], pip, heightAt: () => 0 };
const shops = () => [[126, 199.6, 0, 2, '바른약국'], [118, 199.6, 0, 0, '없어진식당'], [104, 199.6, 0, 0, '남은식당']];
const names = on => { setRealSigns(on ? real : null); return planChunkSigns(shops(), ctx); };
assert.ok(!names(false).some(i => i.real));
const plan = names(true), mine = plan.filter(i => i.real), rest = plan.filter(i => !i.real);
assert.equal(mine.length, 5); assert.ok(rest.some(i => i[8] === '남은식당'), 'beyond the recorded part the game hangs its own'); assert.ok(!plan.some(i => i[8] === '없어진식당'));
// From the street the left end of a wall that looks north lies to the east
const first = mine.find(i => i[8] === '바른약국'), x = first[0][0] + first[0][8] * first[1]; assert.ok(Math.abs(x - 127) < .01, `${x}`);
assert.equal(first[7], 2); assert.equal(first.tenant[4], '바른약국'); assert.equal(plan.filter(i => i[8] === '바른약국').length, 1);
assert.deepEqual(mine.map(i => i[6]), [1, 1, 6, 5, 5]);
assert.ok(real.onReal(127, 200, 0, -1)); assert.ok(!real.onReal(103, 200, 0, -1)); assert.ok(!real.onReal(127, 212, 0, 1)); assert.ok(real.onReal(140, 250, 1, 0));
const hanok = mine.at(-1); assert.ok(Math.abs(hanok[0][0] + hanok[0][8] * 3 - 140) < .01 && hanok[4] === 2.1, 'a wall with a length stays where it was written');
const ATLAS = { glyph: () => 1, adv: () => .9, uv(s, o) { o.fill(.5); }, solidUv(o) { o.fill(.5); }, word: () => [1, 60, 40], wordUv(e, o) { o.fill(.5); }, run: c => c };
const makeCount = () => Object.assign(Object.fromEntries(['pos', 'norm', 'uv', 'col', 'em', 'idx'].map(k => [k, new Float32Array(1e5)])), { v: 0, i: 0 });
// The count of corners is exact, the numbers are sound, everything lies before the wall
for (const it of mine) { const B = makeCount(); bakeGlyphSign(B, it, ATLAS); assert.ok(B.v > 0); assert.deepEqual(countSignVerts([it]), [B.v, B.i], it[8]); }
const g = buildSignChunkMesh(shops(), () => 0, .08, ctx).geometry, P = g.attributes.position.array;
assert.ok(P.length > 300 && P.every(Number.isFinite));
// A full letter sheet: a whole line changes its face, never one letter of it
{
  const A = getSignAtlas(), key = (f, t) => [...t].map(c => c === ' ' ? c : String.fromCharCode(f) + c);
  A.run(key(1, '가방')).forEach(c => A.glyph(c));
  for (let i = 0; A.count < 3935; i++) A.glyph('\x05' + String.fromCharCode(0x4e00 + i));
  assert.deepEqual(A.run(key(1, '가방')), key(1, '가방'), 'letters that are there stay');
  assert.deepEqual(A.run(key(1, '가방 나라')), key(9, '가방 나라'));
  assert.deepEqual(A.run(key(28, '免税')), key(28, '免税'));
}
setRealSigns(null);
console.log(`street signs: ${KEYS.map(k => `${k} ${wallsOf(k).length} walls, ${wallsOf(k).reduce((s, w) => s + w.signs.length, 0)} signs`).join('; ')}`);
