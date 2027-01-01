// [BLDG-D 92] 서울 밖 간판에 '서울' 상호 없음: 하나의 전국 규칙 검사 (node tests/regional-no-seoul-anywhere.mjs)
//   gpu-a shots-1215-k: 87(streamer signC krSigns) 뒤에도 여수 이순신광장 ys2 '서울카페' 2곳, 대구 서문시장 sm1 '서울약국', sm4 '서울…'
//   -> public/props/church-lights.js 같은 층이 상호를 streamer.korea.buildChunk().signs에서 바로 읽음(signC 밖). 이제 streamer.korea = krPublic(krMod)
//  1. 지방 간판 이름을 읽는 모든 곳: src,public/props의 .buildChunk( 부르는 파일은 korea-stream.js 자신, streamer.js(받자마자 krSigns),
//     아니면 public/props 층으로 streamer.korea에서만 받음(korea-stream.js를 직접 import 안 함)
//  2. streamer.korea 게터가 krPublic(krMod)를 내줌
//  3. 실제 청크(대구 서문 sm1,sm4, 여수 ys2 둘레 3 × 3): 날 자료에 '서울' 상호가 있고(시험이 헛돌지 않음), krPublic 뷰의 buildChunk().signs엔 0,
//     나머지 간판은 같은 순서 그대로, 날 모듈은 그대로(tests/korea-stream.mjs 기록 수)
//  4. 일반 간판 낱말 목록: public/props 모듈이 내보내는 문자열 배열,public/props,props-ext JSON의 문자열에 '서울' 없음
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { CHUNK_SIZE } from '../src/chunk-format.js';
import { createKoreaStreamer, krPublic, krSigns, NO_SEOUL_SIGN } from '../src/korea-stream.js';
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
// 1
const files = [...fs.readdirSync('src', { recursive: true }).filter(f => f.endsWith('.js')).map(f => path.join('src', f)), ...fs.readdirSync('public/props').filter(f => f.endsWith('.js')).map(f => path.join('public/props', f))];
const readers = [];
for (const f of files) {
  const s = strip(fs.readFileSync(f, 'utf8'));
  if (!/\.buildChunk\(/.test(s)) continue;
  readers.push(f);
  if (f === path.join('public', 'app-ext', 'korea-stream.js')) continue;
  if (f === path.join('src', 'streamer.js')) continue; // Exercise both cache paths below.
  assert.equal(path.dirname(f), path.join('public', 'props'), `${f}: only prop layers read regional sign names besides the streamer`);
  assert.ok(!/korea-stream\.js/.test(s), `${f}: reads sign names through streamer.korea, never the raw korea-stream module`);
  assert.ok(/streamer\??\.korea/.test(s), `${f}: takes kr from streamer.korea`);
}
assert.ok(readers.length >= 3, 'sign readers found: ' + readers.join(', '));
// 2
const srcS = fs.readFileSync('src/streamer.js', 'utf8');
assert.ok(/get korea\(\) \{ return krMod === krPubOf \? krPub : \(krPubOf = krMod, krPub = krMod\?\.krPublic \? krMod\.krPublic\(krMod\) : krMod\); \}/.test(srcS), 'streamer.korea serves krPublic(krMod)');
// 3
const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')), O = manifest.origin, toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), origFetch = globalThis.fetch;
globalThis.fetch = async url => { const s = String(url);
  if (s.endsWith('korea-overview.bin')) { const b = fs.readFileSync('public/data/korea-overview.bin'); return { ok: true, arrayBuffer: async () => ab(b) }; }
  if (s.endsWith('korea-atlas.json')) return { ok: true, json: async () => JSON.parse(fs.readFileSync('public/data/korea-atlas.json', 'utf8')) };
  const i = s.indexOf('korea/'); if (i >= 0) { const fp = path.join('public', s.slice(i)); if (!fs.existsSync(fp)) return { ok: false, status: 404 }; const b = fs.readFileSync(fp); return { ok: true, status: 200, arrayBuffer: async () => ab(b) }; }
  return new Response(null, { status: 404 }); };
const res = {};
try {
  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() }); await kr.readyP;
  kr.krPublic = krPublic;
  const pub = krPublic(kr);
  assert.equal(pub.krSigns, kr.krSigns, 'view passes other members through');
  const keys = new Set();
  for (const [id, la, lo] of [['sm1', 35.8698, 128.5802], ['sm4', 35.8685, 128.5798], ['ys2', 34.7396, 127.7370]]) {
    const [x, z] = toXZ(la, lo), TX = Math.floor(x / CHUNK_SIZE), TZ = Math.floor(z / CHUNK_SIZE);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) keys.add((TX + dx) + ',' + (TZ + dz));
  }
  let raw = 0, seoul = 0, shown = 0, shownSeoul = 0;
  for (const k of keys) {
    const [tx, tz] = k.split(',').map(Number);
    assert.ok(!manifest.chunks[k], 'regional chunk');
    const r = await kr.buildChunk(tx, tz), v = await pub.buildChunk(tx, tz);
    raw += r.signs.length; seoul += r.signs.filter(s => NO_SEOUL_SIGN.test(s[4] || '')).length;
    shown += v.signs.length; shownSeoul += v.signs.filter(s => NO_SEOUL_SIGN.test(s[4] || '')).length;
    assert.deepEqual(v.signs, krSigns(r.signs), 'view signs = krSigns(raw), same order');
    assert.equal(v.raw, r.raw, 'same chunk bytes');
    const r2 = await kr.buildChunk(tx, tz); assert.equal(r2.signs.length, r.signs.length, 'raw module keeps every sign record');
  }
  Object.assign(res, { chunks: keys.size, raw, seoul, shown, shownSeoul });
  assert.ok(seoul > 0 && shownSeoul === 0 && shown === raw - seoul, `signs ${JSON.stringify(res)}`);
} finally { globalThis.fetch = origFetch; }
// 4
let lists = 0;
for (const f of fs.readdirSync('public/props').filter(f => f.endsWith('.js'))) {
  const src = fs.readFileSync(path.join('public/props', f), 'utf8');
  if (!/export const [A-Z_0-9]+ = \[\s*'/.test(src)) continue;
  const m = await import(pathToFileURL(path.resolve('public/props', f)).href).catch(() => null); if (!m) continue;
  for (const [k, v] of Object.entries(m)) if (Array.isArray(v) && v.length && v.every(w => typeof w === 'string')) { lists++; assert.ok(!v.some(w => NO_SEOUL_SIGN.test(w)), `${f} ${k}: no 서울 word`); }
}
const walk = o => typeof o === 'string' ? [o] : Array.isArray(o) ? o.flatMap(walk) : o && typeof o === 'object' ? Object.values(o).flatMap(walk) : [];
for (const dir of ['public/props', 'public/props-ext']) for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json'))) {
  const bad = walk(JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))).filter(w => NO_SEOUL_SIGN.test(w) && w.length < 40);
  assert.deepEqual(bad, [], `${dir}/${f}: no 서울 names`);
}
assert.ok(lists >= 3, 'word lists scanned: ' + lists);
// Check both cold sign reads and a neighbour preloaded through the raw chunk cache.
const { THREE, S, overviewBuf, createZeroHitch } = await import('../scripts/stream-test-world.mjs');
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 16 / 9, 1, 30000);
const stream = S.createChunkStreamer(scene, manifest, overviewBuf, null, createZeroHitch({ scene, camera }));
stream.setQuality('low');
const region = await stream.enableKorea();
const build = region.buildChunk.bind(region);
const calls = new Map();
region.buildChunk = async (tx, tz, signal) => {
  const tile = await build(tx, tz, signal);
  const key = tx + ',' + tz;
  calls.set(key, (calls.get(key) || 0) + 1);
  return { ...tile, signs: [[0, 0, 0, 0, '서울약국'], [0, 0, 0, 0, '동네약국']] };
};
const check = async (tx, tz) => {
  const labels = await stream.shopsAt(tx, tz);
  assert.deepEqual(labels.map(row => row[4]), ['동네약국']);
};
await check(92, 211);
await check(92, 211);
assert.equal(calls.get('92,211'), 1);
await stream.ensureInitial(46400, 105720);
const cached = calls.get('93,211');
assert.ok(cached > 0);
await check(93, 211);
assert.equal(calls.get('93,211'), cached, 'raw load must populate the filtered sign cache');
console.log('[PASS] regional-no-seoul-anywhere', JSON.stringify({ readers, lists, ...res }));
process.exit(0);
