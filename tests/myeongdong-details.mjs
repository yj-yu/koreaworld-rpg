// Sign streets of Myeongdong and Hongdae (public/props-ext/myeongdong-street.js, myeongdong-signs.js, public/data/{myeongdong,hongdae}-street.json): the layout
// file matches its sources and keeps clear of stalls, trees and lamps, signs stay on their wall without overlaps and over head height,
// names are cleaned the right way, and the geometry stays inside the budget.
// Run: node tests/myeongdong-details.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import * as THREE from 'three';
import { label, kindOf, tenants, halves, shape, wallPlan, signWriter, buffers, FIELDS, TRADE, STYLES } from '../public/props-ext/myeongdong-signs.js';
import { facingWalls, streetDistance, hasShopfront, joinParts, modelsBy, poleParts, followParts, tableParts, SLAB, AREAS } from '../public/props-ext/myeongdong-street.js';

const root = new URL('../', import.meta.url), read = p => readFileSync(new URL(p, root), 'utf8');
const D = JSON.parse(read('public/data/myeongdong-street.json')), plan = JSON.parse(read('scripts/blender/myeongdong-layout.json'));
execFileSync(process.execPath, ['scripts/build-area-streets.mjs', '--check'], { cwd: root });

// 12 poles on Jungang-gil, 10 on 8na-gil, two four-sided displays, as in the district notice
assert.equal(D.poles.length, 22); assert.equal(D.follow.length, 2);
assert.equal(D.poles.filter(p => Math.abs(p[2]) < 1).length, 12);
const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
for (const [i, p] of D.poles.entries()) {
  assert.ok(streetDistance(D.lines, p[0], p[1]) < 5, 'pole off the street ' + i);
  assert.ok(D.poles.every((q, j) => i === j || gap(p, q) > 8), 'poles too close ' + i);
}
for (const p of [...D.poles, ...D.follow, ...D.tables, ...D.planters, ...D.boards]) {
  assert.ok(plan.stalls.every(q => gap(p, q) > 1.9), 'inside a stall ' + p);
  assert.ok([...plan.trees, ...plan.lights].every(q => gap(p, q) > .9), 'inside a tree or lamp ' + p);
  assert.ok(plan.signs.every(q => gap(p, q) > 1.5), 'doubles a display post ' + p);
}

// names: branch endings go, offices and clinics with an own sign system stay out, no empty or cut words
assert.equal(label('168cm명동지점'), '168cm'); assert.equal(label('이니스프리'), '이니스프리'); assert.equal(label('명동타코야끼'), '명동타코야끼');
assert.equal(label('신한은행 명동'), ''); assert.equal(label('오프약국'), ''); assert.equal(label('가판대'), '');
assert.equal(kindOf('골목커피', 0), 'cafe'); assert.equal(kindOf('백제삼계탕', 0), 'food'); assert.equal(kindOf('라온헤어', 4), 'hair'); assert.equal(kindOf('명동환전', 1), 'money');
assert.deepEqual(halves('한섬TOMMY', 5), ['한섬', 'TOMMY']); assert.deepEqual(halves('COIN', 3), ['COIN']); assert.deepEqual(halves('착한구두', 3), ['착한', '구두']);
const list = tenants([[0, 0, 0, 0, '백제삼계탕'], [0, 0, 0, 1, '스킨가게'], [0, 0, 0, 1, '스킨가게명동점'], [0, 0, 0, 0, '골목커피'], [0, 0, 0, 1, '구두집'], [0, 0, 0, 2, '라온피부과의원']]);
assert.equal(list.length, 5); assert.equal(list.filter(q => q[2]).length, 1);

