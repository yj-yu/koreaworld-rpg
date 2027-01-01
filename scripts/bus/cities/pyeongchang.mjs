#!/usr/bin/env node
// 강원 평창군: 군이 공개한 노선, 정류장 순서, 정류장 파일 셋. 다른 시군 변환기의 본보기 (data/bus/README.md)
// 먼저: node scripts/bus/get.mjs 15179956 15179952 15179944
import { hhmm, key, minutes, nationalStops, readRaw, writeCity } from '../lib.mjs';

const at = new Map(readRaw('15179944').map(r => [r['정류장아이디'], { id: 'PC' + r['정류장아이디'], name: r['정류장명'], lat: +r['위도'], lon: +r['경도'] }]));
const national = nationalStops().filter(s => s.city.includes('평창')), seq = new Map(), lost = new Set();
for (const r of readRaw('15179956')) {
  // 정류장 파일에 없는 번호는 전국 목록에서 같은 이름으로 찾는다
  const s = at.get(r['정류장아이디']) || national.find(s => key(s.name) === key(r['참고_정류장명']));
  if (!s) { lost.add(r['참고_정류장명']); continue; }
  if (!seq.has(r['노선아이디'])) seq.set(r['노선아이디'], []);
  seq.get(r['노선아이디']).push({ s, n: +r['정차순서'], down: r['진행방향'] === '하행' });
}
const routes = [];
for (const r of readRaw('15179952')) {
  const L = (seq.get(r['노선아이디']) || []).sort((a, b) => a.n - b.n), first = hhmm(r['첫차']), last = hhmm(r['막차']) || first, runs = +r['운행횟수'];
  if (L.length < 2 || !first || !runs) continue;
  const turn = L.findIndex(q => q.down);
  routes.push({
    id: r['노선아이디'], no: r['노선명'], kind: 'rural', from: L[0].s.name, to: L.at(-1).s.name, ...(turn > 0 && { turn }),
    stops: L.map(q => q.s), wd: minutes(first) <= minutes(last) ? [first, last, runs] : [last, first, runs],
  });
}
writeCity('gangwon', 'pyeongchang', {
  city: '강원 평창군',
  sources: [15179956, 15179952, 15179944].map((n, i) => ({ name: '강원특별자치도 평창군_' + ['노선별 경유 정류장', '버스노선', '버스 정류장'][i], license: '이용허락범위 제한 없음', url: `https://www.data.go.kr/data/${n}/fileData.do`, date: '2026-12-15', for: ['정류장 순서', '번호, 첫차, 막차, 하루 횟수', '정류장 위치'][i] })),
  routes,
});
if (lost.size) console.log('자리를 모르는 정류장', lost.size, [...lost].slice(0, 12).join(', '));
