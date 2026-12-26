// Brick pagodas, stupas, stone lanterns, flagpole supports and ice stores of public/heritage-kr: numbers, budget, footing and the claims about names.
import assert from 'node:assert/strict';
import { sculpt } from '../public/nature/kit.js';
import { frame, lowest } from '../public/heritage-kr/place.js';
import { KINDS } from '../public/heritage-kr/kinds.js';
import * as brickpagoda from '../public/heritage-kr/kinds/brick-pagoda.js';
import * as stupa from '../public/heritage-kr/kinds/stupa.js';
import * as lantern from '../public/heritage-kr/kinds/lantern.js';
import * as flagpole from '../public/heritage-kr/kinds/flagpole.js';
import * as icehouse from '../public/heritage-kr/kinds/icehouse.js';
import { GLOW } from '../public/heritage-kr/parts/fire-box.js';
import { ledge } from '../public/heritage-kr/parts/brickwork.js';
import { facePlane, plate, prism, rect, roofStone } from '../public/heritage-kr/parts/polygon.js';

const MAKERS = { brickpagoda, stupa, lantern, flagpole, icehouse };
const NAMES = {
  brickpagoda: ['안동 조탑리 오층전탑', '제천 장락동 칠층모전석탑', '음성 읍내리 오층모전석탑', '영양 삼지동 모전석탑', '안동대사동모전석탑', '청도 불령사 전탑', '모전석탑', ''],
  stupa: ['양양 진전사지 도의선사탑', '여주 신륵사 보제존자석종', '양주 회암사지 무학대사탑', '여주 고달사지 원종대사탑', '괴산 백운사 승탑군', '우리절 석조부도 2기', '발산리육각부도', '구례 연곡사 동 승탑', '강진백련사원구형부도', '중암사부도', '함양 안국암 승탑'],
  lantern: ['재궁리석등', '보은 법주사 쌍사자 석등', '남원 실상사 석등', '군산 발산리 석등', '충주 미륵대원지 사각석등', '장명석등', '미륵사지석등하대석', '보은 법주사 사천왕 석등', '합천 청량사 석등'],
  flagpole: ['홍천 희망리 당간지주', '경주 보문사지 연화문 당간지주', '공주 갑사 철당간', '담양 객사리 석당간', '양산 통도사 석당간', '칠장사당간'],
  icehouse: ['창녕 영산 석빙고', '청도 석빙고', '창원 웅천빙고지'],
};
const STOREYS = { 오층: 5, 칠층: 7 };

const land = (slope, turn = 0) => ({ H: (x, z) => 20 - slope * (z * Math.cos(turn) + x * Math.sin(turn)), winter: true, bare: true, free: () => true, road: () => null });

function site(kind, name, seed, slope = 0, turn = 0) {
  const env = land(slope, turn), M = MAKERS[kind], x = 40, z = 12, yaw = .4, n = STOREYS[Object.keys(STOREYS).find(k => name.includes(k))] || 0;
  const out = { solids: [], solid(...a) { this.solids.push(a); }, text() {} }, far = sculpt(), near = sculpt(), size = M.foot({ n, seed, name });
  const at = frame(env, x, z, yaw, lowest(env, x, z, ...size, yaw));
  for (const _ of M.make({ far, near, out, at, env, seed, name, n, rank: '보물' }));
  const tris = [far.tris, near.tris];
  return { env, at, size, tris, solids: out.solids, far: far.done(), near: near.done() };
}

/** Calls f(corners, stored normals, glow) for every triangle. */
function triangles(g, f) {
  for (let i = 0; i < g.n; i += 3) {
    const at = [0, 1, 2].map(j => [...g.p.subarray((i + j) * 3, (i + j) * 3 + 3)]), normals = [0, 1, 2].map(j => [...g.v.subarray((i + j) * 4, (i + j) * 4 + 3)].map(v => v / 127));
    f(at, normals, g.k[i * 4 + 1]);
  }
}
const normalOf = ([a, b, c]) => { const u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]); return [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; };
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const topOf = s => { let y = -1e9; for (const g of [s.far, s.near]) for (let i = 1; i < g.p.length; i += 3) y = Math.max(y, g.p[i]); return y - s.env.H(s.at.x, s.at.z); };