// wall plans: on the wall, no overlaps (also with signs already there), box signs clear people walking below
let signs = 0;
for (let seed = 1; seed < 160; seed++) {
  const len = 4 + seed % 23, height = 8 + seed % 40, glass = seed % 3 === 0, taken = [[len * .4, len * .6, 5, 7]], names = list.slice(0, seed % 6);
  const out = wallPlan(len, height, names, taken, { seed, glass, front: !glass, trade: seed % 2 === 0 });
  for (const s of out) {
    assert.ok(s.y + s.h < height - .8, 'over the roof edge');
    if (['box', 'tall', 'wide', 'disc', 'small'].includes(s.form)) assert.ok(s.y >= 2.5, 'low box ' + s.y);
    if (s.form === 'window') assert.ok(glass && s.y + s.h < 3.3);
  }
  for (let i = 0; i < taken.length; i++) {
    assert.ok(i === 0 || (taken[i][0] >= .1 && taken[i][1] <= len - .1), 'past the corner');
    for (let j = 0; j < i; j++) { const a = taken[i], b = taken[j]; assert.ok(a[1] <= b[0] || b[1] <= a[0] || a[3] <= b[2] || b[3] <= a[2], 'overlap'); }
  }
  assert.equal(taken.length, out.length + 1);
  signs += out.length;
}
assert.ok(signs > 600, 'dense walls ' + signs);
assert.equal(wallPlan(12, 15, list, [], { open: () => false, seed: 3, front: true, glass: true }).length, 0, 'nothing where a neighbour stands');
for (const [n, k] of [...list, ...TRADE]) { const [w, h] = shape(n, k); assert.ok(w <= 1.4 && h < 5); }

// Hongdae: its own names, words and looks, fewer signs than Myeongdong on the same wall, Myeongdong has no neon or painted boards
const H = STYLES.hongdae, area = AREAS.find(a => a.id === 'hongdae'), HD = JSON.parse(read('public/data/hongdae-street.json'));
assert.equal(label('소림커피홍대점', H), '소림커피'); assert.equal(label('디자인마을커뮤니티', H), ''); assert.equal(kindOf('포토이즘컬러드', 4, H), 'photo'); assert.equal(kindOf('레몬 라이브 하우스', 0, H), 'club'); assert.equal(kindOf('더쿠포차', 0, H), 'pub');
assert.ok(!H.trade.some(([w]) => /両替|환전/.test(w)));
const hl = tenants(['소림커피로그', '더쿠포차', '하루헤어', '오렌지', '이주막', '코르테스'].map(n => [0, 0, 0, 0, n]), H), looks = new Set(); let mine = 0, theirs = 0;
for (let seed = 1; seed < 120; seed++) {
  const len = 5 + seed % 18, args = { seed, front: true, trade: true };
  const a = wallPlan(len, 14, hl, [], { ...args, style: H }), b = wallPlan(len, 14, hl, [], args);
  mine += a.length; theirs += b.length; for (const s of a) looks.add(s.look); assert.ok(b.every(s => !s.look)); assert.ok(a.every(s => s.form !== 'film' || H.films.includes(s.cell)));
}
assert.ok(mine > 300 && mine < theirs * .85, `${mine} of ${theirs}`); assert.ok(looks.has('neon') && looks.has('paint') && looks.has(undefined));
// its lines lie in the box, and the box in the listed chunks
for (const a of AREAS) for (const [x, z] of [[a.box[0], a.box[2]], [a.box[1], a.box[3]]]) assert.ok(a.tiles.some(([tx, tz]) => Math.floor(x / 500) === tx && Math.floor(z / 500) === tz), a.id);
for (const n of ['어울마당로', '홍익로2길', '홍익로3길', '홍익로5길', '홍익로5안길', '홍익로6길']) assert.ok(HD.lines.some(l => l[0] === n), n);
assert.ok(HD.lines.every(l => l.length % 2 === 1 && l.length >= 5)); assert.ok(streetDistance(HD.lines, ...area.at) < 120);

