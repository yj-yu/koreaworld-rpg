#!/usr/bin/env node
// gpu-a b76 촬영 소견 반영, gpu-a 원본 GLB(A52 시계탑,A53 골목 봉투)의 정점색만 다시 칠하고, 봉투는 좌우 반전 변형 2종을 더 만든다.
//   원본 GLB에 한 번만 적용(출력이 입력을 덮음, 다시 돌리면 색이 또 바뀌므로 --from에 원본 사본 경로를 줄 것). 위치,면,정점 수는 그대로(반전본만 x 부호,면 감김 반대).
//   ② 시계탑: 녹슨 갈색,시계판이 어두운 구멍 → 몸체 밝은 크림, 앞면 시계판(중심 0.03, 3.05, r < 0.8, 오목면) 흰색, 시계판 테(돌출) 짙은 회청, 지붕 회청 슬레이트, 받침 회색 돌.
//   ③ 봉투: 거의 흰색이라 흰 보도에서 흐림,반복 티 → 봉투별(xz k-평균으로 나눈 덩어리) 연회색,연노랑,흰색, 원래 명암 비는 유지(0.7~1.15배).
//   값은 three가 선형으로 읽는 COLOR_0(uint8 정규화) 기준. 색은 실물 사진 근거 없는 `estimated` 보정(학교 시계탑 흰 판,밝은 몸체, 종량제 봉투 흰,노랑,회색 계열).
// 사용: node scripts/recolor-bldg-glb.mjs --from <원본 GLB 폴더>   (school-clock-tower, alley-bags-3, alley-bags-2 를 읽어 public/models/에 씀)
// 봉투(alley-bags-*)는 이제 scripts/gen-shop-alley-props.mjs 가 그린다. 다시 돌리면 새 봉투를 예전 것으로 덮는다.
import fs from 'node:fs';
import path from 'node:path';

const from = process.argv[process.argv.indexOf('--from') + 1];
if (!from || from.startsWith('--')) throw new Error('--from <원본 GLB 폴더> 필요');
const OUT = path.resolve(import.meta.dirname, '../public/models');

function read(file) {
  const b = Buffer.from(fs.readFileSync(file));
  const jl = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + jl).toString('utf8')), bin = 20 + jl + 8;
  const view = i => { const a = j.accessors[i], v = j.bufferViews[a.bufferView]; return [bin + v.byteOffset + (a.byteOffset || 0), a.count]; };
  const pr = j.meshes[0].primitives[0], [po, n] = view(pr.attributes.POSITION), [co] = view(pr.attributes.COLOR_0), [io, ni] = view(pr.indices);
  if (j.accessors[pr.attributes.COLOR_0].componentType !== 5121 || j.accessors[pr.indices].componentType !== 5125) throw new Error('예상 밖 형식 ' + file);
  const P = i => [b.readFloatLE(po + 12 * i), b.readFloatLE(po + 12 * i + 4), b.readFloatLE(po + 12 * i + 8)];
  const C = i => [b[co + 4 * i], b[co + 4 * i + 1], b[co + 4 * i + 2]];
  const setC = (i, c) => c.forEach((v, k) => { b[co + 4 * i + k] = Math.max(0, Math.min(255, Math.round(v))); });
  return { b, j, n, po, io, ni, P, C, setC, posAcc: j.accessors[pr.attributes.POSITION] };
}
const lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
const write = (g, name) => { fs.writeFileSync(path.join(OUT, name + '.glb'), g.b); console.log('wrote', name, g.b.length); };

// ② 시계탑
{
  const g = read(path.join(from, 'school-clock-tower.glb'));
  for (let i = 0; i < g.n; i++) {
    const [x, y, z] = g.P(i), c = g.C(i), L = lum(c) / 255, r = Math.hypot(x - 0.03, y - 3.05), front = z > 1.0 && Math.abs(x) < 1.05;
    let t, s = 0.86 + 0.18 * L;
    if (front && r < 0.8 && z < 1.5) t = [236, 234, 226], s = 1; // 시계판(흰색)
    else if (front && r < 1.06 && z >= 1.5) t = [34, 38, 46], s = 1; // 시계판 테
    else if (y > 4.4) t = [58, 64, 78]; // 지붕
    else if (y < 0.4) t = [150, 147, 142]; // 받침
    else t = [214, 190, 152]; // 몸체(따뜻한 베이지, 하늘빛을 받아도 시계판 흰색과 구분)
    g.setC(i, t.map(v => v * s));
  }
  write(g, 'school-clock-tower');
}

// ③ 봉투: 덩어리 나누기(결정적 k-평균, 시작점 = x 최소,최대(,z 최대))
function clusters(g, k) {
  const pts = Array.from({ length: g.n }, (_, i) => g.P(i));
  const ord = [...pts].sort((a, b) => a[0] - b[0]);
  let cen = k === 2 ? [ord[0], ord[ord.length - 1]] : [ord[0], ord[ord.length - 1], [...pts].sort((a, b) => b[2] - a[2])[0]];
  cen = cen.map(p => [p[0], p[2]]);
  let lab = [];
  for (let it = 0; it < 30; it++) {
    lab = pts.map(p => { let best = 0, bd = Infinity; cen.forEach((c, q) => { const d = (p[0] - c[0]) ** 2 + (p[2] - c[1]) ** 2; if (d < bd) bd = d, best = q; }); return best; });
    cen = cen.map((c, q) => { const m = pts.filter((_, i) => lab[i] === q); return m.length ? [m.reduce((s, p) => s + p[0], 0) / m.length, m.reduce((s, p) => s + p[2], 0) / m.length] : c; });
  }
  return lab;
}
const W = [205, 203, 195], G = [150, 153, 158], Y = [222, 174, 70];
function bags(src, name, k, tints, mirror) {
  const g = read(path.join(from, src + '.glb')), lab = clusters(g, k), Lm = [];
  for (let q = 0; q < k; q++) { let s = 0, m = 0; for (let i = 0; i < g.n; i++) if (lab[i] === q) s += lum(g.C(i)), m++; Lm[q] = s / Math.max(1, m); }
  for (let i = 0; i < g.n; i++) { const s = Math.max(0.7, Math.min(1.15, lum(g.C(i)) / Lm[lab[i]])); g.setC(i, tints[lab[i]].map(v => v * s)); }
  if (mirror) { // 좌우 반전(x 부호) + 면 감김 반대, 런타임 음수 배율 대신 모델에 구워 빛 방향이 맞음
    for (let i = 0; i < g.n; i++) g.b.writeFloatLE(-g.b.readFloatLE(g.po + 12 * i), g.po + 12 * i);
    for (let t = 0; t < g.ni; t += 3) { const o = g.io + 4 * t, a = g.b.readUInt32LE(o + 4); g.b.writeUInt32LE(g.b.readUInt32LE(o + 8), o + 4); g.b.writeUInt32LE(a, o + 8); }
    const { min, max } = g.posAcc; [min[0], max[0]] = [-max[0], -min[0]];
    const js = Buffer.from(JSON.stringify(g.j)), jl = g.b.readUInt32LE(12);
    if (js.length > jl) throw new Error('JSON 길이 늘어남');
    js.copy(g.b, 20); g.b.fill(0x20, 20 + js.length, 20 + jl);
  }
  write(g, name);
}
bags('alley-bags-3', 'alley-bags-3', 3, [W, G, Y]);
bags('alley-bags-2', 'alley-bags-2', 2, [Y, W]);
bags('alley-bags-3', 'alley-bags-3m', 3, [G, Y, G], true);
bags('alley-bags-2', 'alley-bags-2m', 2, [G, W], true);
