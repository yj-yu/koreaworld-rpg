// 서울 지하철,광역철도 역 전수 (Overture Maps base/infrastructure, ODbL) → public/data/subway-stations.json stations 보강
// 입력: raw/overture/transit.json (python3 scripts/fetch-overture-transit.py)
// 기존 큐레이션 역(깊이,노선,id 수동 확인)은 그대로 두고, 같은 이름이 없는 역만 더한다.
// 노선은 OSM ref의 공식 역번호 체계(2xx = 2호선, K2xx = 수인분당선 등)와 Wikidata(CC0) P81 연결 노선
// (data/transit/wikidata-seoul-stations.csv, 같은 이름 600 m 안)으로 정한다. 둘 다 없으면 역을 넣지 않는다(추측하지 않음).
// 깊이는 실측이 아니므로 기본 15 m에 depthEst: true 플래그를 붙인다.
// 사용: node scripts/build-seoul-subway-stations.mjs
import fs from 'node:fs';
import path from 'node:path';
import { detectSeoulDistrictStrict, setSeoulDistrictBoundaries } from '../src/districts.js';
import './lib/world-static.mjs';

const ROOT = process.cwd(), OUT = path.join(ROOT, 'public/data/subway-stations.json');
setSeoulDistrictBoundaries(JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/seoul-district-boundaries.json'), 'utf8')));
const src = JSON.parse(fs.readFileSync(path.join(ROOT, 'raw/overture/transit.json'), 'utf8'));
const doc = JSON.parse(fs.readFileSync(OUT, 'utf8'));
const curated = doc.stations.filter(s => !s.src);

// 공식 역번호 접두 → 노선 (서울교통공사,코레일,민자 노선 번호 체계)
export function linesFromRef(ref) {
  const out = new Set();
  for (const raw of String(ref || '').split(/[;,/]/)) {
    const r = raw.trim();
    let m;
    if ((m = /^([1-9])\d\d(-\d)?$/.exec(r))) out.add(m[1]);
    else if (/^K[13]\d\d$/.test(r)) out.add('경의중앙');
    else if (/^K2\d\d$/.test(r)) out.add('수인분당');
    else if (/^A\d+$/.test(r)) out.add('공항');
    else if (/^D\d+$/.test(r)) out.add('신분당');
    else if (/^L\d+$/.test(r)) out.add('우이신설');
    else if (/^S4\d\d$/.test(r)) out.add('신림');
    else if (/^S\d\d$/.test(r)) out.add('서해');
    else if (/^P1[0-3]\d$/.test(r)) out.add('경춘');
    else if (/^X\d+$/.test(r)) out.add('GTX-A');
  }
  return [...out];
}
const NEW_LINES = {
  '경의중앙': ['경의중앙선', '#77C4A3'], '수인분당': ['수인분당선', '#F5A200'], '공항': ['공항철도', '#0090D2'], '우이신설': ['우이신설선', '#B7C452'],
  '신림': ['신림선', '#6789CA'], '서해': ['서해선', '#8FC31F'], '경춘': ['경춘선', '#0C8E72'], 'GTX-A': ['GTX-A', '#9A6292'], '김포골드': ['김포골드라인', '#A17800'],
};
const WD = fs.readFileSync(path.join(ROOT, 'data/transit/wikidata-seoul-stations.csv'), 'utf8').trim().split('\n').slice(1)
  .map(l => { const [name, lat, lon, lines, qid] = l.split(','); return { name, lat: +lat, lon: +lon, lines: lines.split('+').filter(Boolean), qid }; });
const norm = n => String(n || '').replace(/\s*\(.*?\)\s*/g, '').replace(/역$/, '').trim();
const pts = src.rows.filter(r => (r.class === 'subway_station' || (r.class === 'railway_station' && (r.subway === 'yes' || r.network === '수도권 전철' || r.ref))) && r.name && detectSeoulDistrictStrict(r.lat, r.lon));
// 같은 이름 600 m 안 점(노선별 승강장 노드)을 한 역으로 합친다
const groups = [];
for (const r of pts) {
  const n = norm(r.name);
  const g = groups.find(g => g.name === n && Math.hypot((g.lat - r.lat) * 110950, (g.lon - r.lon) * 88237) < 600);
  if (g) { g.pts.push(r); for (const l of linesFromRef(r.ref)) g.lines.add(l); }
  else groups.push({ name: n, lat: r.lat, lon: r.lon, pts: [r], lines: new Set(linesFromRef(r.ref)) });
}
const have = new Set(curated.map(s => norm(s.name)));
const added = [];
let i = 0;
// Wikidata P81이 옛 노선만 적은 역 (서강대역은 2012년 경의선 개통, 현재 경의중앙선)
const FIX = { '서강대': ['경의중앙'] };
let wdHits = 0;
for (const g of groups) {
  if (have.has(g.name)) continue;
  const wd = WD.filter(w => norm(w.name) === g.name && Math.hypot((w.lat - g.lat) * 110950, (w.lon - g.lon) * 88237) < 600);
  if (wd.length) wdHits++;
  for (const w of wd) for (const l of w.lines) g.lines.add(l);
  for (const l of FIX[g.name] || []) g.lines.add(l);
  g.qid = wd[0]?.qid;
  if (!g.lines.size) continue;
  const lat = g.pts.reduce((a, r) => a + r.lat, 0) / g.pts.length, lon = g.pts.reduce((a, r) => a + r.lon, 0) / g.pts.length;
  const gu = detectSeoulDistrictStrict(lat, lon)?.name;
  added.push({ id: `ov-${String(++i).padStart(3, '0')}`, name: g.name, gu, lat: +lat.toFixed(5), lon: +lon.toFixed(5), lines: [...g.lines], depth: 15, depthEst: true, src: 'overture', ...(g.qid ? { wikidata: g.qid } : {}) });
}
for (const s of added) for (const l of s.lines) if (!doc.lines[l] && NEW_LINES[l]) doc.lines[l] = { id: l, name: NEW_LINES[l][0], color: NEW_LINES[l][1] };
doc.stations = [...curated, ...added];
// 노선도 연결선: Wikidata P197(인접역) + P81(노선) 한정어 (data/transit/wikidata-station-links.txt, CC0)
// 두 역 모두 그 노선에 속하고 4.5 km 안일 때만 잇는다 (옛 노선, 폐역 연결 제외)
const dist = (a, b) => Math.hypot((a.lat - b.lat) * 110950, (a.lon - b.lon) * 88237);
const byQ = new Map();
for (const st of doc.stations) {
  let q = st.wikidata;
  if (!q) { const c = WD.filter(w => norm(w.name) === norm(st.name)).sort((a, b) => dist(a, st) - dist(b, st))[0]; if (c && dist(c, st) < 600) q = c.qid; }
  if (q && !byQ.has(q)) byQ.set(q, st);
}
const links = {}, seenL = new Set();
for (const l of fs.readFileSync(path.join(ROOT, 'data/transit/wikidata-station-links.txt'), 'utf8').split('\n')) {
  if (!l || l[0] === '#') continue;
  const [qa, qb, line] = l.trim().split(' '), a = byQ.get(qa), b = byQ.get(qb);
  if (!a || !b || a === b || !a.lines.includes(line) || !b.lines.includes(line) || dist(a, b) > 4500) continue;
  const k = [a.id, b.id].sort().join('|') + line; if (seenL.has(k)) continue; seenL.add(k);
  (links[line] ||= []).push([a.id, b.id]);
}
doc.links = links;
doc.stationsSource = `큐레이션 ${curated.length}역 + Overture Maps ${src.release} base/infrastructure (OSM ODbL) ${added.length}역. 노선은 OSM ref 공식 역번호와 Wikidata(CC0) 연결 노선, 깊이는 추정(depthEst)`;
fs.writeFileSync(OUT, JSON.stringify(doc));
const noLine = groups.filter(g => !have.has(g.name) && !g.lines.size).map(g => g.name);
console.log(`[subway-stations] links ${Object.entries(links).map(([l, a]) => l + ':' + a.length).join(' ')}`);
console.log(`[subway-stations] curated ${curated.length} + added ${added.length} (Wikidata 매칭 ${wdHits}, 노선 미상으로 뺀 역 ${noLine.length}: ${noLine.join(' ')}) = ${doc.stations.length}, lines ${Object.keys(doc.lines).length}`);
