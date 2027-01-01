#!/usr/bin/env node
// 충북 충주시: 정류장 차례 파일은 없지만 하루치 버스 운행기록(노드 순번과 자리)이 있어, 버스가 '도착'한 자리마다 가장 가까운 정류장을 순번대로 잇는다.
// 기록이 빠진 구간과 기록이 없는 노선은 길을 따라 채운다(노선 파일의 거리와 15% 안에서 맞을 때만). 시각은 버스시간표 파일(앞 5000줄만 공개되어 노선의 일부)
// 먼저: node scripts/bus/get.mjs 15131475 15131478 15131482 15121713
import { clean, hhmm, minutes, readRaw, writeCity } from '../lib.mjs';
import { fill, graphOf } from '../path.mjs';
import { turnOf } from './along.mjs';

const S = new Map(readRaw('15121713').map(r => [r['정류장순번'], { id: 'CHB' + r['정류장순번'], name: r['정류장명'].replace(/\((종점방향|시내방향|시외방향|시작|끝|종점)\)/g, '').trim(), lat: +r['위도'], lon: +r['경도'] }])), all = [...S.values()].filter(s => !/^가상/.test(s.name));
const D = (a, b) => Math.hypot((a.lat - b.lat) * 111e3, (a.lon - b.lon) * 88.7e3);
const time = new Map(), log = new Map();
for (const r of readRaw('15131478')) { const k = r['노선아이디'], t = hhmm(r['출발시간']); if (!t) continue; if (!time.has(k)) time.set(k, new Set()); time.get(k).add(t); }
for (const r of readRaw('15131482')) {
  if (r['이벤트구분'] === '통과') continue; const k = r['노선아이디'], n = +r['현재노드순번'], lat = +r['위도'], lon = +r['경도']; if (!(lat > 36)) continue;
  if (!log.has(k)) log.set(k, { at: new Map(), trips: new Set() });
  const g = log.get(k); g.trips.add(r['배차아이디'] + ':' + r['배차순번'] + ':' + r['차량아이디']); if (!g.at.has(n)) g.at.set(n, []); g.at.get(n).push({ lat, lon, dir: +r['방향'] });
}
const med = a => a.sort((x, y) => x - y)[a.length >> 1];
/** 기록에서 정류장 차례 [{ n, s }] */
function track(g) {
  const out = [];
  for (const [n, L] of [...g.at].sort((a, b) => a[0] - b[0])) {
    const p = { lat: med(L.map(q => q.lat)), lon: med(L.map(q => q.lon)) }, h = L[0].dir * Math.PI / 180;
    const c = all.map(s => { const e = (s.lon - p.lon) * 88.7e3, m = (s.lat - p.lat) * 111e3, right = e * Math.cos(h) - m * Math.sin(h); return [Math.hypot(e, m) + (right < -6 ? 25 : 0), s]; }).sort((a, b) => a[0] - b[0])[0];
    if (c[0] < 75 && c[1] !== out.at(-1)?.s) out.push({ n, s: c[1] });
  }
  return out;
}
const G = graphOf(all), routes = [], lost = []; let filled = 0;
const km = L => L.reduce((s, q, i) => i ? s + D(L[i - 1], q) : 0, 0) / 1000;
for (const r of readRaw('15131475')) {
  const id = r['노선아이디'], g = log.get(id), t = time.get(id), a = S.get(r['시작정류장아이디']), b = S.get(r['종료정류장아이디']), len = +r['총경로거리'] / 1000, no = clean(r['노선명']);
  if (!g && !t) { lost.push(no); continue; }
  let stops, est = [];
  if (g && g.at.size > 3) {
    const L = track(g); let seq = [a, ...L.map(q => q.s), b].filter((s, i, o) => s !== o[i - 1]);
    // 기록이 끊긴 곳(정류장 사이 1.5 km 넘게)은 길로 채운다
    const o = [seq[0]]; for (const s of seq.slice(1)) { if (D(o.at(-1), s) > 1500) { const f = fill(G, [o.at(-1), s], all); if (f.stops.length > 2) { est = ['stops']; filled++; } o.push(...f.stops.slice(1)); } else o.push(s); }
    stops = o;
    if (km(stops) * 1.2 < len * .7 || km(stops) > len * 1.3) { stops = null; }
  }
  if (!stops) { // 기점과 종점 사이를 길로 잇고, 거리가 맞을 때만 쓴다
    if (a === b) { lost.push(no); continue; }
    const f = fill(G, [a, b], all); if (f.miss.length || Math.abs(f.km / len - 1) > .15) { lost.push(no); continue; }
    stops = f.stops; est = ['stops'];
  }
  stops = stops.filter((s, i, o) => s !== o[i - 1]); if (stops.length < 2 || stops.some((q, i) => i && D(stops[i - 1], q) > 11e3)) { lost.push(no); continue; }
  const turn = a === b || D(a, b) < 800 ? turnOf(stops) : 0;
  const wd = t ? [...t].sort().filter((v, i, o) => !i || minutes(v) - minutes(o[i - 1]) > 3) : ['07:00', '19:00', Math.max(1, Math.min(20, g.trips.size))];
  if (!t) { est.push('hours'); if (wd[2] === 1) { wd[0] = wd[1] = String(7 + +id % 12).padStart(2, '0') + ':00'; /* 한 번뿐인 갈래가 한 시각에 몰리지 않게 */ } }
  routes.push({ id, no, kind: 'city', from: a.name, to: (turn ? stops[turn] : b).name, ...(turn > 0 && turn < stops.length - 1 && { turn }), stops, wd, ...(est.length && { est }) });
}
const src = (n, name, date, what) => ({ name: '충청북도 충주시_' + name, license: '이용허락범위 제한 없음', url: `https://www.data.go.kr/data/${n}/fileData.do`, date, for: what });
writeCity('chungcheong', 'chungju', { city: '충청북도 충주시', sources: [src(15131475, '버스노선', '2026-07-31', '노선 번호, 기점과 종점, 거리'), src(15131478, '버스시간표', '2026-08-31', '출발 시각'), src(15131482, '버스운행정보', '2026-02-01', '정류장 순서(하루 운행기록에서 얻음)과 하루 횟수'), src(15121713, '정류장 정보', '2026-08-31', '정류장 이름과 위치')], routes });
const has = new Set(routes.map(r => r.no));
console.log('길로 채운 구간', filled, '| 넣지 못한 갈래', lost.length, '| 갈래가 하나도 없는 번호', [...new Set(lost)].filter(n => !has.has(n)).join(', '));
