// Protected old trees (public/heritage-kr/trees): girth and height of the register in the drawn shape, notices, groups, slopes, budgets, stable sites.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { sculpt } from '../public/nature/kit.js';
import { build, load, R, sample, siteOf, sites } from '../public/heritage-kr/trees/index.js';
import { treeMatrix } from '../public/heritage-kr/trees/crowns.js';
import { treeShape, stemOf } from '../public/heritage-kr/trees/shape.js';
import { boleOf, drawBole } from '../public/heritage-kr/trees/bole.js';
import { drawLimbs } from '../public/heritage-kr/trees/limbs.js';
import { FORM_COUNT, plainSpecies, speciesOf } from '../public/heritage-kr/trees/species.js';
import { rope } from '../public/heritage-kr/trees/dress-tree.js';
import { wording } from '../public/heritage-kr/trees/plate.js';

const DATA = new URL('../public/data/heritage-kr/', import.meta.url), index = JSON.parse(fs.readFileSync(new URL('index.json', DATA)));
const world = (slope = 0, more = {}) => ({ H: (x, z) => 20 - z * slope + Math.sin(x / 9) * slope * 3, free: () => true, road: () => null, bare: true, json: async f => JSON.parse(fs.readFileSync(new URL('../public/data/' + f, import.meta.url))), ...more });
function raise(s, env) {
  const out = { far: sculpt(), near: sculpt(), words: [], solids: [], crowns: [], text(...a) { this.words.push(a); }, solid(...a) { this.solids.push(a); }, crown(...a) { this.crowns.push(a); } };
  for (const _ of build(s, env, out)); // every step
  return { ...out, tris: [out.far.tris, out.near.tris], far: out.far.done(), near: out.near.done() };
}
const row = (form, height, girth, o = {}) => siteOf([form, 0, 0, height, girth, o.age ?? 300, o.count ?? 1, o.species ?? '', o.label ?? '시험군 시험면 시험리', o.rank ?? -1], o.x ?? 500, o.z ?? 700, 'test', index.classes);

// convex outline (what a tape reads) of the cut of a triangle mesh at height y, within `reach` of (cx, cz)
function girthAt(g, y, cx, cz, reach) {
  const cut = [];
  for (let i = 0; i < g.n; i += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) {
    const p = (i + a) * 3, q = (i + b) * 3, u = g.p[p + 1] - y, v = g.p[q + 1] - y;
    if (u * v > 0 || u === v) continue;
    const t = u / (u - v), x = g.p[p] + (g.p[q] - g.p[p]) * t, z = g.p[p + 2] + (g.p[q + 2] - g.p[p + 2]) * t;
    if (Math.hypot(x - cx, z - cz) < reach) cut.push([x, z]);
  }
  let sum = 0; const n = 720; // Cauchy: the length of a convex outline is the mean width times pi
  for (let i = 0; i < n; i++) { const c = Math.cos(i / n * Math.PI), s = Math.sin(i / n * Math.PI); let lo = 1e9, hi = -1e9; for (const [x, z] of cut) { const w = x * c + z * s; lo = Math.min(lo, w); hi = Math.max(hi, w); } sum += hi - lo; }
  return sum / n * Math.PI;
}
const finite = g => { for (const a of [g.p, g.v]) assert(a.every(Number.isFinite)); };

