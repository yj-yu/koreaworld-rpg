#!/usr/bin/env node
// 터미널 문서의 노선 표 → data/bus/coach/{highway,intercity,airport}.json (적는 법: data/bus/README.md)
// 사용: node scripts/bus/coach/wiki.mjs get 다음에 node scripts/bus/coach/build.mjs
import fs from 'node:fs';
import path from 'node:path';
import { DIR, clean, key, nationalStops } from '../lib.mjs';
import { parsePage, readPages } from './wiki.mjs';

const OUT = path.join(DIR, 'coach'), DATE = '2026-12-25';
const T = fs.readFileSync(path.join(OUT, 'terminals.tsv'), 'utf8').trim().split('\n').map(l => l.split('\t')).map(([id, lat, lon, , also]) => ({ id, lat: +lat, lon: +lon, also: (also || '').split(';').filter(Boolean) }));
const byLink = new Map(T.flatMap(t => [t.id, ...t.also].map(a => [a, t]))), byId = new Map(T.map(t => [t.id, t]));
const link = l => byLink.get(clean(l)) || byLink.get(clean(l).split('#')[0]) || null;
const km = (a, b) => Math.hypot((a.lat - b.lat) * 110.95, (a.lon - b.lon) * 88.24);
const pages = Object.entries(readPages()).map(([title, [, text]]) => ({ title, own: link(title), ...parsePage(text) }));

// 표에서 링크와 함께 가장 많이 쓴 이름이 그 터미널의 짧은 이름이다(유스퀘어 → 광주). 링크 없는 이름도 이것으로 찾는다
const votes = new Map(), vote = (n, t) => { const k = key(n); if (!k) return; if (!votes.has(k)) votes.set(k, new Map()); const m = votes.get(k); m.set(t, (m.get(t) || 0) + 1); };
for (const p of pages) for (const q of [...p.rows.flatMap(r => [r.a, r.b, ...r.via]), ...p.lists.map(l => l.to)]) { const t = q.link && link(q.link); if (t) vote(q.name, t); }
// 문서 주인의 이름: 그 문서의 표에서 링크 없이 가장 자주 나오는 끝 이름
for (const p of pages) if (p.own) { const c = new Map(); for (const r of p.rows) for (const q of [r.a, r.b]) if (!q.link) c.set(q.name, (c.get(q.name) || 0) + 1); const top = [...c].sort((a, b) => b[1] - a[1])[0]; if (top && top[1] >= p.rows.length * .5) for (let i = 0; i < Math.min(20, top[1]); i++) vote(top[0], p.own); }
const NAME = { '서울고속버스터미널': '서울경부', '센트럴시티 (건축물)': '서울호남', '동서울종합터미널': '동서울', '서울남부버스터미널': '서울남부', '인천국제공항 1터미널': '인천공항1터미널', '인천국제공항 2터미널': '인천공항2터미널' };
const shorts = new Map(); { const by = new Map(); for (const [n, m] of votes) for (const [t, c] of m) { if (!by.has(t)) by.set(t, []); by.get(t).push([n, c]); }
  const used = new Set(Object.values(NAME)); for (const t of [...T].sort((a, b) => (by.get(b)?.reduce((s, v) => s + v[1], 0) || 0) - (by.get(a)?.reduce((s, v) => s + v[1], 0) || 0))) { const plain = clean(t.id.replace(/\s*\(.*?\)/, '')), n = NAME[t.id] || (by.get(t) || []).sort((a, b) => b[1] - a[1]).map(v => v[0]).find(n => n.length < 12 && !/or|[\/&]/.test(n) && !used.has(n) && !/^\d/.test(n)) || plain; used.add(n); shorts.set(t, n); } }
