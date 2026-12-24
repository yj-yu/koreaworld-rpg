#!/usr/bin/env node
// 서울 차량기지 건물의 용도 바이트를 0(기타)으로 바꿔 1층에 가게 앞면과 차양이 생기지 않게 한다. 바닥면, 높이, 높이 추정 표시, 순서는 그대로.
// 겉모습은 public/props-ext/depot-sheds.js가 덮는다. 다시 돌려도 결과가 같다. 사용: node scripts/set-depot-kind.mjs
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { decodeChunk } from '../src/chunk-decode.js';
// 청크 해시를 적어 둔 두 곳(arch-map 목록, arch-inst 머리말)도 함께 맞춘다
const sha = b => createHash('sha256').update(b).digest('hex'), INDEX = new URL('../public/data/arch-map/index.json', import.meta.url);
let index = fs.readFileSync(INDEX, 'utf8');
// 청크: [바닥면 첫 꼭짓점 x, z] (게임 좌표 m)
const SITES = {
  '13_-21': [[6634.8, -10416.9]], '-20_12': [[-9600.9, 6036.9]],
  '23_19': [[11704.3, 9669.6], [11703.1, 9670.2], [11732.9, 9774.9]],
  '13_1': [[6638.7, 874.4]],
  '13_2': [[6819.8, 1246.7], [6838.5, 1308.4], [6840, 1380.1], [6778.2, 1118.3], [6814.6, 1238]],
};
for (const [key, spots] of Object.entries(SITES)) {
  const f = new URL(`../public/chunks/c_${key}.bin`, import.meta.url), buf = fs.readFileSync(f);
  const list = decodeChunk(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length)).buildings; let o = 20, hit = 0;
  for (const b of list) {
    if (spots.some(([x, z]) => Math.hypot(b.pts[0] - x, b.pts[1] - z) < .2)) { if ((buf[o + 2] & 127) !== b.k) throw new Error('record layout'); buf[o + 2] &= 128; hit++; }
    o += 6 + b.pts.length * 2;
  }
  if (hit !== spots.length) throw new Error(`${key}: ${hit}/${spots.length}`);
  const old = JSON.parse(index).chunks[`c_${key}.bin`].chunkSha256, now = sha(buf), inst = new URL(`../public/data/arch-inst/${key}.bin`, import.meta.url), arch = fs.readFileSync(inst);
  if (index.split(old).length !== 2 || arch.toString('hex', 16, 48) !== old) throw new Error(key + ': stale chunk hash');
  index = index.replace(old, now); arch.write(now, 16, 'hex');
  fs.writeFileSync(f, buf); fs.writeFileSync(inst, arch); console.log(key, hit);
}
fs.writeFileSync(INDEX, index);
