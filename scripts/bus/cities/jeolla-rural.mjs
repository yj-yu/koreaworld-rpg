#!/usr/bin/env node
// 전북과 전남의 나머지 시군: 공식 파일에 노선 번호, 기점과 종점, 길이, 일부 시각만 있다. 그 사이는 길을 따라 정류장으로 채우고(추정), 기점과 종점이 같은 터미널이라
// 어디를 돌아오는지 모르는 노선은 같은 번호의 다른 노선이나 이름에 적힌 곳으로 풀고, 그래도 모르면 넣지 않는다. 끝으로 버스가 닿지 않는 읍면에 "○○ 방면"을 넣는다(모두 추정)
// 먼저: node scripts/bus/get.mjs 15129754      하나만: node scripts/bus/cities/jeolla-rural.mjs haenam gurye
import fs from 'node:fs';
import { separateJeongeup } from './jeongeup-branches.mjs';
import path from 'node:path';
import { RAW, clean, hhmm, key, nationalStops, officialRoutes, parseCsv, readRaw } from '../lib.mjs';
import { HEADS, NATIONAL, OSM, SRC, boxOf, byGap, dist, filler, headers, named, osmRoutes, region, roundTrip, times, save } from './jeolla-lib.mjs';

// [시군, 정류장의 시군 이름, 터미널, 공식 노선 파일을 쓰나 / 대중교통 현황의 [노선아이디, 구분], 노선마다 하루 횟수, 더 넣을 곳]
const CITY = {
  jeongeup: ['전북 정읍시', /정읍/, '정읍터미널', '정읍시', 1], gochang: ['전북 고창군', /고창/, '고창터미널', [/^2550/, /^고창$/], 1], buan: ['전북 부안군', /부안/, '부안터미널', '부안군', 1], jinan: ['전북 진안군', /진안/, '진안터미널', [/^2551/, /진안/], 1],
  muju: ['전북 무주군', /무주/, '무주공용버스터미널', [/^2551/, /무주/], 1], jangsu: ['전북 장수군', /장수/, '장수공용터미널', [/^2551/, /장수/], 1], imsil: ['전북 임실군', /임실/, '임실터미널', '임실군', 1], sunchang: ['전북 순창군', /순창/, '순창공용버스정류장', '순창군', 1],
  gunsan: ['전북 군산시', /군산/, '군산시외버스터미널', [/^2550/, /909태백/], 9], iksan: ['전북 익산시', /익산/, '익산역', [/^2550/, /905태백/], 2], namwon: ['전북 남원시', /남원/, '남원역', [/^2551/, /913태백/], 1], wanju: ['전북 완주군', /완주|전주/, '삼례터미널', [/^255[02]/, /902태백|904전주/], 2],
  gurye: ['전남 구례군', /구례/, '구례공영버스터미널', '구례군', 1, '화엄사 토지면사무소 간전면사무소 광의면사무소 용방면사무소 산동면사무소 연곡사 천은사 구례구역'], goheung: ['전남 고흥군', /고흥/, '고흥터미널', '고흥군', 1], jangheung: ['전남 장흥군', /장흥/, '장흥시외버스터미널', [/^4610/, /장흥/], 1], haenam: ['전남 해남군', /해남/, '해남종합버스터미널', '해남군', 1],
  yeongam: ['전남 영암군', /영암/, '영암터미널', '영암군', 1], jangseong: ['전남 장성군', /장성/, '장성터미널', '장성군', 1], wando: ['전남 완도군', /완도/, '완도공용버스터미널', '완도군', 1], jindo: ['전남 진도군', /진도/, '진도공용터미널', '진도군', 1], sinan: ['전남 신안군', /신안/, '신안군청', '신안군', 3],
  naju: ['전남 나주시', /나주/, '나주터미널', [/^(4690|4660)/, /나주/], 1], gwangyang: ['전남 광양시', /광양/, '중마터미널', [/^4671/, /광양/], 1], boseong: ['전남 보성군', /보성|^$/, '보성역', [/^4672/, /보성/], 1, '벌교터미널'], gangjin: ['전남 강진군', /강진/, '강진버스여객터미널', [/^4930/, /강진/], 1],
  yeonggwang: ['전남 영광군', /영광/, '영광종합버스터미널', [/^4620/, /영광/], 1], damyang: ['전남 담양군', /담양/, '담양터미널', [/^4660/, /담양/], 1], gokseong: ['전남 곡성군', /곡성/, '곡성터미널', null, 1, '옥과 석곡 입면사무소 압록 겸면사무소 오산면사무소 태안사 도림사'], muan: ['전남 무안군', /무안/, '무안터미널', null, 1, '무안국제공항 망운면사무소 해제면사무소 현경면사무소 몽탄면사무소 일로읍사무소 청계면사무소 운남면사무소 목포역 남악'],
  yeosu: ['전남 여수시', /여수/, '여수시외버스터미널', [/^460/, /여수/], 6, '여수엑스포역 여천역 향일암 돌산읍사무소 화양면사무소 소라면사무소 율촌면사무소 여수공항 국동 신월동차고지 화장동차고지 오동도 미평차고지'],
  mokpo: ['전남 목포시', /목포|무안|신안/, '목포버스터미널', [/^465/, /목포시내|목포좌석/], 6, '목포역 석현동차고지 삼학도차고지 북항 목포대학교 남악 대불대학교 하당보건지소 유달유원지 여객선터미널 압해읍사무소'],
};
// 정류장 자료의 시군 이름이 이웃 도시로 적힌 곳: 자리로 가른다
const ALIAS = { 보성터미널: '보성역', 강진터미널: '강진버스여객터미널', 오감통: '농어촌버스정류장', 벌교버스터미널: '벌교터미널' };
const AREA = { boseong: s => /보성/.test(s.city) || !/고흥|순천/.test(s.city) && s.lat > 34.66 && s.lat < 34.9 && s.lon > 127.03 && s.lon < 127.36, gwangyang: s => /광양/.test(s.city) && s.lat > 34.88 && s.lon > 127.54, damyang: s => /담양/.test(s.city) || /통합특별시$/.test(s.city) && s.lat > 35.245 && s.lon > 126.9, muan: s => /무안/.test(s.city) || /목포/.test(s.city) && s.lat > 34.875, mokpo: s => /목포/.test(s.city) && s.lat <= 34.875, wanju: s => /완주/.test(s.city) || /전주시$/.test(s.city) && Math.hypot((s.lon - 127.12) * 91, (s.lat - 35.83) * 111) > 9 };
const EMPTY = /^(기점|종점|정보없음)|^(기점|종점)\(/, WORDS = /좌석|순환|막차|상행|하행|방학|낭만|지선|공영|행복|호선|토요|공휴|휴일|여수|고산|봉동|이서|삼례|고창|진안|무주|장수|임실|순창|방면|미평|둔전|경유|농어촌|셔틀|직행|급행|차고지/g;
const base = no => clean(no).replace(/\(.*?\)/g, '').replace(/(-\d+)+$/, ''), hash = s => { let h = 7; for (const c of s) h = (h * 31 + c.codePointAt(0)) >>> 0; return h; }, hm = m => String(Math.floor(Math.round(m) / 60)).padStart(2, '0') + ':' + String(Math.round(m) % 60).padStart(2, '0');

for (const slug of process.argv[2] ? process.argv.slice(2) : Object.keys(CITY)) {
  const [city, mine, hubName, from, runs, extra = ''] = CITY[slug], ID = new Map(nationalStops().map(s => [s.id, s])), own = region().filter(AREA[slug] || (s => mine.test(s.city)));
  const hub = named(hubName, mine) || named(hubName, /./, own[0], 60e3), find = (n, near = hub, max = 45e3) => named(ALIAS[n] || n, mine, near, max) || named(ALIAS[n] || n, /./, near, max), lost = [], cand = [];
  if (!hub) { console.log(slug, '터미널을 못 찾음', hubName); continue; }
  if (typeof from === 'string') for (const r of officialRoutes().filter(r => r.city === from)) { const A = ID.get(r.fromId), B = ID.get(r.toId); if (A && B) cand.push({ ...r, A, B, m: 0 }); }
  else if (from) for (const h of headers(...from)) {
    if (EMPTY.test(h.from) || EMPTY.test(h.to) || /DRT|콜버스/.test(h.no)) { lost.push(h.no); continue; }
    const A = find(h.from), B = A && (key(h.from) === key(h.to) ? A : find(h.to, A, h.m > 0 ? h.m + 3000 : 60e3)); if (!A || !B) { lost.push(h.no); continue; }
    cand.push({ ...h, m: Math.abs(h.m), A, B });
  }
  const far = new Map(), D = (a, b) => dist(a, b) * 1.3;
  for (const c of cand) for (const s of [c.A, c.B]) { const k = base(c.no); if (dist(s, hub) > 2500) { if (!far.has(k)) far.set(k, new Set()); far.get(k).add(s); } }
  const plans = [];
  for (const c of cand) {
    const d = dist(c.A, c.B); let via = [c.A, c.B];
    if (d < 2500 || c.m > 2.5 * D(c.A, c.B) + 6000) {
      const word = clean(c.no).replace(WORDS, ' ').match(/[가-힣]{2,}/g) || [], hint = word.map(w => { const s = find(w, c.A, 35e3); return s && key(s.name).startsWith(w) && dist(s, c.A) > 1500 ? s : null; }).filter(Boolean);
      const F = [...hint, ...(far.get(base(c.no)) || [])].filter(s => dist(s, c.A) > 1500 && dist(s, c.B) > 1500).map(s => [s, D(c.A, s) + D(s, c.B)]).filter(([, w]) => !c.m || w > c.m * .45 && w < c.m * 1.25).sort((a, b) => c.m ? Math.abs(a[1] - c.m) - Math.abs(b[1] - c.m) : b[1] - a[1])[0];
      if (F) via = [c.A, F[0], c.B]; else if (d < 2500 || c.m > 4 * D(c.A, c.B)) { lost.push(c.no); continue; }
    }
    plans.push({ ...c, via });
  }
  const groups = slug === 'jeongeup' ? new Map() : null;
  const seen = new Map(), routes = [], towns = [], ends = [hub, ...plans.flatMap(p => p.via)], go = filler(boxOf([...own.filter(s => dist(s, hub) < 45e3), ...ends]), 2500);
  const add = (r, f) => { if (f.miss || f.stops.length < 3 || f.stops.some((s, i) => i && dist(s, f.stops[i - 1]) > (r.kind === 'city' ? 11.5e3 : 19e3))) { lost.push(r.no); return null; } r.stops = f.stops; if (f.turn) r.turn = f.turn; routes.push(r); return r; };
  let n = 0;
  for (const p of plans) {
    const no = clean(p.no).replace(/\((성진|전일|제일|호남|시민|고산|고창|진안|무주|장수|Y)?\d*\)/g, '').replace(new RegExp(`^${city.slice(3, 5)}(?=\\d)`), '') || p.no, k = [base(no), ...p.via.map(s => s.id)].join(), t = 390 + (n++ * .618034 % 1) * 780;
    const known = p.wd && p.wd[2] > 0, wd = known ? p.wd[2] < 3 ? times(p.wd.slice(0, p.wd[2])) : p.wd : runs > 2 ? [hm(370 + n % 5 * 8), hm(1240 + n % 7 * 10), runs] : Array.from({ length: runs }, (_, i) => hm(390 + (t - 390 + i * 390) % 780)).sort();
    const same = (a, b) => !b || JSON.stringify(a) === JSON.stringify(b), old = seen.get(k);
    if (old && !!old.est.includes('hours') === !known) { // 번호와 가는 길이 같은 노선은 하나로 모은다
      if (groups) groups.get(old).push(p);
      const all = [old.wd, wd]; old.wd = all.every(w => typeof w[2] !== 'number') ? times(all.flat()) : [all.map(w => w[0]).sort()[0], all.map(w => typeof w[2] === 'number' ? w[1] : w.at(-1)).sort().at(-1), all.reduce((a, w) => a + (typeof w[2] === 'number' ? w[2] : w.length), 0)]; continue;
    }
    const A = p.via[0], Z = p.via.at(-1), round = p.via.length === 3 && dist(A, Z) < 2500, f = go(p.via), r = { id: slug.slice(0, 2) + p.id, no, kind: runs > 5 || slug === 'iksan' ? 'city' : 'rural', from: A.name, to: round ? p.via[1].name : Z.name, wd, est: known ? ['stops'] : ['stops', 'runs', 'hours'] };
    if (p.via.length === 3) f.turn = f.stops.findIndex(s => s.id === p.via[1].id);
    if (add(r, f)) {
      seen.set(k, r);
      if (groups) groups.set(r, [p]);
    }
  }
  // 시각을 모르는 갈래를 여럿 모은 노선은 추정한 시각이 몰리지 않게 하루에 고르게 편다
  for (const r of routes) if (r.est.includes('hours') && typeof r.wd[2] !== 'number' && r.wd.length > 3) r.wd = [r.wd[0], r.wd.at(-1), r.wd.length];
  // OSM에 정류장 차례가 그려진 노선
  if (slug === 'gwangyang' || slug === 'iksan') for (const r of osmRoutes()) if (slug === 'iksan' ? /익산/.test(r.network) : /광양/.test(r.network) || r.ref === '87') routes.push({ id: 'osm' + r.id, no: r.ref, kind: 'city', from: r.stops[0].name, to: r.stops.at(-1).name, stops: r.stops, wd: ['06:10', '21:30', 12], est: ['runs', 'hours'] });
  // 나주: 한전KDN이 2020년에 공개한 999번, 1160번, 700번 들의 정류장 차례. 자리가 빈 정류장은 이름으로 찾는다
  if (slug === 'naju') {
    const info = new Map(readRaw('15038338').map(r => [r['노선아이디'], r])), [, ...R] = parseCsv(fs.readFileSync(path.join(RAW, '15038341.CSV'))), G = new Map(); for (const r of R) { if (!G.has(r[0])) G.set(r[0], []); G.get(r[0]).push({ n: +r[2], name: r[4], lon: +r[5], lat: +r[6], id: 'NJ' + parseInt(r[1]) }); }
    for (const [id, L] of G) {
      const h = info.get(id), S = []; let guess = false; for (const q of L.sort((a, b) => a.n - b.n)) { const p = S.at(-1) || L.find(o => o.lat), s = q.lat ? q : named(q.name, /./, p, 6e3); if (!q.lat) guess = true; if (s && s.id !== S.at(-1)?.id && (!S.length || dist(s, S.at(-1)) < 11e3)) S.push(s); }
      if (S.length < 4) { lost.push(h['노선명']); continue; }
      const m = /(\d+):(\d+)/.exec(h['배차간격']), a = hhmm(h['상행첫차']), z = hhmm(h['상행막차']), no = h['노선명'].replace(/번.*/, ''); routes.push({ id: 'kdn' + id, no, kind: 'city', from: S[0].name, to: S.at(-1).name, stops: S, wd: byGap(a, z, m[1] * 60 + +m[2]), ...(guess ? { est: ['stops'] } : {}) });
    }
  }
  // 버스가 700 m 안에 오지 않는 읍면 사무소와 더 넣을 곳
  const have = routes.flatMap(r => r.stops), seats = new Map();
  for (const s of own) { const m = /^([가-힣]+?[읍면])(사무소|행정복지센터|주민센터|소재지)?(앞)?$/.exec(key(s.name)); if (m && (m[2] || m[1].length > 2) && !seats.has(m[1])) seats.set(m[1], s); }
  for (const w of extra.split(' ').filter(Boolean)) { const s = find(w); if (s) seats.set(w.replace(/[읍면]사무소$/, m => m[0]), s); else lost.push(w); }
  const forced = new Set(extra.split(' ').map(w => w.replace(/[읍면]사무소$/, m => m[0])));
  let i = 0; for (const [name, s] of seats) {
    if (dist(s, hub) < 1200 || dist(s, hub) > 45e3 || !forced.has(name) && have.some(h => dist(h, s) < 700)) continue;
    const f = roundTrip(go, [hub, s]), k = forced.has(name) && runs > 5 ? 16 : 6, r = { id: 'to-' + s.id, no: name.replace(/[읍면]$/, '') + ' 방면', kind: runs > 5 ? 'city' : 'rural', from: hub.name, to: s.name, wd: [hm(380 + i++ % 6 * 9), hm(k > 6 ? 1290 : 1170), k], est: ['stops', 'runs', 'hours'] };
    if (add(r, f)) towns.push(name);
  }
  // 공식 정류장인데 어느 노선도 서지 않는 마을: 터미널에서 먼 곳부터 한 줄기씩, 열에 아홉이 채워질 때까지
  const near = new Map(), cell = s => Math.round(s.lat * 400) + ',' + Math.round(s.lon * 330), use = L => L.forEach(s => { const k = cell(s); if (!near.has(k)) near.set(k, []); near.get(k).push(s); });
  const open = s => { const a = Math.round(s.lat * 400), b = Math.round(s.lon * 330); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const o of near.get((a + i) + ',' + (b + j)) || []) if (o.id === s.id || dist(o, s) < 200) return false; return true; };
  use(routes.flatMap(r => r.stops)); const home = own.filter(s => dist(s, hub) < 50e3), dead = new Set(), share = () => 1 - home.filter(open).length / home.length, before = share(); let villages = 0;
  home.sort((a, b) => dist(b, hub) - dist(a, hub));
  for (let turn = 0; villages < 100 && (villages % 5 || share() < .9); turn++) {
    const L = home.filter(s => !dead.has(s.id) && open(s)); if (!L.length) break;
    // 한 번은 가장 먼 마을, 한 번은 빈 정류장이 가장 많이 모인 곳
    let s = L[0]; if (turn % 2) { const c = new Map(); for (const o of L) { const k = Math.round(o.lat * 80) + ',' + Math.round(o.lon * 66); if (!c.has(k)) c.set(k, []); c.get(k).push(o); } const M = [...c.values()].sort((a, b) => b.length - a.length)[0]; s = M.sort((a, b) => dist(b, hub) - dist(a, hub))[0]; }
    dead.add(s.id); const f = roundTrip(go, [hub, s]), fresh = f.stops.filter(open); if (new Set(fresh.map(o => key(o.name))).size < 2 || routes.some(o => o.id === 'to-' + s.id)) continue;
    const r = { id: 'to-' + s.id, no: s.name.replace(/\(.*/, '') + ' 방면', kind: runs > 5 ? 'city' : 'rural', from: hub.name, to: s.name, wd: runs > 5 ? [hm(370 + i++ % 6 * 7), '21:20', 10] : [hm(385 + i++ % 8 * 11), '19:10', 4], est: ['stops', 'runs', 'hours'] };
    if (add(r, f)) { villages++; use(f.stops); }
  }
  if (!routes.length) { console.log(slug, '노선 없음'); continue; }
  const official = typeof from === 'string', sources = [...(official ? [SRC(15105964, '한국교통안전공단_버스노선정보', '2026-07-21', '노선 번호, 기점과 종점'), SRC(15150451, '한국교통안전공단_버스노선 및 시간표정보', '2026-07-22', '일부 노선의 첫차, 막차, 횟수')] : from ? [HEADS] : []), NATIONAL, ...(routes.some(r => r.id.startsWith('osm')) ? [OSM] : []), ...(slug === 'naju' ? [SRC(15038341, '한전KDN(주)_나주시 버스 노선별 정류장 정보', '2020-04-10', '999, 1160, 700번 들의 정류장 차례'), SRC(15038338, '한전KDN(주)_나주시 버스 노선 정보', '2019-08-30', '같은 노선의 첫차, 막차, 배차간격')] : [])];
  if (groups) separateJeongeup(routes, groups);
  save(slug, { city, sources, routes });
  console.log(`  후보 ${cand.length}, 도는 곳을 몰라 뺀 것 ${lost.length}, 시각 있음 ${routes.filter(r => !r.est?.includes('hours')).length}, 추정 방면 읍면 ${towns.length}, 마을 ${villages}, 닿는 정류장 ${(before * 100).toFixed(0)} → ${(share() * 100).toFixed(0)}% (${home.length}곳)\n  뺀 것 ${lost.slice(0, 14).join(' ')}`);
}
