// public/data/road-names.bin(RNM2 전체) -> public/data/road-names/rn_{tx}_{tz}.bin (2km 타일, 각 타일이 쓰는 이름만 담은 RNM2)
// 런타임은 신호등이 있는 근처 타일 1~4장만 받습니다(전체 1MB gzip 대신 타일당 수십 KB). 타일 가장자리 64m 여유를 둬 경계 교차로도 한 타일에서 찾습니다.
// 사용: node scripts/tile-road-names.mjs  (build-road-names-juso.mjs 다음에 실행)
import fs from 'node:fs';
import path from 'node:path';
const ROOT = process.cwd(), SRC = path.join(ROOT, 'public/data/road-names.bin'), OUT = path.join(ROOT, 'public/data/road-names');
export const RN_TILE = 2000, RN_PAD = 64;
const b = fs.readFileSync(SRC);
if (b.toString('ascii', 0, 4) !== 'RNM2') throw new Error('RNM2 아님');
const jl = b.readUInt32LE(4), meta = JSON.parse(b.toString('utf8', 8, 8 + jl));
let o = 8 + jl; o += (4 - (o % 4)) % 4;
const n = b.readUInt32LE(o); o += 4;
const tiles = new Map();
for (let w = 0; w < n; w++) {
  const id = b.readUInt16LE(o), np = b.readUInt16LE(o + 2), base = b.readUInt16LE(o + 4); o += 8;
  const P = []; for (let i = 0; i < np * 2; i++) P.push(b.readInt16LE(o + i * 2)); o += np * 4;
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (let i = 0; i < P.length; i += 2) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); z0 = Math.min(z0, P[i + 1]); z1 = Math.max(z1, P[i + 1]); }
  for (let tx = Math.floor((x0 - RN_PAD) / RN_TILE); tx <= Math.floor((x1 + RN_PAD) / RN_TILE); tx++)
    for (let tz = Math.floor((z0 - RN_PAD) / RN_TILE); tz <= Math.floor((z1 + RN_PAD) / RN_TILE); tz++) {
      const k = `${tx}_${tz}`; let t = tiles.get(k); if (!t) tiles.set(k, t = []); t.push([id, P, base]);
    }
}
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
let total = 0, maxB = 0;
const index = [];
for (const [k, ways] of tiles) {
  const map = new Map(), names = [];
  for (const w of ways) { if (!map.has(w[0])) { map.set(w[0], names.length); names.push(meta.names[w[0]]); } }
  const json = Buffer.from(JSON.stringify({ v: 2, src: meta.src, numbers: meta.numbers, names }), 'utf8');
  const head = 8 + json.length, pad = (4 - (head % 4)) % 4;
  let bytes = head + pad + 4; for (const [, P] of ways) bytes += 8 + P.length * 2;
  const out = Buffer.alloc(bytes); out.write('RNM2', 0, 'ascii'); out.writeUInt32LE(json.length, 4); json.copy(out, 8);
  let p = head + pad; out.writeUInt32LE(ways.length, p); p += 4;
  for (const [id, P, base] of ways) { out.writeUInt16LE(map.get(id), p); out.writeUInt16LE(P.length >> 1, p + 2); out.writeUInt16LE(base, p + 4); p += 8; for (const v of P) { out.writeInt16LE(v, p); p += 2; } }
  fs.writeFileSync(path.join(OUT, `rn_${k}.bin`), out);
  total += bytes; maxB = Math.max(maxB, bytes); index.push(k);
}
fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify({ v: 1, tile: RN_TILE, pad: RN_PAD, src: meta.src, tiles: index.sort() }));
fs.rmSync(SRC);
console.log(`[road-names] ${tiles.size} tiles, ${(total / 1024).toFixed(0)} KB total, max ${(maxB / 1024).toFixed(0)} KB`);
