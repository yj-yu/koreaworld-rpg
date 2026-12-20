// 지방 벽돌 상가의 워커 2~4층 색 가로 간판 검사(gpu-a shots-1211-d 대구: 유리→벽돌로 바뀐 건물에 유리 외벽용 색 판이 떠 있음)
//  워커(src/chunk-worker.js) 간판 조건이 셰이더 r12Rg 벽돌 판정(scripts/patches/regional-walls.mjs)과 같은 건물을 고르는지, 고친 워커와
//  같은 소스에서 그 조건만 뺀 기준 워커를 같은 청크로 빌드해 비교:
//  1. 상가(k=3) 건물마다: 고친 워커의 간판 유무(충돌체 sg) = 기준 워커 간판 && !(셰이더 판정), 셰이더 판정은 JS 사본(서울 상자, 워커 외벽색 식, t45Sample < .6)
//  2. 서울 청크: 충돌체,지오메트리 바이트 단위 같음. 지방 청크: 간판 없는 건물 외 충돌체 같음
//  3. 씨앗 비트표 0xcaf1790 = t45Sample(s, −29, −31) < .6 인 씨앗 s의 표를 한 칸 민 것
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ROOF_PALETTE, CHUNK_SIZE, rnd } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';

const t45 = (seed, bay, row) => { let h = Math.imul(seed + 1, 73856093) ^ Math.imul(bay, 19349663) ^ Math.imul(row, 83492791); h = Math.imul(h ^ (h >>> 16), 0x7feb352d); return ((h ^ (h >>> 15)) & 65535) / 65536; };
// 3. 비트표
for (let s = 0; s < 32; s++) assert.equal(0xcaf1790 >> (((s + 1) * 1024 + 16) >> 10) & 1, +(t45(s, -29, -31) < 0.6), `seed mask ${s}`);
// 셰이더 상수가 그대로인지(판정이 바뀌면 이 검사와 워커 표를 같이 고쳐야 함)
const sh = fs.readFileSync('public/data/streamer-shaders.json', 'utf8');
if (sh.includes('vec3 r12Rg(')) for (const lit of ['vec2 p=floor(vR01W.xz/100.);if(p.x>-194.&&p.x<188.&&p.y>-150.&&p.y<163.)return c;', 'h=t45Sample(sd,-29,-31)', 'else if(rb<-.075&&h<.6){a=4;'])
  assert.ok(sh.includes(lit), `shader rule unchanged: ${lit}`);

const SRC = fs.readFileSync('src/chunk-worker.js', 'utf8');
const COND = ' && !((abs(cx + 250) > 19050 || abs(cz - 700) > 15600) && wc[2] - wc[0] > .075 * (wc[0] + wc[1] + wc[2]) && 0xcaf1790 >> (lightV >> 10) & 1)';
assert.equal(SRC.split(COND).length, 2, 'worker sign condition present once');
// 기준 워커: src 사본에서 조건만 뺌
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rbs-'));
fs.cpSync('src', path.join(tmp, 'src'), { recursive: true });
fs.writeFileSync(path.join(tmp, 'src/chunk-worker.js'), SRC.split(COND).join(''));

const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const O = manifest.origin, toXZ = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const origFetch = globalThis.fetch;
const chunks = [];
globalThis.fetch = async url => {
  const s = String(url);
  if (s.endsWith('korea-overview.bin')) { const b = fs.readFileSync('public/data/korea-overview.bin'); return { ok: true, arrayBuffer: async () => ab(b) }; }
  if (s.endsWith('korea-atlas.json')) return { ok: true, json: async () => JSON.parse(fs.readFileSync('public/data/korea-atlas.json', 'utf8')) };
  const i = s.indexOf('korea/');
  if (i >= 0) { const fp = path.join('public', s.slice(i)); if (!fs.existsSync(fp)) return { ok: false, status: 404 }; const b = fs.readFileSync(fp); return { ok: true, status: 200, arrayBuffer: async () => ab(b) }; }
  return new Response(null, { status: 404 });
};
try {
  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
  await kr.readyP;
  for (const [label, lat, lon] of [['daegu-dongseongno', 35.869, 128.596], ['daegu-east', 35.869, 128.602], ['gwangju-chungjang', 35.1461, 126.9231], ['jeonju', 35.8183, 127.1480]]) {
    const [wx, wz] = toXZ(lat, lon), tx = Math.floor(wx / CHUNK_SIZE), tz = Math.floor(wz / CHUNK_SIZE);
    if (!chunks.some(c => c.tx === tx && c.tz === tz)) chunks.push({ label, tx, tz, kr: true, buf: (await kr.buildChunk(tx, tz)).raw });
  }
} finally { globalThis.fetch = origFetch; }
for (const [tx, tz] of [[0, 0], [7, 12], [2, -6]]) { const b = fs.readFileSync(`public/chunks/c_${tx}_${tz}.bin`); chunks.push({ label: `seoul-c_${tx}_${tz}`, tx, tz, kr: false, buf: ab(b) }); }

