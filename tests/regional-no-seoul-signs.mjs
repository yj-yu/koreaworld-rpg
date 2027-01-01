// [BLDG-D 87] 서울 밖 간판 상호에 '서울' 없음 전국 규칙 검사 (node tests/regional-no-seoul-signs.mjs)
//   gpu-a shots-1214-u 군산 gs4 '서울약국', 1214-y 목포 ms2,ms4 '서울카페': 도시마다가 아닌 전국 규칙(src/korea-stream.js NO_SEOUL_SIGN, krSigns)
//  1. 지방 도시 9곳(목포,군산,익산,포항,김해,진주,여수,춘천,청주) 역,중심가 5 × 5 청크: buildChunk signs는 자료 그대로('서울' 든 이름 있음 = 증거),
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
const CITIES = [['목포 ms2', 34.7903, 126.3868], ['군산 gs4', 35.9870, 126.7110], ['익산 ik3', 35.9405, 126.9472], ['포항 jd1', 36.0335, 129.3640], ['김해 sr0', 35.2330, 128.8770], ['진주', 35.1920, 128.0840], ['여수', 34.7400, 127.7350], ['춘천', 37.8810, 127.7290], ['청주', 36.6370, 127.4890]];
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
assert.ok(shown > 200 && dropped.length >= 1 && raw === shown + dropped.length, `signs raw ${raw} shown ${shown} dropped ${dropped.length}`);
assert.ok(NO_SEOUL_SIGN.test('서울카페') && !NO_SEOUL_SIGN.test('목포카페') && krSigns(null).length === 0);
globalThis.fetch = f2;
console.log('[PASS] regional-no-seoul-signs', JSON.stringify({ raw, shown, dropped: dropped.length, sample: [...new Set(dropped)].slice(0, 6) }));
process.exit(0);
