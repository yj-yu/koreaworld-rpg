// [BLDG-D 89] 대구에서 서울 밖 간판 상호 '서울' 없음 검사 (node tests/regional-no-seoul-signs-daegu.mjs)
//   gpu-a shots-1215-f 동성로 ds1 270°, ds4 0°,90°, 서문시장 sm1 0° '서울카페'(87 전국 규칙 전 빌드 8438774ea). 같은 krSigns 규칙이 대구 청크에서도 서울 이름만 뺌
//   gpu-a shots-1214-u 군산 gs4 '서울약국', 1214-y 목포 ms2,ms4 '서울카페': 도시마다가 아닌 전국 규칙(src/korea-stream.js NO_SEOUL_SIGN, krSigns)
//  1. 대구 동성로 ds1,ds4, 서문시장 sm1 5 × 5 청크: buildChunk signs는 자료 그대로('서울' 든 이름 있음 = 증거),
//     krSigns(그리는 간판)는 '서울' 든 이름 0이고 나머지는 같은 순서 그대로(서울 이름만 빠짐), 간판 > 200
//  2. 공개 청크의 간판 목록도 같은지 확인. 실제 캐시 두 경로는 regional-no-seoul-anywhere에서 검사
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { CHUNK_SIZE } from '../src/chunk-format.js';
import { createKoreaStreamer, NO_SEOUL_SIGN, krSigns, krPublic } from '../src/korea-stream.js';
const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const O = manifest.origin, toXZ = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];
const ROOT = process.cwd(), f2 = globalThis.fetch;
globalThis.fetch = async url => { const s = String(url); if (!/^https?:/.test(s)) { const fp = path.join(ROOT, 'public', s.replace(/^\.?\//, '')); if (fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; } } return { ok: false, status: 404 }; };
const CITIES = [['대구 동성로 ds1', 35.87005, 128.59509], ['대구 동성로 ds4', 35.86885, 128.59434], ['대구 서문시장 sm1', 35.8698, 128.5802]];
const keysOf = () => { const K = []; for (const [, la, lo] of CITIES) { const [x, z] = toXZ(la, lo), tx = Math.floor(x / CHUNK_SIZE), tz = Math.floor(z / CHUNK_SIZE); for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (!manifest.chunks[(tx + a) + ',' + (tz + b)]) K.push([tx + a, tz + b]); } return K; };
// 1
const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() }); await kr.readyP;
const shops = krPublic(kr);
let raw = 0, shown = 0, dropped = [];
for (const [tx, tz] of keysOf()) {
  const s0 = (await kr.buildChunk(tx, tz))?.signs || [], s1 = krSigns(s0);
  assert.deepEqual(s1, s0.filter(s => !/서울/.test(s[4] || '')), `${tx},${tz}: only 서울 names drop`);
  assert.deepEqual(kr.krSigns(s0), s1, 'instance krSigns = module krSigns');
  // Re-read the first affected tile through the public view.
  if (!dropped.length && s0.length !== s1.length) assert.deepEqual((await shops.buildChunk(tx, tz)).signs, s1);
  raw += s0.length; shown += s1.length; dropped.push(...s0.filter(s => /서울/.test(s[4] || '')).map(s => s[4]));
}
assert.ok(shown > 200 && dropped.length >= 10 && raw === shown + dropped.length, `signs raw ${raw} shown ${shown} dropped ${dropped.length}`);
assert.ok(NO_SEOUL_SIGN.test('서울카페') && !NO_SEOUL_SIGN.test('목포카페') && krSigns(null).length === 0);
globalThis.fetch = f2;
console.log('[PASS] regional-no-seoul-signs-daegu', JSON.stringify({ raw, shown, dropped: dropped.length, sample: [...new Set(dropped)].slice(0, 6) }));
process.exit(0);
