// Stone figures and megaliths of the heritage layer: buddha, cliff, guardian, pole, menhir, dolmen, carving. Builds real names and many seeds on
// level and sloping ground and checks what a player would notice: size, budget, footing, determinism, and that a name gets the form it speaks of.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { sculpt } from '../public/nature/kit.js';
import { frame, lowest, downhill } from '../public/heritage-kr/place.js';
import { KINDS } from '../public/heritage-kr/kinds.js';
import { ball, limb, oval, pen, skin } from '../public/heritage-kr/parts/skin.js';
import { figure } from '../public/heritage-kr/parts/figure.js';

const NAMES = ['buddha', 'cliff', 'guardian', 'pole', 'menhir', 'dolmen', 'carving'], FAR = 1800, NEAR = 1200;
const DATA = new URL('../public/data/heritage-kr/', import.meta.url), index = JSON.parse(fs.readFileSync(new URL('index.json', DATA)));
const real = Object.fromEntries(NAMES.map(k => [k, []]));
for (const key of index.s) for (const row of JSON.parse(fs.readFileSync(new URL(`s_${key}.json`, DATA)))) real[index.kinds[row[0]]]?.push(row[3]);
real.pole.push('솟대', '돌솟대', '돛대', '짐대'); real.guardian.push('제주 돌하르방');

const world = s => ({ H: (x, z) => 20 - z * s + Math.sin(x / 9) * s * 3, road: () => null });
const makers = Object.fromEntries(await Promise.all(NAMES.map(async k => [k, await KINDS[k].load()])));

function build(kind, name, seed, slope) {
  const m = makers[kind], env = world(slope), x = 40, z = 12, yaw = downhill(env, x, z), size = m.foot({ n: 0, seed, name }), at = frame(env, x, z, yaw, lowest(env, x, z, ...size, yaw));
  const solids = [], out = { solid: (...a) => solids.push(a), text() {} }, far = sculpt(), near = sculpt();
  for (const _ of m.make({ far, near, out, at, env, seed, name, n: 0, rank: '' }));
  return { F: [far.tris, near.tris], far: far.done(), near: near.done(), solids, at, env, size };
}

/** Whether the whole reaches into the ground. */
function rooted({ far, near, env }) {
  let low = Infinity;
  for (const g of [far, near]) for (let i = 0; i < g.p.length; i += 3) low = Math.min(low, g.p[i + 1] - env.H(g.p[i], g.p[i + 2]));
  return low < -.15;
}

/** Loose parts of a shape, joined where their boxes touch: every group has to reach the ground. */
function hanging({ far, env }) {
  const boxes = [], n = far.p.length / 9, parent = [], key = new Map();
  const find = i => { while (parent[i] !== i) i = parent[i] = parent[parent[i]]; return i; };
  for (let t = 0; t < n; t++) {
    parent.push(t);
    for (let c = 0; c < 3; c++) {
      const o = t * 9 + c * 3, id = [0, 1, 2].map(j => Math.round(far.p[o + j] * 500)).join();
      if (key.has(id)) parent[find(t)] = find(key.get(id)); else key.set(id, t);
    }
  }
  const parts = new Map();
  for (let t = 0; t < n; t++) {
    const r = find(t); let b = parts.get(r); if (!b) parts.set(r, b = { lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9], ground: false });
    for (let c = 0; c < 3; c++) { const p = far.p.subarray(t * 9 + c * 3, t * 9 + c * 3 + 3); for (let j = 0; j < 3; j++) { b.lo[j] = Math.min(b.lo[j], p[j]); b.hi[j] = Math.max(b.hi[j], p[j]); } if (p[1] < env.H(p[0], p[2])) b.ground = true; }
  }
  boxes.push(...parts.values());
  for (let again = true; again;) {
    again = false;
    for (const b of boxes) if (!b.ground && boxes.some(o => o.ground && [0, 1, 2].every(j => o.lo[j] - .03 < b.hi[j] && o.hi[j] + .03 > b.lo[j]))) b.ground = again = true;
  }
  return boxes.filter(b => !b.ground).length;
}

const most = {};
function check(kind, name, seed, slope) {
  const s = build(kind, name, seed, slope), id = `${kind} ${name} ${seed} on ${slope}`;
  if (!s.F[0]) return s;
  most[kind] = s.F.map((v, i) => Math.max(v, most[kind]?.[i] || 0));
  assert(s.F[0] <= FAR && s.F[1] <= NEAR, `${id}: ${s.F} triangles`);
  for (const g of [s.far, s.near]) assert(g.p.every(Number.isFinite), `${id}: a corner is not a number`);
  assert(rooted(s), `${id} does not reach into the ground`);
  assert.equal(hanging(s), 0, `${id}: parts hang in the air`);
  assert(s.solids.length, `${id} stops nobody`);
  assert(s.solids.every(v => v.every(Number.isFinite) && v[3] > s.at.y), `${id}: solid`);
  const r = Math.hypot(...s.size) / 2 + 1.3;
  for (let i = 0; i < s.far.p.length; i += 3) assert(Math.hypot(s.far.p[i] - s.at.x, s.far.p[i + 2] - s.at.z) < r, `${id} is wider than its foot`);
  return s;
}

