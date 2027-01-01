// 궁궐 히어로 밤 등 자리 굽기: public/data/landmarks-meta.json coll(전각 다각형) + world-static heroLandmarks 자리 → public/props/palace-lanterns-data.js
// [gpu-a shots-1214-h 수원 2] 화성행궁이 20시에 어두움: 전각 앞뒤로 낮은 등 기둥(public/props/heritage-sites.js lanternSteps가 그림, 밤 발광)
// 전각 = 높이 h ≥ 5 m이고 넓이 ≥ 60 m²인 다각형. 길이 ≥ 6 m인 변마다 가운데에서 바깥으로 OUT m(다각형 가운데 반대쪽),
//   다른 다각형 안이거나 다각형 변 0.8 m 안이면 뺌, 이미 둔 등 SEP m 안이면 뺌. 좌표 = 세계 x, z(0.1 m 반올림). 절차적 자리(실측 등 위치 아님)
// 벽(PALACE_WALLS, [gpu-a shots-1214-r] 행궁 건물이 20시에도 어두움: public/props/palace-night.js 창호 판,처마 등): 전각(위와 같은 다각형)의 길이 ≥ WMIN m 변,
//   변 가운데 바깥 0.8 m가 다른 다각형 안이면 뺌(붙은 행각 맞벽). [ax, az, bx, bz, nx, nz(바깥 법선, 0.001), base, eave](세계 x, z, 0.1 m)
//   base = 기단 윗면(GLB 원점 = 땅 기준 높이): 변 0.15 m 안 정점 중 높이 0.3 ~ 2.2 m의 최댓값(없으면 BASE0)
//   eave = 처마 밑: 변 0.15 m 안 정점 중 base + 2.5 m 위의 최솟값(없으면 base + 0.45 × h), base + 2.6 ~ base + 6.5로 자름
//   다각형: 그 히어로의 충돌 다각형 모두(세계 x, z 평면 배열, 0.01 m), palace-night.js가 소품 점이 그 안이면 뺌(붙은 행각,가까운 전각)
//   GLB 정점: public/models/heroes/<id>.glb(EXT_meshopt_compression, @gltf-transform + meshoptimizer로 풀어 노드 변환 적용, 읽기만)
// 사용: node scripts/bake-palace-lanterns.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
const ROOT = path.resolve(import.meta.dirname, '..'), OUT_F = path.join(ROOT, 'public/props/palace-lanterns-data.js'), CHECK = process.argv.includes('--check');
export const IDS = ['palace-kr-hwaseong-haenggung'], OUT = 1.8, SEP = 4, WMIN = 4, BASE0 = 1.0;
const O = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')).origin;
const ws = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/world-static.json'), 'utf8')), LM = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/landmarks-meta.json'), 'utf8'));
const inP = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, zi] = P[i], [xj, zj] = P[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const segD = (x, z, [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - t * dx, z - az - t * dz); };
const area = P => Math.abs(P.reduce((a, [x, z], i) => { const [x2, z2] = P[(i + 1) % P.length]; return a + x * z2 - x2 * z; }, 0)) / 2;
const sites = [], walls = [];
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
// GLB 정점(로컬, 노드 변환 적용): [x, y, z]
const glbPts = async f => {
  const doc = await io.read(f), out = [], v = [0, 0, 0];
  for (const node of doc.getRoot().listNodes()) {
    const mesh = node.getMesh(); if (!mesh) continue;
    const M = node.getWorldMatrix();
    for (const p of mesh.listPrimitives()) { const a = p.getAttribute('POSITION'); for (let i = 0; i < a.getCount(); i++) { a.getElement(i, v); out.push([M[0] * v[0] + M[4] * v[1] + M[8] * v[2] + M[12], M[1] * v[0] + M[5] * v[1] + M[9] * v[2] + M[13], M[2] * v[0] + M[6] * v[1] + M[10] * v[2] + M[14]]); } }
  }
  return out;
};
for (const id of IDS) {
  const l = ws.heroLandmarks.find(q => q.id === id), m = LM.meta.find(q => q.id === id);
  if (!l || !m?.coll) throw new Error('[palace-lanterns] missing ' + id);
  const ex = (l.lon - O.lon) * O.kx, ez = -(l.lat - O.lat) * O.kz, c = Math.cos(m.ry || 0), s = Math.sin(m.ry || 0), sc = m.scale || 1;
  const polys = m.coll.map(q => ({ h: q.h ?? l.h, P: q.pts.map(([x, z]) => [ex + (x * c + z * s) * sc, ez + (-x * s + z * c) * sc]) }));
  const pts = [], wl = [], G = await glbPts(path.join(ROOT, 'public', m.glb));
  const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1000) / 1000;
  // 벽: 로컬 다각형(정점과 같은 좌표)으로 base,eave를 재고 세계 좌표로
  m.coll.forEach((q, qi) => {
    const h = q.h ?? l.h, P = polys[qi].P, PL = q.pts;
    if (h < 5 || area(P) < 60) return;
    const cx = P.reduce((a, p) => a + p[0], 0) / P.length, cz = P.reduce((a, p) => a + p[1], 0) / P.length;
    for (let i = 0; i < P.length; i++) {
      const A = P[i], B = P[(i + 1) % P.length], L = Math.hypot(B[0] - A[0], B[1] - A[1]);
      if (L < WMIN) continue;
      let nx = -(B[1] - A[1]) / L, nz = (B[0] - A[0]) / L;
      const mx = (A[0] + B[0]) / 2, mz = (A[1] + B[1]) / 2;
      if ((mx - cx) * nx + (mz - cz) * nz < 0) { nx = -nx; nz = -nz; }
      if (polys.some((o, k) => k !== qi && inP(mx + nx * 0.8, mz + nz * 0.8, o.P))) continue;
      const ys = G.filter(([x, , z]) => segD(x, z, PL[i], PL[(i + 1) % PL.length]) < 0.15).map(p => p[1]);
      const lo = ys.filter(y => y >= 0.3 && y <= 2.2), base = lo.length ? Math.max(...lo) : BASE0;
      const hi = ys.filter(y => y > base + 2.5), eave = Math.min(base + 6.5, Math.max(base + 2.6, hi.length ? Math.min(...hi) : base + 0.45 * h));
      wl.push([r2(A[0]), r2(A[1]), r2(B[0]), r2(B[1]), r3(nx), r3(nz), r1(base), r1(eave)]);
    }
  });
  walls.push([id, wl, polys.map(q => q.P.flatMap(([x, z]) => [r2(x), r2(z)]))]);
  for (const { h, P } of polys) {
    if (h < 5 || area(P) < 60) continue;
    const cx = P.reduce((a, q) => a + q[0], 0) / P.length, cz = P.reduce((a, q) => a + q[1], 0) / P.length;
    for (let i = 0; i < P.length; i++) {
      const A = P[i], B = P[(i + 1) % P.length], L = Math.hypot(B[0] - A[0], B[1] - A[1]);
      if (L < 6) continue;
      let nx = -(B[1] - A[1]) / L, nz = (B[0] - A[0]) / L;
      const mx = (A[0] + B[0]) / 2, mz = (A[1] + B[1]) / 2;
      if ((mx - cx) * nx + (mz - cz) * nz < 0) { nx = -nx; nz = -nz; }
      const x = mx + nx * OUT, z = mz + nz * OUT;
      if (polys.some(q => inP(x, z, q.P) || q.P.some((p, k) => segD(x, z, p, q.P[(k + 1) % q.P.length]) < 0.8))) continue;
      if (pts.some(([px, pz]) => Math.hypot(px - x, pz - z) < SEP)) continue;
      pts.push([Math.round(x * 10) / 10, Math.round(z * 10) / 10]);
    }
  }
  sites.push([id, pts]);
}
const body = `// 자동 생성: node scripts/bake-palace-lanterns.mjs (손으로 고치지 않음). 궁궐 히어로 전각 둘레 밤 등 자리 [세계 x, z], 절차적(실측 아님)\nexport const PALACE_LANTERNS = ${JSON.stringify(sites)};\n// 전각 벽 [id, [[ax, az, bx, bz, nx, nz, base, eave]], 모든 충돌 다각형(평면 x, z 배열: 소품이 그 안이면 뺌)](public/props/palace-night.js)\nexport const PALACE_WALLS = ${JSON.stringify(walls)};\n`;
if (CHECK) { const cur = fs.existsSync(OUT_F) ? fs.readFileSync(OUT_F, 'utf8') : ''; if (cur !== body) { console.error('[palace-lanterns] --check: public/props/palace-lanterns-data.js is stale'); process.exit(1); } console.log('[palace-lanterns] --check ok'); }
else { fs.writeFileSync(OUT_F, body); console.log('[palace-lanterns]', sites.map(([id, p]) => `${id}: ${p.length}`).join(', '), 'walls', walls.map(([id, w]) => `${id}: ${w.length}`).join(', ')); }
