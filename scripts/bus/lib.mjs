// 버스 노선 자료를 만드는 도구들이 같이 쓰는 함수 (방법은 data/bus/README.md)
// Shared helpers of the bus route tools. See data/bus/README.md
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

export const ROOT = path.resolve(import.meta.dirname, '../..'), DIR = path.join(ROOT, 'data/bus'), RAW = path.join(ROOT, 'raw/bus');
/** 저장소 규칙: 가운뎃점은 쉼표, 긴 줄표는 붙임표 */
export const clean = v => String(v ?? '').replace(/\u00b7/g, ',').replace(/[\u2013\u2014]/g, '-').replace(/\s+/g, ' ').trim();
/** 비교용 정류장 이름: 띄어쓰기, 문장부호, 괄호 안을 뺀다 */
export const key = v => clean(v).replace(/\([^)]*\)/g, '').replace(/[\s.,\-_/'"]/g, '');

/** csv 글자 또는 파일(utf-8, cp949) → 줄마다 칸 배열 */
export function parseCsv(input) {
  let s = input;
  if (typeof input !== 'string') { try { s = new TextDecoder('utf-8', { fatal: true }).decode(input); } catch { s = new TextDecoder('euc-kr').decode(input); } }
  s = s.replace(/^\ufeff/, '');
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) { if (c === '"') { if (s[i + 1] === '"') { cell += c; i++; } else q = false; } else cell += c; }
    else if (c === '"' && !cell) q = true;
    else if (c === ',') { row.push(cell.trim()); cell = ''; }
    else if (c === '\n') { row.push(cell.trim()); if (row.length > 1 || row[0]) rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  if (cell || row.length) { row.push(cell.trim()); rows.push(row); }
  return rows;
}
/** raw/bus/<번호>.csv를 읽어 { 칸 이름: 값 } 목록으로 */
export function readRaw(pk) {
  const [head, ...rows] = parseCsv(fs.readFileSync(path.join(RAW, pk + '.csv')));
  return rows.map(r => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])));
}

/** '7:5', '0705', '705', '07:05:00' → '07:05'. 자정을 넘긴 막차는 24:10처럼 적는다. 모르면 null */
export function hhmm(v) {
  const m = /^(\d{1,2}):(\d{1,2})/.exec(String(v ?? '').trim()) || /^(\d{1,2})(\d{2})$/.exec(String(v ?? '').trim());
  return m && +m[1] < 30 && +m[2] < 60 ? m[1].padStart(2, '0') + ':' + m[2].padStart(2, '0') : null;
}
export const minutes = t => +t.slice(0, 2) * 60 + +t.slice(3);

const gz = f => zlib.gunzipSync(fs.readFileSync(path.join(DIR, f))).toString('utf8').trimEnd().split('\n').map(l => l.split('\t'));
let stops;
/** 전국 정류장 [{ id, name, lat, lon, city, ars }] (data/bus/official/stops.tsv.gz) */
export const nationalStops = () => (stops ||= gz('official/stops.tsv.gz').map(([id, name, lat, lon, city, ars]) => ({ id, name, lat: +lat, lon: +lon, city, ars })));
/** 군 지역 50곳의 노선 [{ id, no, from, to, fromId, toId, city, wd, sat, sun, daily }] (data/bus/official/routes.tsv.gz). wd 등은 [첫차, 막차, 하루 횟수] 또는 null */
export const officialRoutes = () => gz('official/routes.tsv.gz').map(([id, no, city, fromId, toId, from, to, ...d]) => {
  const [wd, sat, sun, daily = null] = d.map(v => { if (!v) return null; const [a, b, n] = v.split(' '); return [a, b, +n]; });
  return { id, no, city, fromId, toId, from, to, wd, sat, sun, daily };
});

/** 경기도 노선의 정류장 차례 [{ id, no, turn, missing, stops }] (data/bus/official/gyeonggi.tsv.gz). stops는 전국 정류장 객체, missing은 자리를 몰라 뺀 정류장 수.
 *  경기데이터드림 '버스노선 경유정류소 정보'(이용허락범위 제한 없음)의 일부: 5,260개 노선 중 4,508개. 시간은 없다 */
export function gyeonggiRoutes() {
  const at = new Map(nationalStops().map(s => [s.id, s]));
  return gz('official/gyeonggi.tsv.gz').map(([id, no, turn, missing, stops]) => ({ id, no, turn: +turn, missing: +missing, stops: stops.split(' ').map(k => at.get(/^\d/.test(k) ? 'GGB' + k : k)) }));
}

/** 시군 하나를 data/bus/routes/<지역>/<이름>.json으로 쓴다. 노선의 stops는 정류장 객체 { id, name, lat, lon } 목록이고, 쓴 정류장만 모아 번호로 바꾼다 */
export function writeCity(region, slug, { city, sources, routes }) {
  const at = new Map(), S = [], R = [];
  const idx = s => { if (!at.has(s.id)) { at.set(s.id, S.length); S.push([s.id, clean(s.name), +(+s.lat).toFixed(6), +(+s.lon).toFixed(6)]); } return at.get(s.id); };
  for (const r of routes) R.push({ ...r, stops: r.stops.map(idx) });
  const f = path.join(DIR, 'routes', region, slug + '.json');
  fs.mkdirSync(path.dirname(f), { recursive: true });
  const lines = a => a.map(v => '    ' + JSON.stringify(v)).join(',\n');
  fs.writeFileSync(f, `{\n  "city": ${JSON.stringify(city)},\n  "sources": [\n${lines(sources)}\n  ],\n  "stops": [\n${lines(S)}\n  ],\n  "routes": [\n${lines(R)}\n  ]\n}\n`);
  console.log(`${path.relative(ROOT, f)}: 노선 ${R.length}, 정류장 ${S.length}`);
}
