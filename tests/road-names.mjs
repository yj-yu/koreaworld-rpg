// 실제 도로명판 런타임(RNM2) 단위 검사: 파싱, 팔과 나란한 교차 도로 선택, 기초번호 방향, 로마자 표기
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseRoadNames, pickRoadName, signNumbers } from '../src/traffic/road-names.js';
import { romanizeRoadName } from '../src/road-name-roman.js';

function make(names, ways, numbers = 1) {
  const json = Buffer.from(JSON.stringify({ v: 2, numbers, names }));
  const head = 8 + json.length, pad = (4 - (head % 4)) % 4;
  let bytes = head + pad + 4; for (const [, P] of ways) bytes += 8 + P.length * 2;
  const b = Buffer.alloc(bytes); b.write('RNM2', 0); b.writeUInt32LE(json.length, 4); json.copy(b, 8);
  let o = head + pad; b.writeUInt32LE(ways.length, o); o += 4;
  for (const [id, P, base] of ways) { b.writeUInt16LE(id, o); b.writeUInt16LE(P.length >> 1, o + 2); b.writeUInt16LE(base, o + 4); o += 8; for (const v of P) { b.writeInt16LE(v, o); o += 2; } }
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
}

// 남북 도로 세종대로(x=0, z: 0 -> 1000, 기점 z=0) 와 동서 도로 종로(z=500)
const R = parseRoadNames(make([['세종대로', 'Sejong-daero', 1, 1], ['종로', 'Jong-ro', 2, 1]], [[0, [0, 0, 0, 1000], 0], [1, [-500, 500, 500, 500], 0]]));
assert.ok(R && R.names.length === 2);
// 동서 방향 팔(yaw=0 -> 팔 +x) 이면 가로지르는 도로는 종로
let r = pickRoadName(R, 8, 492, 0);
assert.equal(r.ko, '종로');
// 남북 방향 팔(yaw=-pi/2 -> 팔 +z) 이면 세종대로, 기점에서 492m -> 기초번호 49 근처
r = pickRoadName(R, 8, 492, -Math.PI / 2);
assert.equal(r.ko, '세종대로');
assert.ok(Math.abs(r.num - 49) <= 1, `num ${r.num}`);
assert.equal(r.inc, true);
const nums = signNumbers(r);
assert.ok(nums[0] < nums[1], 'increasing numbers to the right when the arm points toward the end point');
assert.ok(signNumbers({ ...r, inc: false })[0] > signNumbers({ ...r, inc: false })[1]);
// 멀리 떨어진 곳은 null
assert.equal(pickRoadName(R, 3000, 3000, 0), null);
// 번호 없는 OSM 데이터
const R2 = parseRoadNames(make([['테헤란로', 'Teheran-ro', 1, 1]], [[0, [0, 0, 1000, 0], 0xffff]], 0));
assert.equal(pickRoadName(R2, 100, 5, 0).num, 0);
assert.equal(signNumbers(pickRoadName(R2, 100, 5, 0)), null);
// 로마자
for (const [k, e] of [['신림로', 'Sillim-ro'], ['관악로14길', 'Gwanak-ro 14-gil'], ['선릉로', 'Seolleung-ro'], ['종로', 'Jong-ro'], ['세종대로9가길', 'Sejong-daero 9ga-gil']]) assert.equal(romanizeRoadName(k), e);
// 실제 데이터가 있으면 형식 검사
if (fs.existsSync('public/data/road-names/index.json')) {
  const idx = JSON.parse(fs.readFileSync('public/data/road-names/index.json', 'utf8'));
  assert.ok(idx.tiles.length > 50 && idx.tile === 2000);
  // 세종대로(시청 앞, 월드 원점 근처) 타일
  const b = fs.readFileSync('public/data/road-names/rn_0_0.bin');
  const RR = parseRoadNames(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
  assert.ok(RR && RR.names.length > 100 && RR.segs.length > 0, 'road-names tile parse');
  assert.ok(RR.names.some(n => n[0] === '세종대로' && n[1] === 'Sejong-daero'), 'Sejong-daero in origin tile');
  assert.ok(RR.names.every(n => !/\u00B7/.test(n[0] + n[1])));
  // 지하철 승강장,출입구 통로는 도로명판 후보에서 빠짐
  RR.names.forEach((n, i) => assert.equal(RR.skip[i], !/[로길]$/.test(n[0])));
  assert.ok(RR.names.some((n, i) => /승강장$/.test(n[0]) && RR.skip[i]), 'subway platform names skipped');
  console.log(`[road-names] data: ${RR.names.length} names, ${RR.segs.length / 6} segments, numbers=${RR.numbers}`);
}
console.log('[PASS] road-names: crossing-road pick, building numbers, romanization');
