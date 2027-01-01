#!/usr/bin/env node
// 정류장 차례가 공개되지 않은 충청권 시군을 한꺼번에: 국토교통부 노선 현황(번호, 기점, 종점, 거리, 정류장 수)의 기점과 종점을 길로 잇고 길가 정류장을 채운다(추정).
// 기점과 종점이 같은 노선은 어디를 도는지 자료가 없다. (1) OSM에 길이 있거나 (2) 군이 경유지를 공개했거나 (3) 같은 번호의 편도 노선 끝까지 갔다 오면 거리가 맞을 때는 그대로, 나머지는 거리와 정류장 수가 맞는 마을을 골라 넣는다(id가 guess-로 시작).
// 먼저: node scripts/bus/get.mjs 15129754 15114013 15029224 3072400 15122485 15085744 15150451 && node scripts/bus/cities/chungcheong.mjs --fetch
// 사용: node scripts/bus/cities/chungcheong.mjs [시군 slug ...] [--fetch]
import { originSchedule } from './origin-schedule.mjs';
import { DIR, RAW, clean, hhmm, key, minutes, nationalStops, officialRoutes, readRaw, writeCity } from '../lib.mjs';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { O, xz } from '../../lib/korea-cells.mjs';
import { fill, roadGraph } from '../path.mjs';
import { along, guess, runsOf, turnOf } from './along.mjs';
import { fetchRoutes, load, thereAndBack } from './osm-routes.mjs';

