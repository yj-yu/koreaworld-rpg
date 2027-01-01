// 시장 문 이름 판 깊이 검사 (node tests/regional-market-gates-text-depth.mjs)
// gpu-a shots-1213-b 3: 서문시장 둘째 문(141449, 188156) 북쪽에서 본 뒷면 글이 '서무 :'로 깨짐 = 판이 보 면에서 1.2 cm 앞이라 멀리서 깊이가 겹침
//  1. 이름 판 재질: polygonOffset 켬, factor ≤ −1, units ≤ −4 (판이 깊이상 보 면 앞), alphaTest 그대로, 상자 메시 재질은 polygonOffset 없음
//  2. 판 자리 그대로: 그 문 이름 판 앞뒤 둘이 보 가운데에서 ±0.237 m, 앞판은 바깥(−u), 뒷판은 안(+u)을 봄
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { MARKET_GATES } from '../public/props/market-gates-data.js';

const sp = await import('../src/street-props.js');
const { make } = await import('../public/props/market-gates.js');
const L = { THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, hash: sp.hash, run: sp.run, ring: sp.ring, edge: sp.edge, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg };
const CS = make(L);
// 1
globalThis.document = { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ data: new Uint8ClampedArray(4), width: 1 }) }), width: 0, height: 0, style: {} }) };
const scene = new THREE.Scene();
const streamer = { root: { children: [] }, mats: {}, committedCount: 1, hasTerrainAt: () => true, roadWaysAround: function* () {} };
const layer = CS.create({ scene, streamer, coll: { forEachChunk() {}, chunks: new Map() }, isLowSpec: () => false, heightAt: () => 0, manifest: { chunks: {} } });
const [box, txt] = layer.meshes, tm = txt.material;
assert.ok(tm.polygonOffset && tm.polygonOffsetFactor <= -1 && tm.polygonOffsetUnits <= -4, `text plate depth offset ${tm.polygonOffset} ${tm.polygonOffsetFactor} ${tm.polygonOffsetUnits}`);
assert.equal(tm.alphaTest, 0.5, 'alphaTest unchanged');
assert.ok(!box.material.polygonOffset, 'box mesh without offset');
layer.dispose();
delete globalThis.document;
// 2
const g = MARKET_GATES.find(q => Math.hypot(q[0] - 141449, q[1] - 188156) < 2);
assert.ok(g, 'the second Seomun gate is in the data');
const tx = Math.floor(g[0] / 500), tz = Math.floor(g[1] / 500);
const out = CS.placeGates({ tx, tz, bAt: () => [], rd: () => false, H: () => 0 });
const rec = CS.placeGates.last.find(q => Math.hypot(q.x - g[0], q.z - g[1]) < 0.01);
assert.ok(rec, 'gate placed without buildings');
const ux = Math.sin(g[2]), uz = Math.cos(g[2]);
const plates = out.filter(it => it.t === 1 && Math.hypot(it.x - g[0], it.z - g[1]) < 0.5);
assert.equal(plates.length, 2, 'front and back plates');
for (const p of plates) {
  const along = (p.x - g[0]) * ux + (p.z - g[1]) * uz, fx = Math.sin(p.yaw), fz = Math.cos(p.yaw);
  assert.ok(Math.abs(Math.abs(along) - 0.237) < 1e-6, 'plate position unchanged');
  assert.ok((fx * ux + fz * uz) * Math.sign(along) > 0.999, 'plate faces away from the board');
}
console.log(`[PASS] regional-market-gates-text-depth text material polygonOffset ${tm.polygonOffsetFactor}/${tm.polygonOffsetUnits}, Seomun gate 2 plates at +-0.237 m facing out (back faces +u = north)`);
