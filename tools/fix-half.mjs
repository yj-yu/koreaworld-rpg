// GLTFExporter(r160) 출력 다듬기: 규격에 맞지 않는 정수형 정점 속성을 float32로, 1 넘는 색 계수를 1로
// 사용: node tools/fix-half.mjs 입력.glb 출력.glb
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const [inp, out] = process.argv.slice(2);
const doc = await io.read(inp); let n = 0, c = 0;
const OK = { POSITION: [], NORMAL: [], TANGENT: [] }; // 이 셋은 정수형이면 정규화여도 float로 (안전하게)
for (const mesh of doc.getRoot().listMeshes()) for (const prim of mesh.listPrimitives()) {
  for (const sem of prim.listSemantics()) {
    const a = prim.getAttribute(sem);
    if (a.getComponentType() === 5126) continue;
    const strict = sem in OK;
    if (a.getNormalized() && !strict) continue;
    const src = a.getArray(), norm = a.getNormalized(), ct = a.getComponentType();
    const div = !norm ? 1 : ct === 5121 ? 255 : ct === 5123 ? 65535 : ct === 5120 ? 127 : ct === 5122 ? 32767 : 1;
    const f = new Float32Array(src.length);
    for (let i = 0; i < src.length; i++) f[i] = norm ? Math.max(-1, src[i] / div) : src[i];
    a.setArray(f).setNormalized(false); n++;
  }
}
for (const m of doc.getRoot().listMaterials()) {
  const b = m.getBaseColorFactor(); if (b.some(v => v > 1)) { m.setBaseColorFactor(b.map(v => Math.min(1, v))); c++; }
  const e = m.getEmissiveFactor(); if (e.some(v => v > 1)) m.setEmissiveFactor(e.map(v => Math.min(1, v)));
}
await io.write(out, doc); console.log(inp, '속성', n, '색', c);
