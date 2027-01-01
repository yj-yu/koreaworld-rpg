#!/usr/bin/env node
// 서울 차량기지 건물의 용도 바이트를 0(기타)으로 바꿔 1층에 가게 앞면과 차양이 생기지 않게 한다. 바닥면과 순서는 그대로.
// 셋째 값이 있으면 높이(m)도 바꾸고 추정 표시를 단다: 위성사진에서 옆에 선 전동차(약 4 m)와 그림자 길이를 견줘 처마를 8 ~ 10 m로 읽었다.
// 겉모습은 public/props-ext/depot-sheds.js가 덮는다. 다시 돌려도 결과가 같다. 사용: node scripts/set-depot-kind.mjs
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { decodeChunk } from '../src/chunk-decode.js';
// 청크 해시를 적어 둔 두 곳(arch-map 목록, arch-inst 머리말)도 함께 맞춘다
const sha = b => createHash('sha256').update(b).digest('hex'), INDEX = new URL('../public/data/arch-map/index.json', import.meta.url);
let index = fs.readFileSync(INDEX, 'utf8');
// 청크: [바닥면 첫 꼭짓점 x, z, 높이] (게임 좌표 m)
const SITES = {
  '13_-21': [[6634.8, -10416.9]], '-20_12': [[-9600.9, 6036.9]],
  '23_19': [[11704.3, 9669.6], [11703.1, 9670.2], [11732.9, 9774.9]],
  '13_1': [[6638.7, 874.4]],
  '13_2': [[6819.8, 1246.7], [6838.5, 1308.4], [6840, 1380.1], [6778.2, 1118.3], [6814.6, 1238]],
  // 천왕, 고덕, 신내, 방화
  '-24_20': [[-11879.7, 10525.3, 10.3]],
  '32_-1': [[16375.1, -462, 10.3]],
  '23_-10': [[11512.3, -5005.1, 10.3], [11492.7, -4954.9, 10.3], [11476.6, -4914.5, 10.3], [11670.1, -4913.2, 10.3]],
  '-33_-3': [[-16016.5, -1425.3, 10.3], [-16000.1, -1377.9, 10.3], [-16133.2, -1418.8, 10.3], [-16038.2, -1452, 10.3], [-16057, -1445.3, 10.3], [-16019, -1458.7, 10.3], [-16075.7, -1438.8, 10.3], [-16166.9, -1427.7, 10.3], [-16106, -1426.5, 10.3]],
  '-33_-4': [[-16019, -1458.7, 10.3], [-16282.7, -1506, 7.5]],
  // 수색
  '-16_-4': [[-7860.2, -1847.1, 10.5]],
  '-15_-4': [[-7293.9, -1469.5, 8], [-7362.5, -1536.1, 7.2]],
  // 지축
  '-13_-19': [[-6141.7, -9328, 11.5]],
  // 구로: 원형 건물에 붙은 사무동과 안마당 건물(지붕이 밀린 거리로 견준 추정)
  '-18_15': [[-8865.5, 7716.2, 17], [-8860, 7592.9, 17]],
  // 이문
  '16_-9': [[8124.4, -4274.9, 10.3], [8040.9, -4495.1, 10.3]],
  '16_-10': [[8036, -4714.6, 10.3]],
};
for (const [key, spots] of Object.entries(SITES)) {
  const f = new URL(`../public/chunks/c_${key}.bin`, import.meta.url), buf = fs.readFileSync(f);
  const list = decodeChunk(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length)).buildings; let o = 20; const hit = new Set();
  for (const b of list) {
    const spot = spots.find(([x, z]) => Math.hypot(b.pts[0] - x, b.pts[1] - z) < .2);
    if (spot) {
      if ((buf[o + 2] & 127) !== b.k || Math.abs(buf.readUInt16LE(o) / 10 - b.h) > .01) throw new Error('record layout');
      buf[o + 2] = spot[2] ? 128 : buf[o + 2] & 128; if (spot[2]) buf.writeUInt16LE(Math.round(spot[2] * 10), o);
      hit.add(spot);
    }
    o += 6 + b.pts.length * 2;
  }
  if (hit.size !== spots.length) throw new Error(`${key}: ${hit.size}/${spots.length}`);
  const old = JSON.parse(index).chunks[`c_${key}.bin`].chunkSha256, now = sha(buf), inst = new URL(`../public/data/arch-inst/${key}.bin`, import.meta.url), arch = fs.readFileSync(inst);
  if (index.split(old).length !== 2 || arch.toString('hex', 16, 48) !== old) throw new Error(key + ': stale chunk hash');
  index = index.replace(old, now); arch.write(now, 16, 'hex');
  fs.writeFileSync(f, buf); fs.writeFileSync(inst, arch); console.log(key, hit.size);
}
fs.writeFileSync(INDEX, index);