function checkSite(kind, name, seed, slope, turn) {
  const label = `${kind} "${name}" seed ${seed} slope ${slope}`, s = site(kind, name, seed, slope, turn);
  assert.ok(s.tris[0] <= 1800 && s.tris[1] <= 1200, `${label}: ${s.tris} triangles`);
  assert.ok(s.solids.length && s.solids.flat().every(Number.isFinite), `${label}: something blocks the walker`);
  const quarter = [0, 0, 0, 0].map(() => 1e9), spans = [];
  for (const g of [s.far, s.near]) {
    assert.ok(g.p.every(Number.isFinite), `${label}: finite`);
    triangles(g, (P, N) => {
      const face = normalOf(P);
      if (Math.hypot(...face) > 1e-6 && !(N[0][1] === 1 && N[1][1] === 1)) assert.ok(dot(face, N.reduce((a, b) => a.map((v, i) => v + b[i]))) > -1e-5, `${label}: shading turned against the face`);
      for (const [x, y, z] of P) { const q = (x > s.at.x ? 1 : 0) + (z > s.at.z ? 2 : 0); quarter[q] = Math.min(quarter[q], y - s.env.H(x, z)); }
      spans.push([Math.min(P[0][1], P[1][1], P[2][1]), Math.max(P[0][1], P[1][1], P[2][1])]);
    });
  }
  assert.ok(quarter.every(d => d < -.1), `${label}: stands in the ground on every side (${quarter.map(v => v.toFixed(2))})`);
  spans.sort((a, b) => a[0] - b[0]);
  let reach = spans[0][1];
  for (const [lo, hi] of spans) { assert.ok(lo < reach + .03, `${label}: a gap at ${(lo - s.at.y).toFixed(2)} m`); reach = Math.max(reach, hi); }
  assert.ok(topOf(s) > .25, `${label}: not buried`);
  return s;
}

const most = {};
for (const [kind, names] of Object.entries(NAMES)) {
  const steep = KINDS[kind].flat / (2 * KINDS[kind].r);
  for (const [i, name] of names.entries()) for (let j = 0; j < 5; j++) {
    const s = checkSite(kind, name, 101 + i * 37 + j * 911, [0, steep * .5, steep][j % 3], j);
    most[kind] = [0, 1].map(k => Math.max(most[kind]?.[k] || 0, s.tris[k]));
  }
  const [a, b, c] = [77, 77, 78].map(seed => site(kind, names[0], seed));
  assert.deepEqual(a.far.p, b.far.p, `${kind}: the same place gives the same shape`);
  assert.deepEqual(a.near.c, b.near.c);
  assert.notDeepEqual([...a.far.c], [...c.far.c], `${kind}: another place differs`);
  assert.equal(new Set(names.map(n => `${site(kind, n, 5).tris}`)).size >= Math.min(3, names.length), true, `${kind}: forms differ`);
}

