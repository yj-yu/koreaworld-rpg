#!/usr/bin/env node
// 건축물 준공연도(사용승인일),구조 → public/data/bldg-era.bin (청크 건물 순서대로 1바이트, 형식은 src/building-era.js)
// 원자료: 브이월드 공간정보 다운로드 "GIS건물통합정보"(AL_D010, 서울특별시 11) SHP. 건축물대장(세움터)에서 온 사용승인일자,건축물구조명 열을 쓴다.
//   열 이름이 판마다 달라(a0..a2x 또는 영문) 이름 후보 → 값 모양(8자리 날짜, '구조' 글자)으로 찾는다. --date-col=, --struct-col= 로 직접 지정 가능.
//   좌표계도 판마다 달라(EPSG:5174, 5186, 5179) 첫 도형을 서울 범위에 떨어뜨려 보고 고른다. --srs= 로 직접 지정 가능.
// 맞추기: 청크 건물 꼭짓점 평균점을 품은 원자료 바닥(여럿이면 가장 작은 것), 없으면 청크 건물이 품은 원자료 바닥 중심(여럿이면 가장 큰 것).
// 사용: node scripts/bake-building-eras.mjs [raw/vworld/AL_D010_11_*.shp | 건물.geojson(EPSG:4326) ...] [--srs=EPSG:5186] [--date-col=a13] [--struct-col=a11] [--encoding=CP949]
//   인자 없으면 raw/vworld/ 의 AL_D010*.shp 전부. 결과 집계는 audit/building-era/stats.json
import fs from 'node:fs';
import path from 'node:path';
import { decodeChunk } from '../src/chunk-decode.js';
import { SEOUL_ORIGIN as O } from '../src/districts.js';
import { eraOfYear, structOf, packEra, encodeEraTable, decodeEraTable, ERA_BANDS } from '../src/building-era.js';

const args = process.argv.slice(2);
const opt = (n, d) => { const f = args.find(a => a.startsWith(`--${n}=`)); return f ? f.slice(n.length + 3) : d; };
let files = args.filter(a => !a.startsWith('--'));
if (!files.length && fs.existsSync('raw/vworld')) files = fs.readdirSync('raw/vworld').filter(f => /^AL_D010.*\.shp$/i.test(f)).map(f => path.join('raw/vworld', f));
if (!files.length) {
  console.error('GIS건물통합정보 SHP가 없습니다. 브이월드 공간정보 다운로드에서 "GIS건물통합정보 서울특별시"(AL_D010_11_*.zip)를 받아 raw/vworld/에 풀어 주세요.');
  process.exit(1);
}
const OUT = opt('out', 'public/data/bldg-era.bin'), STATS = opt('stats', 'audit/building-era/stats.json'), CHUNKS = opt('chunks', 'public/chunks');

const toX = lon => (lon - O.lon) * O.kx, toZ = lat => (O.lat - lat) * O.kz;
const DATE = /^(19|20)\d{2}[-./]?(0[1-9]|1[0-2])/;

// 표본 행(속성 객체)으로 사용승인일,구조 열 고르기
function pickCols(cols, sample) {
  const vals = k => sample.map(r => r[k]).filter(v => v != null && String(v).trim() !== '').map(v => String(v).trim());
  let dateCol = opt('date-col', ''), structCol = opt('struct-col', '');
  if (!dateCol) {
    // 사용승인일: 날짜 모양 값이 30% 넘는 열 중 연도 종류가 가장 많은 열(데이터기준일자처럼 한 값뿐인 열은 빠짐)
    dateCol = cols.find(k => /use_?apr|useaprday|사용승인/i.test(k)) || '';
    if (!dateCol) {
      let best = 1;
      for (const k of cols) {
        const d = vals(k).filter(x => DATE.test(x));
        const score = d.length >= sample.length * .3 ? new Set(d.map(x => x.slice(0, 4))).size : 0;
        if (score > best) { best = score; dateCol = k; }
      }
    }
  }
  if (!structCol) {
    structCol = cols.find(k => /strct|구조/i.test(k)) || '';
    if (!structCol) {
      let best = 0;
      for (const k of cols) {
        if (k === dateCol) continue;
        const n = vals(k).filter(x => /구조$/.test(x)).length;
        if (n > best) { best = n; structCol = k; }
      }
    }
  }
  return { dateCol, structCol };
}

