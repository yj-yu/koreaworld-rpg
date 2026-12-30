#!/usr/bin/env node
// 경북에서 정류장 순서나 회차가 공개되지 않은 시군: 공식 파일의 기점, 종점, 경유지를 길로 이어 정류장을 채운 추정 (data/bus/README.md)
// 먼저: node scripts/bus/get.mjs 15129754 15069094.  사용: node scripts/bus/cities/gyeongbuk-counties.mjs [slug ...]
// hand: 공식 파일에 노선 번호만 있거나 아무것도 없는 곳. 군청 소재지 터미널과 읍면 소재지를 잇는 노선을 추정해 넣는다.
import { uljinToHosan } from './uljin-hosan.mjs';
import { registeredPlatforms } from './gyeongbuk-platforms.mjs';
import { key, nationalStops, officialRoutes, readRaw, writeCity } from '../lib.mjs';
import { STOPS, dist, hm, hours, portal, viaFiller } from './gyeongbuk-lib.mjs';

const C = {
  yeongju: { city: '영주시', box: [36.65, 37.1, 128.35, 128.95] },
  sangju: { city: '상주시', box: [36.2, 36.75, 127.78, 128.5] },
  mungyeong: { city: '문경시', box: [36.45, 36.95, 127.85, 128.5], hand: [['가은', '점촌터미널', '마성면행정복지센터', '가은터미널'], ['농암', '점촌터미널', '가은터미널', '농암면행정복지센터'], ['문경', '점촌터미널', '마성면행정복지센터', '문경버스터미널'], ['산북', '점촌터미널', '산북면행정복지센터앞']] },
  uiseong: { city: '의성군', box: [36.15, 36.65, 128.25, 129.0] },
  cheongdo: { city: '청도군', box: [35.5, 35.95, 128.5, 129.1] },
  goryeong: { city: '고령군', box: [35.55, 35.95, 128.1, 128.55], hand: [['606', '대가야여객', '쌍림면사무소'], ['606', '대가야여객', '운수면사무소'], ['606', '대가야여객', '운수면사무소', '덕곡면사무소'], ['606', '대가야여객', '기산리'], ['606', '대가야여객', '개진공단 슈퍼'], ['606', '대가야여객', '충효마을도진리']] },
  seongju: { city: '성주군', box: [35.75, 36.15, 128.0, 128.55], hand: [['0', '성주창의문화센터(기점)', '대가면'], ['0', '성주창의문화센터(기점)', '벽진중'], ['0', '성주창의문화센터(기점)', '초전면'], ['0', '성주창의문화센터(기점)', '월항면'], ['0', '성주창의문화센터(기점)', '선남면'], ['0', '성주창의문화센터(기점)', '용암면'], ['0', '성주창의문화센터(기점)', '수륜농협 하나로마트'], ['0', '성주창의문화센터(기점)', '벽진중', '금수강산면 복지회관']] },
  bonghwa: { city: '봉화군', box: [36.7, 37.15, 128.6, 129.3], hand: [['물야', '봉화공용터미널', '물야면사무소'], ['봉성', '봉화공용터미널', '봉성면'], ['명호', '봉화공용터미널', '봉성면', '명호면'], ['상운', '봉화공용터미널', '상운면'], ['법전', '봉화공용터미널', '봉성면', '법전면'], ['소천', '춘양공용버스터미널', '소천면사무소', '현동정류소'], ['석포', '춘양공용버스터미널', '현동정류소', '석포']] },
  uljin: { city: '울진군', box: [36.6, 37.2, 129.0, 129.6], named: true },
  ulleung: { city: '울릉군', box: [37.4, 37.6, 130.7, 131.0], hand: [['1', '울릉군도동정류소', '사동', '통구미', '남양', '태하', '현포', '천부정류장'], ['2', '울릉군도동정류소', '저동여객선터미널', '봉래폭포'], ['4', '천부정류장', '나리'], ['3', '천부정류장', '석포']] },
  chilgok: { city: '칠곡군', box: [35.85, 36.2, 128.2, 128.75], chilgok: true },
  andong: { city: '안동시', alias: { 경안여객: '국민건강보험공단', 교보건너: '교보생명', 안동버스: '안동경찰서', 수동: '수1리' }, box: [36.35, 36.95, 128.35, 129.05], tm: /^안동/ },
  yecheon: { city: '예천군', box: [36.45, 36.9, 128.2, 128.75], tm: /^예천/ },
  yeongcheon: { city: '영천시', box: [35.8, 36.25, 128.65, 129.2], hand: [['금호', '영천버스터미널(동측)', '금호터미널', '하양시외버스터미널'], ['신녕', '영천버스터미널(동측)', '화산면사무소', '신녕버스터미널'], ['임고', '영천버스터미널(동측)', '임고면사무소', '자양면사무소'], ['북안', '영천버스터미널(동측)', '북안면사무소'], ['화북', '영천버스터미널(동측)', '화남면사무소', '자천정류소'], ['고경', '영천버스터미널(동측)', '고경'], ['대창', '영천버스터미널(동측)', '강회(대창방면)'], ['청통', '영천버스터미널(동측)', '청통면', '은해사']] },
  cheongsong: { city: '청송군', box: [36.15, 36.65, 128.8, 129.25], hand: [['주왕산', '청송버스터미널', '주왕산버스터미널'], ['진보', '청송버스터미널', '파천면사무소', '진보시외버스터미널'], ['부남', '청송버스터미널', '부남터미널', '도평터미널'], ['안덕', '청송버스터미널', '안덕터미널', '화목터미널']] },
  yeongdeok: { city: '영덕군', box: [36.2, 36.75, 129.0, 129.55], hand: [['강구', '영덕터미널', '강구터미널', '장사정류소'], ['영해', '영덕터미널', '축산면사무소', '영해터미널'], ['지품', '영덕터미널', '신안리(지품면사무소)', '진보시외버스터미널'], ['달산', '영덕터미널', '대지1리(달산면사무소)'], ['창수', '영해터미널', '신기1리(창수초등학교)'], ['후포', '영해터미널', '병곡', '금곡정류소']] },
};
let tm;
const src = {
  off: { ...portal(15105964, '한국교통안전공단_버스노선정보', '2026-07-21', '번호, 기점, 종점. 사이의 정류장은 길을 따라 추정') },
  time: portal(15150451, '한국교통안전공단_버스노선 및 시간표정보', '2026-07-22', '첫차, 막차, 하루 횟수(있는 노선만)'),
  tm: portal(15129754, '국토교통부_대중교통 노선현황', '2026-07-03', '번호, 기점, 종점, 이름에 적힌 경유지. 사이의 정류장은 길을 따라 추정'),
  cg: portal(15069094, '경상북도 칠곡군_버스운행', '2025-09-19', '번호, 출발지, 도착지, 주요 경유지. 사이의 정류장은 길을 따라 추정'),
};
const only = process.argv.slice(2);
for (const [slug, c] of Object.entries(C)) {
  if (only.length && !only.includes(slug)) continue;
  const F = viaFiller(c.box, c.city, { alias: { 북부: '북부정류장', ...c.alias }, max: 40e3, gap: 14e3 }), W = new Map(), used = new Set();
  const want = (no, via, day, tag, n, record) => { via = via.map(v => String(v).trim()).filter((v, i, a) => v && v !== a[i - 1]); const k = no + '|' + via.join('>'); if (!W.has(k)) W.set(k, { no, via, days: [], tag, n, record }); W.get(k).days.push(day); };
  const byId = new Map(nationalStops().map(s => [s.id, s]));
  if (!c.tm && !c.chilgok) for (const r of officialRoutes().filter(r => r.city.endsWith(c.city))) {
    const day = r.wd || r.sat || r.sun ? r : null;
    if (key(r.from) !== key(r.to)) { want(c.named ? /\(([\d]+)/.exec(r.no)?.[1] || r.no.replace(/\(.*/, '') : r.no, [r.from, r.to], day, 'off', undefined, r); used.add('off'); if (day) used.add('time'); }
    else if (c.named && /^([^-(]+)-([^-(]+)\((\d+)/.test(r.no)) { const m = /^([^-(]+)-([^-(]+)\((\d+)/.exec(r.no); want(m[3], [r.from, m[1], r.to], day, 'off'); }
  }
  if (c.tm) for (const r of (tm ??= readRaw('15129754')).filter(r => c.tm.test(r['교통수단 상세구분명']))) {
    const n = r['노선명'], p = /\(([^)]*-[^)]*)\)/.exec(n), via = p ? p[1].split('-') : /^[가-힣(). ,]+$/.test(n) ? n.replace(/[()]/g, '.').split(/[. ,]+/) : [];
    const no = r['노선번호'] === '정보없음' || r['노선번호'] === '0' ? via[0] || n : r['노선번호']; if (!via.length && key(r['기점 정류장 명']) === key(r['종점 정류장 명'])) continue;
    want(no, [r['기점 정류장 명'], ...via.filter(v => key(v) !== key(r['기점 정류장 명']) && key(v) !== key(r['종점 정류장 명'])), r['종점 정류장 명']], null, 'tm', +r['경유정류장수']); used.add('tm');
  }
  // 구미와 대구가 이미 넣은 번호는 뺀다: 기점이 칠곡에 있는 노선만
  if (c.chilgok) for (const r of readRaw('15069094')) { if (/구미역|구미|김천|대구|북부정류|원대|갓바위|범물|인평|황상|대우아파트|한티재/.test(r['출발지']) || /구미역|구미터미널/.test(r['도착지']) || /^(급행|칠곡|팔공|527|730)/.test(r['노선번호'])) continue; want(r['노선번호'], [r['출발지'], ...r['주요 경유지'].split(/[_,]/).map(s => s.replace(/\([^)]*\)/g, '')), r['도착지']], null, 'cg'); used.add('cg'); }
  // 손으로 정한 노선은 갔다가 같은 길로 돌아온다
  for (const [no, ...v] of c.hand || []) want(no, [...v, ...v.slice(0, -1).reverse()], null, 'hand');
  const routes = [], n = {}, per = {}, rate = []; for (const w of W.values()) per[w.no] = (per[w.no] || 0) + 1;
  for (const w of W.values()) {
    const S = registeredPlatforms(c.city, w, F.fit(w.via, w.n), byId, F.between);
    if (!S || S.length < 3 && w.tag === 'hand') continue;
    if (w.n) rate.push(S.length / w.n);
    const far = S.reduce((b, s, i) => dist(s, S[0]) > dist(S[b], S[0]) ? i : b, 0); if (w.tag === 'hand' && dist(S[far], S[0]) < 900) continue; n[w.no] = (n[w.no] || 0) + 1; const k = n[w.no] - 1, est = ['stops'], o = {};
    const D = w.days.filter(Boolean);
    if (D.length) { const none = ['06:00', '06:00', 0]; for (const d of ['wd', 'sat', 'sun']) { const L = D.map(r => r[d]).filter(Boolean); o[d] = L.length ? [L.map(v => v[0]).sort()[0], L.map(v => v[1]).sort().at(-1), L.reduce((a, v) => a + v[2], 0)] : none; } }
    else {
      // 횟수를 모른다: 시내 번호는 하루 30회를 갈래가 나누고, 읍면 노선은 갈래마다 2회, 읍면 소재지를 잇는 추정 노선은 6회
      const c2 = w.tag === 'hand' ? 6 : slug === 'andong' && /^1\d\d$/.test(w.no) ? Math.max(3, Math.round(30 / per[w.no])) : 2 * w.days.length, h = hours(c2, c2 < 4 ? 420 : c2 < 8 ? 150 : 60), s = k * 47 % 180, f = v => hm(Math.min(1260, +v.slice(0, 2) * 60 + +v.slice(3) + s));
      o.wd = [f(h[0]), f(h[1]), c2]; est.push('runs', 'hours');
    }
    routes.push({ id: w.no.replace(/\s/g, '') + '-' + n[w.no], no: w.no, kind: slug === 'andong' && /^1\d\d$/.test(w.no) ? 'city' : 'rural', from: S[0].name, to: S.at(-1).name, ...(w.tag === 'hand' && { turn: far }), stops: S, ...o, est });
    if (slug === 'uljin' && w.record?.id === '372000149') {
      routes[routes.length - 1] = uljinToHosan(routes.at(-1), w, byId);
      used.add('time');
    }
  }
  writeCity('gyeongbuk', slug, { city: '경북 ' + c.city, sources: [...[...used].map(k => src[k]), STOPS], routes });
  if (rate.length) { rate.sort((a, b) => a - b); console.log('추정한 정류장 수 / 공개된 수: 가운데', rate[rate.length >> 1].toFixed(2), '10~90 %', rate[Math.floor(rate.length * .1)].toFixed(2), rate[Math.floor(rate.length * .9)].toFixed(2)); }
  F.report(); const h = (c.hand || []).filter(([no, ...v]) => { const S = F([...v, ...v.slice(0, -1).reverse()]); return !S || S.length < 3 || !S.some(s => dist(s, S[0]) > 900); }); if (h.length) console.log('못 만든 추정 노선', JSON.stringify(h));
}