assert.equal(FORM_COUNT, index.forms.length);
const most = [0, 0], all = [];
const shapes = new Set();
for (let form = 0; form < FORM_COUNT; form++) {
  const F = speciesOf(form);
  assert.equal(F.key, index.forms[form]);
  for (const [height, girth] of [[2.3, 60], [2.5, 650], [F.height, F.girth], [30, 62], [28, 900], [40, 1450]]) for (const slope of [0, .3]) for (const count of [1, 9]) {
    const s = row(form, height, girth, { count, x: 500 + height * 31, z: 700 + girth }), env = world(slope), o = raise(s, env), y = env.H(s.x, s.z), what = `${F.key} ${height} m ${girth} cm slope ${slope} count ${count}`;
    finite(o.far); finite(o.near); assert(o.crowns.flat().every(v => typeof v === 'string' || Number.isFinite(v)), what);
    assert(o.tris[0] <= 1900 && o.tris[1] <= 1300, `${what}: ${o.tris}`);
    o.tris.forEach((v, i) => { most[i] = Math.max(most[i], v); });
    // the register's height is the top of the tallest crown near the trunk
    const top = Math.max(...o.crowns.map(c => c[2] + c[4])) - y;
    if (count === 1) assert(Math.abs(top - height) < height * .05 + .3, `${what}: top ${top}`);
    // nothing of the bole ends above the ground: a ring of points lies under it on every side
    const r = girth / 200 / Math.PI, under = new Set();
    for (let i = 0; i < o.far.n; i++) { const [x, h, z] = o.far.p.subarray(i * 3, i * 3 + 3); if (Math.hypot(x - s.x, z - s.z) < r * 2.2 && h < env.H(x, z) - .1) under.add(Math.floor((Math.atan2(x - s.x, z - s.z) + Math.PI) / Math.PI * 4) % 8); }
    assert.equal(under.size, 8, what + ': foot in the air');
    assert(o.solids.some(q => Math.hypot(q[0] - s.x, q[1] - s.z) < .01 && Math.abs(q[2] - r) < r * .1), what + ': the trunk blocks');
    if (count > 1) assert.equal(o.solids.filter(q => q[2] > r * .4 && q[3] - env.H(q[0], q[1]) > 1.3 && o.crowns.some(c => Math.hypot(c[1] - q[0], c[3] - q[1]) < 14)).length >= 5, true, what + ': five trees');
  }
  for (let seed = 1; seed < 25; seed++) {
    const s = sample(300, 40, seed, { n: form + 1 }), o = raise(s, world(.1)); all.push(o.tris[0] + o.tris[1]);
    assert.equal(s.form, form); assert(o.tris[0] <= 1900 && o.tris[1] <= 1300);
    if (seed < 3) { shapes.add(o.far.p.slice(0, 900).join()); const again = raise(s, world(.1)); assert.deepEqual([again.far.p, again.near.p, again.crowns], [o.far.p, o.near.p, o.crowns]); }
  }
}
assert.equal(shapes.size, FORM_COUNT * 2, 'every tree has a shape of its own');

// girth on a tape at 1.2 m, measured on the mesh of the bole alone, whole and hollow
for (let form = 0; form < FORM_COUNT; form++) for (const [height, girth] of [[3, 60], [2.5, 650], [16, 380], [25, 1450]]) for (const slope of [0, .3]) for (const cavity of [null, 'hollow', 'filled']) {
  const T = treeShape(speciesOf(form), height, girth, form * 97 + girth), S = sculpt(), r = girth / 200 / Math.PI;
  drawBole(S, T, boleOf(T, (u, v) => v * slope, cavity));
  const g = S.done(), tape = girthAt(g, 1.2, ...T.middle(1.2), r * 3) * 100;
  assert(Math.abs(tape / girth - 1) < .08, `${T.F.key} ${girth} cm reads ${tape}`);
  // faces look outwards: seen from the axis every piece of the bole between breast and fork turns its back
  let out = 0, n = 0;
  if (!cavity) for (let i = 0; i < g.n; i += 3) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = g.p.subarray(i * 3, i * 3 + 9), y = (ay + by + cy) / 3; if (y < 1.2 || y > T.fork) continue;
    const nx = (by - ay) * (cz - az) - (bz - az) * (cy - ay), nz = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax), m = T.middle(y); n++; out += nx * ((ax + bx + cx) / 3 - m[0]) + nz * ((az + bz + cz) / 3 - m[1]) > 0;
  }
  if (!cavity) assert(n > 0 && out > n * .95, `${T.F.key}: ${out} of ${n} faces outwards`);
}

// a hollow is dark inside, a filled one is not, and the rope of a shrine tree never cuts into the bark
const darkest = cavity => { const S = sculpt(), T = treeShape(speciesOf(3), 17, 600, 5); drawBole(S, T, boleOf(T, () => 0, cavity)); const g = S.done(); let n = 0; for (let i = 0; i < g.n; i++) n += g.c[i * 4] < 12; return n; };
assert(darkest('hollow') > 6 && !darkest(null) && !darkest('filled'));
{
  const T = treeShape(speciesOf(3), 17, 600, 5), B = boleOf(T, () => 0, 'hollow'), S = sculpt(), body = sculpt(); rope({ near: S, B, T, seed: 5 }); drawBole(body, T, B);
  const g = S.done(), wide = girthAt(g, Math.min(1.5, T.fork * .92), 0, 0, 5), bark = girthAt(body.done(), 1.5, ...T.middle(1.5), 5);
  assert(wide > bark && wide < bark * 1.25, `rope ${wide} round ${bark}`);
}