const named = (n, near) => { const m = votes.get(key(n)); if (!m) return null; const L = [...m].sort((a, b) => b[1] - a[1]); if (near && L.length > 1 && L[0][1] < 4 * L[1][1]) return L.sort((a, b) => km(a[0], near) - km(b[0], near))[0][0]; return L[0][0]; };
const stops = new Map(); for (const s of nationalStops()) if (!/건너|맞은편|미정차/.test(s.name)) { const k = key(s.name); stops.has(k) ? stops.get(k).push(s) : stops.set(k, [s]); }
/** 두 곳 사이에서 이름이 n인 곳: 터미널, 없으면 돌아가지 않는 자리의 정류장 */
function between(q, a, b) {
  const way = km(a, b), extra = s => km(a, s) + km(s, b) - way, fit = s => s && s !== a && s !== b && extra(s) < Math.max(5, way * .3) && km(a, s) > 1.2 && km(s, b) > 1.2;
  const t = q.link && link(q.link) || named(q.name); if (fit(t)) return t;
  const n = key(q.name), C = ['', '터미널', '버스터미널', '시외버스터미널', '공용버스터미널', '정류소', '정류장', '시외버스정류장', '시외버스정류소', '환승정류소', '휴게소환승정류소', '입구'].flatMap(x => (x || n.length > 2 || /역$/.test(n) ? stops.get(n + x) || [] : [])).filter(fit).sort((u, v) => extra(u) - extra(v));
  if (!C.length) return null; const s = C[0], id = 'S' + s.id; if (!byId.has(id)) { byId.set(id, { id, name: clean(q.name), lat: s.lat, lon: s.lon }); } return byId.get(id);
}
const AIR = /공항/, air = t => AIR.test(t.id), kindOf = (a, b, k, seen) => air(a) || air(b) ? 'airport' : k || seen;
const pairs = new Map(), pk = (a, b) => a.id < b.id ? a.id + '|' + b.id : b.id + '|' + a.id, miss = new Map(); let same = 0;
for (const p of pages) for (const r of p.rows) {
  const side = q => q.link && link(q.link) || null; let a = side(r.a), b = side(r.b);
  if (!a && !b) { if (p.own && !r.a.link && named(r.a.name) === p.own) a = p.own; else if (p.own && !r.b.link && named(r.b.name) === p.own) b = p.own; }
  if (!a) a = b && b !== p.own && p.own && !r.a.link ? named(r.a.name) || p.own : named(r.a.name, b); if (!b) b = a !== p.own && p.own && !r.b.link ? named(r.b.name) || p.own : named(r.b.name, a);
  // 끝을 못 찾으면 자리를 아는 마지막 경유지까지만 간다
  const V = [...r.via]; if (a && !b) while (V.length && !b) { const q = V.pop(); b = q.link && link(q.link) || named(q.name, a); }
  if (!a || !b || a === b || km(a, b) < 9) { if (!a || !b) { const n = (a ? r.b : r.a); miss.set(n.name, (miss.get(n.name) || 0) + 1); } else same++; continue; }
  const S = [a]; for (const q of V) { const s = between(q, S.at(-1), b); if (s && !S.includes(s) && km(S.at(-1), s) > 1.5) S.push(s); } S.push(b);
  // 청주여객터미널 (41941497) uses the former name 북부정류장 for
  // 청주대정류소 (42291540). The two namesakes near 점촌역 are in 문경.
  // Correct only the first via after matching the rest of the stop list.
  if (a.id === '청주여객터미널' && ['단양시외버스터미널', '점촌시외버스터미널'].includes(b.id) &&
      ['STSB359000010', 'STSB359000009'].includes(S[1].id)) {
    S[1] = byId.get('청주대정류소');
  }
  const k = pk(a, b); if (!pairs.has(k)) pairs.set(k, []); pairs.get(k).push({ page: p.title, S, r, kind: kindOf(a, b, r.kind, /고속버스터미널|센트럴/.test(p.title) ? 'highway' : 'intercity'), named: V.length, full: p.own === a || p.own === b });
}
const routes = [];
for (const L of pairs.values()) {
  // 두 터미널 문서에 다 있으면 시간을 더 적은 문서의 줄만 쓴다
  const score = q => (q.r.times ? 3 : 0) + (q.r.first ? 2 : 0) + (q.r.n ? 2 : 0) + (q.full ? 1 : 0), by = new Map(); for (const q of L) by.set(q.page, (by.get(q.page) || 0) + score(q));
  const page = [...by].sort((a, b) => b[1] - a[1])[0][0], seen = new Set();
  for (const q of L.filter(q => q.page === page)) { const k = q.S.map(s => s.id).join('>') + q.r.no; if (seen.has(k)) continue; seen.add(k); routes.push(q); }
}
const timed = routes.length;
// 행선지 목록에만 있는 곳: 하루 횟수를 모른다. 이미 지나는 노선이 있으면 뺀다
const linked = new Set(); for (const q of routes) for (let i = 0; i < q.S.length; i++) for (let j = i + 1; j < q.S.length; j++) linked.add(pk(q.S[i], q.S[j]));
for (const p of pages) if (p.own) for (const l of p.lists) { const t = l.to.link && link(l.to.link); if (!t || t === p.own || km(t, p.own) < 9 || linked.has(pk(t, p.own))) continue; linked.add(pk(t, p.own)); routes.push({ S: [p.own, t], r: { n: null }, kind: kindOf(p.own, t, l.kind, 'intercity'), named: 0, list: 1 }); }
const files = { highway: [], intercity: [], airport: [] };
// 공항버스 번호가 이미 시내버스 자료에 있으면(서울 6000번대) 뺀다
const have = new Set(); for (const d of fs.readdirSync(path.join(DIR, 'routes'))) for (const f of fs.readdirSync(path.join(DIR, 'routes', d))) for (const r of JSON.parse(fs.readFileSync(path.join(DIR, 'routes', d, f), 'utf8')).routes) if (r.kind === 'airport' || /^\d{4}$/.test(r.no)) have.add(r.no);
let dup = 0; const ids = new Map(), short = s => shorts.get(s) || s.name;
// Disambiguate after reconciling tables. A truncated via list must not
// produce another copy of the same service under a different terminal.
// Keep other cities' links to Boryeong and Hongseong unchanged.
function regionalEnd(q) {
  if (q.page === '경산시외버스정류장' && q.r.b.name === '대천' &&
      q.S.at(-1).id === '보령시외버스터미널' && q.S.at(-2).id === 'SDGB3660000700') {
    // Revision 42671161: only the row via Donggok is unambiguous.
    // Reuse the actual call on the Gyeongsan to Eonyang service.
    const end = byId.get('STSB366000464');
    if (!end || end.name !== '대천') throw Error('Check Cheongdo Daechon stop');
    return end;
  }
  if (q.page === '유스퀘어' && q.r.b.name === '광천' &&
      q.S.at(-1).id === '광천버스터미널 (홍성군)' && q.S.at(-2).id === 'SGSB330000033') {
    // Revision 43026999: after Seokgok this is Gwangcheon in Juam.
    const stop = stops.get(key('광천터미널'))?.find(s => s.id === 'GSB330000070');
    if (!stop) throw Error('Check Juam Gwangcheon stop');
    return { id: 'S' + stop.id, name: '광천', lat: stop.lat, lon: stop.lon };
  }
}

