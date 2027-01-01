#!/usr/bin/env node
// 경남 진주시: 관광지에서 탈 수 있는 버스 파일(2022년 12월)에 노선마다 적힌 전체 경로를 정류장 차례로 쓴다. 이름만 있어 자리는 이름으로 맞춘다.
// 횟수는 버스마다 달마다 다닌 횟수(2026년 1월부터 7월)를 더해 하루 평균으로 낸 것이라 평일과 휴일이 같다. 첫차와 막차는 자료가 없어 추정.
// 먼저: node scripts/bus/get.mjs 15111077 15117613
import { clean, key, readRaw, writeCity } from '../lib.mjs';
import { byName, matchNames, noRepeat, report, source } from './_gyeongnam.mjs';

const P = new Map(); for (const r of readRaw('15111077')) if (r['노선유형'] === '일반버스') P.set(r['노선아이디'].replace('JJB', ''), { no: clean(r['노선번호']), way: r['노선아이디'].slice(-2, -1), path: r['전체경로'].split(/-|\d{4,5}버스/).map(v => clean(v).replace(/\([^)]*방면\)$/, '')).filter(Boolean) });
const M = new Map(); for (const r of readRaw('15117613')) if (r['연월'] >= '2026-01') M.set(r['노선아이디'], (M.get(r['노선아이디']) || 0) + +r['운행횟수']);
const months = new Set(readRaw('15117613').map(r => r['연월']).filter(m => m >= '2026-01')), days = [...months].reduce((a, m) => a + new Date(+m.slice(0, 4), +m.slice(5), 0).getDate(), 0);
const box = s => s.lat > 34.98 && s.lat < 35.36 && s.lon > 127.86 && s.lon < 128.38, lost = new Map(), N = byName();
/** '진양호차고지/경해여자고등학교'처럼 두 이름을 적은 곳은 통째로 없으면 앞뒤 이름 가운데 있는 것으로 */
const name = n => N.get(key(n))?.some(box) ? n : n.split('/').find(v => N.get(key(v))?.some(box)) || n.split('/')[0];
const G = new Map(); for (const [id, p] of P) { if (!G.has(p.no)) G.set(p.no, []); G.get(p.no).push({ id, ...p }); }
const routes = [], gone = [];
for (const [no, V] of G) {
  V.sort((a, b) => a.id < b.id ? -1 : 1); const at = V.find(v => v.way === '1') || V[0], back = V.find(v => v.way === '2' && v !== at), n = v => Math.round((M.get(v.id) || 0) / days), runs = Math.max(...[at, back].filter(Boolean).map(n));
  const lines = V.filter(v => v !== at && v !== back), all = back ? [[at, back], ...lines.map(v => [v])] : V.map(v => [v]);
  for (const [a, b] of all) {
    const total = Math.max(n(a), b ? n(b) : 0); if (!total) { gone.push(no + '(' + a.id + ')'); continue; }
    const go = matchNames(a.path.map(name), lost, { only: box }), ret = b ? matchNames(b.path.map(name), lost, { only: box }) : [], S = noRepeat([...go, ...ret]); if (S.length < 5) { gone.push(no + ' 이름'); continue; }
    const t = total > 60 ? ['05:40', '22:40'] : total > 14 ? ['06:00', '22:00'] : ['06:30', '20:30'], day = [...t, total];
    routes.push({ id: a.id, no, kind: total > 14 ? 'city' : 'rural', from: S[0].name, to: (b ? go.at(-1) : S.at(-1)).name, ...(b && { turn: go.length - 1 }), stops: S, wd: day, sat: day, sun: day, est: ['runs', 'hours'] });
  }
}
writeCity('gyeongnam', 'jinju', { city: '경남 진주시', routes, sources: [source(15111077, '경상남도 진주시_관광장소별 주변 버스정류장 정보', '2022-12-23', '노선마다의 정류장 순서'), source(15117613, '경상남도 진주시_시내버스 월별 운행정보', '2026-08-18', '달마다의 운행 횟수를 하루 평균으로 나눔'), source(15067528, '국토교통부_전국 버스정류장 위치정보', '2026-11-09', '정류장 위치(이름으로 맞춤)')] });
report(lost); console.log('다니지 않거나 못 맞춘 노선', gone.join(', '));
