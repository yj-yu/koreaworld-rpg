#!/usr/bin/env node
// 경북 영양군: 군이 공개한 농어촌버스 시간표(코스마다 지나는 마을과 시각)를 회차마다 노선으로 (data/bus/README.md)
// 먼저: node scripts/bus/get.mjs 15054389. 마을 사이의 정류장은 길을 따라 채운 추정이다.
import path from 'node:path';
import { exactOrigin } from './three-calls.mjs';
import { RAW, writeCity } from '../lib.mjs';
import { STOPS, chain, dist, hm, names, portal, viaFiller, xlsx } from './gyeongbuk-lib.mjs';

const ALIAS = { 영양: '영양터미널', 진보: '진보터미널', 수비: '수비터미널', 석보: '석보정류소', 입암: '입암정류소', 신암: '신암종점', 오무: '오무종점', 오기: '오기마을회관', 본신: '본신리종점', 신원1: '신원리', 도화골: '도화골종점', 양구: '양구종점', 행화: '행화리', 행화회차: '행화리', 재산: '재산정류장', 도곡2: '도곡2리구도실', 청기면사무소: '청기', 청기: '청기2리', 가곡: '가곡리', 토곡: '토곡1리', 구매: '구매회차', 삼막골: '대천리삼막골', 소계: '소계리', 요원: '요원1리', 삼의: '중삼의', 용화: '용화종점', 도계: '도계2리', 도계2: '도계2리', 오리: '오리종점', 섬촌: '섬촌마을안', 죽파: '죽파리마을회관', 기산: '기산리마을회관', 지무실: '지무실회차', 금지: '무창3리금지', 하원: '하원리', 상원: '상원3리회관', 삼지: '삼지2리마을회관', 정족: '정족2리', 골무진: '골무진산명리', 병옥: '병옥회관', 방전안: '방전마을회관', 구수골: '구수곡', 양항: '양항길약수탕', 양향: '양항길약수탕', 산해: '산해3리', 문해: '문해3리', 흥구: '흥구리큰마을', 경북재활: '신평', 계2리: '계2리종점' };
const BOX = [36.4, 36.95, 128.95, 129.35], F = viaFiller(BOX, '영양', { alias: ALIAS, max: 25e3 }), M = names(BOX, '영양'), R = xlsx(path.join(RAW, '15054389.xlsx')), h = R.findIndex(r => r[0] === '노선번호'), trips = [];
const clock = v => typeof v === 'number' ? Math.round(v * 1440) : /^(\d+)[:;](\d+)/.test(v) ? +RegExp.$1 * 60 + +RegExp.$2 : null, HUB = '영양,진보,수비,석보,입암'.split(',');
for (let c = 0; c < R[h].length; c += 3) {
  let no = '', cur = null; const cut = () => { if (cur?.L.length > 1) trips.push(cur); cur = null; };
  for (const r of R.slice(h + 1)) {
    const name = String(r[c + 1] ?? '').trim(), t = clock(r[c + 2] ?? '');
    if (r[c] !== '' && r[c] != null) { cut(); no = String(r[c]).trim(); }
    const m = /^[①-⑳](.+)/.exec(name); // 동그라미 숫자는 타는 곳 번호: 터미널에서 새로 떠난다
    if (m) { if (cur) { cur.L.push([m[1].trim(), t]); cut(); } cur = { no, t, L: [[m[1].trim(), t]] }; continue; }
    if (!name || !cur || /승객탑승시|손님|중계/.test(name)) continue;
    if (name !== '도착') { cur.L.push([name.replace(/^\(\d+\)/, '').trim(), t]); continue; }
    cur.L.push(['도착', t]); cut();
  }
  cut();
}
const at = n => chain([n], M, { alias: ALIAS }).stops[0], key2 = new Map();
for (const p of trips) {
  if (p.t == null) continue;
  // '도착'은 어디인지 적혀 있지 않다: 마지막으로 시각이 적힌 마을에서 걸린 시간이 가장 맞는 터미널
  const e = p.L.at(-1); if (e[0] === '도착') {
    const i = p.L.slice(0, -1).findLastIndex(q => q[1] != null), last = p.L.at(-2)[0], from = at(p.L[i][0]) || at(p.L[0][0]);
    const c = [...new Set([p.L[0][0], '영양', '진보'])].filter(n => n !== last), f = n => Math.abs(dist(from, at(n)) * 1.35 / 550 - (e[1] - p.L[i][1]));
    e[0] = e[1] == null ? p.L[0][0] : HUB.includes(last) && e[1] - p.L[i][1] < 6 ? last : c.sort((a, b) => f(a) - f(b))[0];
  }
  const via = p.L.map(q => q[0]).filter((n, i, a) => !i || n !== a[i - 1]), k = p.no + '|' + via.join('>'); if (!key2.has(k)) key2.set(k, { no: p.no, via, T: [] }); key2.get(k).T.push(p.t);
}
const routes = [], n = {};
for (const { no, via, T } of key2.values()) {
  const S = F(via); if (!S) continue; const t = T.sort((a, b) => a - b).map(hm); n[no] = (n[no] || 0) + 1;
  const exact = t.length > 3 || (t.length === 3 && t[0] < t[1] && t[1] < t[2] &&
    exactOrigin('yeongyang', via[0], S[0]));
  routes.push({ id: no + '-' + n[no], no, kind: 'rural', from: S[0].name, to: S.at(-1).name, stops: S, wd: exact ? t : [t[0], t.at(-1), t.length], est: ['stops'] });
}
writeCity('gyeongbuk', 'yeongyang', { city: '경북 영양군', sources: [portal(15054389, '경상북도 영양군_버스 배차시간표', '2025-11-11', '회차마다 떠나는 시각과 지나는 마을. 그 사이 정류장은 길을 따라 추정'), STOPS], routes });
console.log('회차', trips.length); F.report();
