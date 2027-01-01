#!/usr/bin/env node
// 대전광역시와 충남 계룡시: 시가 공개한 노선별 경로 좌표(왕복 한 바퀴)를 따라 길가 정류장을 차례대로 넣는다.
// OSM 노선에 서는 정류장이 있으면(급행, 광역은 많이 건너뛴다) 그 정류장만 남긴다. 마을버스는 유성구 파일에 차례가 그대로 있다
// 먼저: node scripts/bus/get.mjs 15178240 15023415 && node scripts/bus/cities/daejeon.mjs --fetch
import { clean, key, nationalStops, readRaw, writeCity } from '../lib.mjs';
import { along, guess, runsOf, turnOf } from './along.mjs';
import { fetchRoutes, load } from './osm-routes.mjs';

// 정류장이 적혀 있는 OSM 노선: 번호 → [가는 길, 오는 길]
const OSM = {
  급행2: [10727026, 17916324], 급행4: [17916379, 17916390], B1: [7800459, 17998857], 1002: [10732200, 18003379], 2002: [10727255, 19334960], 63: [10755607, 19323755], 101: [17999027, 17999026], 102: [10727254, 18002355], 105: [12007302, 18955533], 106: [12096289, 18961469], 201: [18974588, 12520196], 314: [19042572, 13166693], 316: [13166896, 19066401], 501: [10727387, 19226712], 512: [13167129, 19276899],
  601: [19292609, 10743519], 602: [13167273, 19310245], 604: [10729471, 19313323], 606: [12513866, 19317359], 607: [10727258, 19317658], 616: [19323600, 13166897], 622: [10743518, 19323746], 701: [19323774, 12520198], 707: [19378491, 19378492], 711: [19324392, 12513863], 75: [11006404, 19324385], 802: [19324391, 12022828],
};
if (process.argv.includes('--fetch')) await fetchRoutes(Object.values(OSM).flat());
const D = (a, b) => Math.hypot((a.lat - b.lat) * 111e3, (a.lon - b.lon) * 89e3);
const same = (s, n) => D(s, n) < 20 || key(s.name) === key(n.name) && D(s, n) < 120;
const byName = new Map(nationalStops().filter(s => s.city.includes('대전')).map(s => [s.ars, s]));
/** OSM opening_hours와 interval → [첫차, 막차, 횟수] */
const osmTime = t => { const h = /(\d\d:\d\d)-(\d\d:\d\d)/.exec(t.opening_hours || ''), g = +t.interval; return h && g ? [h[1], h[2], runsOf(h[1], h[2], g)] : null; };

const P = new Map();
for (const r of readRaw('15178240')) { const k = r['노선ID']; if (!P.has(k)) P.set(k, { name: r['노선번호'], L: [] }); P.get(k).L.push([+r['링크순번'], /\((.*)\)/.exec(r['링크경로좌표'])[1].split(',').map(p => p.trim().split(/\s+/).map(Number))]); }
const village = new Map();
for (const r of readRaw('15023415')) { const no = r['버스번호'], s = byName.get(r['정류장 관리번호']); if (!village.has(no)) village.set(no, []); village.get(no).push({ s: s || { id: 'YS' + r['정류장 관리번호'], name: r['정류장명'], lat: +r['위도'], lon: +r['경도'] }, way: r['방향'] }); }

// 지나는 노선 수: 급행이 설 만한 큰 정류장을 고를 때 쓴다
const hits = new Map([...P].map(([id, r]) => [id, along(r.L.sort((a, b) => a[0] - b[0]).flatMap(v => v[1])).hits])), busy = new Map();
for (const H of hits.values()) for (const s of new Set(H.map(q => q.s))) busy.set(s, (busy.get(s) || 0) + 1);

const out = { daejeon: [], gyeryong: [] }, seen = new Set();
for (const [id, { name }] of P) {
  const [, num, tail] = /^(.+?)번?\((.*)\)$/.exec(name), no = /^급행,|^급,/.test(tail) || id === '187000006' ? '급행' + num : /^마을,/.test(tail) ? '마을' + num : num, title = tail.replace(/^(급행|급|마을),/, '');
  if (/^(1001|M1)$/.test(no)) continue; // 세종 파일에 시간까지 있다
  if (seen.has(no + title)) continue; seen.add(no + title);
  let stops, est = ['stops', 'runs', 'hours'], turn, time = null;
  const V = village.get(no);
  if (V) {
    const L = V.filter((q, i) => q.s.id !== V[i - 1]?.s.id); stops = L.map(q => q.s); turn = L.findIndex(q => q.way !== L[0].way); est = ['runs', 'hours'];
  } else {
    let H = hits.get(id); const rel = OSM[no]?.map(load);
    if (rel) {
      const want = rel.flatMap(r => r.stops), K = H.filter(q => want.some(n => same(q.s, n)));
      if (want.filter(n => K.some(q => same(q.s, n))).length > want.length * .85) H = K; else console.log(no, 'OSM 정류장과 맞지 않아 경로만 씀');
      time = osmTime(rel[0].tags);
    } else if (/^급행/.test(no)) { // 급행: 600 m마다 노선이 가장 많이 서는 정류장
      const K = []; for (let i = 0; i < H.length;) { const w = H.filter(q => q.at >= H[i].at && q.at < H[i].at + 600), b = w.reduce((a, q) => busy.get(q.s) > busy.get(a.s) ? q : a); K.push(b); i = H.indexOf(w.at(-1)) + 1; }
      H = [H[0], ...K.filter(q => q !== H[0] && q !== H.at(-1)), H.at(-1)];
    }
    stops = H.map(q => q.s).filter((s, i, a) => s !== a[i - 1]); turn = turnOf(stops);
  }
  const [from, to] = clean(title).split('~');
  const r = { id, no, kind: /^급행/.test(no) ? 'express' : /^(B1|1002|2002|3002|A5)$/.test(no) ? 'metro' : V ? 'village' : 'city', from, to, ...(turn > 0 && turn < stops.length - 1 && { turn }), stops, ...(time ? { wd: time } : /^급행/.test(no) ? { wd: ['05:45', '22:30', 68] } : guess(stops)), est };
  out[id.startsWith('291') ? 'gyeryong' : 'daejeon'].push(r);
}
const sources = [
  { name: '대전광역시_시내버스 노선별 경로 좌표', license: '이용허락범위 제한 없음', url: 'https://www.data.go.kr/data/15178240/fileData.do', date: '2026-12-01', for: '노선 번호와 다니는 길(정류장은 길가의 것을 차례대로 넣은 추정)' },
  { name: '국토교통부 전국 버스정류장 위치정보', license: '이용허락범위 제한 없음', url: 'https://www.data.go.kr/data/15067528/fileData.do', date: '2026-12', for: '정류장 이름과 위치' },
  { name: 'OpenStreetMap 버스 노선', license: 'ODbL 1.0', url: 'https://www.openstreetmap.org/copyright', date: '2026-12-24', for: '큰 노선이 서는 정류장, 일부 첫차와 배차' },
];
writeCity('chungcheong', 'daejeon', { city: '대전광역시', sources: [...sources, { name: '대전광역시 유성구_버스 정류장정보', license: '이용허락범위 제한 없음', url: 'https://www.data.go.kr/data/15023415/fileData.do', date: '2026-06-22', for: '마을버스 정류장 순서' }], routes: out.daejeon });
writeCity('chungcheong', 'gyeryong', { city: '충청남도 계룡시', sources, routes: out.gyeryong });
