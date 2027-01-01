#!/usr/bin/env node
// 충북 청주시: 시가 공개한 노선별 노드 차례(왕복). 노드에는 교차로도 섞여 있어 전국 정류장에 있는 번호만 정류장으로 본다. 시간은 공개된 파일이 없어 추정
// 먼저: node scripts/bus/get.mjs 15178252
import { clean, nationalStops, readRaw, writeCity } from '../lib.mjs';
import { guess, turnOf } from './along.mjs';

const at = new Map(nationalStops().map(s => [s.id, s])), R = new Map();
for (const r of readRaw('15178252')) {
  const v = Object.values(r), id = v[0], s = at.get(v[3]);
  if (!R.has(id)) R.set(id, { no: clean(v[1]), L: [] });
  if (s) R.get(id).L.push({ n: +v[2], s: { ...s, name: s.name } });
}
const routes = [];
for (const [id, { no, L }] of R) {
  const all = L.sort((a, b) => a.n - b.n).map(q => q.s), stops = all.filter((s, i) => s.id !== all[i - 1]?.id); if (no === 'B7') continue; // 세종 파일에 시간까지 있다
  if (stops.length < 2) { console.log(no, '정류장이 없음'); continue; }
  const turn = turnOf(stops), short = /단축/.test(no), t = guess(stops.map(s => at.get(s.id)));
  routes.push({ id, no: no.replace(/\s*단축/, ''), kind: /^[AB]\d|^747/.test(no) ? 'express' : 'city', from: stops[0].name, to: stops[turn].name, ...(turn > 0 && turn < stops.length - 1 && { turn }), stops, ...(short ? { wd: ['06:00', '22:00', 3] } : t), est: ['runs', 'hours'] });
}
writeCity('chungcheong', 'cheongju', {
  city: '충청북도 청주시',
  sources: [
    { name: '충청북도 청주시_버스정보시스템 노선별 노드 현황', license: '이용허락범위 제한 없음', url: 'https://www.data.go.kr/data/15178252/fileData.do', date: '2026-11-18', for: '노선 번호와 정류장 순서' },
    { name: '국토교통부 전국 버스정류장 위치정보', license: '이용허락범위 제한 없음', url: 'https://www.data.go.kr/data/15067528/fileData.do', date: '2026-12', for: '정류장 이름과 위치' },
  ],
  routes,
});