// 워커 두 개(같은 self, 처리기만 따로)
let last, rr;
globalThis.self = { location: { href: 'https://example.test/src/chunk-worker.js' }, postMessage(v) { last = v; if (v.type === 'ready') rr?.(); } };
globalThis.postMessage = (...a) => globalThis.self.postMessage(...a);
globalThis.fetch = async () => ({ json: async () => ({ circles: [] }) });
const handlers = [];
try {
  for (const url of [new URL('../src/chunk-worker.js', import.meta.url).href, pathToFileURL(path.join(tmp, 'src/chunk-worker.js')).href]) {
    await import(url);
    const h = self.onmessage, ready = new Promise(r => { rr = r; });
    h({ data: { type: 'init', grid: { x0: -25000, z0: -25000, nx: 2, nz: 2, cell: 50000 }, tables: WORKER_TABLES, roofPalette: ROOF_PALETTE } });
    await ready;
    handlers.push(h);
  }
  const build = (h, buf) => { last = null; h({ data: { type: 'build', lod: 'near', buffer: buf.slice(0) } }); assert.equal(last?.type, 'built'); return last; };
  const lin = c => c.map(v => v ** 2.2), PAL = WORKER_TABLES[2][3];
  const stats = {};
  let removed = 0, kept = 0, checked = 0;
  for (const c of chunks) {
    const nw = build(handlers[0], c.buf), bs = build(handlers[1], c.buf);
    assert.equal(nw.coll.length, bs.coll.length, `${c.label}: same collider count`);
    if (!c.kr) {
      assert.deepEqual(nw.coll, bs.coll, `${c.label}: Seoul colliders identical`);
      for (const k of ['wall', 'det', 'shop', 'glass']) assert.deepEqual(nw[k], bs[k], `${c.label}: Seoul ${k} geometry identical`);
    }
    let rm = 0, sgN = 0;
    for (let i = 0; i < nw.coll.length; i++) {
      const a = nw.coll[i], b = bs.coll[i];
      if (a.k !== 3 || a.bx !== undefined || !(a.pts?.length >= 6)) { assert.deepEqual(a, b, `${c.label}: non-commercial collider ${i} identical`); continue; }
      // 셰이더 판정 JS 사본: 워커 외벽색(r = hr(3,3), 밝기 jt(r2), 기울기 tw), 씨앗, 서울 상자
      const n = a.pts.length >> 1; let cx = 0, cz = 0;
      for (let j = 0; j < n; j++) { cx += a.pts[j * 2]; cz += a.pts[j * 2 + 1]; }
      cx /= n; cz /= n;
      const hr = (x, z) => rnd(Math.round(cx * x), Math.round(cz * z)), r = hr(3, 3), r2 = rnd(Math.round(cz * 5), Math.round(cx * 2)), tw = (hr(17, 19) - 0.5) * -0.04, tv0 = 0.93 + r2 * 0.14;
      const wc = lin(PAL[Math.floor(r * PAL.length)].map((v, j) => Math.min(1, Math.max(0, v * tv0 + (j - 1) * tw))));
      const sd = Math.floor(cx * 13.7 + cz * 17.3) & 31, rb = (wc[0] - wc[2]) / (wc[0] + wc[1] + wc[2]);
      const seoul = Math.floor(cx / 100) > -194 && Math.floor(cx / 100) < 188 && Math.floor(cz / 100) > -150 && Math.floor(cz / 100) < 163;
      const brick = !seoul && rb < -0.075 && t45(sd, -29, -31) < 0.6;
      assert.equal(!!a.sg, !!b.sg && !brick, `${c.label}: building ${i} signs follow the brick decision (brick ${brick}, base ${!!b.sg})`);
      const { sg: s1, ...ra } = a, { sg: s2, ...rbb } = b;
      assert.deepEqual(ra, rbb, `${c.label}: commercial collider ${i} otherwise identical`);
      if (b.sg && brick) rm++; else if (b.sg) kept++;
      sgN += !!b.sg; checked++;
    }
    removed += rm;
    stats[c.label] = `${rm}/${sgN}`;
    if (!c.kr) assert.equal(rm, 0);
  }
  assert.ok(removed > 0, 'some regional brick buildings lost their glass-facade signs');
  assert.ok(kept > 0, 'other commercial buildings keep their signs');
  console.log(`[PASS] regional-brick-signs bands removed/base per chunk ${JSON.stringify(stats)} | commercial checked ${checked}`);
} finally {
  delete globalThis.self;
  globalThis.fetch = origFetch;
  fs.rmSync(tmp, { recursive: true, force: true });
}
