#!/usr/bin/env node
// 시장 아케이드 지붕 아랫면 고치기 (망원시장, 광장시장 거리 모델).
// 실제 지붕은 빛이 비치는 반투명 판이라 낮에는 아래에서 봐도 밝다. 모델은 아랫면이 짙은 회색(82,87,85)에
// 아래를 보는 법선이라 햇빛을 못 받아 하늘에 뜬 검은 판처럼 보였다.
// 아랫면 정점의 색을 우윳빛(204,219,224)으로, 법선을 위로 바꿔 윗면과 같은 빛을 받게 한다 (빛이 판을 통과하는 것의 단순화, 색은 추정).
// 위치와 삼각형은 그대로라 워터마크 기하 비트는 바뀌지 않는다. 다시 돌려도 결과가 같다.
// 실행 뒤: node scripts/watermark-assets.mjs --file <glb> 그리고 data/asset-watermark-registry.json의 sha256, bytes 갱신.
import fs from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';

const FILES = ['public/models/heroes/mangwon-street.glb', 'public/models/heroes/gwangjang-street.glb'];
const FROM = [82, 87, 85], TO = [204, 219, 224];
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
for (const f of process.argv.length > 2 ? process.argv.slice(2) : FILES) {
  const doc = await io.read(f);
  let n = 0;
  for (const mesh of doc.getRoot().listMeshes()) for (const p of mesh.listPrimitives()) {
    const C = p.getAttribute('COLOR_0'), N = p.getAttribute('NORMAL');
    if (!C || !N || C.getComponentType() !== 5121 || N.getComponentType() !== 5120) continue;
    const ca = C.getArray(), na = N.getArray(), cs = C.getElementSize();
    for (let i = 0; i < C.getCount(); i++) {
      if (ca[i * cs] !== FROM[0] || ca[i * cs + 1] !== FROM[1] || ca[i * cs + 2] !== FROM[2] || na[i * 3 + 1] > -90) continue;
      ca.set(TO, i * cs); na.set([0, 127, 0], i * 3); n++;
    }
    C.setArray(ca); N.setArray(na);
  }
  if (n) fs.writeFileSync(f, await io.writeBinary(doc));
  console.log(`${f}: ${n} underside vertices`);
}
