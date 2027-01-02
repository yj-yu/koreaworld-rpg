#!/usr/bin/env node
/**
 * 빌드 뒤 dist/chunks/c_*.bin을 'SEO3' 형식으로(아래 enc2), 지형 높이 타일과 개요를 차이 부호화로 바꾼다 (원본 public/chunks는 'SEOU' 그대로).
 *   건물,도로 꼭짓점을 Int16 절대값 대신 앞 꼭짓점과의 차이를 지그재그 가변 길이 정수(LEB128)로 담는다.
 *   손실 없음: 파일마다 두 형식을 decodeChunk로 풀어 모든 값이 같은지 비교한다. gzip 기준 전체 약 25% 작아진다.
 *   읽는 쪽: src/chunk-decode.js decodeChunk, public/twin/twin-core.js decodeChunk (둘 다 두 형식을 읽는다)
 *   사용: vite build 뒤 node scripts/pack-chunks-v2.mjs [distDir]
 */
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import zlib from 'node:zlib';
import { decodeChunk, decodeTerrainTile } from '../src/chunk-decode.js';
import { decodeTerrainOverview, decodeHLOD, decodeMapRoads, unpackChunkIndex } from '../src/chunk-format.js';
import { packRoadStructures } from './lib/road-structure-codec.mjs';
import { encodeMapRoads } from './lib/map-road-codec.mjs';
import { splitCodes } from './lib/population-codes.mjs';
import { parseTransitPoints } from '../src/transit-points.js';
import { unpackOutline } from '../src/districts.js';
import { BARE } from '../public/lib/ski-ground.js';
import { packSchoolGround } from './lib/pack-school-ground.mjs';

const DIST = path.resolve(process.argv[2] || path.join(import.meta.dirname, '..', 'dist')), dir = path.join(DIST, 'chunks');
const schools = packSchoolGround(DIST);
if (schools) console.log('[pack-chunks-v2] school ground', schools);

// 'SEO3': 머리 20바이트 뒤에 항목 머리 6바이트를 바이트 자리별 면 6개(각 n바이트)로 모으고(같은 성격의 바이트끼리 붙어 gzip이 잘 줄인다),
//   꼭짓점은 SEO2처럼 앞 점과의 차이를 지그재그 가변 길이 정수로, 항목 첫 점만 앞 항목 첫 점과의 차이(청크 안 항목은 공간적으로 가까움).
//   gzip 기준 SEO2보다 약 7% 작다. 근거: 열 단위 전치(Blosc shuffle), 공간 정렬 좌표의 차분 부호화. src/chunk-decode.js decodeChunk가 읽는다
function enc2(buf) {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.length), head = [...buf.subarray(0, 20)], P = [];
  head[3] = 0x33;
  let o = 20;
  const n = dv.getUint16(10, true) + dv.getUint16(12, true), H = Buffer.alloc(6 * n);
  const zz = d => { let z = d < 0 ? -2 * d - 1 : 2 * d; while (z >= 128) { P.push(z & 127 | 128); z = Math.floor(z / 128); } P.push(z); };
  let fx = 0, fz = 0;
  for (let k = 0; k < n; k++) {
    for (let q = 0; q < 6; q++) H[q * n + k] = buf[o + q];
    const m = dv.getUint16(o + 4, true); o += 6;
    let px = 0, pz = 0;
    for (let j = 0; j < m; j++) {
      const x = dv.getInt16(o, true), z = dv.getInt16(o + 2, true); o += 4;
      if (j) { zz(x - px); zz(z - pz); } else { zz(x - fx); zz(z - fz); fx = x; fz = z; }
      px = x; pz = z;
    }
  }
  if (o !== buf.length) throw new Error('unexpected tail');
  return Buffer.concat([Buffer.from(head), H, Buffer.from(P)]);
}

const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.length);
const same = (a, b) => a.buildings.length === b.buildings.length && a.roads.length === b.roads.length &&
  [...a.buildings, ...a.roads].every((x, i) => { const y = i < a.buildings.length ? b.buildings[i] : b.roads[i - a.buildings.length]; return Object.keys(x).every(k => k === 'pts' ? x.pts.length === y.pts.length && x.pts.every((v, j) => v === y.pts[j]) : x[k] === y[k]); });