// a limb ends round the trunk of the pool tree that carries its leaves, and that trunk is not thicker than the bole
for (let form = 0; form < FORM_COUNT; form++) for (const girth of [62, 300, 900]) {
  const T = treeShape(speciesOf(form), 20, girth, form + girth), S = sculpt(), { leader } = drawLimbs(S, T);
  for (const { crown } of T.limbs) { const m = treeMatrix(crown), [x, y, z, r] = stemOf(crown)[0]; assert(Math.hypot(m[12] - x, m[13] - y, m[14] - z) < 1e-9); assert(stemOf(crown)[1][3] <= T.neck * 1.05, `${T.F.key} ${girth}: ${r}`); }
  const last = stemOf(T.limbs[0].crown).at(-1); assert(Math.hypot(...[0, 1, 2].map(i => last[i] - leader.at(-1)[i])) < 1e-9);
}

// notices hold the values of the register and nothing it does not hold
const F = speciesOf(3), told = wording(row(3, 17, 436, { species: '느티나무', age: 342, label: '화순군 이서면 야사리' }), F);
assert.deepEqual(told, ['보호수', '수종 느티나무', '수령 약 342년', '높이 17m 둘레 4.4m', '화순군 이서면 야사리']);
const monument = wording(row(9, 0, 0, { age: 0, species: '굴참나무', label: '울진 수산리 굴참나무', rank: 4 }), speciesOf(9));
assert.deepEqual(monument, ['천연기념물', '울진 수산리 굴참나무', '수종 굴참나무']);
assert.equal(plainSpecies('화순야사리느티나무', '화순야사리느티나무', F), '느티나무');
assert.equal(plainSpecies('청송', '청송 신기리 느티나무', F), '느티나무');
assert.equal(plainSpecies('왕버들', '김제시', F), '왕버들');
const shown = raise(row(3, 17, 436, { species: '느티나무', age: 342 }), world(.05)).words.map(w => w[0]);
assert(shown.includes('보호수') && shown.includes('높이 17m 둘레 4.4m'));

// no open ground within 30 m: nothing at all; otherwise the trunk moves there and the things round it keep to open ground
const shut = raise(row(3, 17, 436), world(0, { free: () => false }));
assert.deepEqual([shut.tris, shut.crowns.length, shut.solids.length, shut.words.length], [[0, 0], 0, 0, 0]);
const beyond = world(0, { free: (x, z, r) => x - r > 510 });
for (let i = 0; i < 40; i++) {
  const o = raise(row(i % 12, 17, 436, { count: 1 + i % 3, z: 700 + i * 13 }), beyond);
  assert(o.solids.length && o.solids.every(q => q[0] > 510), 'nothing on closed ground');
}

// real tiles: the same sites with the same keys wherever one stands, and every row can be built within the budget
const env = world(.08), D = await load(env), read = async (x, z) => { sites(D, x, z, R + 40, env); await Promise.all([...D.reader.held.values()].map(t => t.ready)); return sites(D, x, z, R + 40, env); };
const keys = new Set(); let real = 0;
for (const key of index.t.filter((_, i) => i % 40 === 0)) {
  const [tx, tz] = key.split('_').map(Number), rows = JSON.parse(fs.readFileSync(new URL(`t_${key}.json`, DATA)));
  for (const i of [0, rows.length >> 1]) {
    const x = tx * index.tile + rows[i][1], z = tz * index.tile + rows[i][2], here = [...await read(x, z)], there = [...await read(x + 120, z - 60)], me = here.find(s => s.k === `${key}:${i}`);
    assert(me && Math.hypot(me.x - x, me.z - z) < 1e-6 && [me.height, me.girth].join() === rows[i].slice(3, 5).join());
    assert.equal(new Set(here.map(s => s.k)).size, here.length); assert(there.some(s => s.k === me.k && s.seed === me.seed));
    keys.add(me.k); const o = raise(me, env); real++;
    finite(o.far); finite(o.near); assert(o.tris[0] <= 1900 && o.tris[1] <= 1300, me.k);
  }
}
assert(keys.size > 5);
all.sort((a, b) => a - b);
console.log(`old trees: ${FORM_COUNT} forms, most triangles far ${most[0]} near ${most[1]}, usual ${all[all.length >> 1]}, ${real} real sites ok`);