// walls onto a street, and the shop front rule
const square = [0, 0, 10, 0, 10, 8, 0, 8], street = [['s', -20, 12, 30, 12]];
const walls = facingWalls(square, street);
assert.equal(walls.length, 1); assert.ok(walls[0].nz > .99 && walls[0].len === 10);
assert.equal(facingWalls(square, street, true).filter(w => w.side).length, 2, 'side walls round the corner');
const side = [['near', 10.5, -20, 10.5, 30], ['wide', -20, 20, 30, 20]];
assert.equal(facingWalls(square, side).length, 1); assert.equal(facingWalls(square, side, false, 18, 1.3, true).length, 2, 'a wall can face a street that is not its nearest');
assert.ok(hasShopfront(walls[0], [{ ax: -20, az: 12, bx: 30, bz: 12, w: 6 }])); assert.ok(!hasShopfront(walls[0], []));

// geometry: finite, all attributes in step, every sign form drawn, facing outward and inside a small triangle budget
const atlas = { glyph: c => c === ' ' ? 0 : c.codePointAt(0) % 97 + 1, adv: () => .95, uv: (s, o) => { o[0] = o[1] = .1; o[2] = o[3] = .2; }, solidUv: o => { o[0] = o[1] = .01; } };
const W = signWriter(THREE, atlas), size = { pos: 3, nor: 3, uv: 2, col: 3, em: 1, art: 3 };
for (const look of [undefined, 'neon', 'paint']) for (const form of ['box', 'tall', 'wide', 'disc', 'small', 'flat', 'film', 'window']) {
  const B = buffers();
  W.sign(B, { ax: 0, az: 0, rx: 1, rz: 0, nx: 0, nz: 1 }, 10, 0, { t: 5, y: 4, w: 1.2, h: 1.2, form, look, name: '스킨가게', kind: 'beauty' });
  const n = B.em.length;
  assert.ok(n > 8 && B.idx.length / 3 < 240, form + ' triangles ' + B.idx.length / 3);
  for (const f of FIELDS) { assert.equal(B[f].length, n * size[f], form + ' ' + f); assert.ok(B[f].every(Number.isFinite)); }
  assert.ok(Math.max(...B.idx) < n);
  for (let i = 0; i < B.idx.length; i += 3) { // winding agrees with the normals
    const [a, b, c] = [0, 1, 2].map(k => new THREE.Vector3().fromArray(B.pos, B.idx[i + k] * 3)), nn = new THREE.Vector3().fromArray(B.nor, B.idx[i] * 3);
    assert.ok(b.clone().sub(a).cross(c.sub(a)).dot(nn) > -1e-9, form + ' faces inward');
  }
  const z = B.pos.filter((_, i) => i % 3 === 2); assert.ok(Math.max(...z) < 1.7 && Math.min(...z) > -.1, form + ' reach');
}
// The parts of a street become one mesh in short steps, with the bounds three.js would find by itself in one long one.
{
  const walls = [{ ax: 0, az: 0, rx: 1, rz: 0, nx: 0, nz: 1 }, { ax: 300, az: -80, rx: 0, rz: 1, nx: 1, nz: 0 }], forms = ['box', 'tall', 'flat', 'disc'];
  const parts = Array.from({ length: 60 }, (_, i) => { const B = buffers(); for (let k = 0; k < 1 + i % 7 * 20; k++) W.sign(B, walls[i & 1], 10, 0, { t: 2 + k % 9, y: 3 + i % 5, w: 1.2, h: 1.2, form: forms[(i + k) % 4], name: '스킨가게', kind: 'beauty' }); return B; });
  parts.push(buffers()); // a building without a sign
  for (const plain of [false, true]) {
    const it = joinParts(parts, plain); let r, turns = 0;
    for (r = it.next(); !r.done; r = it.next()) turns++;
    const { fields, index, min, max, radius } = r.value, g = new THREE.BufferGeometry(), n = parts.reduce((s, p) => s + p.em.length, 0);
    for (const [name, array, w, normalized] of fields) { g.setAttribute(name, new THREE.BufferAttribute(array, w, normalized)); assert.equal(array.length, n * w, name); }
    assert.deepEqual(fields.map(f => f[0]).sort(), ['aArt', 'aSgEm', 'color', 'normal', 'position', 'uv']);
    assert.equal(fields.length, FIELDS.length); assert.equal(g.getAttribute('color').itemSize, 3, 'four numbers would switch transparency on');
    let v = 0, i = 0;
    for (const p of parts) {
      for (let k = 0; k < p.em.length; k += 5) for (let j = 0; j < 3; j++) {
        assert.equal(g.getAttribute('position').array[(v + k) * 3 + j], Math.fround(p.pos[k * 3 + j]));
        assert.ok(Math.abs(g.getAttribute('normal').getComponent(v + k, j) - p.nor[k * 3 + j]) < .005);
        assert.ok(Math.abs(g.getAttribute('color').getComponent(v + k, j) - Math.min(1, p.col[k * 3 + j])) < 1e-4);
      }
      for (const k of p.idx) assert.equal(index[i++], k + v);
      v += p.em.length;
    }
    assert.equal(i, index.length);
    g.computeBoundingBox(); g.computeBoundingSphere();
    assert.deepEqual([min, max], [g.boundingBox.min.toArray(), g.boundingBox.max.toArray()]);
    assert.ok(Math.abs(radius - g.boundingSphere.radius) < 1e-3, 'same sphere');
    assert.ok(turns > parts.length, 'one pause a part at least: ' + turns);
  }
  let r, it = joinParts([], false); do r = it.next(); while (!r.done);
  assert.equal(r.value.radius, 0); assert.ok(r.value.min.every(q => q === 0));
}
// A model decides only about the buildings it can stand in front of. Every wall start that it reaches lies in such a building.
{
  const b = { x0: 0, x1: 20, z0: 0, z1: 10 }, m = (id, x, z, r) => ({ id, x, z, r }), models = [m('in', 5, 5, 1), m('beside', 26, 5, 7), m('short', 26, 5, 5), m('far', 400, 5, 60), m('corner', 23, 14, 5.5)];
  assert.deepEqual(modelsBy(models, b).map(q => q.id), ['in', 'beside', 'corner']);
  for (const q of models) for (const [x, z] of [[0, 0], [20, 0], [20, 10], [0, 10]]) if (Math.hypot(q.x - x, q.z - z) < q.r) assert.ok(modelsBy([q], b).length, q.id);
}
// Walls of modelled blocks are measured with the sorted triangles (tests/floor-signs.mjs), never by asking every triangle of a block.
{
  const src = read('public/props-ext/myeongdong-street.js');
  assert.ok(!/intersectObjects?\(|computeBoundingSphere/.test(src)); assert.ok(/yield\* rays\.first\(/.test(src) && /rays\.endBatch\(/.test(src));
}
// furniture boxes stand on the ground, slab size as described
for (const parts of [poleParts(), followParts(), tableParts(0), tableParts(1)]) for (const [, y, , sx, sy, sz] of parts) assert.ok(sx > 0 && sy > 0 && sz > 0 && y - sy / 2 > -.02);
assert.ok(SLAB.w >= .6 && SLAB.w <= .8 && SLAB.h >= 2.5 && SLAB.h <= 3);

for (const f of ['public/props-ext/myeongdong-street.js', 'public/props-ext/myeongdong-signs.js', 'scripts/build-area-streets.mjs', 'public/data/myeongdong-street.json', 'public/data/hongdae-street.json', 'tests/myeongdong-details.mjs']) {
  const s = read(f);
  assert.ok(![0x2014, 0x2013, 0xb7].some(c => s.includes(String.fromCharCode(c))), f + ' punctuation');
  assert.ok(!/\b0\d{1,2}-\d{3,4}-\d{4}\b/.test(s), f + ' phone number');
}
console.log('PASS myeongdong-details', { signs, poles: D.poles.length, planters: D.planters.length });
