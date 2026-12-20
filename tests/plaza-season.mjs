// 서울광장, 청계광장 화분과 화단이 잎 없는 철에 꽃과 화분 나무 잎을 감추는가 (public/props-ext/plaza-season.js)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { winterParts, hueOf } from '../public/props-ext/plaza-season.js';

// 색 분류: 꽃, 붉은 잎, 연두 잎은 잡고 솔잎, 목재, 화강석은 건드리지 않는다 (선형 0~255, gen_city_plazas.py 팔레트)
assert.equal(hueOf(0x86, 0x0d, 0x1a), 'f'); assert.equal(hueOf(0xbe, 0x6f, 0x0d), 'f'); assert.equal(hueOf(0xde, 0xde, 0xce), 'f'); assert.equal(hueOf(0x52, 0x1a, 0x6f), 'f');
assert.equal(hueOf(0x52, 0x11, 0x08), 'r'); assert.equal(hueOf(0x6f, 0x1e, 0x0b), 'r'); assert.equal(hueOf(0x1a, 0x3c, 0x0d), 'g');
for (const c of [[0x06, 0x11, 0x07], [0x1a, 0x11, 0x0a], [0x32, 0x14, 0x09], [0x52, 0x2d, 0x14], [0x95, 0x8d, 0x7d], [0xaf, 0xa6, 0x95], [0x17, 0x19, 0x1b]]) assert.equal(hueOf(...c), '', 'kept ' + c);

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const count = async f => {
  const d = await io.read(`public/models/heroes/${f}.glb`), k = { flower: 0, leaf: 0, verts: 0, all: 0 };
  for (const nd of d.getRoot().listNodes()) for (const p of nd.getMesh()?.listPrimitives() || []) {
    const c = p.getAttribute('COLOR_0'), P = p.getAttribute('POSITION'); if (!c || P.getCount() < 1000) continue;
    k.all += P.getCount();
    const parts = winterParts(P.getArray(), c.getArray(), p.getIndices().getArray(), nd.getWorldMatrix()[5], c.getElementSize());
    for (const q of parts) { k[q.kind]++; k.verts += q.v.length; assert.ok(q.v.length <= 90, 'one blob at a time'); }
    // 감추는 정점은 모두 꽃, 붉은 잎, 연두 잎 색이다 (화분, 흙, 줄기, 판석은 남는다)
    const a = c.getArray(), s = c.getElementSize();
    for (const q of parts) for (const i of q.v) assert.ok(hueOf(a[i * s], a[i * s + 1], a[i * s + 2]) !== '' || q.kind === 'flower', 'only petals and leaves are hidden');
  }
  return k;
};
const sp = await count('seoul-plaza'), cg = await count('cheonggye-plaza');
// 서울광장: 화분 나무 11그루의 잎 덩어리 33개, 꽃 송이 150개 남짓. 감추는 정점은 정점색 메쉬의 5분의 1 아래
assert.ok(sp.leaf === 33 && sp.flower > 120 && sp.flower < 200 && sp.verts < sp.all / 5, 'seoul plaza ' + JSON.stringify(sp));
assert.ok(cg.leaf === 0 && cg.flower > 20 && cg.flower < 60, 'cheonggye plaza ' + JSON.stringify(cg));

const src = fs.readFileSync('public/props-ext/plaza-season.js', 'utf8'), ext = fs.readFileSync('public/props-ext/sign-extras.js', 'utf8');
assert.ok(src.includes("import { bareAt } from '../lib/tree-season.js'") && src.includes('s.on === bare') && ext.includes("import('./plaza-season.js')") && ext.includes('pzs?.dispose()'), 'season rule and wiring');
console.log('PASS plaza-season', JSON.stringify({ sp, cg }));
