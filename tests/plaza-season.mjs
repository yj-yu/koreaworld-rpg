// 서울광장, 청계광장 화분과 화단이 잎 없는 철에 꽃과 화분 나무 잎을 감추는가 (public/props-ext/plaza-season.js)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { winterParts, conePoint, hueOf, lawnDry, isGrass, isMound, isTomb, isHill, inTurf, isLawn, strawOf, LAWNS, STRAW } from '../public/props-ext/plaza-season.js';

// 색 분류: 꽃, 붉은 잎, 연두 잎은 잡고 솔잎, 목재, 화강석은 건드리지 않는다 (선형 0~255, gen_city_plazas.py 팔레트)
assert.equal(hueOf(0x86, 0x0d, 0x1a), 'f'); assert.equal(hueOf(0xbe, 0x6f, 0x0d), 'f'); assert.equal(hueOf(0xde, 0xde, 0xce), 'f'); assert.equal(hueOf(0x52, 0x1a, 0x6f), 'f');
assert.equal(hueOf(0x52, 0x11, 0x08), 'r'); assert.equal(hueOf(0x6f, 0x1e, 0x0b), 'r'); assert.equal(hueOf(0x1a, 0x3c, 0x0d), 'g');
for (const c of [[0x06, 0x11, 0x07], [0x1a, 0x11, 0x0a], [0x32, 0x14, 0x09], [0x52, 0x2d, 0x14], [0x95, 0x8d, 0x7d], [0xaf, 0xa6, 0x95], [0x17, 0x19, 0x1b]]) assert.equal(hueOf(...c), '', 'kept ' + c);

await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const count = async f => {
  const d = await io.read(`public/models/heroes/${f}.glb`), k = { flower: 0, leaf: 0, dome: 0, all: 0 };
  for (const nd of d.getRoot().listNodes()) for (const p of nd.getMesh()?.listPrimitives() || []) {
    const c = p.getAttribute('COLOR_0'), P = p.getAttribute('POSITION'); if (!c || P.getCount() < 1000) continue;
    k.all += P.getCount();
    const sc = nd.getWorldMatrix()[5], a = c.getArray(), s = c.getElementSize(), parts = winterParts(P.getArray(), a, p.getIndices().getArray(), sc, s), seen = new Set();
    for (const q of parts) {
      k[q.kind]++; assert.ok(q.v.length <= 90, 'one blob at a time');
      for (const i of q.v) { assert.ok(!seen.has(i), 'each vertex once'); seen.add(i); }
      // 감추거나 옮기는 정점은 꽃과 잎뿐이다 (화분, 흙, 줄기, 판석은 남는다)
      if (q.kind === 'dome') for (const i of q.v) assert.ok(a[i * s + 1] > a[i * s] && a[i * s + 1] > a[i * s + 2] * 2, 'only green domes change ' + a.slice(i * s, i * s + 3));
      // 겨울 원뿔: 줄기를 가운데 두고 화분 안쪽 너비, 흙 위로 2 m 아래, 흙 밑으로 내려가지 않는다
      if (q.kind === 'leaf') for (const i of q.v) {
        const [x, y, z] = conePoint(q, P.getElement(i, []).map(v => v * sc)), r = Math.hypot(x - q.foot[0], z - q.foot[2]);
        assert.ok(r < .56 && y > q.foot[1] - .12 && y < q.foot[1] + 1.8, 'cone ' + [r, y - q.foot[1]]);
      }
    }
  }
  return k;
};
const sp = await count('seoul-plaza'), cg = await count('cheonggye-plaza');
// 서울광장: 화분 나무 19그루의 잎 덩어리 57개, 둥근 관목, 꽃 송이 150개 남짓
assert.ok(sp.leaf === 57 && sp.dome > 30 && sp.flower > 120 && sp.flower < 200, 'seoul plaza ' + JSON.stringify(sp));
assert.ok(cg.leaf === 0 && cg.flower > 20 && cg.flower < 60, 'cheonggye plaza ' + JSON.stringify(cg));

