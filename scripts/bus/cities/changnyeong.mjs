#!/usr/bin/env node
// 경남 창녕군: 군이 공개한 정류장별 통과 시각표. 노선마다 정류장이 차례대로 있고 편마다 시각이 '+'로 이어져 있다.
// 먼저: node scripts/bus/get.mjs 15005337
import { exactOrigin } from './three-calls.mjs';
import { clean, hhmm, minutes, readRaw, writeCity } from '../lib.mjs';
import { matchNames, report, source, times, turnOf } from './_gyeongnam.mjs';

const R = new Map(), lost = new Map();
for (const r of readRaw('15005337')) { if (!R.has(r['노선명'])) R.set(r['노선명'], []); R.get(r['노선명']).push(r); }
const routes = [];
for (const [name, L] of R) {
  L.sort((a, b) => a['순번'] - b['순번']); const S = matchNames(L.map(r => clean(r['지점(승강장명)'])), lost, { only: s => /창녕|창원|함안|의령|합천|밀양/.test(s.city) }), T = clean(L[0]['시간']).split('+').map(hhmm).filter(Boolean);
  if (S.length < 3 || !T.length) { console.log('뺌', name, S.length, L[0]['시간']); continue; }
  const turn = turnOf(S), no = name.replace(/\(.*/, '');
  // A missed initial platform cannot inherit the source stop's exact
  // three-call schedule. Only replace a midpoint at the surveyed origin.
  const exact = T.length === 3 && exactOrigin('changnyeong', clean(L[0]['지점(승강장명)']), S[0]) &&
    T.every((t, i) => minutes(t) >= 180 && (!i || minutes(T[i - 1]) < minutes(t)));
  routes.push({ id: name.replace(/[()]/g, '-').replace(/-$/, ''), no, kind: 'rural', from: S[0].name, to: S[turn || S.length - 1].name, ...(turn && { turn }), stops: S, wd: exact ? T : times(T) });
}
writeCity('gyeongnam', 'changnyeong', { city: '경남 창녕군', routes, sources: [source(15005337, '경상남도 창녕군_버스운행정보_농어촌버스', '2026-05-08', '정류장 순서, 모든 편의 출발 시각'), source(15067528, '국토교통부_전국 버스정류장 위치정보', '2026-11-09', '정류장 위치(이름으로 맞춤)')] });
report(lost);
