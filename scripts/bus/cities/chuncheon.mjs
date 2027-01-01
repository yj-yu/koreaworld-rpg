#!/usr/bin/env node
// 강원 춘천시: 시가 공개한 정류장 순서와 요일별 운행 횟수
// 먼저: node scripts/bus/get.mjs 15060075 15180236
import { hhmm, readRaw, writeCity } from '../lib.mjs';

const seq = new Map(), T = new Map(), late = (a, b) => b < a ? String(+b.slice(0, 2) + 24) + b.slice(2) : b;
for (const r of readRaw('15060075')) { const k = r['노선']; if (!seq.has(k)) seq.set(k, []); seq.get(k).push({ no: r['노선번호'], n: +r['정류장순서'], s: { id: 'CC' + r['정류장'], name: r['정류장명'], lat: +r['위도'], lon: +r['경도'] } }); }
for (const r of readRaw('15180236')) { const a = hhmm(r['기점첫차출발시각']), b = hhmm(r['기점막차출발시각']), n = +r['일일운행횟수']; if (a && b && n) T.set(r['노선 아이디'] + r['요일'], [a, late(a, b), n]); }
/** 표 프로그램이 날짜로 바꿔 버린 번호를 되돌린다: 07월 01일 → 7-1, 01월 13일 → 13-1. 노선 아이디의 앞자리가 본 번호다 */
const fix = (no, id) => { const m = /^(\d+)월 (\d+)일$/.exec(no); if (!m) return no; const main = Math.floor((+id - 250000000) / 100), [a, b] = [+m[1], +m[2]]; return a === main ? `${a}-${b}` : `${b}-${a}`; };
const routes = [];
let idle = 0;
for (const [id, L] of seq) {
  const all = T.get(id), wd = T.get(id + '평일') || all, off = T.get(id + '공휴일') || all, stops = L.sort((a, b) => a.n - b.n).map(q => q.s).filter((s, i, A) => !i || s.id !== A[i - 1].id);
  if (!wd && !off || stops.length < 2) { idle++; continue; } // 운행 횟수가 비어 있는 갈래
  const no = fix(L[0].no, id).replace(/\(.*\)$/, ''), rest = [wd[0], wd[0], 0];
  routes.push({ id, no, kind: /^\d+-S$|^S-/.test(no) ? 'express' : /^[가-힣]/.test(no) ? 'rural' : 'city', from: stops[0].name, to: stops.at(-1).name, stops, wd, ...(off !== wd && { sat: off || rest, sun: off || rest }) });
}
writeCity('gangwon', 'chuncheon', {
  city: '강원 춘천시',
  sources: [[15060075, '버스정류장 노선정보', '2026-03-26', '정류장 순서와 위치'], [15180236, '시내버스 노선별 운행시간표', '2026-12-21', '첫차, 막차, 하루 횟수']].map(([n, name, date, use]) => ({ name: '강원특별자치도 춘천시_' + name, license: '이용허락범위 제한 없음', url: `https://www.data.go.kr/data/${n}/fileData.do`, date, for: use })),
  routes,
});
console.log('운행 횟수가 없어 뺀 갈래', idle);