// 잔디: 11월에 마르고 겨울 내내 볏짚색, 4월 하순에는 다시 여름 초록
const on = d => lawnDry(Date.parse(d + 'T12:00:00+09:00'), null);
assert.ok(on('2026-10-31') === 0 && on('2026-11-15') > .3 && on('2026-11-15') < .7 && on('2026-12-22') === 1 && on('2027-02-20') === 1 && on('2027-03-15') === 1 && on('2027-04-06') < .7 && on('2027-04-25') === 0 && on('2026-07-20') === 0, 'lawn dates');
assert.ok(lawnDry(0, 'bare') === 1 && lawnDry(0, 'summer') === 0, 'season override');
// 볏짚색: 붉은빛이 초록을 조금 앞서거나 비슷하고 파랑은 낮다 (여름 정점색 0x6f8f4a, DDP 텍스처 평균, 광장 잔디 텍스처 평균의 선형값)
for (const [c, k] of [[[.159, .275, .069], STRAW.grass], [[.098, .12, .037], STRAW.turf], [[.082, .168, .024], STRAW.lawn]]) {
  const [r, g, b] = c.map((x, i) => x * k[i]); assert.ok(r / g > 1 && r / g < 1.35 && b < g * .6, 'straw tone ' + [r, g, b]);
}
const field = async (f, pick) => {
  const d = await io.read(`public/models/heroes/${f}.glb`); let n = 0, all = 0;
  for (const m of d.getRoot().listMeshes()) for (const p of m.listPrimitives()) {
    const C = p.getAttribute('COLOR_0'), N = p.getAttribute('NORMAL'), U = p.getAttribute('TEXCOORD_0'); if (!C || !U) continue;
    for (let i = 0; i < C.getCount(); i++) { all++; if (pick(C.getElement(i, []), N.getElement(i, []), U.getElement(i, []), p.getMaterial().getName())) n++; }
  }
  return { n, all };
};
const gw = await field('gwanghwamun-square', (c, n) => isGrass(c[0], c[1], c[2], n[1])), dd = await field('ddp', (c, n, u, m) => m === 'DDP_Structure' && inTurf(u[1], c[0], c[1], c[2]));
assert.ok(gw.n > 500 && gw.n < gw.all / 8, 'gwanghwamun lawn ' + JSON.stringify(gw)); assert.ok(dd.n > 1000 && dd.n < dd.all / 8, 'ddp roof ' + JSON.stringify(dd));
assert.ok(!isGrass(.03, .09, .04, 1) && !isGrass(.16, .27, .07, 0) && !isGrass(.5, .5, .45, 1), 'pines, shrub sides and stone stay'); assert.ok(!inTurf(.8, .2, .19, .3) && !inTurf(.5) && inTurf(.8, .7, .7, .7), 'painted beams stay');

{ // ECC has no texture coordinates, so its lawn is found by vertex colour alone
  const d = await io.read('public/models/heroes/ewha-ecc.glb'), k = {};
  for (const m of d.getRoot().listMeshes()) for (const p of m.listPrimitives()) { const C = p.getAttribute('COLOR_0'), at = p.getMaterial().getName(); for (let i = 0; i < C.getCount(); i++) if (isHill(...C.getElement(i, []))) k[at] = (k[at] || 0) + 1; }
  assert.ok(Object.keys(k).join() === 'ECC_Green_Roof_Park' && k.ECC_Green_Roof_Park > 200, 'ECC lawn ' + JSON.stringify(k)); assert.ok(!isHill(.043, .076, .024) && !isHill(.065, .112, .034), 'hedge and shrubs stay');
}
const tomb = await field('tomb-namyangju-gwangneung', c => isMound(c[0], c[1], c[2]));
assert.ok(tomb.n > 500 && tomb.n < tomb.all / 4 && isTomb('lm-near-tomb-namyangju-gwangneung') && !isTomb('lm-near-ddp') && !isMound(.1, .2, .12), 'royal tomb turf ' + JSON.stringify(tomb));