// 파일 하나 → [{ d, s, g(GeoJSON 도형, EPSG:4326) }]
async function readSource(file) {
  if (/\.(geo)?json$/i.test(file)) {
    const fc = JSON.parse(fs.readFileSync(file, 'utf8')), F = fc.features || [];
    const cols = [...new Set(F.slice(0, 200).flatMap(f => Object.keys(f.properties || {})))];
    const { dateCol, structCol } = pickCols(cols, F.slice(0, 3000).map(f => f.properties || {}));
    return { srs: 'EPSG:4326', dateCol, structCol, rows: F.map(f => ({ d: f.properties?.[dateCol], s: f.properties?.[structCol], g: f.geometry })) };
  }
  const { DuckDBInstance } = await import('@duckdb/node-api');
  const db = await DuckDBInstance.create(':memory:'), c = await db.connect();
  await c.run('INSTALL spatial; LOAD spatial;');
  const q = async sql => (await c.runAndReadAll(sql)).getRowObjectsJson();
  const lit = v => `'${String(v).replace(/'/g, "''")}'`, enc = opt('encoding', '');
  const src = `ST_Read(${lit(file)}${enc ? `, open_options := ['ENCODING=${enc}']` : ''})`;
  const all = (await q(`DESCRIBE SELECT * FROM ${src}`)).map(r => String(r.column_name));
  const geom = all.find(k => /^(geom|geometry|wkb_geometry)$/i.test(k)) || 'geom', cols = all.filter(k => k !== geom);
  const { dateCol, structCol } = pickCols(cols, await q(`SELECT * EXCLUDE (${JSON.stringify(geom)}) FROM ${src} USING SAMPLE 3000 ROWS`));
  let srs = opt('srs', '');
  // 좌표계: 첫 도형이 서울 범위에 떨어지는 것
  for (const s of srs ? [srs] : ['EPSG:5174', 'EPSG:5186', 'EPSG:5179', 'EPSG:2097', 'EPSG:5181']) {
    const [r] = await q(`SELECT ST_X(p) AS lon, ST_Y(p) AS lat FROM (SELECT ST_Transform(ST_Centroid(${JSON.stringify(geom)}), ${lit(s)}, 'EPSG:4326', always_xy := true) AS p FROM ${src} LIMIT 1)`);
    if (r && r.lat > 37.4 && r.lat < 37.72 && r.lon > 126.75 && r.lon < 127.2) { srs = s; break; }
    srs = '';
  }
  if (!srs) throw new Error(`${file}: 서울 범위에 떨어지는 좌표계를 못 찾음. --srs=EPSG:xxxx 로 지정`);
  const rows = (await q(`SELECT ${dateCol ? `CAST(${JSON.stringify(dateCol)} AS VARCHAR)` : 'NULL'} AS d, ${structCol ? `CAST(${JSON.stringify(structCol)} AS VARCHAR)` : 'NULL'} AS s,
    ST_AsGeoJSON(ST_Transform(${JSON.stringify(geom)}, ${lit(srs)}, 'EPSG:4326', always_xy := true)) AS g FROM ${src}`)).map(r => ({ d: r.d, s: r.s, g: r.g && JSON.parse(r.g) }));
  return { srs, dateCol, structCol, rows };
}

// 원자료 바닥: { pts: Float64Array(x,z,...), bb, a(면적), cx, cz, code }
const FP = [];
const stat = { rows: 0, dated: 0, structured: 0, files: [], cols: [] };
for (const file of files) {
  const { srs, dateCol, structCol, rows } = await readSource(file);
  console.log(`${file}: 좌표계 ${srs}, 사용승인일 열 ${dateCol || '(없음)'}, 구조 열 ${structCol || '(없음)'}`);
  stat.files.push(path.basename(file)); stat.cols.push({ file: path.basename(file), srs, dateCol, structCol });
  for (const r of rows) {
    stat.rows++;
    const d = String(r.d ?? '').trim(), era = DATE.test(d) ? eraOfYear(+d.slice(0, 4)) : 0, st = structOf(r.s);
    if (!era && !st) continue;
    if (era) stat.dated++;
    if (st) stat.structured++;
    const g = r.g, rings = g?.type === 'Polygon' ? [g.coordinates[0]] : g?.type === 'MultiPolygon' ? g.coordinates.map(p => p[0]) : [];
    for (const ring of rings) {
      if (ring.length < 4) continue;
      const pts = new Float64Array(ring.length * 2 - 2);
      let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9, a = 0, cx = 0, cz = 0;
      for (let i = 0; i < ring.length - 1; i++) {
        const x = toX(ring[i][0]), z = toZ(ring[i][1]);
        pts[i * 2] = x; pts[i * 2 + 1] = z;
        x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z);
        cx += x; cz += z;
      }
      const n = pts.length >> 1;
      for (let i = 0; i < n; i++) { const j = (i + 1) % n; a += pts[i * 2] * pts[j * 2 + 1] - pts[j * 2] * pts[i * 2 + 1]; }
      FP.push({ pts, bb: [x0, z0, x1, z1], a: Math.abs(a) / 2, cx: cx / n, cz: cz / n, code: packEra(era, st) });
    }
  }
}
console.log(`원자료 ${stat.rows.toLocaleString()}동, 사용승인일 있음 ${stat.dated.toLocaleString()}, 구조 있음 ${stat.structured.toLocaleString()}, 바닥 ${FP.length.toLocaleString()}개`);