for (const q of routes) {
  if (q.r.no && have.has(q.r.no)) { dup++; continue; }
  const est = []; if (q.S.length - 2 < q.named || q.list) est.push('stops'); if (!q.r.n || q.r.gap) est.push('runs'); if (!q.r.first && !q.r.times) est.push('hours');
  const n = q.r.n || Math.max(3, Math.round(12 - km(q.S[0], q.S.at(-1)) / 40)), day = q.r.times || [q.r.first || '07:00', q.r.last || '20:00', Math.max(1, n)];
  const base = short(q.S[0]) + '~' + short(q.S.at(-1)), c = ids.get(base) || 0; ids.set(base, c + 1);
  // Preserve existing variant numbers, including the independent direct row.
  const end = regionalEnd(q);
  if (end) q.S[q.S.length - 1] = end;
  const label = end ? short(q.S[0]) + '~' + short(end) : base;
  files[q.kind].push({ id: label + (c ? '#' + (c + 1) : ''), no: q.r.no || '', one: q.r.one > 0 ? 1 : 0, S: q.r.one < 0 ? q.S.reverse() : q.S, day, est });
}
for (const [kind, R] of Object.entries(files)) {
  const at = new Map(), S = [], idx = s => { if (!at.has(s)) { at.set(s, S.length); S.push([s.id.startsWith('S') ? s.id : 'T:' + s.id, short(s), +s.lat.toFixed(5), +s.lon.toFixed(5)]); } return at.get(s); };
  const rows = R.sort((a, b) => a.id < b.id ? -1 : 1).map(r => ({ id: r.id, no: r.no, one: r.one, stops: r.S.map(idx), wd: r.day, est: r.est })), lines = a => a.map(v => '    ' + JSON.stringify(v)).join(',\n');
  const sources = [{ name: '한국어 위키백과 버스 터미널 문서(문서와 판 번호: data/bus/coach/pages.tsv)', license: 'CC BY-SA 4.0', url: 'https://ko.wikipedia.org/wiki/분류:대한민국의_버스_터미널', date: DATE, for: '노선, 경유지, 횟수, 시간' }, { name: '국토교통부 전국 버스정류장 위치정보', license: '이용허락범위 제한 없음', url: 'https://www.data.go.kr/data/15067528/fileData.do', date: DATE, for: '터미널과 정류장 자리' }];
  fs.writeFileSync(path.join(OUT, kind + '.json'), `{\n  "kind": "${kind}",\n  "sources": [\n${lines(sources)}\n  ],\n  "stops": [\n${lines(S)}\n  ],\n  "routes": [\n${lines(rows)}\n  ]\n}\n`);
  console.log(kind, '노선', rows.length, '정류장', S.length, '횟수 추정', rows.filter(r => r.est.includes('runs')).length);
}
console.log(`표 ${timed}, 목록 ${routes.length - timed}, 겹치는 번호 ${dup}, 너무 가까움 ${same}`);
if (process.argv.includes('--miss')) console.log([...miss].sort((a, b) => b[1] - a[1]).slice(0, 150).map(e => e.join(':')).join(' | '));
