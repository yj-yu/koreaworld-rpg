#!/usr/bin/env node
// 경북 포항시: 시가 공개한 노선별 승강장 순서 (data/bus/README.md). 시각과 횟수는 자료에 없어 노선 종류로 추정한다
// 먼저: node scripts/bus/get.mjs 3034960
import { readRaw, writeCity } from '../lib.mjs';
import { STOPS, chain, hm, hours, names, portal, tidy } from './gyeongbuk-lib.mjs';

// 번호 하나의 하루 횟수 추정: 시내 순환과 간선은 15~25분마다, 좌석과 읍면 간선은 30~60분마다, 마을은 하루 12회
const RUNS = no => /^1[123]\d$/.test(no) ? 48 : /^(20|21|30)\d$/.test(no) ? 56 : /^(600|700|900)$/.test(no) ? 34 : /^(5000|9000)$/.test(no) ? 18 : /^(800|양덕|용흥|창포)$/.test(no) ? 24 : /^77\d$/.test(no) ? 10 : 12;
const M = names([35.75, 36.35, 128.95, 129.65], '포항'), G = new Map(), lost = new Map(), routes = [];
for (const r of readRaw('3034960')) {
  if (/임시노선|DRT/.test(r['노선명'])) continue;
  const k = r['노선명'] + '|' + r['노선상세']; if (!G.has(k)) G.set(k, { no: r['노선명'], name: r['노선상세'], L: [] }); G.get(k).L.push(r);
}
const many = {}, seen = {}; for (const { no } of G.values()) many[no] = (many[no] || 0) + 1;
for (const { no, name, L } of G.values()) {
  L.sort((a, b) => a['승강장순번'] - b['승강장순번']);
  const c = chain(L.map(r => r['승강장명칭']), M); for (const n of c.lost) lost.set(n, (lost.get(n) || 0) + 1);
  const S = tidy(c.stops, 8e3), k = seen[no] = (seen[no] ?? -1) + 1; if (S.length < 2) continue;
  const d = L.findIndex((r, i) => i && r['상하행'] === '하행' && L[i - 1]['상하행'] === '상행'), turn = d > 0 ? S.indexOf(c.stops[c.at.slice(d).find(i => i >= 0)]) : 0;
  // 이름에 'N회'라고 적힌 노선은 그 회차 하나다
  const one = /^(\d)(?: (\d))?회 /.exec(name), basic = /기본/.test(name), all = RUNS(no), n = one ? (one[2] ? 2 : 1) : Math.max(1, basic ? Math.round(all * (many[no] > 1 ? .7 : 1)) : Math.floor(all / many[no]) + (k < all % many[no] ? 1 : 0));
  let h = hours(n, n < 6 ? 180 : Math.round(960 / n)); if (one) { const a = 390 + (one[1] - 1) * 130; h = [hm(a), hm(one[2] ? 390 + (one[2] - 1) * 130 : a), n]; } else if (n < 6) { const s = k * 37 % 240, f = v => hm(+v.slice(0, 2) * 60 + +v.slice(3) + s); h = [f(h[0]), f(h[1]), n]; }
  routes.push({ id: no + '-' + (k + 1), no, kind: /^1[123]\d$/.test(no) ? 'loop' : /000$/.test(no) ? 'express' : /^\d+$/.test(no) ? 'city' : /희망/.test(no) ? 'rural' : 'village', from: S[0].name, to: S.at(-1).name, ...(turn > 0 && { turn }), stops: S, wd: h, est: ['runs', 'hours'] });
}
writeCity('gyeongbuk', 'pohang', { city: '경북 포항시', sources: [portal(3034960, '경상북도 포항시_시내버스 노선정보', '2026-05-12', '승강장 순서와 기점, 종점. 하루 횟수와 첫차, 막차는 추정'), STOPS], routes });
console.log('자리를 모르는 이름', lost.size, [...lost].sort((a, b) => b[1] - a[1]).slice(0, 40).map(v => v.join(' ')).join(', '));
