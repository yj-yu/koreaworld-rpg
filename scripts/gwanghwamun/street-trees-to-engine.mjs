// 거리 히어로 GLB(public/models/heroes/*-street.glb)의 각진 덩어리 나무를 지우고, 줄기 자리를 landmarks-meta.json의 treePts로 옮긴다.
// 게임은 그 자리에 엔진 가로수(청크 나무와 같은 풀,재질)를 세운다 (src/landmarks/index.js loadNear). 멱등: 나무가 없으면 아무것도 바꾸지 않는다.
// 사용: node scripts/gwanghwamun/street-trees-to-engine.mjs [id ...]   (gltfpack 필요: npx gltfpack)
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const DIR = 'public/models/heroes', META = 'public/data/landmarks-meta.json';
const DRY = process.argv.includes('--dry'), ALL = process.argv.includes('--all'), only = process.argv.slice(2).filter(a => !a.startsWith('--'));
const isBark = e => e[0] > .092 && e[0] < .112 && e[1] > .054 && e[1] < .074 && e[2] > .03 && e[2] < .052;
const isLeaf = e => e[1] > e[0] * 1.15 && e[1] > e[2] * 2.5 && (e[1] > .11 || e[2] < e[1] * .3); // 소나무 잎(푸른 기가 도는 어두운 초록)은 남긴다
const meta = JSON.parse(fs.readFileSync(META, 'utf8'));
let changed = 0;
for (const f of fs.readdirSync(DIR).filter(f => f.endsWith(ALL ? '.glb' : '-street.glb'))) {
  const id = f.replace(/\.glb$/, ''); if (only.length && !only.includes(id)) continue;
  if (id === 'myeongdong-street') continue; // treePts are already fitted from the stall layout.
  const doc = await io.read(path.join(DIR, f)), trees = [];
  for (const node of doc.getRoot().listNodes()) {
    const mesh = node.getMesh(); if (!mesh) continue;
    node.getWorldMatrix(); const W = node.getWorldMatrix();
    for (const p of mesh.listPrimitives()) {
      const P = p.getAttribute('POSITION'), C = p.getAttribute('COLOR_0'), I = p.getIndices(); if (!C || !I) continue;
      const n = P.getCount(), pos = new Float32Array(n * 3), leaf = new Uint8Array(n), bark = new Uint8Array(n), e = [];
      for (let i = 0; i < n; i++) {
        P.getElement(i, e); const [x, y, z] = e;
        pos[i * 3] = W[0] * x + W[4] * y + W[8] * z + W[12]; pos[i * 3 + 1] = W[1] * x + W[5] * y + W[9] * z + W[13]; pos[i * 3 + 2] = W[2] * x + W[6] * y + W[10] * z + W[14];
        C.getElement(i, e); leaf[i] = isLeaf(e); bark[i] = isBark(e);
      }
      // 줄기: 나무껍질색 정점을 0.6 m 칸으로 모아 높이 2.2 m 넘는 칸
      const cells = new Map();
      for (let i = 0; i < n; i++) if (bark[i]) { const k = Math.round(pos[i * 3] / .6) + ',' + Math.round(pos[i * 3 + 2] / .6); (cells.get(k) || cells.set(k, []).get(k)).push(i); }
      const T = [];
      for (const v of cells.values()) {
        let y0 = 1e9, y1 = -1e9, sx = 0, sz = 0; for (const i of v) { y0 = Math.min(y0, pos[i * 3 + 1]); y1 = Math.max(y1, pos[i * 3 + 1]); sx += pos[i * 3]; sz += pos[i * 3 + 2]; }
        if (y1 - y0 > 2.2) T.push({ x: sx / v.length, z: sz / v.length, y0, y1, top: y1 });
      }
      // 같은 나무로 쪼개진 칸을 합친다 (0.8 m 안)
      const tr = [];
      for (const t of T) { const o = tr.find(q => Math.hypot(q.x - t.x, q.z - t.z) < .8); if (o) { o.y0 = Math.min(o.y0, t.y0); o.y1 = Math.max(o.y1, t.y1); o.top = o.y1; } else tr.push({ ...t }); }
      if (!tr.length) continue;
      const near = (x, z, r) => { let b = null, bd = r; for (const t of tr) { const d = Math.hypot(t.x - x, t.z - z); if (d < bd) { bd = d; b = t; } } return b; };
      const ia = I.getArray(), keep = []; let rm = 0;
      for (let k = 0; k < ia.length; k += 3) {
        const a = ia[k], b = ia[k + 1], c = ia[k + 2], cx = (pos[a * 3] + pos[b * 3] + pos[c * 3]) / 3, cy = (pos[a * 3 + 1] + pos[b * 3 + 1] + pos[c * 3 + 1]) / 3, cz = (pos[a * 3 + 2] + pos[b * 3 + 2] + pos[c * 3 + 2]) / 3;
        let t = null;
        if (leaf[a] && leaf[b] && leaf[c]) { t = near(cx, cz, 5.5); if (t && cy > t.y0 + 1.5) { t.top = Math.max(t.top, cy); rm++; continue; } }
        if (bark[a] && bark[b] && bark[c]) { t = near(cx, cz, 2.6); if (t && cy > t.y0 - .2) { rm++; continue; } }
        keep.push(a, b, c);
      }
      I.setArray(new (ia.constructor)(keep));
      for (const t of tr) trees.push([+t.x.toFixed(2), +t.z.toFixed(2), +Math.min(11, Math.max(6, t.top - t.y0 + 1)).toFixed(1)]);
      console.log(id, 'trees', tr.length, 'tris removed', rm, 'of', ia.length / 3);
    }
  }
  if (!trees.length || DRY) continue;
  const tmp = path.join(os.tmpdir(), id + '.raw.glb'), out = path.join(DIR, f);
  await io.write(tmp, doc);
  execFileSync('npx', ['gltfpack', '-i', tmp, '-o', out, '-c', '-kn', '-km', '-vp', '14', '-vt', '12', '-vn', '8'], { stdio: 'ignore' });
  const m = meta.meta.find(q => q.id === id);
  if (m) { m.treePts = [...(m.treePts || []), ...trees]; m.trees ||= id === 'garosugil-street' ? 'gink' : 'zelk'; changed++; }
}
if (changed) fs.writeFileSync(META, JSON.stringify(meta));
console.log('updated', changed);