// real names, each with a seed of its own, on ground as steep as kinds.js lets each kind stand on
for (const kind of NAMES) {
  const K = KINDS[kind], steep = K.flat ? K.flat / (2 * K.r) * .9 : .55, list = [...new Set(real[kind])], step = Math.max(1, Math.floor(list.length / 50));
  for (let i = 0; i < list.length; i += step) check(kind, list[i], i * 7919 + 11, [0, .1, steep][i % 3]);
  for (let seed = 1; seed <= 12; seed++) check(kind, list[seed * 5 % list.length], seed * 104729, steep);
}

// the same seed gives the same shape, seeds differ
for (const kind of NAMES) {
  const name = real[kind][0], a = build(kind, name, 5, .1), b = build(kind, name, 5, .1), c = build(kind, name, 6, .1);
  assert.deepEqual(a.far.p, b.far.p, kind); assert.deepEqual(a.near.c, b.near.c, kind); assert.notDeepEqual(a.far.p, c.far.p, kind);
}

// what the names say
const { buddha, cliff, guardian, pole, menhir, dolmen, carving } = makers;
for (let seed = 1; seed < 60; seed++) {
  const b = n => buddha.plan(n, seed), c = n => cliff.plan(n, seed);
  assert.equal(b('거제 오량리 석조여래좌상').pose, 'seated'); assert.equal(b('갑사석조약사여래입상').pose, 'standing'); assert.equal(b('갑사석조약사여래입상').mudra, 'jar');
  assert.equal(b('영주 비로사 석조비로자나불좌상').mudra, 'fist'); assert.equal(b('경주 배동 석조여래삼존입상').form, 'triad'); assert.equal(b('예산 화전리 석조사면불상').form, 'faces');
  assert.equal(b('경산 팔공산 관봉 석조여래좌상').hat, 'square'); assert.equal(b('통도사 아미타여래설법도').form, 'none'); assert.notEqual(b('보은 법주사 석조희견보살입상').top, 'knot');
  assert.equal(c('이천 장암리 마애보살반가상').pose, 'banga'); assert.equal(c('나주 철천리 마애칠불상').count, 7); assert.equal(c('석수동마애종').form, 'bell'); assert.equal(c('파주 용미리 마애이불입상').form, 'hats');
  assert.equal(guardian.plan('돌하르방', seed).form, 'hareubang'); assert.equal(guardian.plan('함양 벽송사 목장승', seed).form, 'wood'); assert(!guardian.plan('통영 문화동 벅수', seed).pair);
  assert.equal(menhir.plan('의령 신포리 입석군', seed).count, 5); assert(dolmen.plan('강화 부근리 고인돌군', seed).many); assert(!dolmen.plan('강화 대산리 고인돌', seed).many);
  assert.equal(carving.plan('울주 대곡리 반구대 암각화', seed).set, 'hunt'); assert(carving.plan('창원 청룡대 각석', seed).letters);
}
assert.equal(pole.plan('돛대', 1).form, 'mast'); assert.equal(build('menhir', '영월 선돌', 1, 0).F[0], 0, 'a cliff of 70 m is not shown as a small stone');
const forms = (m, n) => new Set(Array.from({ length: 80 }, (_, i) => m.plan(n, i * 31 + 1).form)).size;
assert(forms(buddha, '안성대농리석불입상') >= 3); assert(forms(dolmen, '금산 천내리 고인돌') === 3); assert(forms(menhir, '신동입석') === 4); assert(forms(cliff, '논산상도리마애불') >= 2);

// closed bodies look outwards: their signed volume is that of the solid, also through a mirrored, turned and flattened pen
const volume = g => { let v = 0; for (let i = 0; i < g.p.length; i += 9) { const [a, b, c, d, e, f, x, y, z] = g.p.subarray(i, i + 9); v += (a * (e * z - f * y) - b * (d * z - f * x) + c * (d * y - e * x)) / 6; } return v; };
const solid = draw => { const S = sculpt(); draw(S); return volume(S.done()); };
const near1 = (v, w) => assert(Math.abs(v - w) < w * .06, `${v} is not about ${w}`);
near1(solid(S => skin(S, [oval(0, 1, 1, 24), oval(2, 1, 1, 24)], [1, 1, 1])), 2 * Math.PI);
near1(solid(S => skin(pen(S, { k: 2, flat: .5, mirror: true, yaw: 1, lean: .2, x: 3 }), [oval(0, 1, 1, 24), oval(2, 1, 1, 24)], [1, 1, 1])), 8 * Math.PI);
near1(solid(S => limb(S, [[0, 0, 0], [0, 0, 1], [0, 0, 2]], [.5, .5, .5], 24, [1, 1, 1])), Math.PI / 2);
near1(solid(S => ball(S, [0, 0, 0], [1, 1, 1], 24, 12, [1, 1, 1])), 4 / 3 * Math.PI);

// a figure is one unit tall and stands on y 0, whatever it wears and does
for (const pose of ['standing', 'seated', 'banga', 'pillar']) for (const mudra of ['ease', 'earth', 'fist', 'jar', 'lap', 'breast']) for (const top of ['knot', 'crown', 'bald']) {
  const S = sculpt(); figure(S, sculpt(), { pose, mudra, top, col: [.6, .6, .6], seed: 3 });
  const p = S.done().p; let lo = 9, hi = -9; for (let i = 1; i < p.length; i += 3) { lo = Math.min(lo, p[i]); hi = Math.max(hi, p[i]); }
  assert(lo > -.05 && lo < .03 && Math.abs(hi - 1) < .06, `${pose} ${mudra} ${top}: ${lo} to ${hi}`);
}
console.log('heritage-kr figures ok, most triangles far+near:', JSON.stringify(most));
