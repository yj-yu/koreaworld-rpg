// iseohyun/transit의 한국 버스터미널 파일을 읽는 법: 고정한 커밋, 조건, 줄 하나의 모양, 이름 다루기.
// 자리와 이름은 OpenStreetMap(amenity=bus_station, ODbL 1.0), 고속과 시외 터미널 번호는 국토교통부 TAGO(공공누리 제1유형)다.
// Where the upstream terminal file lives, its terms, and how one row and its name are read.
import { clean, key } from '../bus/lib.mjs';
import { korea } from '../lib/korea-cells.mjs';

export const PIN = {
  repo: 'iseohyun/transit',
  sha: '7e18f771f700eee5c8331ecd2150be90a9c7b597',
  files: ['countries/kr/bus/terminals.json', 'countries/kr/manifest.json', 'sources.json'],
  terminals: 'countries/kr/bus/terminals.json',
};
export const rawUrl = f => `https://raw.githubusercontent.com/${PIN.repo}/${PIN.sha}/${f}`;
/** 터미널 파일에 쓰여야 하는 원본과 조건. 받은 manifest와 sources.json이 이와 다르면 받기를 멈춘다 */
export const TERMS = {
  geofabrik: 'ODbL 1.0',
  'tago-express-bus': '공공누리 제1유형 (KOGL Type 1)',
  'tago-intercity-bus': '공공누리 제1유형 (KOGL Type 1)',
};
export const TYPES = ['combined', 'express', 'intercity', 'airport', 'local'];

const WORD = '(?:고속|시외|종합|공용|공영|여객|합동|직행|시내|버스|자동차)*(?:터미널|정류장|정류소)';
/** 이름에 역 구실을 하는 말이 있나 */
export const stationWord = n => /터미널|정류장|정류소/.test(n);
/** 견줄 때 쓰는 곳 이름: 괄호, 띄어쓰기, 뒤에 붙은 로마자, 터미널이라는 말을 뗀다. 강진공용버스터미널 → 강진 */
export const stem = n => key(n).replace(/[A-Za-z][A-Za-z\s-]*$/, '').replace(new RegExp(WORD + '$'), '');
/** 띄어쓰기와 괄호만 뗀 이름 */
export const full = n => key(n).replace(/[A-Za-z][A-Za-z\s-]*$/, '');
/** 터미널로 치지 않는 이름: 지을 예정, 내리기만 하는 곳, 임시 승차장, 매표소, 학교 버스 */
const NOT = /예정|하차장|하차전용|임시|매표소|셔틀|통학|수퍼|슈퍼/;

/** 원본 줄 → { name, lat, lon, type, osm, exp, sub, tago } 또는 버린 까닭(글자) */
export function readRow(t) {
  const name = clean(t.name).replace(/\s+[A-Za-z][A-Za-z\s'-]*$/, '');
  if (!Number.isFinite(t.lat) || !Number.isFinite(t.lng)) return 'no position';
  if (!t.osmId) return 'no OSM object';
  if (!korea(t.lng, t.lat)) return 'outside the map';
  if (!/[가-힣]{2}/.test(stem(name))) return 'no place name';
  if (NOT.test(name)) return 'not a terminal by name';
  if (!TYPES.includes(t.type)) return 'unknown type';
  return { name, lat: +t.lat.toFixed(5), lon: +t.lng.toFixed(5), type: t.type, osm: t.osmId, exp: t.expressId || '', sub: t.intercityId || '', tago: clean(t.tagoName || '') };
}

/** terminals.json → { rows, skipped: Map(까닭 → 수), osmTime, builtAt } 이름과 자리 차례로 */
export function parseUpstream(json) {
  if (json?.v !== 1 || !Array.isArray(json.terminals)) throw new Error('unexpected terminals.json format');
  const rows = [], skipped = new Map();
  for (const t of json.terminals) { const r = readRow(t); if (typeof r === 'string') skipped.set(r, (skipped.get(r) || 0) + 1); else rows.push(r); }
  rows.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : a.lat - b.lat || a.lon - b.lon));
  return { rows, skipped, osmTime: json.osmTime, builtAt: json.builtAt };
}

const COLS = ['name', 'lat', 'lon', 'type', 'osm', 'exp', 'sub', 'tago'];
/** 저장소에 넣는 줄임 파일(data/bus/terminals/upstream.tsv) 쓰기와 읽기 */
export const toTsv = (rows, head) => head.map(l => '# ' + l).join('\n') + '\n' + COLS.join('\t') + '\n' + rows.map(r => COLS.map(c => r[c]).join('\t')).join('\n') + '\n';
export function fromTsv(text) {
  const L = text.trimEnd().split(/\r?\n/), meta = {};
  for (const l of L.filter(l => l.startsWith('# '))) { const m = /^# (\w+): (.*)$/.exec(l); if (m) meta[m[1]] = m[2]; }
  const body = L.filter(l => !l.startsWith('#'));
  if (body[0] !== COLS.join('\t')) throw new Error('unexpected upstream.tsv header');
  const rows = body.slice(1).map(l => { const v = l.split('\t'), r = Object.fromEntries(COLS.map((c, i) => [c, v[i] ?? ''])); r.lat = +r.lat; r.lon = +r.lon; return r; });
  return { meta, rows };
}
