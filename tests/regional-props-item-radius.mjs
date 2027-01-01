// 공용 street-props 항목 키 r = 항목별 설치 반경(it.r || 레이어 반경) 충돌 검사
//   public/props/apt-grounds.js는 미끄럼판 옆 기울기를 r(±0.49)에 담아 런타임에서 미끄럼판이 늘 빠졌음(반경 0.49m 또는 음수).
//   market-arcades.js 철골 기울기는 pt. 이 검사: 합성 단지(판상 동 2, 길 없음)를 apt-grounds 런타임(create)에 넣어
//   미끄럼판(3.2m 판, 옆 기울기 0.49)이 그려지고(배치 수 = 그린 수), 런타임 항목에 작은 r(< 20m, 기울기로 쓴 값)이 없음
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { ChunkCollider } from '../src/streamer.js';

const sp = await import('../src/street-props.js');
const AG = (await import('../public/props/apt-grounds.js')).make({ THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, run: sp.run, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg });
// 청크 (40, 40) 안 판상 동 2개(70 × 14m, 20m, 남북으로 40m 간격)
const X = 40 * 500 + 250, Z = 40 * 500 + 250;
const slab = dz => { const pts = [X - 35, Z + dz - 7, X + 35, Z + dz - 7, X + 35, Z + dz + 7, X - 35, Z + dz + 7]; return { k: 1, top: 20, pts, x0: X - 35, z0: Z + dz - 7, x1: X + 35, z1: Z + dz + 7 }; };
const blds = [slab(-20), slab(20)];
const H = () => 0;
const ctx = { tx: 40, tz: 40, coll: blds, H, roads: [], rd: () => false, bAt: (x, z) => blds.filter(b => x >= b.x0 - 1 && x <= b.x1 + 1 && z >= b.z0 - 1 && z <= b.z1 + 1) };
const items = AG.place(ctx), slides = items.filter(i => Math.abs(i.s[0] - 3.2) < 1e-9 && Math.abs(Math.abs(i.r) - 0.49) < 1e-9);
assert.equal(AG.placeSteps.last.playgrounds.length, 1, 'synthetic complex gets a playground');
assert.equal(slides.length, 1, 'place output keeps the slide roll in r');
const cc = new ChunkCollider();
cc.setChunk('40,40', blds);
const scene = new THREE.Scene();
const streamer = { root: { children: [] }, mats: { shop: new THREE.MeshBasicMaterial(), road: new THREE.MeshBasicMaterial() }, committedCount: 1, hasTerrainAt: () => true, *roadWaysAround() {}, korea: { buildChunk: async () => ({ signs: [] }) } };
const layer = AG.create({ scene, streamer, coll: cc, isLowSpec: () => false, heightAt: H, manifest: { chunks: {} } });
const pp = { x: X + 60, y: 0, z: Z };
for (let f = 0; f < 3000 && (f < 10 || layer.busy); f++) { layer.update(1 / 60, pp); await new Promise(r => setImmediate(r)); }
assert.equal(layer.items.length, items.length, `runtime draws every placed item (${layer.items.length} of ${items.length})`);
assert.equal(layer.mesh.count, items.length, 'mesh count');
assert.ok(layer.items.some(i => Math.abs(i.s[0] - 3.2) < 1e-9 && Math.abs(Math.abs(i.ro) - 0.49) < 1e-9), 'slide drawn with its roll in ro');
assert.ok(!layer.items.some(i => i.r !== undefined && i.r < 20), 'no small r (rotation) left in runtime items');
// 미끄럼판 행렬: 로컬 x축이 기울어 끝이 0.49 rad 내려감
const M = new THREE.Matrix4(), i = layer.items.findIndex(i => Math.abs(i.s[0] - 3.2) < 1e-9);
layer.mesh.getMatrixAt(i, M);
const ax = new THREE.Vector3(1, 0, 0).transformDirection(M);
assert.ok(Math.abs(Math.abs(Math.asin(ax.y)) - 0.49) < 1e-6, 'slide tilted 0.49 rad in the drawn matrix');
const drawn = layer.items.length;
layer.dispose();
console.log(`[PASS] regional-props-item-radius apt-grounds synthetic complex: ${items.length} placed = ${drawn} drawn, slide tilt ${Math.abs(Math.asin(ax.y)).toFixed(2)} rad`);
