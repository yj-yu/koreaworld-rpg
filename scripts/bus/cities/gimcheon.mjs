#!/usr/bin/env node
// 경북 김천시: 시가 공개한 계통별 기점, 경유지, 종점, 횟수, 출발 시각. 경유지 사이 정류장은 길을 따라 채운 추정 (data/bus/README.md)
// 먼저: node scripts/bus/get.mjs 15091884 15160436
import { exactOrigin } from './three-calls.mjs';
import { hhmm, readRaw, writeCity } from '../lib.mjs';
import { STOPS, portal, viaFiller } from './gyeongbuk-lib.mjs';

const ALIAS = { 터미널: '김천버스터미널', ktx: 'KTX김천구미역', KTX: 'KTX김천구미역', KTX역: 'KTX김천구미역', '(로제니아)KTX역(로제니아)': 'KTX김천구미역', 시청: '김천시청', 현대A: '현대아파트', 코아루A: '코아루아파트', 동보A: '동보아파트', 대홍A: '대홍아파트', 한일여중고: '한일여자중고등학교', 한일여고: '한일여자중고등학교', 군자동: '군자동종점', 시민탑: '김천역' };
const extra = readRaw('15160436').map(r => ({ id: 'GC' + r['정류장 아이디'], name: r['정류장명'], lat: +r['위도'], lon: +r['경도'] })).filter(s => s.lat > 35 && s.lon > 127);
const F = viaFiller([35.8, 36.35, 127.8, 128.45], '김천', { alias: ALIAS, max: 25e3, gap: 12e3, extra }), G = new Map(), routes = [], n = {};
for (const r of readRaw('15091884')) {
  const via = [r['기점'], ...r['경유지'].split(/[,\s]+/), r['종점']].map(s => s.trim()).filter(Boolean), k = r['계통번호'] + '|' + via.join('>');
  if (!G.has(k)) G.set(k, { no: r['계통번호'], via, runs: 0, T: new Set() });
  const g = G.get(k); g.runs = Math.max(g.runs, +r['횟수'] || 0); for (const [h, v] of Object.entries(r)) if (/^기점\s*출발/.test(h) && hhmm(v)) g.T.add(hhmm(v));
}
for (const { no, via, runs, T } of G.values()) {
  const S = F(via), t = [...T].sort(); if (!S || !t.length) continue;
  n[no] = (n[no] || 0) + 1;
  // Keep all three times when the published count agrees. An incomplete
  // list or a contradictory count does not confirm the middle departure.
  const exact = t.length === 3
    ? runs === 3 && exactOrigin('gimcheon', via[0], S[0])
    : t.length > 3 && t.length >= runs;
  routes.push({ id: no + (n[no] > 1 ? '_' + n[no] : ''), no: /^(순환|공단)/.test(no) ? no : no.replace(/^\D+/, '') || no, kind: /^순환/.test(no) ? 'loop' : 'city', from: S[0].name, to: S.at(-1).name, stops: S, wd: exact ? t : [t[0], t.at(-1), Math.max(runs, t.length)], est: ['stops'] });
}
writeCity('gyeongbuk', 'gimcheon', { city: '경북 김천시', sources: [portal(15091884, '경상북도 김천시_버스노선정보', '2026-12-17', '기점, 경유지, 종점, 횟수, 출발 시각. 경유지 사이 정류장은 길을 따라 추정'), portal(15160436, '경상북도 김천시_버스 정류소 위치 정보', '2026-07-21', '정류장 이름과 위치'), STOPS], routes });
F.report();