// pre: 노선 현황의 노선 번호 앞자리, near: 정류장을 찾을 시군, split: 한 앞자리를 두 군이 나눠 쓸 때 기점의 시군, osm: 번호 → relation
const CITY = {
  cheonan: { city: '충청남도 천안시', pre: '29001', near: /천안|아산|안성|평택|세종|청주/, hub: [127.156, 36.8196], osm: {
    1: 7388844, 2: 1584359, 3: 2495931, 5: 13758141, 7: 7047668, 9: 7390665, 11: 1612798, 12: 7388845, 13: 2673041, 14: 1556252, 20: 7390667, 21: 7407575, 24: 7409620, 51: 7409748, 52: 7409749, 63: 7409750, 81: 7010190, 87: 9660607, 90: 7388659,
    100: 2673040, 101: 11838430, 110: 7420984, 112: 7000948, 115: 11049891, 118: 11530265, 120: 7420985, 121: 7420986, 135: 12103512, 140: 1648149, 141: 11838429, 160: 2236433, 161: 11009462, 200: 12537721, 201: 7421005, 400: 3082516, 410: 10755788, 430: 12119646, 500: 10736810, 600: 10736809, 614: 10736811, 620: 12537722, 700: 10736703, 701: 10736807, 710: 10736808, 720: 12537723, 730: 12537724, 800: 7390669 } },
  asan: { city: '충청남도 아산시', pre: '29005', near: /아산|천안|평택|당진|예산|공주/, hub: [127.003, 36.7803], osm: { 120: 12537188, 240: 11537007, 300: 12537185, 400: 12537186, 430: 12537187, 500: 11202734, 510: 12537183, 512: 12537184, 530: 11266948, 777: 11267007, 900: 7838907, 910: 2432712, 970: 11202732, 980: 12537189, 981: 11202733, 990: 7388846, 순환5: 11015365 } },
  gongju: { city: '충청남도 공주시', pre: '29010', near: /공주|세종|대전|부여|청양|논산|천안|예산|아산/, hub: [127.1215, 36.4618], osm: { 300: 11002737, 500: 11999289, 600: 13513457 } },
  seocheon: { city: '충청남도 서천군', pre: '29012', near: /서천|부여|보령|군산/ },
  buyeo: { city: '충청남도 부여군', pre: '29013', near: /부여|논산|공주|서천|보령|청양|익산/, split: /부여|서천|보령|청양/, official: '부여군' },
  nonsan: { city: '충청남도 논산시', pre: '29013', near: /논산|부여|공주|계룡|대전|금산|익산|완주/, split: /논산|계룡|익산|공주|대전|금산|완주/, official: '논산시' },
  cheongyang: { city: '충청남도 청양군', pre: '29014', near: /청양|공주|부여|보령|홍성|예산/ },
  boryeong: { city: '충청남도 보령시', pre: '29016', near: /보령|서천|부여|청양|홍성/ },
  seosan: { city: '충청남도 서산시', pre: '29017', near: /서산|태안|당진|홍성|예산/, hub: [126.4590, 36.7819], osm: { 100: 15417471, 110: 15417475, 130: 15429697, 140: 15430036, 141: 15430168, 150: 15433825, 320: 15324082 } },
  hongseong: { city: '충청남도 홍성군', pre: '29018', near: /홍성|예산|청양|보령|서산/ },
  yesan: { city: '충청남도 예산군', pre: '29019', near: /예산|홍성|아산|당진|청양|공주|서산/ },
  dangjin: { city: '충청남도 당진시', pre: '29020', near: /당진|서산|예산|아산/, official: '당진시' },
  taean: { city: '충청남도 태안군', pre: '29021', near: /태안|서산|홍성/ },
  geumsan: { city: '충청남도 금산군', pre: '29022', near: /금산|대전|논산|옥천|영동|무주|진안|완주/ },
  okcheon: { city: '충청북도 옥천군', pre: '43002', near: /옥천|대전|보은|영동/ },
  danyang: { city: '충청북도 단양군', pre: '43003', near: /단양|제천|영월|영주/, official: '단양군' },
  yeongdong: { city: '충청북도 영동군', pre: '43004', near: /영동|옥천|무주|금산|김천|상주/, official: '영동군' },
  boeun: { city: '충청북도 보은군', pre: '43005', near: /보은|옥천|청주|청원|상주|괴산/ },
  jeungpyeong: { city: '충청북도 증평군', pre: '43006', near: /증평|괴산|청주|청원|진천|음성/, home: /증평/ },
  goesan: { city: '충청북도 괴산군', pre: '43006', near: /괴산|증평|청주|청원|음성|충주|문경|상주/, home: /^(?!.*증평)/, official: '괴산군' },
  jincheon: { city: '충청북도 진천군', pre: '43008', near: /진천|음성|청주|청원|증평|천안|안성/, split: /진천|청주|청원|천안|증평/, official: '진천군' },
  eumseong: { city: '충청북도 음성군', pre: '43008', near: /음성|진천|충주|괴산|증평|이천|안성|여주/, split: /음성|충주|괴산|이천|안성|여주/, official: '음성군' },
  jecheon: { city: '충청북도 제천시', pre: '43017', near: /제천|단양|충주|원주|영월/ },
};
// 두 자료가 다르게 부르는 정류장: 노선 현황의 이름 → 전국 정류장의 이름
const SAME = {
  asan: { '시외버스터미널.환승정류장': '시외버스터미널 건너', '고속버스터미널.시티노래방앞': '고속터미널' }, buyeo: { 서독안경원: '부여시장', 정산터미널: '정산합동정류소' }, nonsan: { '논산시내버스정류장.덕성여객': '논산시내버스정류장.덕성여객' },
  seosan: { 해미시내버스정류소: '해미', 운산: '운산면행정복지센터' }, hongseong: { 홍성터미널: '홍성종합터미널', 광시종점: '광시' }, yesan: { 예산종합버스터미널: '터미널사거리' }, okcheon: { 옥천정류장: '옥천버스터미널' }, yeongdong: { 동일버스: '영동역' }, boeun: { 보은터미널: '보은시외버스터미널' },
  jeungpyeong: { 터미널: '증평역', 음성터미널: '음성공용버스터미널' }, goesan: { 터미널: '괴산시내버스터미널', 청천정류장: '청천버스터미널', 음성터미널: '음성공용버스터미널' }, jincheon: { 무극터미널: '무극버스터미널', 진천터미널: '진천종합터미널', 음성터미널: '음성공용버스터미널' }, eumseong: { 무극터미널: '무극버스터미널', 진천터미널: '진천종합터미널', 음성터미널: '음성공용버스터미널' }, jecheon: { 장락로즈웰앞: '장락로즈웰', 수산공동정류장: '수산' },
};
const args = process.argv.slice(2), only = args.filter(a => !a.startsWith('--')), TRY = 5;
if (args.includes('--fetch')) await fetchRoutes(Object.values(CITY).flatMap(c => Object.values(c.osm || {})));
const D = (a, b) => Math.hypot((a.lat - b.lat) * 111e3, (a.lon - b.lon) * 89.2e3) / 1000;
const number = v => clean(v).replace(/^[상하](?=\d)/, '').replace(/\(.*$/, '').replace(/^(\d+(?:-\d+)*).*$/, '$1').replace(/^(\D+-\D+)-\d+$/, '$1');
const base = no => no.replace(/-\d+$/, '');
const heads = readRaw('15129754').filter(r => r['정산사업자'] === '마이비').map(r => ({ id: r['노선아이디'], no: number(r['노선번호']), a: clean(r['기점 정류장 명']), b: clean(r['종점 정류장 명']), km: +r['노선길이'] / 1000, n: +r['경유정류장수'] })).filter(r => r.km > 1.5 && r.n > 3 && !/^(기점|종점)\(|정보없음/.test(r.a + '|' + r.b) && !/^(기점|종점)\(/.test(r.b));
// 아산: 시가 공개한 배차간격
const gaps = new Map(); for (const r of readRaw('15122485')) { const m = r['배차간격'].match(/\d+/g); if (m && +m[0]) gaps.set(r['노선명'].trim(), (+m[0] + +(m[1] || m[0])) / 2); }
// 천안: 시가 공개한 하루 횟수(편도 기준). 비고가 '편도'면 한 방향만 센 것
const cheonan = new Map(); for (const r of readRaw('15085744')) { const v = Object.values(r); cheonan.set(v[1], Math.max(1, Math.round(+v[4] / (/편도/.test(v[5]) ? 1 : 2)))); }
// 군이 공개한 경유지: 번호 → [이름 ...] (기점, 경유지, 종점)
const fix = v => clean(v).replace(/^쳥양/, '청양').replace(/^졍산/, '정산');
const vias = { cheongyang: new Map(), danyang: new Map(), asan: new Map() }, oneWay = new Map(), HUB = { 청양: '청양시내버스터미널', 정산: '정산합동정류소', 부여: '부여시장', 홍성: '홍성종합터미널', 예산: '터미널사거리' }, times = new Map();
for (const r of readRaw('15029224')) { const L = [r['기점'], r['경유지1'], r['경유지2'], r['경유지3'], r['경유지4'], r['경유지5'], r['종점']].map(fix).filter(Boolean); if (r['기점'] && !vias.cheongyang.has(r['노선번호'])) vias.cheongyang.set(r['노선번호'], L); }
// 아산: 가는 방향마다 떠나는 정류장 번호와 끝 마을 이름, 거리가 있다
{ const at = new Map(nationalStops().map(s => [s.id, s.name])); for (const r of readRaw('15122485')) { const no = r['노선명'].trim(), a = at.get('ASB' + r['출발정류장번호'].trim()), to = clean(r['노선설명']); if (a && to && !vias.asan.has(no)) { vias.asan.set(no, [a, to]); oneWay.set(no, +r['전체노선길이'] / 1000); } } }
for (const r of readRaw('3072400')) {
  const no = clean(r['노선번호']), split = v => clean(v).split(/[,/]/).map(s => s.trim()).filter(Boolean), t = hhmm(r['기점출발']);
  if (!vias.danyang.has(no)) vias.danyang.set(no, [clean(r['기점지']), ...split(r['경유지(기점)']), clean(r['회차지']), ...split(r['경유지(종점)']), clean(r['종점지'])].filter(Boolean));
  if (t) { if (!times.has(no)) times.set(no, []); times.get(no).push(t); }
}
const src = (n, name, date, what) => ({ name, license: '이용허락범위 제한 없음', url: `https://www.data.go.kr/data/${n}/fileData.do`, date, for: what });

// 홍성, 예산, 증평은 전국 정류장 파일에 몇 곳 없다: 홍성은 군의 정류소 파일, 예산과 증평은 OSM 정류장으로 채운다
const stopsOf = [...nationalStops()];
for (const r of readRaw('15114013')) if (+r['위도'] > 36) stopsOf.push({ id: 'HS' + r['연번'], name: r['정류소명'], lat: +r['위도'], lon: +r['경도'], city: '충청남도 홍성군', ars: '' });
{
  const cell = new Set(); for (const s of stopsOf) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) cell.add(Math.floor(s.lat * 250) + i + ',' + (Math.floor(s.lon * 200) + j));
  zlib.gunzipSync(fs.readFileSync(path.join(DIR, 'official/osm-stops.tsv.gz'))).toString('utf8').trimEnd().split('\n').forEach((l, i) => {
    const [x, z, , , name] = l.split('\t'), lon = x / 10 / O.kx + O.lon, lat = O.lat - z / 10 / O.kz;
    const town = lat > 36.52 && lat < 36.82 && lon > 126.63 && lon < 127 ? '충청남도 예산군' : lat > 36.72 && lat < 36.83 && lon > 127.52 && lon < 127.65 ? '충청북도 증평군' : '';
    if (name && town && !cell.has(Math.floor(lat * 250) + ',' + Math.floor(lon * 200))) stopsOf.push({ id: 'OSM' + Math.round(x) + '_' + Math.round(z), name, lat: +lat.toFixed(6), lon: +lon.toFixed(6), city: town, ars: '' });
  });
}
let weekdays;
const originRows = () => weekdays ??= readRaw('15150451');
for (const [slug, C] of Object.entries(CITY)) {
  if (only.length && !only.includes(slug)) continue;
  const list = stopsOf.filter(s => C.near.test(s.city)), own = C.city.split(' ')[1], routes = [], lost = new Map(), used = new Set();
  const names = new Map(); for (const s of list) { const k = key(s.name); if (!names.has(k)) names.set(k, []); names.get(k).push(s); }
  /** 이름에 맞는 정류장. 같은 자리(300 m)의 것은 하나로, 자기 시군이 먼저 */
  const seen = new Map(), find = name => {
    if (seen.has(name)) return seen.get(name);
    const k = key(SAME[slug]?.[name] || name); let L = names.get(k) || [];
    if (!L.length && k.length > 1) L = list.filter(s => key(s.name).startsWith(k) || k.length > 3 && k.startsWith(key(s.name)) && key(s.name).length > 3); if (!L.length && k.length > 1) L = list.filter(s => key(s.name).includes(k));
    if (!L.length) for (const p of name.split(/[.,/]/).filter(p => key(p).length > 2).reverse()) { L = names.get(key(p)) || []; if (L.length) break; }
    const o = []; for (const s of [...L].sort((a, b) => b.city.includes(own) - a.city.includes(own) || key(a.name).length - key(b.name).length)) if (!o.some(q => D(q, s) < .3)) o.push(s);
    seen.set(name, o); return o;
  };
  const near = list.filter(s => s.city.includes(own) || D(s, list.find(q => q.city.includes(own))) < 32), box = [Math.min(...near.map(s => s.lat)), Math.min(...near.map(s => s.lon)), Math.max(...near.map(s => s.lat)), Math.max(...near.map(s => s.lon))];
  // 길 찾기가 오래 걸려서 찾은 구간을 raw/bus/way-<시군>.json에 남긴다. 도로나 정류장 자료가 바뀌면 지우고 다시 만든다
  const store = path.join(RAW, `way-${slug}.json`), byId = new Map(near.map(s => [s.id, s])), memo = new Map(fs.existsSync(store) ? Object.entries(JSON.parse(fs.readFileSync(store, 'utf8'))).filter(([, v]) => !v || v[1].every(i => byId.has(i))).map(([k, v]) => [k, v && { km: v[0], stops: v[1].map(i => byId.get(i)) }]) : []);
  let graph; const roads = () => (graph ||= roadGraph(box, 2000));
  // 터미널 안길처럼 다른 길과 끊긴 곳에 있는 정류장은 가까운 정류장에서 길을 찾는다
  const place = s => xz(s.lon, s.lat), probe = near.filter((_, i) => i % Math.ceil(near.length / 6) === 0), firm = new Map();
  const joined = s => probe.filter(q => D(q, s) > 1 && roads().route(place(s), place(q))).length >= 3;
  const anchor = s => { if (!firm.has(s)) firm.set(s, joined(s) ? s : near.filter(q => q !== s && D(q, s) < .7).sort((x, y) => D(x, s) - D(y, s)).slice(0, 12).find(joined) || s); return firm.get(s); };
  const pair = (a, b) => {
    const k = a.id + '>' + b.id; if (memo.has(k)) return memo.get(k);
    const cut = s => firm.has(s) && firm.get(s) !== s; // 끊긴 줄 이미 아는 정류장은 다시 찾지 않는다
    let f = cut(a) || cut(b) ? { miss: [1] } : fill(roads(), [a, b], near);
    // 한쪽만 끊긴 때가 많아서 떠나는 쪽부터 옮겨 보고, 그래도 안 되면 양쪽을 옮긴다
    for (const both of [false, true]) {
      if (!f.miss.length) break;
      const A = anchor(a), B = both || cut(b) ? anchor(b) : b; if (A === a && B === b) continue;
      f = A === B ? { stops: [A], km: 0, miss: [] } : fill(roads(), [A, B], near); f = { ...f, stops: [...(A !== a ? [a] : []), ...f.stops, ...(B !== b ? [b] : [])] };
    }
    memo.set(k, f.miss.length ? null : f); return memo.get(k);
  };
  const link = (...V) => { let o = null; for (let i = 1; i < V.length; i++) { const f = pair(V[i - 1], V[i]); if (!f) return null; o = o ? { stops: [...o.stops, ...f.stops.slice(1)], km: o.km + f.km } : f; } return o; };
  const tidy = L => L.filter((s, i) => s !== L[i - 1]);
  const lose = (no, why) => { if (!lost.has(why)) lost.set(why, new Set()); lost.get(why).add(no); };

  // 1. OSM에 길이 있는 노선
  for (const [no, rel] of Object.entries(C.osm || {})) {
    const o = load(rel), p = thereAndBack(o, C.hub); if (!p || p.cover < .75) { lose(no, 'OSM 길이 성김'); continue; }
    const stops = along(p.path).hits.map(q => q.s); if (stops.length < 6) continue; const turn = turnOf(stops), h = /(\d\d:\d\d)-(\d\d:\d\d)/.exec(o.tags.opening_hours || ''), i = /(?:00:)?(\d+)$/.exec(o.tags.interval || ''), g = gaps.get(no);
    const t = h && i ? { wd: [h[1], h[2], runsOf(h[1], h[2], +i[1])] } : slug === 'asan' && g ? { wd: ['06:10', '22:00', runsOf('06:10', '22:00', g)] } : guess(stops);
    routes.push({ id: 'osm' + rel, no, kind: 'city', from: stops[0].name, to: stops[turn].name, ...(turn > 0 && turn < stops.length - 1 && { turn }), stops, ...t, est: ['stops', 'runs', 'hours'] }); used.add(no);
  }
  // 2. 노선 현황의 기점과 종점
  const H = heads.filter(r => slug !== 'danyang' && r.id.startsWith(C.pre) && !used.has(r.no) && (slug !== 'cheonan' || cheonan.has(r.no))), one = [], ring = [];
  const mine = r => { const a = find(r.a)[0], b = find(r.b)[0]; if (C.home) return C.home.test(r.a + r.b); return !C.split || !a || C.split.test((/논산시내버스|부여여객|진천터미널|무극|음성/.test(r.b) && b || a).city); };
  // 이름이 달라도 두 끝이 붙어 있으면 도는 노선이다
  const loops = r => { if (key(r.a) === key(r.b)) return true; const a = find(r.a)[0], b = find(r.b)[0]; return a && b && r.km > 5 && D(a, b) < 1.5 && D(a, b) * 4 < r.km; };
  for (const r of H) if (mine(r)) (loops(r) ? ring : one).push(r);
  const visited = new Set(), legs = [], all2 = new Set();
  for (const r of one) {
    const A = find(r.a).slice(0, TRY), B = find(r.b).slice(0, TRY); let best = null;
    if (!A.length || !B.length) { lose(r.no, '정류장 이름을 못 찾음'); continue; }
    for (const a of A) for (const b of B) { const d = D(a, b); if (d > r.km * 1.05 || d < .3) continue; const f = link(a, b); if (!f) continue; const e = Math.abs(Math.log(f.km / r.km)); if (!best || e < best.e) best = { e, f, a, b, q: f.km / r.km }; }
    // 자료의 거리가 가장 짧은 길보다 훨씬 길면 어느 마을을 들르는 노선이다: 거리가 맞는 마을 하나를 골라 거친다(짐작)
    if (best && best.q < .65 && !(C.osm && slug !== 'gongju' && slug !== 'seosan')) {
      const { a, b } = best, want = r.km / 1.35, L = near.filter(s => s.city.includes(own)).map(s => [Math.abs((D(a, s) + D(s, b)) / want - 1) + (visited.has(s) ? .5 : 0), s]).filter(x => x[0] < .7).sort((x, y) => x[0] - y[0]).filter(([, s], i, o) => !o.slice(0, i).some(([, q]) => D(q, s) < .7)).slice(0, 4);
      let top = null; for (const [c, v] of L) { const f = link(a, v, b); if (!f) continue; const e = Math.abs(Math.log(f.km / r.km)) + .3 * Math.abs(Math.log(f.stops.length / r.n)) + c * .2; if (Math.abs(f.km / r.km - 1) < .25 && (!top || e < top.e)) top = { e, f, a, b, q: f.km / r.km, v }; }
      if (top) { best = top; for (const s of top.f.stops) visited.add(s); }
    }
    if (!best || best.q < .65 || best.q > 1.25) { lose(r.no, '거리가 맞지 않음'); continue; }
    legs.push({ ...r, ...best });
  }
  // 한국교통안전공단 파일에만 있는 편도 노선: 기점과 종점 정류장 번호가 정확하지만 거리는 없다
  if (C.official && slug !== 'danyang') {
    const at = new Map(list.map(s => [s.id, s]));
    for (const o of officialRoutes()) if (o.city === C.official) {
      const no = number(o.no), a = at.get(o.fromId), b = at.get(o.toId); if (!a || !b || legs.some(l => l.no === no)) continue;
      if (D(a, b) < 1.5) { lose(no, '도는 곳을 모름'); all2.add(no); continue; }
      const f = link(a, b); all2.add(no); if (f) legs.push({ id: 'K' + o.id, no, a, b, f, km: f.km, n: f.stops.length }); else lose(no, '길을 못 이음');
    }
  }
  // 가는 노선과 오는 노선을 짝지어 왕복 하나로
  const done = new Set();
  for (const l of legs) {
    if (done.has(l)) continue; done.add(l);
    for (const o of legs) if (!done.has(o) && o.no === l.no && D(o.a, l.a) < .4 && D(o.b, l.b) < .4) done.add(o); // 같은 갈래
    const back = legs.find(o => !done.has(o) && base(o.no) === base(l.no) && D(o.a, l.b) < .4 && D(o.b, l.a) < .4);
    if (back) { for (const o of legs) if (!done.has(o) && o.no === back.no && D(o.a, back.a) < .4 && D(o.b, back.b) < .4) done.add(o); }
    const stops = tidy([...l.f.stops, ...(back ? back.f.stops : [])]);
    if (stops.length > 3) routes.push({ id: (l.v || back?.v ? 'guess-' : '') + l.id, no: l.no, from: l.a.name, to: l.b.name, ...(back && { turn: l.f.stops.length - 1 }), stops });
  }
  // 3. 기점으로 돌아오는 노선: 군이 공개한 경유지, 아니면 같은 번호의 끝
  const V = vias[slug], had = new Set();
  const byVia = (no, L, km) => {
    const o = [];
    for (const n of L) { const c = find(HUB[n] || n), p = o.at(-1); if (!c.length) continue; const s = p ? [...c].slice(0, 12).sort((a, b) => D(a, p) + (a.city.includes(own) ? 0 : 6) - D(b, p) - (b.city.includes(own) ? 0 : 6))[0] : c[0]; if (s !== p && !(p && D(s, p) > 28)) o.push(s); }
    if (o.length < 2 || L.length > 3 && o.length < L.length * .6) return null; const f = link(...o); if (!f) return null;
    return !km || f.km / km > .6 && f.km / km < 1.5 ? { stops: f.stops, ends: o } : null;
  };
  if (V) for (const [no, L] of V) {
    if (used.has(no) || routes.some(r => r.no === no)) { had.add(no); continue; }
    const h = heads.find(r => r.id.startsWith(C.pre) && r.no === no), v = byVia(no, L, slug === 'asan' ? oneWay.get(no) : h?.km); if (!v) { lose(no, '경유지를 못 맞춤'); continue; }
    const round = key(L[0]) === key(L.at(-1)), stops = round ? v.stops : tidy([...v.stops, ...link(...[...v.ends].reverse())?.stops || []]), turn = round ? turnOf(stops) : v.stops.length - 1; had.add(no);
    routes.push({ id: 'via-' + no, no, from: v.ends[0].name, to: stops[turn].name, ...(turn > 0 && turn < stops.length - 1 && { turn }), stops });
  }
  const blind = [];
  for (const r of ring) {
    if (had.has(r.no) || routes.some(q => q.id === 'ring-' + r.no)) continue;
    const a = find(r.a)[0]; if (!a) { lose(r.no, '정류장 이름을 못 찾음'); continue; }
    const ends = new Set(one.filter(o => base(o.no) === base(r.no)).flatMap(o => [...find(o.a).slice(0, 2), ...find(o.b).slice(0, 2)]).filter(s => D(s, a) > .8)); let best = null;
    for (const b of ends) { if (D(a, b) * 2 > r.km) continue; const f = link(a, b, a); if (!f) continue; const e = Math.abs(f.km / r.km - 1); if (e < .15 && (!best || e < best.e)) best = { e, f, b }; }
    if (!best) { lose(r.no, '도는 곳을 모름'); blind.push([r, a]); continue; }
    const turn = best.f.stops.indexOf(best.b); routes.push({ id: 'ring-' + r.no, no: r.no, from: a.name, to: best.b.name, turn, stops: tidy(best.f.stops) });
  }
  // 4. 어디를 도는지 모르는 노선(천안, 아산은 뺀다): 거리와 정류장 수가 맞는 마을까지 갔다 온다. 같은 백 번대는 같은 쪽으로 보내고, 버스가 아직 안 가는 마을을 먼저 고른다. 번호와 마을의 짝은 짐작이다
  if (!C.osm || slug === 'gongju' || slug === 'seosan') {
    const cover = new Set(routes.flatMap(r => r.stops)), dir = new Map(), way = (a, b) => Math.atan2((b.lon - a.lon) * .8, b.lat - a.lat), apart = (x, y) => Math.abs(Math.atan2(Math.sin(x - y), Math.cos(x - y))), sort = no => no.length > 2 ? no.slice(0, -2) : no.slice(0, 1), got = new Set(routes.map(r => base(r.no)));
    for (const r of routes) { const a = r.stops[0], b = r.stops[r.turn || r.stops.length - 1], k = sort(base(r.no)); if (D(a, b) > 1.5 && !dir.has(k)) dir.set(k, way(a, b)); }
    const own2 = near.filter(s => slug === 'jeungpyeong' ? /증평|괴산|청주|청원/.test(s.city) : s.city.includes(own)); // 증평 버스는 괴산과 청주 마을로 많이 간다
    for (const [r, a] of blind) {
      const b0 = base(r.no); if (got.has(b0)) continue; const k = sort(b0), want = r.km / 2 / 1.35;
      const L = own2.filter(s => D(a, s) > .8 && Math.abs(D(a, s) / want - 1) < .3 && (!dir.has(k) || apart(dir.get(k), way(a, s)) < .8)).map(s => [Math.abs(D(a, s) / want - 1) + (cover.has(s) ? 1 : 0), s]).sort((x, y) => x[0] - y[0]).filter(([, s], i, o) => !o.slice(0, i).some(([, q]) => D(q, s) < .7)).slice(0, 5);
      let best = null; for (const [c, s] of L) { const f = link(a, s, a); if (!f) continue; const e = Math.abs(Math.log(f.km / r.km)) + .4 * Math.abs(Math.log(f.stops.length / r.n)) + c * .2; if (Math.abs(f.km / r.km - 1) < .25 && (!best || e < best.e)) best = { e, f, s }; }
      if (!best) { lose(r.no, '맞는 마을이 없음'); continue; }
      got.add(b0); if (!dir.has(k)) dir.set(k, way(a, best.s)); for (const s of best.f.stops) cover.add(s);
      routes.push({ id: 'guess-' + r.no, no: r.no, from: a.name, to: best.s.name, turn: best.f.stops.indexOf(best.s), stops: tidy(best.f.stops) });
    }
  }
  if (slug === 'cheonan') for (const r of routes) { const n = cheonan.get(r.no); if (n) { r.kind = 'city'; r.wd = n === 1 ? ['07:30', '07:30', 1] : n < 8 ? ['06:30', '20:30', n] : ['06:00', '22:30', n]; delete r.sat; delete r.sun; r.est = ['stops', 'hours']; } }
  // 시간이 공개된 비슷한 시군(단양, 논산, 부여, 당진, 고흥, 영주, 남해 등)은 갈래 하나에 하루 1~3회가 보통이다
  const few = L => { const g = guess(L); return /천안|아산/.test(own) ? g : /시$/.test(own) && g.wd[2] > 50 ? { wd: ['06:20', '21:30', 10] } : g.wd[2] > 10 ? { wd: ['06:40', '20:00', 5] } : { wd: ['07:00', '19:00', 3] }; };
  // 5. 시간: 공식 파일에 있으면 그것, 없으면 추정. 한 번호가 여러 갈래면 추정 횟수를 나눠 갖고, 첫차를 갈래마다 어긋나게 한다
  const registry = C.official ? officialRoutes().filter(r => r.city === C.official) : [];
  let usedOrigins = false;
  const off = registry.filter(r => r.wd), many = new Map(); for (const r of routes) if (!r.wd) many.set(base(r.no), (many.get(base(r.no)) || 0) + 1);
  const turnNo = new Map(), kind = /시$/.test(own) ? 'city' : 'rural';
  for (const r of routes) {
    if (r.wd) continue; r.kind = kind;
    const t = slug === 'danyang' && times.get(r.no), g = slug === 'asan' && (gaps.get(r.no) || gaps.get(base(r.no))); r.est = ['stops'];
    if (t) { r.wd = [...new Set(t)].sort(); continue; }
    const origin = originSchedule(r, registry, originRows);
    if (origin) { Object.assign(r, origin); usedOrigins = true; continue; }
    const o = off.find(q => q.no === r.no);
    if (o) { const f = d => minutes(d[1]) < minutes(d[0]) ? [d[0], d[0], d[2]] : d; r.wd = f(o.wd); if (o.sat) r.sat = f(o.sat); if (o.sun) r.sun = f(o.sun); continue; }
    r.est.push('runs', 'hours');
    const all = g ? { wd: ['06:10', '22:00', runsOf('06:10', '22:00', g)] } : few(r.stops), k = many.get(base(r.no)), i = turnNo.get(base(r.no)) || 0; turnNo.set(base(r.no), i + 1);
    const cut = d => { const n = Math.max(1, Math.round(d[2] / k)), a = minutes(d[0]), b = minutes(d[1]), step = (b - a) / Math.max(1, n * k), at = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(Math.round(m / 5) * 5 % 60).padStart(2, '0'); const x = Math.floor((a + step * (i % (n * k))) / 5) * 5, y = Math.floor((b - step * (k - 1 - i)) / 5) * 5; return k === 1 ? d : n === 1 ? [at(x), at(x), 1] : [at(x), at(Math.max(x, y)), n]; };
    r.wd = cut(all.wd); if (all.sat) { r.sat = cut(all.sat); r.sun = cut(all.sun); }
  }
  fs.writeFileSync(store, JSON.stringify(Object.fromEntries([...memo].map(([k, f]) => [k, f && [f.km, f.stops.map(s => s.id)]]))));
  const GAP = kind === 'city' ? 12 : 20, good = routes.filter(r => r.stops.length > 3 && !r.stops.some((s, i) => i && (D(r.stops[i - 1], s) > GAP * .98 || s === r.stops[i - 1]))), ids = new Set();
  for (const r of good) { let id = r.id, i = 2; while (ids.has(id)) id = r.id + '-' + i++; ids.add(r.id = id); if (r.turn >= r.stops.length - 1) delete r.turn; }
  const sources = [
    src(15129754, '국토교통부_대중교통 노선현황', '2026-07-03', '노선 번호, 기점과 종점, 거리(정류장 순서는 길을 따라 채운 추정)'),
    src(15067528, '국토교통부 전국 버스정류장 위치정보', '2026-12', '정류장 이름과 위치'),
    ...(C.osm ? [{ name: 'OpenStreetMap 버스 노선', license: 'ODbL 1.0', url: 'https://www.openstreetmap.org/copyright', date: '2026-12-24', for: `다니는 길: ${Object.keys(C.osm).length}개 노선` }] : []),
    ...(slug === 'hongseong' ? [src(15114013, '충청남도 홍성군_버스정류소', '2026-06-30', '정류장 이름과 위치')] : []),
    ...(slug === 'yesan' || slug === 'jeungpyeong' ? [{ name: 'OpenStreetMap 버스 정류장', license: 'ODbL 1.0', url: 'https://www.openstreetmap.org/copyright', date: '2026-11-18', for: '공식 파일에 없는 정류장의 이름과 위치' }] : []),
    ...(C.official ? [src(15105964, '한국교통안전공단 노선 정보', '2026-12', '일부 노선의 첫차, 막차, 하루 횟수')] : []),
    ...(slug === 'cheongyang' ? [src(15029224, '충청남도 청양군_농어촌버스 노선번호표', '2026-11-25', '경유지')] : []),
    ...(slug === 'danyang' ? [src(3072400, '충청북도_단양군_시내버스 시간표', '2025-09-15', '경유지와 출발 시각')] : []),
    ...(slug === 'cheonan' ? [src(15085744, '충청남도 천안시_시내버스운수업체별노선현황', '2026-12-16', '하루 횟수')] : []),
    ...(slug === 'asan' ? [src(15122485, '충청남도 아산시_버스정보시스템노선정보', '2026-08-31', '배차간격')] : []),
    ...(usedOrigins ? [src(15150451, '한국교통안전공단 버스 노선 및 시간표 정보', '2026-07-22', '기점 첫차와 막차, 하루 횟수')] : []),
  ];
  const text = r => ({ id: r.id, no: r.no, kind: r.kind, from: clean(r.from), to: clean(r.to), ...(r.turn && { turn: r.turn }), stops: r.stops, wd: r.wd, ...(r.sat && { sat: r.sat }), ...(r.sun && { sun: r.sun }), est: r.est });
  writeCity('chungcheong', slug, { city: C.city, sources, routes: good.map(text) });
  const has = new Set(good.map(r => r.no)), some = new Set(good.map(r => base(r.no))), all = new Set([...all2, ...H.filter(mine).map(r => r.no), ...Object.keys(C.osm || {}), ...(V ? V.keys() : [])]);
  console.log(`  ${C.city}: 번호 ${new Set([...has].map(base)).size}/${new Set([...all].map(base)).size}, 마을을 짐작한 노선 ${good.filter(r => r.id.startsWith('guess-')).length}`, [...lost].map(([w, s]) => `${w} ${[...s].filter(n => !has.has(n) && !some.has(base(n))).length}`).join(', '));
}