// ---- faces of closed bodies look outward
const shape = draw => { const S = sculpt().at(0, 0, 0); draw(S); return S.done(); };
const volume = g => { let v = 0; triangles(g, P => { v += dot(P[0], normalOf([[0, 0, 0], P[1], P[2]])) / 6; }); return v; };
assert.ok(Math.abs(volume(shape(S => prism(S, 8, 1, 0, 1, [.5, .5, .5]))) - 2 * Math.SQRT2) < .01, 'an octagon of radius 1 and height 1');
for (const sides of [4, 6, 8]) {
  const g = shape(S => roofStone(S, { sides, y: 1, r: 1, h: .4, neck: .5, ridge: 0, col: [.5, .5, .5] })); let under = 0;
  assert.ok(volume(g) > .3);
  triangles(g, P => { if (P.every(p => Math.hypot(p[0], p[2]) < .99 && p[1] < 1.07)) { under++; assert.ok(normalOf(P)[1] < 0, 'the underside looks down'); } });
  assert.ok(under > 0);
}
triangles(shape(S => ledge(S, 0, 1, 2, [.5, .5, .5], true)), P => { if (P.every(p => p[1] === 0)) assert.ok(normalOf(P)[1] < 0); });
for (let i = 0; i < 8; i++) triangles(shape(S => plate(S, facePlane(8, i, 1), rect(0, 0, .2, 1), .1, [.5, .5, .5], false)), P => {
  const a = i / 8 * 2 * Math.PI; assert.ok(dot(normalOf(P), [Math.sin(a), 0, Math.cos(a)]) > 0);
});

// ---- what the names say
assert.deepEqual([brickpagoda.plan('안동 조탑리 오층전탑', 3, 5).type, brickpagoda.plan('제천 장락동 칠층모전석탑', 3, 7).type, brickpagoda.plan('음성 읍내리 오층모전석탑', 3, 5).type], ['brick', 'slate', 'granite']);
for (const [name, low, high] of [['안동 조탑리 오층전탑', 7.4, 9.8], ['제천 장락동 칠층모전석탑', 8, 10.4], ['음성 읍내리 오층모전석탑', 2.5, 6.5]]) for (const seed of [1, 22, 333]) {
  const h = topOf(site('brickpagoda', name, seed)); assert.ok(h > low && h < high, `${name}: ${h.toFixed(1)} m`);
}
assert.equal(stupa.plan('영동 영국사 석종형승탑', 9).form, 'bell');
assert.equal(stupa.plan('영동 영국사 승탑', 9).form, 'hall');
assert.equal(stupa.plan('양양 진전사지 도의선사탑', 9).base, 'square');
assert.equal(stupa.plan('발산리육각부도', 9).sides, 6);
assert.equal(site('stupa', '월정사부도군', 9).solids.length, 5);
assert.equal(site('stupa', '우리절 석조부도 2기', 9).solids.length, 2);
const forms = Array.from({ length: 60 }, (_, i) => stupa.plan('중암사부도', i * 31).form);
for (const form of ['hall', 'bell', 'jar']) assert.ok(forms.includes(form), `a plain budo can be a ${form}`);
assert.equal(flagpole.plan('영주삼가동석조당간지주', 4).mast, undefined, 'supports only');
const mast = name => topOf(site('flagpole', name, 4));
assert.ok(mast('공주 갑사 철당간') > 14 && mast('담양 객사리 석당간') > 14 && mast('칠장사당간') < 12.5 && mast('홍천 희망리 당간지주') < 5.2);
assert.deepEqual(NAMES.icehouse.map(icehouse.plan), ['mound', 'ribs', 'pit']);
assert.ok(topOf(site('lantern', '남원 실상사 석등', 4)) > topOf(site('lantern', '재궁리석등', 4)) + .8, 'the great lantern is taller');

// ---- only the fire box glows, and only faintly
const lit = s => { let count = 0; for (const g of [s.far, s.near]) triangles(g, (P, N, glow) => { if (glow) { count++; assert.ok(Math.abs(glow / 255 - GLOW) < .01 && P[0][1] - s.at.y > .7); } }); return count; };
for (const name of NAMES.lantern) assert.equal(lit(site('lantern', name, 6)) > 0, !name.includes('하대석'), `${name}: lamp`);
for (const kind of ['stupa', 'flagpole', 'icehouse', 'brickpagoda']) assert.equal(lit(site(kind, NAMES[kind][0], 6)), 0);

console.log('heritage-kr temple: ok', JSON.stringify(most));
