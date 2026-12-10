// highway-gantry.glb 에서 구워 넣은 고정 문구(46 시청 광화문 / 6 강남 잠실, 노선 번호판)를 지웁니다.
// - 표지판 판면(녹색), 흰 테두리, 구분선, 차로 화살표, 조명은 그대로 둡니다.
// - 행선지 글자는 런타임(src/props/guide-signs.js)이 실제 위치와 진행 방향으로 골라 공용 글리프 아틀라스로 그립니다.
// - 지우는 면: 판면 앞(|z| 0.476~0.53) 흰색,파랑,주황 면 중 구분선 위(y > 7.515)
// 사용: node scripts/strip-gantry-legend.mjs  (여러 번 돌려도 결과 같음)
import fs from 'node:fs';

const FILE = 'public/models/highway-gantry.glb';
const b = fs.readFileSync(FILE);
const jl = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + jl).toString());
const binOff = 20 + jl + 8;
const prim = j.meshes[0].primitives[0], A = j.accessors, V = j.bufferViews;
const view = i => { const a = A[i], v = V[a.bufferView]; return binOff + (v.byteOffset || 0) + (a.byteOffset || 0); };
const nV = A[prim.attributes.POSITION].count, nI = A[prim.indices].count;
const pO = view(prim.attributes.POSITION), nO = view(prim.attributes.NORMAL), cO = view(prim.attributes.COLOR_0), iO = view(prim.indices);
const P = i => [b.readFloatLE(pO + i * 12), b.readFloatLE(pO + i * 12 + 4), b.readFloatLE(pO + i * 12 + 8)];
const C = i => [0, 1, 2].map(k => b.readUInt16LE(cO + i * 8 + k * 2) / 65535);
const legend = i => {
  const [, y, z] = P(i), [r, g, bl] = C(i), az = Math.abs(z);
  const white = r > .7 && g > .7 && bl > .7, blue = bl > .4 && r < .1, amber = r > .6 && bl < .05;
  return az > .476 && az < .53 && y > 7.515 && (white || blue || amber);
};
const keep = [];
for (let t = 0; t < nI; t += 3) {
  const tri = [0, 1, 2].map(k => b.readUInt16LE(iO + (t + k) * 2));
  if (!tri.every(legend)) keep.push(tri);
}
const used = [...new Set(keep.flat())].sort((x, y) => x - y), remap = new Map(used.map((v, k) => [v, k]));
const n = used.length, m = keep.length * 3;
const col = Buffer.alloc(n * 8), pos = Buffer.alloc(n * 12), nor = Buffer.alloc(n * 12), idx = Buffer.alloc(m * 2 + (m % 2 ? 2 : 0));
const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
used.forEach((v, k) => {
  b.copy(col, k * 8, cO + v * 8, cO + v * 8 + 8);
  b.copy(pos, k * 12, pO + v * 12, pO + v * 12 + 12);
  b.copy(nor, k * 12, nO + v * 12, nO + v * 12 + 12);
  P(v).forEach((c, a) => { mn[a] = Math.min(mn[a], c); mx[a] = Math.max(mx[a], c); });
});
keep.flat().forEach((v, k) => idx.writeUInt16LE(remap.get(v), k * 2));
const bin = Buffer.concat([col, pos, nor, idx]);
let off = 0;
[col, pos, nor, idx].forEach((buf, k) => { V[k].byteOffset = off; V[k].byteLength = k == 3 ? m * 2 : buf.length; off += buf.length; });
A[prim.attributes.COLOR_0].count = A[prim.attributes.POSITION].count = A[prim.attributes.NORMAL].count = n;
A[prim.attributes.POSITION].min = mn; A[prim.attributes.POSITION].max = mx;
A[prim.indices].count = m;
j.buffers[0].byteLength = bin.length;
let js = Buffer.from(JSON.stringify(j));
if (js.length % 4) js = Buffer.concat([js, Buffer.alloc(4 - js.length % 4, 0x20)]);
const head = Buffer.alloc(12), jh = Buffer.alloc(8), bh = Buffer.alloc(8);
jh.writeUInt32LE(js.length, 0); jh.writeUInt32LE(0x4e4f534a, 4);
bh.writeUInt32LE(bin.length, 0); bh.writeUInt32LE(0x004e4942, 4);
head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + js.length + 8 + bin.length, 8);
fs.writeFileSync(FILE, Buffer.concat([head, jh, js, bh, bin]));
console.log(`[strip-gantry-legend] verts ${nV} -> ${n}, tris ${nI / 3} -> ${m / 3}`);