// 25 m 격자 색인
const CELL = 25, G = new Map(), gk = (i, j) => i * 100003 + j;
FP.forEach((f, id) => {
  for (let i = Math.floor(f.bb[0] / CELL); i <= Math.floor(f.bb[2] / CELL); i++)
    for (let j = Math.floor(f.bb[1] / CELL); j <= Math.floor(f.bb[3] / CELL); j++) {
      const k = gk(i, j); let a = G.get(k); if (!a) G.set(k, a = []); a.push(id);
    }
});
const near = (x, z) => G.get(gk(Math.floor(x / CELL), Math.floor(z / CELL))) || [];
const pip = (x, z, P) => {
  let inside = false;
  for (let i = 0, n = P.length >> 1, j = n - 1; i < n; j = i++) {
    const xi = P[i * 2], zi = P[i * 2 + 1], xj = P[j * 2], zj = P[j * 2 + 1];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
};

const rows = [], byEra = [0, 0, 0, 0, 0, 0], byStruct = [0, 0, 0, 0, 0, 0];
let total = 0, matched = 0, viaCenter = 0, viaContain = 0;
for (const f of fs.readdirSync(CHUNKS).filter(f => /^c_-?\d+_-?\d+\.bin$/.test(f)).sort()) {
  const b = fs.readFileSync(path.join(CHUNKS, f)), ch = decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  const codes = new Uint8Array(ch.buildings.length);
  ch.buildings.forEach((B, i) => {
    total++;
    const P = B.pts, n = P.length >> 1;
    if (n < 3) return;
    let cx = 0, cz = 0, x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
    for (let t = 0; t < n; t++) { const x = P[t * 2], z = P[t * 2 + 1]; cx += x; cz += z; x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z); }
    cx /= n; cz /= n;
    let best = -1, ba = Infinity;
    for (const id of near(cx, cz)) { const F = FP[id]; if (F.a < ba && pip(cx, cz, F.pts)) { best = id; ba = F.a; } }
    if (best >= 0) viaCenter++;
    else {
      ba = 0;
      const seen = new Set();
      for (let gi = Math.floor(x0 / CELL); gi <= Math.floor(x1 / CELL); gi++)
        for (let gj = Math.floor(z0 / CELL); gj <= Math.floor(z1 / CELL); gj++)
          for (const id of G.get(gk(gi, gj)) || []) {
            if (seen.has(id)) continue; seen.add(id);
            const F = FP[id]; if (F.a > ba && pip(F.cx, F.cz, P)) { best = id; ba = F.a; }
          }
      if (best >= 0) viaContain++;
    }
    if (best < 0) return;
    codes[i] = FP[best].code; matched++;
    byEra[codes[i] & 7]++; byStruct[codes[i] >> 3 & 7]++;
  });
  if (codes.some(v => v)) rows.push({ tx: ch.tx, tz: ch.tz, codes });
}

const buf = encodeEraTable(rows);
const back = decodeEraTable(buf);
if (back.size !== rows.length || rows.some(r => back.get(r.tx + ',' + r.tz).some((v, i) => v !== r.codes[i]))) throw new Error('bldg-era round trip mismatch');
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, Buffer.from(buf));
const eraNames = ['모름', `~${ERA_BANDS[0] - 1}`, `${ERA_BANDS[0]}~${ERA_BANDS[1] - 1}`, `${ERA_BANDS[1]}~${ERA_BANDS[2] - 1}`, `${ERA_BANDS[2]}~${ERA_BANDS[3] - 1}`, `${ERA_BANDS[3]}~`];
const out = {
  source: 'V-World GIS건물통합정보 (AL_D010) 사용승인일자, 건축물구조명', baked: new Date().toISOString().slice(0, 10), ...stat,
  chunkBuildings: total, matched, viaCenter, viaContain, chunksWithData: rows.length, bytes: buf.byteLength,
  byEra: Object.fromEntries(eraNames.map((n, i) => [n, byEra[i]])),
  byStruct: { 모름: byStruct[0], 조적: byStruct[1], 철근콘크리트: byStruct[2], 철골: byStruct[3], 목구조: byStruct[4], 기타: byStruct[5] },
};
fs.mkdirSync(path.dirname(STATS), { recursive: true });
fs.writeFileSync(STATS, JSON.stringify(out, null, 2) + '\n');
console.log(`청크 건물 ${total.toLocaleString()}동 중 ${matched.toLocaleString()}동(${(matched / Math.max(1, total) * 100).toFixed(1)}%) 연대,구조 붙임 → ${OUT} ${buf.byteLength.toLocaleString()} B`);
console.log(JSON.stringify(out.byEra), JSON.stringify(out.byStruct));
