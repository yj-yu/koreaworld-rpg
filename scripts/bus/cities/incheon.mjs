#!/usr/bin/env node
// 인천광역시(강화, 옹진 포함): 시가 공개한 정류장 순서, 노선 정보, 광역버스 시간. 시내버스 시간과 횟수. 표에 없는 노선만 차량 수와 운행 시간으로 추정
// 먼저: node scripts/bus/get.mjs 15048265 15173116 15045237 15117308 15173100 15116325
// 그리고 시내버스 노선현황(2026-07-31, 공공누리 제1유형. 8월부터는 제3유형 변경금지라 쓰지 않는다)을 받는다:
//   curl -o raw/bus/incheon-3084740.xlsx 'https://www.incheon.go.kr/comm/getFile?srvcId=BBSTY1&upperNo=3084740&fileTy=ATTACH&fileNo=1'
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { RAW, clean, hhmm, key, minutes, nationalStops, readRaw, writeCity } from '../lib.mjs';

const N = new Map(nationalStops().map(s => [s.id, s])), PASS = /미정차|미경유|시흥영업소|\(경유\)|\(가상\)/; // 서지 않고 지나는 자리
// 전국 목록의 인천 번호는 ICB + 번호 또는 ICB + (번호 + 2억). 없는 곳은 인천 버스정보시스템의 좌표를 쓴다
// 중부원점 평면 좌표(X 200000, Y 500000) → 위도, 경도 (GRS80)
function tm(X, Y) {
  const a = 6378137, f = 1 / 298.257222101, e = f * (2 - f), D = Math.PI / 180, arc = p => a * ((1 - e / 4 - 3 * e * e / 64) * p - (3 * e / 8 + 3 * e * e / 32) * Math.sin(2 * p) + 15 * e * e / 256 * Math.sin(4 * p));
  const M = arc(38 * D) + Y - 5e5; let p = 38 * D; for (let i = 0; i < 8; i++) p += (M - arc(p)) / (a * (1 - e));
  const s = Math.sin(p), c = Math.cos(p), t = Math.tan(p), n = a / Math.sqrt(1 - e * s * s), r = a * (1 - e) / (1 - e * s * s) ** 1.5, d = (X - 2e5) / n, C = e / (1 - e) * c * c;
  return { lat: (p - n * t / r * (d * d / 2 - (5 + 3 * t * t + 10 * C) * d ** 4 / 24)) / D, lon: 127 + (d - (1 + 2 * t * t + C) * d ** 3 / 6) / c / D };
}
const xy = new Map(), far = (a, b) => Math.hypot(a.lat - b.lat, (a.lon - b.lon) * .79) * 111e3;
// 노드현황은 옛 측지계(베셀)라 북으로 303 m, 동으로 68 m 밀어야 한다. 전국 목록과 겹치는 4,038곳에서 잰 값(95 %가 20 m 안)
for (const r of readRaw('15117308')) if (+r['X좌표']) { const p = tm(+r['X좌표'], +r['Y좌표']); xy.set(r['노드아이디'], { lat: p.lat + 303 / 111e3, lon: p.lon + 68 / 88e3 }); }
// 관외 정류소는 새 측지계. 서울 쪽은 경도와 위도로 적혀 있다
for (const r of readRaw('15173100')) { const X = +r['X좌표'], Y = +r['Y좌표']; if (X) xy.set(r['정류소ID'], X < 180 ? { lat: Y, lon: X } : tm(X, Y)); }
let moved = 0;
function official(id) {
  const L = ['ICB' + id, 'ICB' + (+id + 2e8), 'GGB' + id, 'SEB' + id].map(k => N.get(k)).filter(Boolean), p = xy.get(id), s = p ? L.find(s => far(s, p) < 600) : L[0];
  if (L.length && !s) moved++; // 번호만 같고 다른 곳
  return s;
}