// Other places whose lawn is painted with vertex colours: every listed model exists, has a lawn that turns to straw, and evergreen or painted green stays
const metas = JSON.parse(fs.readFileSync('public/data/landmarks-meta.json', 'utf8')).meta;
for (const id of LAWNS) assert.ok(metas.some(e => e.id === id && e.glb), id + ' has no model');
for (const id of ['sejong-government-complex-south', 'songdo-world-writing-museum', 'asan-medical', 'pangyo3-a4']) {
  const d = await io.read(`public/${metas.find(e => e.id === id).glb}`); let n = 0, all = 0;
  for (const m of d.getRoot().listMeshes()) for (const p of m.listPrimitives()) { const C = p.getAttribute('COLOR_0'), N = p.getAttribute('NORMAL'); if (C && N) for (let i = 0; i < C.getCount(); i++) { const [r, g, b] = C.getElement(i, []); all++; if (isLawn(r, g, b, N.getElement(i, [])[1])) n++; } }
  assert.ok(n > 40 && n < all / 8, id + ' lawn ' + JSON.stringify({ n, all }));
}
assert.ok(!isLawn(.05, .25, .13, 1) && !isLawn(.05, .13, .04, 1) && !isLawn(.19, .22, .1, .2) && !isLawn(.6, .6, .55, 1), 'waterproof paint, pines, slopes and stone stay');
assert.ok(isTomb('lm-near-hapcheon-okjeon-tumuli'), 'burial mounds follow the season'); { const [r, g, b] = strawOf(.2); assert.ok(r > g && g > b * 2 && r < .4, 'straw'); }

// Royal tombs in Seoul: mound and terrace turf is found by the same colour rule, in a shader put behind the one the model already has
const { growTurf, SUMMER: G, WINTER: W } = await import('../public/palaces/turf.js');
const called = new RegExp(/const grass = \/(.+?)\/\.test/.exec(fs.readFileSync(new URL('../src/landmarks/index.js', import.meta.url), 'utf8'))[1]);
for (const id of ['heoninneung', 'seonjeongneung', 'taereung', 'gangneung', 'uireung', 'jeongneung']) { assert.ok(called.test('palace-' + id), id + ' is left without turf'); const t = await field('palace-' + id, c => isMound(c[0], c[1], c[2])); assert.ok(t.n > 100 && t.n < t.all / 4, id + ' turf ' + JSON.stringify(t)); }
{
  const mesh = (r, g, b) => ({ isMesh: true, geometry: { attributes: { color: { count: 1, getX: () => r, getY: () => g, getZ: () => b } } }, material: { vertexColors: true, userData: {}, onBeforeCompile: s => { s.first = 1; }, customProgramCacheKey: () => 'k' } });
  const turf = mesh(.107, .178, .036), stone = mesh(.6, .6, .55), group = { traverse: f => [turf, stone].forEach(f) };
  assert.equal(growTurf(group, .5), 1); assert.equal(growTurf(group, .5), 0, 'once only');
  const s = { uniforms: {}, vertexShader: '#include <common>\n#include <begin_vertex>', fragmentShader: '#include <common>\n#include <color_fragment>' }; turf.material.onBeforeCompile(s);
  assert.ok(s.first && s.uniforms.uTurfDry.value === .5 && s.vertexShader.includes('vTurf.w=1.') && s.fragmentShader.includes('uTurfDry)') && turf.material.customProgramCacheKey() !== 'k' && stone.material.customProgramCacheKey() === 'k');
  assert.ok(G[1] > G[0] && W[0] > W[1] && W[1] > W[2], 'green in summer, straw in winter');
}

const src = fs.readFileSync('public/props-ext/plaza-season.js', 'utf8'), ext = fs.readFileSync('public/props-ext/sign-extras.js', 'utf8');
assert.ok(src.includes("import { bareAt, foliageAt } from '../lib/tree-season.js'") && src.includes('s.on === season') && ext.includes("import('./plaza-season.js')") && ext.includes('pzs?.dispose()'), 'season rule and wiring');
console.log('PASS plaza-season', JSON.stringify({ sp, cg }));
