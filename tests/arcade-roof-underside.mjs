#!/usr/bin/env node
// 시장 아케이드 지붕(망원시장, 광장시장 거리 모델)의 아랫면이 다시 검은 판이 되지 않는지 본다.
// 높이 4 m 위에서 아래를 보는 어두운 면(밝기 0.5 미만)이 150 m2를 넘으면 실패 (scripts/patches/arcade-roof-underside.mjs).
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';

await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
for (const id of ['mangwon-street', 'gwangjang-street']) {
  const doc = await io.read(fileURLToPath(new URL(`../public/models/heroes/${id}.glb`, import.meta.url)));
  let dark = 0, lit = 0;
  for (const node of doc.getRoot().listNodes()) {
    const mesh = node.getMesh(); if (!mesh) continue;
    const s = node.getScale(), t = node.getTranslation();
    for (const p of mesh.listPrimitives()) {
      const P = p.getAttribute('POSITION'), C = p.getAttribute('COLOR_0'), N = p.getAttribute('NORMAL'), I = p.getIndices();
      if (!C || !N || !I) continue;
      const V = i => { const v = P.getElement(i, []); return [v[0] * s[0] + t[0], v[1] * s[1] + t[1], v[2] * s[2] + t[2]]; };
      for (let k = 0; k < I.getCount(); k += 3) {
        const a = I.getScalar(k), A = V(a), B = V(I.getScalar(k + 1)), D = V(I.getScalar(k + 2));
        if (Math.min(A[1], B[1], D[1]) < 4) continue;
        const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], w = [D[0] - A[0], D[1] - A[1], D[2] - A[2]];
        const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], ar = Math.hypot(...n) / 2;
        if (!(n[1] < -1.4 * ar)) continue; // 면이 아래를 봄
        const c = C.getElement(a, []), up = N.getElement(a, [])[1] > .7;
        if (up && (c[0] + c[1] + c[2]) / 3 >= .5) lit += ar; else dark += ar;
      }
    }
  }
  assert.ok(dark < 150, `${id}: ${dark.toFixed(0)} m2 of roof underside is still a dark, unlit face`);
  assert.ok(lit > 1000, `${id}: lit roof underside ${lit.toFixed(0)} m2, expected the arcade roof`);
  console.log(`ok ${id}: lit underside ${lit.toFixed(0)} m2, dark ${dark.toFixed(0)} m2`);
}
