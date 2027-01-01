#!/usr/bin/env node
// 서울특별시: 시가 면허를 준 시내, 마을, 광역, 심야, 공항, 맞춤, 동행, 자율주행 버스 모두 (방법은 data/bus/README.md)
// 정류장 차례와 자리는 OA-1095, 첫차와 막차는 OA-15066, 하루 횟수는 교통카드로 센 실제 운행(OA-21220, 한 주)이다.
// 다른 주로 바꾸려면 WEEK의 파일 번호와 날짜를 함께 고친다.
// 먼저: node scripts/bus/get.mjs seoul:OA-1095:2:61 seoul:OA-15066:1:75 seoul:OA-21220:3:261221
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { RAW, clean, hhmm, key, minutes, writeCity } from '../lib.mjs';

const WEEK = { file: 'OA-21220-261221.zip', wd: ['20261207', '20261208', '20261209', '20261210', '20261211'], sat: ['20261212'], sun: ['20261213'] };
/** zip과 xlsx 안의 파일 → Map(이름 → 내용) */
function unzip(f) {
  const b = fs.readFileSync(path.join(RAW, f)), out = new Map(), end = b.lastIndexOf('PK\x05\x06', undefined, 'latin1');
  for (let p = b.readUInt32LE(end + 16), n = b.readUInt16LE(end + 10); n--;) {
    const len = b.readUInt32LE(p + 20), nl = b.readUInt16LE(p + 28), at = b.readUInt32LE(p + 42), from = at + 30 + b.readUInt16LE(at + 26) + b.readUInt16LE(at + 28), raw = b.subarray(from, from + len);
    out.set(b.toString('utf8', p + 46, p + 46 + nl), b.readUInt16LE(p + 10) ? zlib.inflateRawSync(raw) : raw);
    p += 46 + nl + b.readUInt16LE(p + 30) + b.readUInt16LE(p + 32);
  }
  return out;
}
/** xlsx → 시트마다 [{ 칸 이름: 글자 }] */
function sheets(f) {
  const Z = unzip(f), un = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(n)).replace(/&amp;/g, '&');
  const text = s => un([...s.replace(/<rPh[\s\S]*?<\/rPh>/g, '').matchAll(/<t(?: [^>]*)?>([^<]*)<\/t>/g)].map(m => m[1]).join(''));
  const S = [...(Z.get('xl/sharedStrings.xml')?.toString('utf8') || '').matchAll(/<si>([\s\S]*?)<\/si>/g)].map(m => text(m[1]));
  return [...Z.keys()].filter(k => /^xl\/worksheets\/sheet\d+\.xml$/.test(k)).sort((a, b) => a.match(/\d+/)[0] - b.match(/\d+/)[0]).map(k => {
    const rows = [...Z.get(k).toString('utf8').matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)].map(m => {
      const r = {};
      for (const [, attr, body = ''] of m[1].matchAll(/<c ([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) { const v = /<v>([^<]*)/.exec(body)?.[1]; r[/r="([A-Z]+)/.exec(attr)[1]] = /t="s"/.test(attr) ? S[+v] : /t="inlineStr"/.test(attr) ? text(body) : un(v ?? ''); }
      return r;
    });
    const head = Object.entries(rows.shift());
    return rows.map(r => Object.fromEntries(head.map(([c, h]) => [h, r[c] ?? ''])));
  });
}
const mid = a => { const s = [...a].sort((x, y) => x - y), n = s.length >> 1; return !s.length ? 0 : s.length % 2 ? s[n] : (s[n - 1] + s[n]) / 2; };

// 카드 단말기가 센 운행: 노선 → 날짜 → 정류장마다 횟수. 정류장 대부분이 같은 값이라 가운데 값을 그날 횟수로 본다
const RUN = new Map();
for (const line of new TextDecoder('euc-kr').decode([...unzip(WEEK.file).values()][0]).split('\n').slice(1)) {
  const c = line.replace(/["\r]/g, '').split(','); if (c.length < 29) continue;
  if (!RUN.has(c[1])) RUN.set(c[1], new Map());
  const D = RUN.get(c[1]); if (!D.has(c[0])) D.set(c[0], []);
  D.get(c[0]).push(+c[3] || 0);
}
const runs = (id, days) => Math.round(mid(days.map(d => RUN.get(id)?.get(d)).filter(Boolean).map(mid)));

const INFO = sheets('OA-15066-75.xlsx').map(s => { const m = new Map(); for (const r of s) if (!m.has(r['노선번호'])) m.set(r['노선번호'], r); return m; });
// 시의 표에 잘못 적힌 첫차: 카드 기록의 시간대별 횟수가 평일과 같아 평일 첫차로 고치고 추정으로 적는다
const TYPO = { 1132: '일요일 23:50', 6020: '일요일 01:00' };
const KIND = { 간선: 'city', 지선: 'city', 마을: 'village', 광역: 'metro', 순환: 'loop', 공항: 'airport', '': 'night' };
// 버스가 서지 않는 고속도로와 다리 위의 지나는 점
const PASS = /\(가상\)|^(북인천IC|영종대교|공항입구JC|신공항TG|노오지TG\.노오지분기점JC)$/;
const L = new Map(), routes = [], out = [];
for (const r of sheets('OA-1095-61.xlsx')[0]) { if (!L.has(r.ROUTE_ID)) L.set(r.ROUTE_ID, []); L.get(r.ROUTE_ID).push(r); }
const far = (a, b) => Math.hypot((a.lon - b.lon) * 88, (a.lat - b.lat) * 111);
for (const [id, rows] of L) {
  const no = rows[0]['노선명'], [w, a, u] = INFO.map(m => m.get(no)), kind = KIND[w?.['유형']];
  if (!kind || no.includes('테스트')) { out.push(`${no}(${w?.['유형'] ?? '정보 없음'})`); continue; } // 한강버스(배), 시험 노선
  const stops = rows.sort((x, y) => x['순번'] - y['순번']).filter(r => !PASS.test(r['정류소명'])).map(r => ({ id: r.NODE_ID, name: r['정류소명'], lat: +r['Y좌표'], lon: +r['X좌표'] })).filter((s, i, A) => s.id !== A[i - 1]?.id);
  const est = new Set(), day = (r, days) => {
    let n = runs(id, days), f = hhmm(r['첫차시간']), t = hhmm(r['막차시간']), gap = +r['배차간격'];
    if (kind === 'night' && f < '05:00') f = `24${f.slice(2)}`; // 자정에 나서는 심야버스는 전날 밤의 운행이다
    if (minutes(t) < minutes(f)) t = `${+t.slice(0, 2) + 24}${t.slice(2)}`;
    if (!n && !RUN.has(id) && gap && /A\d+$/.test(no)) { n = Math.floor((minutes(t) - minutes(f)) / gap) + 1; est.add('runs'); } // 카드 기록이 없는 자율주행 노선은 배차간격으로. 다른 노선은 기록이 없으면 쉬는 노선이다(8002는 10월에도 기록이 없음)
    return [f, t, n];
  };
  const D = [day(w, WEEK.wd), day(a, WEEK.sat), day(u, WEEK.sun)];
  if (TYPO[no] === `일요일 ${D[2][0]}`) { D[2][0] = D[0][0]; est.add('hours'); }
  if (!D.some(d => d[2])) { out.push(`${no}(운행 없음)`); continue; }
  if (D.some(d => d[2] > 1 && d[0] === d[1])) console.log('시각이 이상한 노선', no, JSON.stringify(D));
  // 돌아서는 자리: 종점 이름의 정류장 중 기점에서 먼 첫 곳, 없으면 기점에서 가장 먼 곳. 한쪽으로만 가는 노선은 없음
  const d = stops.map(s => far(s, stops[0])), top = Math.max(...d), end = key(w['종점명']), named = stops.findIndex((s, i) => d[i] > top * .6 && end && (key(s.name).includes(end) || end.includes(key(s.name))));
  const turn = d.at(-1) > top * .5 ? 0 : named > 0 ? named : d.indexOf(top);
  routes.push({ id, no, kind, from: clean(w['기점명']), to: clean(w['종점명']), ...(turn > 0 && turn < stops.length - 1 && { turn }), stops, wd: D[0], sat: D[1], sun: D[2], ...(est.size && { est: [...est] }) });
}
routes.sort((a, b) => a.no < b.no ? -1 : a.no > b.no ? 1 : a.id - b.id);
writeCity('seoul', 'seoul', {
  city: '서울특별시',
  sources: [['서울시 버스노선별 정류소 정보', 'OA-1095', '2026-11-02', '노선, 정류장 차례와 자리'], ['서울시 버스노선 기본정보', 'OA-15066', '2026-11-02', '기점, 종점, 요일별 첫차와 막차'], ['서울시 노선별 정류장별 버스 운행횟수', 'OA-21220', '2026-12-13', '평일, 토요일, 일요일 하루 횟수(12월 7일부터 13일까지 실제 운행)']]
    .map(([name, oa, date, use]) => ({ name, license: '이용허락범위 제한 없음', url: `https://data.seoul.go.kr/dataList/${oa}/F/1/datasetView.do`, date, for: use })),
  routes,
});
console.log('뺀 노선', out.length, out.join(', '));
console.log('추정이 섞인 노선', routes.filter(r => r.est).map(r => r.no + ' ' + r.est).join(', '));
