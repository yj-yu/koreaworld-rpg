#!/usr/bin/env node
// 경북 구미시: 시가 공개한 노선별 출발 시각(모든 회차)과 주요 경유지. 경유지 사이 정류장은 길을 따라 채운 추정 (data/bus/README.md)
// 먼저: node scripts/bus/get.mjs 15179964 15049478
import { exactOrigin } from './three-calls.mjs';
import { hhmm, minutes, readRaw, writeCity } from '../lib.mjs';
import { NONE, STOPS, dist, portal, viaFiller } from './gyeongbuk-lib.mjs';

const ALIAS = { 장천터미널: '장천버스터미널 종점', '5주공': '주공5단지앞', 구미터미널: '구미종합터미널건너', 해평정류장: '해평버스정류장', 옥계e편한세상: '옥계이편한세상', '5공단': '구미5공단' };
const via = new Map(readRaw('15049478').map(r => [r['노선고유번호'], r])), F = viaFiller([35.85, 36.4, 128.05, 128.75], '구미', { alias: ALIAS, max: 12e3, gap: 8e3 }), routes = [];
for (const r of readRaw('15179964')) {
  const id = r['노선고유번호'], no = r['노선번호'], v = (via.get(id)?.['주요경유지'] || '').replace(/\([^)]*\)/g, '').split(/[_,]/).map(s => s.trim()).filter(Boolean);
  const T = Object.entries(r).filter(([k, t]) => /회차운영/.test(k) && t).map(([, t]) => hhmm(t)).filter(Boolean); let up = 0; const t = T.map((x, i) => { let m = minutes(x) + up; if (i && m < minutes(T[i - 1]) - 720) { up = 1440; m += 1440; } return m; }).sort((a, b) => a - b).map(m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'));
  const S = F([r['시작정류장'], ...v, r['종료정류장']]); if (!S || !t.length && !+r['평일횟수']) continue;
  const matched = t.length === 3 && exactOrigin('gumi', r['시작정류장'], S[0]) &&
    t[0] === hhmm(r['첫차']) && t[2] === hhmm(r['막차']) && t[0] < t[1] && t[1] < t[2];
  // Three exact calls are distinct from a numeric [first, last, count].
  const f = hhmm(r['첫차']) || t[0], l = t.at(-1) || hhmm(r['막차']) || f, all = n => +n === t.length && (t.length > 3 || matched) ? t : +n ? [f, l, +n] : NONE;
  const far = Math.max(...S.map(s => dist(s, S[0]))) > 15e3; // 읍면이나 김천까지 나가는 긴 노선
  routes.push({ id, no, kind: far ? 'rural' : 'city', from: S[0].name, to: S.at(-1).name, stops: S, wd: all(r['평일횟수']), sat: all(r['토요일횟수']), sun: all(r['일요일횟수']), est: ['stops'] });
}
writeCity('gyeongbuk', 'gumi', { city: '경북 구미시', sources: [portal(15179964, '경상북도 구미시_시내버스 노선별 운행시간표', '2026-12-15', '모든 회차의 출발 시각과 요일별 횟수'), portal(15049478, '경상북도 구미시_버스노선', '2026-12-17', '기점, 종점, 주요 경유지. 그 사이 정류장은 길을 따라 추정'), STOPS], routes });
F.report();
