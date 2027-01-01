// 광주, 전북, 전남 변환기들이 같이 쓰는 함수: xlsx와 압축 파일 읽기, 이름으로 정류장 찾기, 길을 따라 채우기, 시각 정리
// Shared helpers of the Gwangju and Jeolla converters
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { DIR, RAW, clean, key, minutes, nationalStops, parseCsv, writeCity } from '../lib.mjs';
import { O } from '../../lib/korea-cells.mjs';
import { fill, roadGraph } from '../path.mjs';

/** 압축 파일(zip, xlsx, hwpx) 안의 파일들 [{ name, data }] */
export function unzip(file) {
  const b = fs.readFileSync(file), out = []; let e = b.length - 22; while (e > 0 && b.readUInt32LE(e) !== 0x06054b50) e--;
  for (let n = b.readUInt16LE(e + 10), p = b.readUInt32LE(e + 16); n--;) {
    const L = b.readUInt16LE(p + 28), at = b.readUInt32LE(p + 42), s = at + 30 + b.readUInt16LE(at + 26) + b.readUInt16LE(at + 28), d = b.subarray(s, s + b.readUInt32LE(p + 20)), raw = b.subarray(p + 46, p + 46 + L);
    out.push({ name: new TextDecoder(b.readUInt16LE(p + 8) & 0x800 ? 'utf-8' : 'euc-kr').decode(raw), data: b.readUInt16LE(p + 10) === 8 ? zlib.inflateRawSync(d) : d });
    p += 46 + L + b.readUInt16LE(p + 30) + b.readUInt16LE(p + 32);
  }
  return out;
}
export const unxml = s => s.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&amp;/g, '&');
/** xlsx의 시트들 [{ title, rows: [[칸, ...], ...] }]. 숫자는 숫자로, 글자는 글자로 */
export function xlsx(pk) {
  const Z = new Map(unzip(path.join(RAW, pk + '.xlsx')).map(f => [f.name, f.data])), txt = f => Z.get(f)?.toString('utf8') ?? '';
  const S = [...txt('xl/sharedStrings.xml').matchAll(/<si>([\s\S]*?)<\/si>/g)].map(m => unxml([...m[1].replace(/<rPh[\s\S]*?<\/rPh>/g, '').matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map(t => t[1]).join('')));
  const rel = new Map([...txt('xl/_rels/workbook.xml.rels').matchAll(/<Relationship [^>]*>/g)].map(m => [/ Id="([^"]*)"/.exec(m[0])[1], /Target="\/?(?:xl\/)?([^"]*)"/.exec(m[0])[1]]));
  return [...txt('xl/workbook.xml').matchAll(/<sheet [^>]*>/g)].map(m => {
    const rows = [];
    for (const [, r, a] of txt('xl/' + rel.get(/r:id="([^"]*)"/.exec(m[0])[1])).matchAll(/<row [^>]*?r="(\d+)"[^>]*>([\s\S]*?)<\/row>/g)) {
      const row = rows[r - 1] = [];
      for (const [, col, at, v] of a.matchAll(/<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const raw = /<v>([\s\S]*?)<\/v>/.exec(v || '')?.[1], i = [...col].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;
        const w = /t="s"/.test(at) ? S[+raw] : /t="inlineStr"/.test(at) ? unxml(v || '') : raw == null ? null : /t="str"/.test(at) ? unxml(raw) : +raw;
        if (w != null && w !== '') row[i] = w;
      }
    }
    return { title: unxml(/name="([^"]*)"/.exec(m[0])[1]).trim(), rows: Array.from(rows, r => Array.from(r || [], c => c ?? null)) };
  });
}
const two = n => String(n).padStart(2, '0');
/** 칸 하나를 시각으로: 0.2361(엑셀의 하루 비율), "5:40\n(남광주)". 아니면 null */
export function cellTime(v) {
  if (typeof v === 'number') { if (v <= .15 || v >= 1.15 || Number.isInteger(v)) return null; const m = Math.round(v * 1440); return two(Math.floor(m / 60)) + ':' + two(m % 60); }
  const m = /(?:^|\D)(\d{1,2}):(\d{2})/.exec(String(v ?? '')); return m && +m[1] < 26 && +m[2] < 60 ? two(m[1]) + ':' + m[2] : null;
}
/** 출발 시각 목록을 차례대로. 새벽 0시에서 3시는 24시를 넘긴 것으로 본다 */
export const times = L => [...new Set(L.filter(Boolean).map(t => +t.slice(0, 2) < 3 ? two(+t.slice(0, 2) + 24) + t.slice(2) : t))].sort((a, b) => minutes(a) - minutes(b));
/** 첫차, 막차, 배차간격(분) → [첫차, 막차, 횟수] */
export const byGap = (a, b, gap) => [a, b, Math.max(1, Math.round((minutes(b) - minutes(a)) / gap) + 1)];

const BOX = [33.9, 125.05, 36.35, 128.0];
let here;
/** 이 지역과 그 둘레의 정류장: 전국 공식 목록과, 게임이 세우는 것처럼 60 m 안에 공식 정류장이 없는 OSM 정류장(번호가 N으로 시작) */
export function region() {
  if (here) return here;
  const inBox = s => s.lat > BOX[0] && s.lat < BOX[2] && s.lon > BOX[1] && s.lon < BOX[3], L = nationalStops().filter(inBox), G = new Map(), at = s => [Math.round(s.lat * 100), Math.round(s.lon * 100)];
  for (const s of L) { const k = at(s).join(); if (!G.has(k)) G.set(k, []); G.get(k).push(s); }
  const extra = [];
  for (const l of zlib.gunzipSync(fs.readFileSync(path.join(DIR, 'official/osm-stops.tsv.gz'))).toString('utf8').trim().split('\n')) {
    const [x, z, , , name] = l.split('\t'), s = { lat: O.lat - z / 10 / O.kz, lon: O.lon + x / 10 / O.kx, name: clean(name), ars: '' }; if (!s.name || !inBox(s)) continue;
    let best = null, d = Infinity; const [a, b] = at(s); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const q of G.get((a + i) + ',' + (b + j)) || []) { const w = dist(q, s); if (w < d) { d = w; best = q; } }
    if (d > 60) extra.push({ ...s, id: 'N' + x + '_' + z, city: best?.city || '' });
  }
  return here = [...L, ...extra];
}
export const dist = (a, b) => Math.hypot((a.lon - b.lon) * 91000, (a.lat - b.lat) * 111000);
const bare = v => key(v).replace(/(정류장|정류소|버스|공용|공영|시외|종합|농어촌)/g, '');
/** 이름으로 정류장 찾기: 시군(정규식) 안에서 같은 이름, 없으면 이름이 들어가는 짧은 것. near에 가까운 것부터, max(m)보다 멀면 버린다 */
export function named(name, city, near = null, max = Infinity) {
  const k = key(name), h = bare(name); if (k.length < 2) return null;
  const L = region().filter(s => city.test(s.city)); let best = null, bs = Infinity;
  for (const s of L) {
    const q = key(s.name), d = near ? dist(s, near) : 0; if (d > max || !q.includes(h.length > 1 ? h : k) && !(h.length > 1 && bare(s.name) === h)) continue;
    const w = (q === k ? 0 : bare(s.name) === h ? 1 : q.startsWith(k) ? 2 + (q.length - k.length) * .5 : 5 + (q.length - k.length)) * 2500 + d; if (w < bs) { bs = w; best = s; }
  }
  return best;
}
/** 시군 하나의 길 그래프로 경유지 사이를 채우는 함수. 같은 구간은 한 번만 찾는다 */
export function filler(box, margin = 3000) {
  const G = roadGraph(box, margin), m = margin / 9e4, list = region().filter(s => s.lat > box[0] - m && s.lat < box[2] + m && s.lon > box[1] - m && s.lon < box[3] + m), memo = new Map();
  return via => {
    const stops = [via[0]]; let km = 0, miss = 0;
    for (let i = 1; i < via.length; i++) {
      const a = via[i - 1], b = via[i], k = a.id + '>' + b.id; if (a.id === b.id) continue;
      if (!memo.has(k)) memo.set(k, fill(G, [a, b], list));
      const f = memo.get(k); km += f.km; miss += f.miss.length; for (const s of f.stops.slice(1)) if (s.id !== stops.at(-1).id) stops.push(s);
    }
    return { stops, km, miss };
  };
}
export const boxOf = L => [Math.min(...L.map(s => s.lat)), Math.min(...L.map(s => s.lon)), Math.max(...L.map(s => s.lat)), Math.max(...L.map(s => s.lon))];
/** 갔다가 돌아오는 노선: 경유지를 채워 가고, 거꾸로 채워 온다 */
export function roundTrip(go, out, back = [...out].reverse()) { const a = go(out), b = go(back); return { stops: [...a.stops, ...b.stops.slice(b.stops[0].id === a.stops.at(-1).id ? 1 : 0)], turn: a.stops.length - 1, km: a.km + b.km, miss: a.miss + b.miss }; }

/** 국토교통부 대중교통노선현황(15129754)에서 노선아이디 앞자리로 고른 노선 [{ id, no, from, to, m, n }]: m은 길이(m), n은 정류장 수 */
let head;
export function headers(re, group = /./) {
  if (!head) { const [h, ...R] = parseCsv(fs.readFileSync(path.join(RAW, '15129754.csv'))), at = n => h.indexOf(n), c = ['노선아이디', '노선번호', '기점 정류장 명', '종점 정류장 명', '노선길이', '경유정류장수', '정산사업자', '교통수단 상세구분명'].map(at); head = R.map(r => { const [id, no, from, to, m, n, co, g] = c.map(i => clean(r[i])); return { id, no, from, to, m: +m || 0, n: +n || 0, co, g }; }).filter(r => r.co === '마이비'); }
  return head.filter(r => re.test(r.id) && group.test(r.g));
}
export const SRC = (n, name, date, use, license = '이용허락범위 제한 없음') => ({ name, license, url: `https://www.data.go.kr/data/${n}/fileData.do`, date, for: use });
export const NATIONAL = SRC(15067528, '국토교통부_전국 버스정류장 위치정보', '2026-10-01', '정류장 이름과 위치');
export const HEADS = SRC(15129754, '국토교통부_대중교통노선현황', '2026-07-03', '노선 번호, 기점과 종점');
export const OSMSTOP = { name: 'OpenStreetMap 버스 정류장', license: 'ODbL 1.0', url: 'https://www.openstreetmap.org/copyright', date: '2026-12-24', for: '공식 목록에 없는 정류장의 이름과 위치' };
export const OSM = { name: 'OpenStreetMap 버스 노선 관계', license: 'ODbL 1.0', url: 'https://www.openstreetmap.org/copyright', date: '2026-12-24', for: '정류장 차례와 위치' };
/** 시군 파일 쓰기. 공식 목록에 없는 OSM 정류장을 썼으면 그 출처도 적는다 */
export const save = (slug, o) => writeCity('jeolla', slug, { ...o, sources: [...o.sources, ...(o.routes.some(r => r.stops.some(s => /^N-?\d/.test(s.id))) ? [OSMSTOP] : [])] });
/** OSM 노선 관계(jeolla-osm.mjs)를 { ref, network, from, to, stops }로. 정차 자리와 승강장이 둘 다 있으면 승강장을 쓴다 */
export function osmRoutes() {
  const D = JSON.parse(fs.readFileSync(path.join(RAW, 'osm-jeolla.json'), 'utf8'));
  return Object.entries(D.routes).map(([id, { t, m }]) => {
    const N = m.filter(q => q[0] === 'n' && D.nodes[q[1]]).map(([, i, role]) => ({ id: 'O' + i, name: clean(D.nodes[i][2].name || ''), lat: D.nodes[i][0], lon: D.nodes[i][1], role, bus: D.nodes[i][2].highway === 'bus_stop' })), plat = N.some(s => /platform/.test(s.role)) ? N.filter(s => /platform/.test(s.role) || s.bus) : N;
    return { id, ref: t.ref || '', network: t.network || '', name: t.name || '', from: clean(t.from), to: clean(t.to), stops: plat.filter((s, i) => s.name && s.id !== plat[i - 1]?.id) };
  }).filter(r => r.stops.length > 3);
}
