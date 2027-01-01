#!/usr/bin/env node
// 시군이 시간표를 공개한 곳: 전주(기점과 종점의 모든 출발 시각), 김제와 화순(경유지와 횟수, 시각), 함평(버스가 정류장을 지난 기록에서 차례와 시각)
// 먼저: node scripts/bus/get.mjs 3036634 3039628 15121395 15176672 15129754      하나만: node scripts/bus/cities/jeolla-tables.mjs jeonju
import path from 'node:path';
import { RAW, hhmm, key, parseCsv } from '../lib.mjs';
import { HEADS, NATIONAL, SRC, boxOf, cellTime, dist, filler, headers, named, region, roundTrip, times, unxml, unzip, xlsx, save } from './jeolla-lib.mjs';

const only = process.argv.slice(2), NO = ['06:00', '06:00', 0];
/** 이름들을 차례대로 정류장으로: 같은 이름이 여러 곳이면 이은 길이가 가장 짧은 것끼리 고르고, 크게 돌아가야 하는 이름은 건너뛴다 */
function chain(names, city, { near, max = 30e3, skip = 2500 } = {}) {
  const here = region().filter(s => city.test(s.city) && dist(s, near) < max), K = here.map(s => key(s.name));
  const C = names.map(n => { const k = key(n), L = []; here.forEach((s, i) => { const q = K[i], c = q === k ? 0 : q.startsWith(k) ? 400 : k.length > 2 && q.includes(k) ? 800 : q.length > 2 && k.startsWith(q) ? 800 : -1; if (c >= 0) L.push({ s, c }); }); return L; });
  let best = [{ s: near, w: 0, L: [], miss: [] }];
  names.forEach((n, i) => {
    const next = best.map(p => ({ ...p, w: p.w + skip, miss: [...p.miss, n] }));
    for (const { s, c } of C[i]) { let b = null, bw = Infinity; for (const p of best) { const w = p.w + dist(p.s, s) + c; if (w < bw) { bw = w; b = p; } } next.push({ s, w: bw, L: b.L.at(-1) === s ? b.L : [...b.L, s], miss: b.miss }); }
    best = next.sort((a, b) => a.w - b.w).slice(0, 60);
  });
  return best[0];
}
const make = { // 도시마다 [파일 이름, 시군, 출처, 노선 만들기]
  jeonju() {
    const city = /전주|완주|임실|김제|익산/, C = { lat: 35.83, lon: 127.12 }, far = 45e3;
    // 기점과 종점이 같은 순환 노선은 표의 참고 칸에 적힌 지나는 곳, 이름이 다르게 적힌 곳은 정류장 이름으로
    const LOOP = { 6: '전주대학교 우아한시티아파트 전주역 평화동종점 전주대학교', 9: '송천동종점 호성주공 송천동종점', '3-1': '전주대학교 전북대종점 전동성당 전주대학교', '3-2': '전주대학교 동부시장 전북대종점 전주대학교', 4000: '전주대캠퍼스 충경로객사 마당재 전주대캠퍼스', 5001: '전주대캠퍼스 전북대종점 전주대캠퍼스', 5002: '전주대캠퍼스 전북예술회관 전주대캠퍼스', 6001: '비전대학교 전북대종점 충경로객사 비전대학교', 6002: '비전대학교 충경로객사 전북대종점 비전대학교', 55: '평화동종점 전주역 완주군청', 119: '전주대학교 전북대종점 전주역 동부시장 평화동종점', 200: '기린봉 전주역 전주대학교 하나로마트종점', 101: '전북대종점 근영여고 평화동종점', 110: '비전대학교 전북일보사 대성동종점', 309: '평화동종점 근영여고 서곡광장 우석대학교', 385: '전주대학교 우석대학교', 554: '삼천동종점 충경로객사 둔산코아루2차아파트', 559: '삼천동종점 서부시장 둔산코아루2차아파트', 820: '이서회차지 전주대학교 예수병원 충경로객사 전동성당 고려병원 소양회차지', 165: '전주동물원 전동성당 효자로전라북도도청 이서회차지' };
    const NAME = { 금구: '금구', '금구.원평': '금구 원평', '봉동.고산': '봉동회차지 고산터미널', '완주군청.양야리': '완주군청 양야리경로당', '봉동,용화': '봉동회차지', '코아루2차(양야리)': '둔산코아루2차아파트', 코아루2차: '둔산코아루2차아파트', '은상,추동': '봉동회차지 은상', '완주군청.봉동주공와리': '완주군청 봉동주공아파트', '3공단.신하리': '신하리', '봉동,코아루2차': '봉동회차지 둔산코아루2차아파트', '비봉,백제대': '제촌 비봉종점', '백제대,비봉': '제촌 비봉종점', '용암,설경': '용암 설경마을', '효천,설경': '효천 설경마을', '해성중고.중인동': '해성중고 중인동', '해성중고.원당리': '해성중고 원당리', '장교리.중인동': '장교리 중인동', '상하보.평촌': '상하보 평촌교', '상하보.광곡': '상하보 원광곡마을', '화원.술박물관': '원광곡마을 화원교', '쌍정.익산더반포레': '삼례터미널 익산더반포레정문', 비봉: '비봉종점', 둔산코아루2차: '둔산코아루2차아파트', 하나로마트: '하나로마트종점', 국립전주박물관: '국립전주박물관종점', 터지내: '터지내마을' };
    const G = new Map(), go = filler([35.62, 126.95, 36.02, 127.32]), routes = [], lost = [];
    for (const r of xlsx('3036634')[0].rows.slice(5)) { if (!r[3] || r[3] === '.') continue; const no = String(r[3]).replace(/\[.*/, ''); if (!G.has(no)) G.set(no, { from: r[4], to: r[5], out: [], back: [], outS: [], backS: [] }); const g = G.get(no), a = r.slice(12, 25).map(cellTime).filter(Boolean), b = r.slice(29).map(cellTime).filter(Boolean); g.out.push(...a); g.back.push(...b); if (!r[11]) { g.outS.push(...a); g.backS.push(...b); } }
    const day = (w, s) => { const x = times(s), sat = x.length ? x : NO; return { wd: times(w), sat, sun: sat }; };
    for (const [no, g] of G) {
      const names = (LOOP[no] || `${NAME[g.from] || g.from} ${NAME[g.to] || g.to}`).split(' '), L = []; for (const n of names) { const s = named(n, city, L.at(-1) || C, far); if (s) L.push(s); else lost.push(no + ' ' + n); }
      if (new Set(L).size < 2 || !g.out.length || L[0] !== L.at(-1) && dist(L[0], L.at(-1)) < 2000) { lost.push(no); continue; }
      const kind = /^(1\d{3}|[2-6]\d{3})$/.test(no) ? 'express' : +no >= 500 && +no < 600 ? 'rural' : 'city', b = { no, kind, est: ['stops'] };
      if (L[0] === L.at(-1)) { const f = go(L); routes.push({ id: no, ...b, from: L[0].name, to: L.at(-1).name, stops: f.stops, ...day([...g.out, ...g.back], [...g.outS, ...g.backS]) }); continue; }
      if (!g.back.length) { const f = roundTrip(go, L); routes.push({ id: no, ...b, from: L[0].name, to: L.at(-1).name, turn: f.turn, stops: f.stops, ...day(g.out, g.outS) }); continue; }
      [[L, g.out, g.outS], [[...L].reverse(), g.back, g.backS]].forEach(([v, w, s], i) => routes.push({ id: no + '-' + (i + 1), ...b, from: v[0].name, to: v.at(-1).name, stops: go(v).stops, ...day(w, s) }));
    }
    return ['전북 전주시', [SRC(3036634, '전북특별자치도 전주시_시내버스 노선정보', '2025-02-10', '기점과 종점, 모든 출발 시각'), NATIONAL], routes, lost];
  },
  gimje() {
    const city = /김제|전주|정읍|부안|익산|완주/, S = xlsx('3039628')[0].rows, go = filler([35.65, 126.65, 35.95, 127.14]), routes = [], lost = [], hub = named('김제역', /김제/);
    for (let i = 0; i + 1 < S.length; i++) {
      const r = S[i], q = S[i + 1]; if (!/^[\d-]+$/.test(String(r[1] ?? '')) || !/버스/.test(q[1] || '')) continue;
      const no = String(r[1]), names = [r[2], ...String(r[3]).split(/[-\r\n]+/), ...String(q[2]).split(/[.\r\n]+/)].map(n => n.trim().replace(/[ⓐ@]/g, '아파트').replace(/\(.*?\)|사거리$/g, '').replace(/면$/, '면사무소')).filter(n => n.length > 1);
      const { L, miss } = chain(names, city, { near: hub }), a = cellTime(r[4]), z = cellTime(q[4]) || a, n = +r[5] || 1; lost.push(...miss.map(m => no + ' ' + m)); if (L.length < 3 || !a) { lost.push(no); continue; }
      const loop = /^10\d$/.test(no), f = loop ? go(dist(L[0], L.at(-1)) < 1500 ? [...L, L[0]] : L) : roundTrip(go, L), wd = [a, z, n];
      routes.push({ id: no, no, kind: loop ? 'loop' : 'rural', from: L[0].name, to: String(q[2]).trim().split(/[.\r\n]/)[0], ...(!loop && { turn: f.turn }), stops: f.stops, wd, est: ['stops'] });
    }
    return ['전북 김제시', [SRC(3039628, '전북특별자치도 김제시_버스노선정보', '2025-06-30', '기점과 종점, 경유지, 첫차, 막차, 왕복 횟수'), NATIONAL], routes, lost];
  },
  hwasun() {
    const city = /^전남광주통합특별시$|화순|순천|보성|나주|곡성|장흥/, xml = unzip(path.join(RAW, '15121395.hwpx')).find(f => /section0/.test(f.name)).data.toString('utf8'), go = filler([34.8, 126.8, 35.2, 127.3]), lost = [];
    const tables = [...xml.matchAll(/<hp:tbl [\s\S]*?<\/hp:tbl>/g)].map(t => [...t[0].matchAll(/<hp:tr>[\s\S]*?<\/hp:tr>/g)].map(r => { const o = {}; for (const [c] of r[0].matchAll(/<hp:tc [\s\S]*?<\/hp:tc>/g)) o[/colAddr="(\d+)"/.exec(c)[1]] = [...c.matchAll(/<hp:t>([\s\S]*?)<\/hp:t>/g)].map(m => unxml(m[1])).join('').trim(); return o; }));
    const gj = named('광주종합버스터미널', city), hs = named('화순터미널', /./, { lat: 35.056, lon: 126.983 }), G = new Map(), P = { 북면: '북면사무소', 주암: '주암정류장', 사평: '화순사평', 동복: '동복면사무소', 이양: '이양면사무소', 한천: '한천면사무소', 춘양: '춘양면사무소', 청풍: '청풍면사무소', 중장: '중장터', 온천: '도곡온천', 고인돌공원: '고인돌', 옥리: '옥리', 초방리: '초방', 대비: '대비' };
    const put = (no, start, dep, via, dest) => { const t = hhmm(dep); if (!t || !dest || hhmm(dest)) return; const v = String(via || '').replace(/\d+:\d+/g, '').split(/[.,\s]+/).filter(n => n.length > 1), d = dest.replace(/\s/g, ''), k = [no, start, v.join(), d].join('|'); if (!G.has(k)) G.set(k, { no, start, v, d, t: [] }); G.get(k).t.push(t); };
    const [A, B] = tables; let endR = false;
    for (const r of A.slice(3)) { if (/^21[78]/.test(r[0])) put(r[0], 'g', r[1], r[2], r[3]); if (/^217/.test(r[7])) put(r[7].slice(0, 5).replace(/화.*/, ''), /화순발/.test(r[7]) ? 'h' : 'g', r[8], r[9], r[10]); if (/^200-1/.test(r[15])) endR = true; if (!endR && r[15] === '217') put('217', 'g', r[16], r[18], r[20]); }
    let mid = '218';
    for (const r of B.slice(3)) { if (r[0] === '218') put('218', 'g', r[1], r[2], r[3]); if (/^318/.test(r[10])) mid = '318'; put(mid, 'g', r[10], r[11], r[12]); put('218-1', 'g', r[16], r[17], r[18]); if (r[0] === '200') { const m = /(광주|화순)(\d\d:\d\d)/.exec(r[1] || ''); if (m) put('200', m[1] === '광주' ? 'g' : 'h', m[2], r[2], r[3]); } }
    // 표 오른쪽 아래의 작은 칸들: 화순에서 떠나는 노선
    for (const [no, v, d, ...t] of [['215-1', '수만', '서성', '07:30', '13:30', '16:30'], ['216', '화순역', '미곡', '05:42', '08:50', '13:35', '18:25'], ['200-1', '감도', '광사', '06:45', '10:40', '14:50'], ['220', '도웅', '주도리', '06:30', '08:00', '09:45', '11:30', '13:30', '15:40', '17:00', '18:30']]) for (const x of t) put(no, 'h', x, v, d);
    const M = new Map(), routes = [];
    for (const g of G.values()) {
      const s0 = g.start === 'g' ? gj : hs, end = named(P[g.d] || g.d, city, hs, 45e3); if (!end) { lost.push(g.no + ' ' + g.d); continue; }
      const vs = g.v.map(n => named(P[n] || n, city, end, 30e3)).filter(Boolean), base = [s0, ...(g.start === 'g' && g.no !== '318' ? [hs] : [])], V = [...base];
      for (const s of vs) if (s !== end && dist(V.at(-1), s) + dist(s, end) < 1.9 * dist(V.at(-1), end) + 2500) V.push(s); V.push(end);
      const k = [g.no, ...V.map(s => s.id)].join(); if (M.has(k)) { const r = M.get(k); r.wd = times([...r.wd, ...g.t]); continue; }
      const f = roundTrip(go, V), r = { id: g.no + '-' + (routes.filter(r => r.no === g.no).length + 1), no: g.no, kind: 'rural', from: s0.name, to: end.name, turn: f.turn, stops: f.stops, wd: times(g.t), est: ['stops'] }; M.set(k, r); routes.push(r); if (f.miss) lost.push(r.id + ' 길 없음');
    }
    return ['전남 화순군', [SRC(15121395, '전남광주통합특별시 화순군_군내버스운행시간표', '2026-12-14', '노선 번호, 경유지, 출발 시각'), NATIONAL], routes, lost];
  },
  hampyeong() {
    const Z = unzip(path.join(RAW, '15176672.csv')), rd = re => { const [h, ...R] = parseCsv(Z.find(f => re.test(f.name)).data); return R.map(r => Object.fromEntries(h.map((k, i) => [k, r[i]]))); };
    const at = new Map(rd(/코드북/).filter(r => +r['위도'] > 33).map(r => [r['정류소ID'], { id: 'HP' + r['정류소ID'], name: r['정류소명'], lat: +r['위도'], lon: +r['경도'] }])), G = new Map(), lost = [], routes = [], H = new Map(headers(/^46607/).map(h => [h.no, h]));
    for (const r of rd(/운행정보/)) { if (r['정류소ID'] === '0' || !/^[23]$/.test(r['이벤트구분'])) continue; const k = r['노선일련번호'], n = +r['정류소순번'], t = r['이벤트 발생시각'].slice(11).padStart(5, '0'); if (!G.has(k)) G.set(k, { seq: new Map(), trip: new Map() }); const g = G.get(k); if (!g.seq.has(n)) g.seq.set(n, new Map()); const c = g.seq.get(n); c.set(r['정류소ID'], (c.get(r['정류소ID']) || 0) + 1); const v = r['차량일련번호'] + '/' + r['운행회차'], p = g.trip.get(v); if (!p || n < p[0]) g.trip.set(v, [n, t]); }
    const term = [...at.values()].find(s => s.name === '함평터미널'), gwang = [...at.values()].find(s => s.name === '광천터미널');
    for (const [k, g] of G) {
      const N = [...g.seq].sort((a, b) => a[0] - b[0]), L = []; for (const [, c] of N) { const s = at.get([...c].sort((a, b) => b[1] - a[1])[0][0]); if (s && s.id !== L.at(-1)?.id && !(L.length && dist(s, L.at(-1)) > 12e3)) L.push(s); }
      if (N[0][0] < 4) { if (dist(L[0], term) < 2500 && L[0] !== term) L.unshift(term); else if (dist(L[0], gwang) < 2500 && L[0] !== gwang) L.unshift(gwang); }
      const t = times([...g.trip.values()].filter(([n]) => n < N.at(-1)[0] * .4).map(v => v[1])), h = H.get(k); if (L.length < 5 || !t.length) { lost.push(k); continue; }
      // 기록의 노선 일련번호는 대중교통 현황의 노선 번호와 정류장 수까지 같다. 다르면 가장 먼 곳의 이름을 쓴다
      const far = L.reduce((a, s) => dist(s, L[0]) > dist(a, L[0]) ? s : a), same = h && Math.abs(h.n - N.at(-1)[0]) < 6, loop = dist(L[0], L.at(-1)) < 2500;
      routes.push({ id: k, no: same ? k : `${(loop ? far : L.at(-1)).name} 방면`, kind: 'rural', from: L[0].name, to: loop ? far.name : L.at(-1).name, ...(loop && { turn: L.indexOf(far) }), stops: L, wd: t, est: ['runs'] });
    }
    return ['전남 함평군', [SRC(15176672, '전남광주통합특별시 함평군_버스운행정보', '2026-10-26', '정류장 차례와 위치, 2025년 1월 1일 하루의 출발 시각'), HEADS], routes, lost];
  },
};
for (const [slug, f] of Object.entries(make)) if (!only.length || only.includes(slug)) { const [city, sources, routes, lost] = f(); save(slug, { city, sources, routes }); if (lost.length) console.log('  빠지거나 못 찾은 것', lost.length, lost.slice(0, 60).join(', ')); }