const info = new Map(readRaw('15173116').map(r => [r['노선ID'], r])), seq = new Map(), lost = new Set(), at = new Map();
// 엑셀이 날짜로 바꾼 번호(01월 24일, Jan-65)는 노선 정보 파일의 이름으로 되살린다
const express = new Map(readRaw('15045237').map(r => [r['노선번호'] === 'Jan-77' ? '6777-1' : r['노선번호'], r]));
for (const r of readRaw('15048265')) {
  if (PASS.test(r['정류소명'])) continue;
  const id = r['정류소아이디'];
  if (!at.has(id)) { const s = official(id), p = xy.get(id); at.set(id, s ? { ...s, name: clean(r['정류소명']) } : p ? { id: 'IC' + id, name: clean(r['정류소명']), ...p } : null); }
  if (!at.get(id)) { lost.add(r['정류소명']); continue; }
  if (!seq.has(r['노선아이디'])) seq.set(r['노선아이디'], []);
  seq.get(r['노선아이디']).push({ s: at.get(id), n: +r['순번'], down: r['상_하행'] === '하행' });
}
const kindOf = no => /강화|행$|북도|신시모도/.test(no) ? 'rural' : /^N\d/.test(no) ? 'night' : /^677/.test(no) ? 'airport' : express.has(no) ? 'metro' : /^순환/.test(no) ? 'loop' : /^급행|^30\d|^3[123]0$|^7700$/.test(no) ? 'express' : /e음|^계양|^영종|^연수|^무의|^대곡/.test(no) ? 'village' : 'city';
// 연수구를 지나는 노선은 구청 파일에 첫차, 막차, 배차간격이 있다(번호는 06-01이나 Jan-65로 깨져 있다)
const yeonsu = new Map(readRaw('15116325').map(r => [r['노선번호'].replace(/^Jan-(\d+)$/, '$1-1').replace(/^0(\d)-0?(\d)$/, '$1-$2'), r]));
// 시내버스 노선현황 엑셀: 번호 → { type, wd }
const table = new Map();
{
  const cat = f => execFileSync('unzip', ['-p', path.join(RAW, 'incheon-3084740.xlsx'), f], { maxBuffer: 1 << 28 }).toString('utf8');
  const text = x => [...x.matchAll(/<t(?: [^>]*)?>([^<]*)<\/t>/g)].map(m => m[1]).join('').replace(/&#10;|_x000a_/gi, '\n').replace(/&amp;/g, '&');
  const shared = [...cat('xl/sharedStrings.xml').replace(/<rPh[\s\S]*?<\/rPh>/g, '').matchAll(/<si>([\s\S]*?)<\/si>/g)].map(m => text(m[1]));
  for (const [, row] of cat('xl/worksheets/sheet2.xml').matchAll(/<row [^>]*>([\s\S]*?)<\/row>/g)) {
    const c = {}; for (const [, col, attr, v] of row.matchAll(/<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) { const n = /<v>([^<]*)/.exec(v || '')?.[1]; c[col] = n == null ? '' : /t="s"/.test(attr) ? shared[+n] : n; }
    // 시각이 엑셀 숫자(하루 = 1)로 든 칸도 있다. 칸 안의 첫 줄이 기점, 둘째 줄이 종점
    const time = v => /^[\d.]+$/.test(v || '') ? hhmm(Math.floor(v * 24 + 1e-6) + ':' + String(Math.round(v * 1440) % 60).padStart(2, '0')) : hhmm((v || '').trim().split(/\s+/)[0]);
    const a = time(c.G); let b = c.H?.trim() === '-' ? a : time(c.H); // 하루 한 번 다니는 노선은 막차가 '-'
     const n = Math.round(+c.L);
    if (!c.B || !a || !b || !n) { if (c.B && c.C) console.log('시간표에서 읽지 못한 줄', JSON.stringify([c.B, c.G, c.H, c.L])); continue; }
    if (minutes(b) < minutes(a)) b = String(+b.slice(0, 2) + 24).padStart(2, '0') + b.slice(2);
    table.set(clean(c.B).replace(/번$|\(구.*| /g, ''), { type: clean(c.A), wd: [a, b, n] });
  }
}
const routes = [], skip = [], used = new Set(), guess = [];
for (const [id, Q] of seq) {
  const h = info.get(id), L = Q.sort((a, b) => a.n - b.n).filter((q, i, a) => !i || q.s !== a[i - 1].s), no = clean(h['노선번호'].replace('(구)', ''));
  // 앞뒤 정류장에서 15 km 넘게 튀는 자리는 번호를 잘못 적은 것: 가까이에 같은 이름이 있으면 그곳으로 바꾼다
  L.forEach((q, i) => {
    const a = L[i - 1]?.s, b = L[i + 1]?.s; if (!a || !b || far(a, q.s) < 15e3 || far(b, q.s) < 15e3 || far(a, b) > 5e3) return;
    const s = nationalStops().find(s => key(s.name) === key(q.s.name) && far(s, a) < 3e3); if (s) { console.log(`${no} ${q.s.name}: ${q.s.id} 대신 ${s.id}`); q.s = s; }
  });
  if (h['노선폐지여부'] === 'Y' || L.length < 2) { skip.push(no); continue; }
  // 다리나 고속도로를 길게 타는 구간이 있으면 좌석, 급행으로 본다
  const leg = Math.max(...L.map((q, i) => i ? far(q.s, L[i - 1].s) : 0));
  let kind = kindOf(no);
  if (kind === 'village' && leg > 5.5e3) kind = 'city';
  if (/city|rural|loop/.test(kind) && leg > (kind === 'rural' ? 19e3 : 11.5e3)) kind = 'express';
  const turn = L.findIndex(q => q.down), e = express.get(no);
  const y = yeonsu.get(no); let wd, est;
  const q = table.get(no); if (q) used.add(q);
  if (q) wd = q.wd;
  else if (e) wd = [hhmm(e['기점첫차시간']), hhmm(e['기점막차시간']), Math.round(+e['인가운행횟수'])];
  else if (y) {
    const [a, b = a] = y['배차간격'].split(/[-~]/).map(Number), t = hhmm(y['첫차']), u = hhmm(y['막차']);
    wd = [t, u, Math.max(1, Math.round((minutes(u) - minutes(t)) / ((a + b) / 2)) + 1)];
  } else {
    // 광역버스 35개에서 재면 한 대가 하루에 (1050분 / 한 바퀴 시간)번 돈다. 그만큼 돌리고, 시각은 시내버스의 흔한 값
    const buses = Math.max(1, +h['면허댓수'] - +h['예비댓수']), lap = +h['운행시간'] || 90;
    wd = kind === 'night' ? ['23:30', '27:00', Math.max(2, Math.round(buses * 210 / lap))] : [...(kind === 'rural' ? ['06:30', '20:30'] : ['05:00', '22:50']), Math.max(1, Math.round(buses * (kind === 'rural' ? 840 : 1050) / lap))];
    est = ['runs', 'hours']; guess.push(no);
  }
  routes.push({ id, no: no.replace('(강화)', ''), kind, from: L[0].s.name, to: (turn > 0 ? L[turn - 1] : L.at(-1)).s.name, ...(turn > 0 && { turn }), stops: L.map(q => q.s), wd, ...(est && { est }) });
}
const src = (n, name, date, what) => ({ name: '인천광역시' + (name.startsWith('연수구') ? ' ' : '_') + name, license: '이용허락범위 제한 없음', url: `https://www.data.go.kr/data/${n}/fileData.do`, date, for: what });
writeCity('gyeonggi-north', 'incheon', {
  city: '인천광역시',
  sources: [src(15048265, '버스노선별 정류장 현황', '2026-06-30', '정류장 순서'), src(15173116, '버스운송관리지원_노선 정보', '2026-10-17', '노선 번호, 차량 수와 한 바퀴 시간(횟수 추정)'), src(15045237, '광역버스 노선 현황', '2026-02-28', '광역버스의 첫차, 막차, 하루 횟수'), { name: '인천시 시내버스 노선현황(2026. 7. 31. 기준)', license: '공공누리 제1유형(출처표시)', url: 'https://www.incheon.go.kr/traffic/TR060002/3084740', date: '2026-07-31', for: '시내버스의 첫차, 막차, 하루 횟수' }, src(15116325, '연수구_버스노선 정보', '2026-05-27', '연수구를 지나는 노선의 첫차, 막차, 배차간격'), src(15117308, '버스정보관리시스템 노드현황', '2026-09-09', '전국 목록에 없는 정류장 위치'), src(15173100, '버스운송관리지원_관외 정류소', '2026-10-17', '전국 목록에 없는 정류장 위치')],
  routes,
});
console.log('좌표 파일과 600 m 넘게 달라 좌표 파일을 따른 정류장', moved);
if (lost.size) console.log('자리를 모르는 정류장', lost.size, [...lost].join(', '));
console.log('시간을 추정한 노선', guess.length, guess.join(', ')); console.log('시간표에만 있는 노선', [...table].filter(([, q]) => !used.has(q)).map(([k, q]) => `${k}(${q.type})`).join(', '));
if (skip.length) console.log('뺀 노선', skip.join(', '));