let n = 0, ga = 0, gb = 0;
if (fs.existsSync(dir)) for (const f of fs.readdirSync(dir)) {
  if (!/^c_-?\d+_-?\d+\.bin$/.test(f)) continue;
  const p = path.join(dir, f), raw = fs.readFileSync(p);
  if (raw.readUInt32LE(0) !== 0x554f4553) continue;
  const out = enc2(raw);
  if (!same(decodeChunk(ab(raw)), decodeChunk(ab(out)))) throw new Error('chunk v2 round trip mismatch: ' + f);
  fs.writeFileSync(p, out); n++;
  if (n % 8 === 0) { ga += zlib.gzipSync(raw).length; gb += zlib.gzipSync(out).length; }
}
// 지형 높이 타일(height_*.bin, 'HDEM')과 개요(terrain_overview.bin, 'HDEO'): 높이를 왼쪽(행 첫 칸은 위) 값과의 차이로 바꾸고
// 아래 바이트, 위 바이트를 따로 모은다. 마지막 매직 바이트를 '2'로. src/chunk-decode.js demBody가 읽는다
function dem2(buf, H, len, r) {
  const out = Buffer.from(buf), dv = new DataView(buf.buffer, buf.byteOffset, buf.length);
  out[3] = 0x32;
  for (let i = 0; i < len; i++) {
    const d = (dv.getInt16(H + i * 2, true) - (i ? dv.getInt16(H + (i % r ? i - 1 : i - r) * 2, true) : 0)) & 0xffff;
    out[H + i] = d & 255; out[H + len + i] = d >> 8;
  }
  return out;
}
const eqF = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
let nt = 0, ta = 0, tb = 0;
if (fs.existsSync(dir)) for (const f of fs.readdirSync(dir)) {
  const tile = /^height_-?\d+_-?\d+\.bin$/.test(f), ov = f === 'terrain_overview.bin';
  if (!tile && !ov) continue;
  const p = path.join(dir, f), raw = fs.readFileSync(p);
  if (raw[3] === 0x32) continue;
  const H = tile ? 16 : 20, r = raw.readUInt16LE(tile ? 12 : 16), len = tile ? r * r : r * raw.readUInt16LE(18);
  const out = dem2(raw, H, len, r), dec = tile ? decodeTerrainTile : decodeTerrainOverview, A = dec(ab(raw)), B = dec(ab(out));
  if (!eqF(A.heights, B.heights) || !eqF(A.cover, B.cover)) throw new Error('dem v2 round trip mismatch: ' + f);
  fs.writeFileSync(p, out); nt++;
  if (ov || nt % 8 === 0) { ta += zlib.gzipSync(raw).length; tb += zlib.gzipSync(out).length; }
}
// 원거리 HLOD(hlod.bin): 블록마다 24바이트(Float32 5개 + 색, 종류)의 같은 바이트 자리끼리 모은다. src/chunk-format.js decodeHLOD가 되돌린다
{
  const p = path.join(dir, 'hlod.bin');
  if (fs.existsSync(p)) {
    const raw = fs.readFileSync(p);
    if (raw[3] === 0x44) {
      // 'HLO3': 위치와 크기를 4 mm(1/256 m) 정수로, 높이는 원본이 0.1 m 단위라 그대로 정수로. 원거리(2.4 km 밖) 상자라 4 mm는 화소의 만분의 일도 안 됨
      const nb = raw.readUInt32LE(8), F = (i, f) => raw.readFloatLE(12 + i * 24 + f * 4), parts = [Buffer.from(raw.subarray(0, 12))];
      parts[0][3] = 0x33;
      for (let f = 0; f < 5; f++) {
        const w = f < 2 ? 4 : f < 4 ? 3 : 2, b = Buffer.alloc(w * nb); let p = 0;
        for (let i = 0; i < nb; i++) {
          let v = Math.round(F(i, f) * (f < 4 ? 256 : 10));
          if (f < 2) { const d = v - p; p = v; v = d < 0 ? -2 * d - 1 : 2 * d; } else if (v < 0 || v >= 2 ** (8 * w)) throw new Error('hlod v3 range');
          for (let j = 0; j < w; j++) b[j * nb + i] = Math.floor(v / 2 ** (8 * j)) & 255;
        }
        parts.push(b);
      }
      const c = Buffer.alloc(4 * nb); for (let k = 0; k < 4; k++) for (let i = 0; i < nb; i++) c[k * nb + i] = raw[32 + i * 24 + k];
      parts.push(c);
      const out = Buffer.concat(parts), A = decodeHLOD(ab(raw)), B = decodeHLOD(ab(out));
      if (A.length !== B.length || A.some((a, i) => ['r', 'g', 'b', 'kind', 'yaw', 'h'].some(k => a[k] !== B[i][k]) || ['cx', 'cz', 'w', 'd'].some(k => Math.abs(a[k] - B[i][k]) > 0.002))) throw new Error('hlod v3 round trip mismatch');
      fs.writeFileSync(p, out);
      console.log(`[pack-chunks-v2] hlod gzip ${(zlib.gzipSync(raw).length / 1e6).toFixed(2)} MB -> ${(zlib.gzipSync(out).length / 1e6).toFixed(2)} MB`);
    }
  }
}
// 대중교통 점(data/seoul-transit-points.bin, STPT v1 -> v2): x, z, 이름 번호를 차이 zigzag 두 바이트 줄로. src/transit-points.js와 public/phone/phone.js가 되돌린다
{
  const p = path.join(DIST, 'data', 'seoul-transit-points.bin');
  if (fs.existsSync(p)) {
    const raw = fs.readFileSync(p);
    if (raw.readUInt16LE(4) === 1) {
      const n = raw.readUInt32LE(8), out = Buffer.from(raw), oN = 16 + n * 5 + (n & 1);
      out[4] = 2;
      for (const o of [16, 16 + n * 2, oN]) for (let i = 0, p = 0; i < n; i++) { const v = raw.readUInt16LE(o + i * 2), d = ((v - p + 32768) & 65535) - 32768, z = d < 0 ? -2 * d - 1 : 2 * d; p = v; out[o + i] = z & 255; out[o + n + i] = z >> 8; }
      if (JSON.stringify(parseTransitPoints(raw)) !== JSON.stringify(parseTransitPoints(out))) throw new Error('transit points v2 round trip mismatch');
      fs.writeFileSync(p, out);
      console.log(`[pack-chunks-v2] transit points gzip ${(zlib.gzipSync(raw).length / 1e3).toFixed(0)} KB -> ${(zlib.gzipSync(out).length / 1e3).toFixed(0)} KB`);
    }
  }
}
// 도로 구조물(data/road-structures.bin, 'RSTR' -> 'RST2'): 항목 머리는 바이트 자리끼리, 점은 차이 zigzag LEB128. src/worker-init-data.js와 public/structs/tunnels.js decodeRoadStructures가 되돌린다
{
  const p = path.join(DIST, 'data', 'road-structures.bin');
  if (fs.existsSync(p)) {
    const raw = fs.readFileSync(p);
    if (raw.readUInt32LE(0) === 0x52545352) {
      const out = packRoadStructures(raw);
      fs.writeFileSync(p, out);
      console.log(`[pack-chunks-v2] road structures gzip ${(zlib.gzipSync(raw).length / 1e3).toFixed(0)} KB -> ${(zlib.gzipSync(out).length / 1e3).toFixed(0)} KB`);
    }
  }
}
// world-pack.json: world-static.json with the outlines of the landmark grounds as steps from point to point (src/districts.js unpackOutline, exact), 60 % of the file before.
{
  const p = path.join(DIST, 'data', 'world-static.json');
  if (fs.existsSync(p)) {
    const raw = fs.readFileSync(p, 'utf8'), j = JSON.parse(raw), D = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
    const pack = P => {
      for (let q = 0; q < 9; q++) {
        const at = [0, 0]; let s = D[q];
        for (const pt of P) for (let c = 0; c < 2; c++) {
          const v = Math.round(pt[c] * 10 ** q), d = v - at[c]; at[c] = v;
          let z = d < 0 ? -2 * d - 1 : 2 * d;
          while (z >= 32) { s += D[z % 32 + 32]; z = Math.floor(z / 32); }
          s += D[z];
        }
        if (JSON.stringify(unpackOutline(s)) === JSON.stringify(P)) return s;
      }
      return P;
    };
    for (const l of j.heroLandmarks) for (const k of ['exclusionPoly', 'exclusionOutline']) if (Array.isArray(l[k])) l[k] = pack(l[k]);
    const js = JSON.stringify(j);
    fs.writeFileSync(path.join(DIST, 'data', 'world-pack.json'), js);
    console.log(`[pack-chunks-v2] world-static gzip ${(zlib.gzipSync(raw).length / 1e3).toFixed(0)} KB -> ${(zlib.gzipSync(js).length / 1e3).toFixed(0)} KB`);
  }
}
// landmark-tree-clear.json: the game reads latitude, longitude and radius. The name of each place is for the authors; 1 marks a ski run or a trodden yard.
{
  const p = path.join(DIST, 'data', 'landmark-tree-clear.json');
  if (fs.existsSync(p)) {
    const raw = fs.readFileSync(p, 'utf8'), js = JSON.stringify({ circles: JSON.parse(raw).circles.map(c => BARE.test(c[3]) ? [...c.slice(0, 3), 1] : c.slice(0, 3)) });
    fs.writeFileSync(p, js);
    console.log(`[pack-chunks-v2] landmark-tree-clear gzip ${(zlib.gzipSync(raw).length / 1e3).toFixed(0)} KB -> ${(zlib.gzipSync(js).length / 1e3).toFixed(0)} KB`);
  }
}
// 영어 사전(dist i18n/en.json): 자리({0}) 없는 키 7천여 개는 한국어 원문 대신 53비트 해시(36진수)로 '~h' 아래에 둔다. public/i18n/i18n.js hk가 같은 해시로 찾는다
{
  const p = path.join(DIST, 'i18n', 'en.json');
  if (fs.existsSync(p)) {
    const raw = fs.readFileSync(p, 'utf8'), d = JSON.parse(raw);
    if (!d['~h']) {
      const src = fs.readFileSync(path.join(import.meta.dirname, '..', 'public', 'i18n', 'i18n.js'), 'utf8'), a = src.indexOf('const h53 = '), [hk, hs] = new Function(src.slice(a, src.indexOf('const ex = ', a)) + ' return [hk, hs];')();
      const sq = s => s.replace(/\s+/g, ' ').trim(), h = {}, out = { '~h': h }, who = new Map();
      // Keep labels used anywhere else, even if the same text is on an
      // optional 3D model. The models already carry their own translations.
      const { embeddedCaptions } = await import('./north/gallery-labels.mjs');
      const { collect } = await import('./i18n-extract.mjs');
      const uses = collect(), embedded = embeddedCaptions(d, uses, new URL('../', import.meta.url));
      for (const [k, v] of Object.entries(d)) {
        const key = sq(k);
        if (embedded.has(key)) continue;
        if (/\{\w+\}/.test(key)) { out[k] = v; continue; }
        const x = hk(key);
        if (who.has(x) && who.get(x) !== key) throw new Error('en.json hash collision: ' + key);
        who.set(x, key); h[x] = v;
      }
      const s = JSON.stringify(out);
      fs.writeFileSync(p, s); // for pages that opened before this build
      // en-pack.json: the hashes shortened to 36 bits and written as one text, a third of the download. The page asks for this one.
      const short = new Map(), keys = [], vals = [];
      for (const [x, key] of who) {
        const k = hs(key);
        if (short.has(k)) { out[key] = h[x]; continue; } // the first of two that meet keeps the hash, the other its text
        short.set(k, h[x]); keys.push(k); vals.push(h[x]);
      }
      const { '~h': _, ...plain } = out, pack = JSON.stringify({ '~k': keys.join(''), '~v': vals, ...plain }), back = JSON.parse(pack), at = new Map(keys.map((k, i) => [k, i]));
      for (const [key, v] of [...who.values()].map(key => [key, h[hk(key)]])) if ((back[key] ?? back['~v'][at.get(hs(key))]) !== v) throw new Error('en-pack.json round trip mismatch: ' + key);
      fs.writeFileSync(path.join(DIST, 'i18n', 'en-pack.json'), pack);
      // The words of the start screen go into i18n.js, so that the screen need not wait for the dictionary.
      const ip = path.join(DIST, 'i18n', 'i18n.js'), hp = path.join(DIST, 'index.html'), page = fs.readFileSync(path.join(import.meta.dirname, '..', 'index.html'), 'utf8');
      const from = page.indexOf('<div id="loading">'), to = page.indexOf('<script type="module"', from);
      if (from < 0 || to < 0) throw new Error('index.html: the start screen has moved');
      const main = fs.readFileSync(path.join(import.meta.dirname, '..', 'src', 'main.js'), 'utf8');
      const said = [...main.matchAll(/ld-scene'\)\.textContent = '([^']+)'/g)].map(m => m[1]).join('\n') + JSON.parse(fs.readFileSync(path.join(DIST, 'data', 'streamer-shaders.json'), 'utf8')).ui.st.join('\n'), screen = sq(page.slice(from, to));
      const first = Object.fromEntries(Object.entries(d).filter(([k]) => { const text = uses.get(sq(k))?.has('index.html') ? screen + said : said, bits = sq(k).split(/\{\w+\}/).filter(b => /[가-힣]/.test(b)); return bits.length && bits.every(b => text.includes(b)) && bits.join('').length > 1; }));
      fs.writeFileSync(ip, 'window.__i18nStart=' + JSON.stringify(first) + ';\n' + fs.readFileSync(ip, 'utf8'));
      for (const f of [ip, hp]) {
        const t = fs.readFileSync(f, 'utf8');
        if (!t.includes('i18n/en.json')) throw new Error(f + ' does not ask for i18n/en.json');
        fs.writeFileSync(f, t.replaceAll('i18n/en.json', 'i18n/en-pack.json'));
      }
      console.log(`[pack-chunks-v2] en.json gzip ${(zlib.gzipSync(raw).length / 1e3).toFixed(0)} KB -> ${(zlib.gzipSync(s).length / 1e3).toFixed(0)} KB (${who.size} hashed keys) -> en-pack.json ${(zlib.gzipSync(pack).length / 1e3).toFixed(0)} KB, start words ${(zlib.gzipSync(JSON.stringify(first)).length / 1e3).toFixed(1)} KB`);
    }
  }
}
// 지도 도로선: dist manifest.json의 mapRoads를 map-roads.bin(차이 가변 정수)으로 옮긴다. src/seoul-boot.js가 받아 manifest.mapRoads로 되돌린다
// In a split deployment Vite deliberately removes the entire chunks
// directory. Keep failing on an incomplete local (non-split) build.
const localChunks = process.env.SPLIT_R2_ASSETS !== '1' || fs.existsSync(dir);
if (localChunks) {
  const p = path.join(dir, 'manifest.json'), m = JSON.parse(fs.readFileSync(p, 'utf8'));
  if (Array.isArray(m.mapRoads)) {
    const bin = encodeMapRoads(m.mapRoads);
    if (JSON.stringify(decodeMapRoads(new Uint8Array(bin))) !== JSON.stringify(m.mapRoads)) throw new Error('map-roads round trip mismatch');
    const before = zlib.gzipSync(JSON.stringify(m)).length;
    delete m.mapRoads; m.mapRoadsBin = 'map-roads.bin';
    const js = JSON.stringify(m);
    fs.writeFileSync(path.join(dir, 'map-roads.bin'), bin); fs.writeFileSync(p, js);
    // The app asks for this file right after the manifest. Preload it next to the manifest (scripts/vite-boot-preload.mjs).
    const hp = path.join(DIST, 'index.html'), html = fs.existsSync(hp) ? fs.readFileSync(hp, 'utf8') : '';
    const link = html.match(/<link rel="preload" as="fetch" crossorigin="anonymous" href="[^"]*chunks\/manifest\.json(?:\?[\w-]+)?">/)?.[0];
    if (link && !/href="[^"]*chunks\/map-roads\.bin/.test(html)) fs.writeFileSync(hp, html.replace(link, link + '\n    ' + link.replace(/manifest\.json[^"]*/, 'map-roads.bin')));
    console.log(`[pack-chunks-v2] manifest+mapRoads gzip ${(before / 1e3).toFixed(0)} KB -> ${((zlib.gzipSync(js).length + zlib.gzipSync(bin).length) / 1e3).toFixed(0)} KB`);
  }
}
// 청크 표: manifest.chunks(키 "tx,tz" 객체 2624개, 파일 이름은 좌표에서 나옴)를 열 7개 정수 배열 chunksP로 접는다(gzip 54 -> 22 KB).
//   src/seoul-boot.js가 unpackChunkIndex로 되돌린다. 되돌린 JSON이 원래와 글자 하나까지 같은지 확인
if (localChunks) {
  const p = path.join(dir, 'manifest.json'), m = JSON.parse(fs.readFileSync(p, 'utf8'));
  if (m.chunks && !m.chunksP) {
    const C = Array.from({ length: 7 }, () => []); let px = 0, pz = 0;
    for (const v of Object.values(m.chunks)) {
      if (v.s !== undefined && !(Number.isInteger(v.s) && v.s >= 0)) throw new Error('chunks: unexpected s');
      C[0].push(v.tx - px); C[1].push(v.tz - pz); px = v.tx; pz = v.tz;
      C[2].push(v.bytes); C[3].push(v.b); C[4].push(v.r); C[5].push(v.maxH); C[6].push((v.sFile ? 1 : 0) | (v.s !== undefined ? 2 + 4 * v.s : 0));
    }
    if (JSON.stringify(unpackChunkIndex(C)) !== JSON.stringify(m.chunks)) throw new Error('chunk index round trip mismatch');
    const before = zlib.gzipSync(JSON.stringify(m)).length;
    const o = {}; for (const k of Object.keys(m)) o[k === 'chunks' ? 'chunksP' : k] = k === 'chunks' ? C : m[k]; // 키 자리 그대로
    const js = JSON.stringify(o); fs.writeFileSync(p, js);
    console.log(`[pack-chunks-v2] manifest chunk index gzip ${(before / 1e3).toFixed(0)} KB -> ${(zlib.gzipSync(js).length / 1e3).toFixed(0)} KB`);
  }
}
// 서울 전역 json 행을 2km 타일로 나눈다(처음에 다 받던 것을 근처만 받게). 인덱스는 원래 파일 자리에 {tile, k}로 남긴다
//   아파트 동 번호(public/props-ext/sign-extras.js), 교차로명판(src/traffic/index.js)
function tileRows(file, sub, pre, rowsOf, xz, keep) {
  const p = path.join(DIST, 'data', file);
  if (!fs.existsSync(p)) return;
  const j = JSON.parse(fs.readFileSync(p, 'utf8')), rows = rowsOf(j);
  if (!Array.isArray(rows)) return;
  const T = 2000, by = new Map();
  for (const r of rows) { const [x, z] = xz(r), k = Math.floor(x / T) + '_' + Math.floor(z / T); if (!by.has(k)) by.set(k, []); by.get(k).push(r); }
  const d = path.join(DIST, 'data', sub); fs.mkdirSync(d, { recursive: true });
  let n = 0;
  for (const [k, a] of by) { fs.writeFileSync(path.join(d, pre + k + '.json'), JSON.stringify(a)); n += a.length; }
  if (n !== rows.length) throw new Error(file + ': tile row count mismatch');
  const back = [...by.keys()].flatMap(k => JSON.parse(fs.readFileSync(path.join(d, pre + k + '.json'), 'utf8')));
  if (JSON.stringify(back.map(r => JSON.stringify(r)).sort()) !== JSON.stringify(rows.map(r => JSON.stringify(r)).sort())) throw new Error(file + ': tile round trip mismatch');
  const before = zlib.gzipSync(fs.readFileSync(p)).length, idx = JSON.stringify({ ...keep(j), tile: T, k: [...by.keys()] });
  fs.writeFileSync(p, idx);
  console.log(`[pack-chunks-v2] ${file}: ${by.size} tiles, start gzip ${(before / 1e3).toFixed(0)} KB -> index ${(zlib.gzipSync(idx).length / 1e3).toFixed(1)} KB`);
}
// 랜드마크 충돌 외곽(meta[].coll, 대부분 궁궐,한옥 마을)은 랜드마크별 파일로 빼고 collF를 단다. src/landmarks/index.js가 가까워지면 받는다
{
  const p = path.join(DIST, 'data', 'landmarks-meta.json');
  if (fs.existsSync(p)) {
    const j = JSON.parse(fs.readFileSync(p, 'utf8')), before = zlib.gzipSync(fs.readFileSync(p)).length, d = path.join(DIST, 'data', 'lm-coll');
    fs.mkdirSync(d, { recursive: true });
    let n = 0;
    const areas = {};
    for (const e of j.meta) {
      if (!e.coll || JSON.stringify(e.coll).length < 1500) continue;
      if (!/^[\w-]+$/.test(e.id)) throw new Error('landmark id ' + e.id);
      // The 26 Pangyo models share a 2 km approach radius. Group only
      // outlines already loaded on demand, in cells about 800 m across.
      if (/^pangyo[123]-/.test(e.id) && e.walkableRoof && Number.isFinite(e.lat) && Number.isFinite(e.lon)) {
        const k = `pangyo_${Math.floor(e.lat * 140)}_${Math.floor(e.lon * 110)}`;
        (areas[k] ||= {})[e.id] = e.coll;
        delete e.coll; e.collF = 1; e.collG = k; n++;
        continue;
      }
      const s = JSON.stringify(e.coll), f = path.join(d, e.id + '.json');
      fs.writeFileSync(f, s);
      if (fs.readFileSync(f, 'utf8') !== s) throw new Error('lm-coll round trip ' + e.id);
      delete e.coll; e.collF = 1; n++;
    }
    // 짧은 외곽은 가까운 것끼리(약 4 km 칸) 한 파일로 묶고 칸 이름을 collG에 단다. 걸어 오르는 지붕은 처음부터 있어야 해서 그대로 둔다
    const at = new Map(JSON.parse(fs.readFileSync(path.join(import.meta.dirname, '..', 'public/data/world-static.json'), 'utf8')).heroLandmarks.map(l => [l.id, l]));
    for (const e of j.meta) {
      const c = { ...at.get(e.id), ...e };
      if (!e.coll || e.walkableRoof || e.plat || c.lat == null || !/^[\w-]+$/.test(e.id)) continue;
      const k = `area_${Math.floor(c.lat * 25)}_${Math.floor(c.lon * 20)}`;
      (areas[k] ||= {})[e.id] = e.coll; delete e.coll; e.collF = 1; e.collG = k; n++;
    }
    for (const k in areas) fs.writeFileSync(path.join(d, k + '.json'), JSON.stringify(areas[k]));
    const js = JSON.stringify(j);
    fs.writeFileSync(p, js);
    console.log(`[pack-chunks-v2] landmarks-meta: ${n} collision outlines split, start gzip ${(before / 1e3).toFixed(0)} KB -> ${(zlib.gzipSync(js).length / 1e3).toFixed(0)} KB`);
  }
}
// 전국 인구 표본의 하루 부호(population-v1/clock.bin, 40만 명 전체)는 거리에서 근처 사람 것만 쓴다: 부호마다 몇 명인지만 index.bin에 넣고,
//   사람마다의 부호는 집 칸 2 x 2개씩 c{x}_{z}.bin으로 나눈다. 되돌아온 시민 한 명도 그 파일에서 찾는다(census-return.js). clock.bin은 원본과 PC용
{
  const d = path.join(DIST, 'population-v1'), read = k => zlib.gunzipSync(fs.readFileSync(path.join(d, k + '.bin')));
  if (fs.existsSync(path.join(d, 'clock.bin'))) {
    const { index, blocks } = splitCodes(read);
    let most = 0;
    for (const [b, raw] of blocks) { const z = zlib.gzipSync(raw, { level: 9 }); most = Math.max(most, z.length); fs.writeFileSync(path.join(d, b + '.bin'), z); }
    fs.writeFileSync(path.join(d, 'index.bin'), zlib.gzipSync(JSON.stringify(index), { level: 9 }));
    console.log(`[pack-chunks-v2] population clock ${(fs.statSync(path.join(d, 'clock.bin')).size / 1e3).toFixed(0)} KB -> ${blocks.size} blocks of ${(most / 1e3).toFixed(0)} KB at most`);
  }
}
tileRows('apt-dong-numbers.json', 'apt', 'a_', j => j, r => [r[0], r[1]], () => ({}));
tileRows('intersections.json', 'ix', 'i_', j => j.rows, r => [r[2], r[3]], j => ({ v: j.v, src: j.src }));
console.log(`[pack-chunks-v2] 지형 ${nt}개, gzip 표본 ${(ta / 1e6).toFixed(2)} MB -> ${(tb / 1e6).toFixed(2)} MB`);
console.log(`[pack-chunks-v2] ${n}개 청크, gzip 표본 ${(ga / 1e6).toFixed(2)} MB -> ${(gb / 1e6).toFixed(2)} MB`);
