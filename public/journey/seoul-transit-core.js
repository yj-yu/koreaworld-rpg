// 서울 실제 대중교통 자료 코어 (DOM 없음, node 테스트 가능). 폰(public/phone/phone.js), 길거리 버스 번호(public/carjack/street-traffic.js),
// 지하철 역 안내(src/subway.js 프롬프트)가 같이 쓴다. 자료는 두 파일이고, 없으면(아직 안 구운 저장소) null 을 돌려 예전 동작을 그대로 둔다.
//   public/data/seoul-bus-real.json    scripts/import-seoul-bus.py: 서울 버스 노선(BIS 노선 정보, 배차 간격, 첫차, 막차),
//                                        노선별 정류소 차례, 정류소별 시간대별 승하차(서울 열린데이터광장 CardBusTimeNew)
//   public/data/seoul-subway-real.json  scripts/import-seoul-rail.mjs: 역별 시간대별 승하차와 운행일별 일반열차 시각표
// 승하차 인원은 한 달 합계를 그 달 날수로 나눈 하루 평균(실측 통계). 도착까지 남은 시간은 시간표 출발 시각(지하철, 실제)과
// 배차 간격(버스, 실제 간격에서 계산한 예상)으로 구한다. 혼잡도 4단계는 서울 전체 역(또는 정류소) 시간대 값의 분위로 나눈 모형 분류다.

// 노선 이름(통계, 시간표마다 '1호선', '01호선', '9호선2~3단계', '경의선', '분당선' 처럼 다름)을 게임 노선 id(public/data/subway-stations.json lines)로
import { holidayOf } from '../lib/kr-holidays.js';
import { busArrivals } from './bus-arrivals.js';
const LINE_RULES = [
  [/GTX[- ]?A/i, 'GTX-A'], [/신분당/, '신분당'], [/우이신설/, '우이신설'], [/신림/, '신림'], [/공항/, '공항'],
  [/경의|중앙선|경원선/, '경의중앙'], [/수인|분당/, '수인분당'], [/경춘/, '경춘'],
  [/^0?([1-9])(?:호선|$|\D)/, m => m[1]], [/^line\s*0?([1-9])$/i, m => m[1]],
];
export function lineId(raw) {
  const s = String(raw ?? '').trim();
  for (const [re, v] of LINE_RULES) { const m = s.match(re); if (m) return typeof v === 'function' ? v(m) : v; }
  return '';
}
// 역 이름 열쇠: 괄호 덧이름(총신대입구(이수)), 끝의 '역', 띄어쓰기를 뗀다. 서울역과 서울은 같은 열쇠 '서울'
export const stnKey = name => String(name ?? '').replace(/\(.*?\)|（.*?）/g, '').replace(/\s+/g, '').replace(/역$/, '');

// 시간표 압축: 분(하루 0분 기준, 자정 넘은 열차는 1440 넘음) 오름차순 배열을 문자열로. 첫 값은 base36 세 글자, 그 뒤는 앞 값과의 차이를
// 한 글자(0~35분), 그보다 크면 '~' 와 세 글자.
const b36 = (n, w) => n.toString(36).padStart(w, '0');
export function encTimes(mins) {
  const a = [...new Set(mins.filter(Number.isFinite).map(Math.round))].sort((x, y) => x - y);
  if (!a.length) return '';
  let s = b36(a[0], 3);
  for (let i = 1; i < a.length; i++) { const d = a[i] - a[i - 1]; s += d < 36 ? d.toString(36) : '~' + b36(d, 3); }
  return s;
}
export function decTimes(s) {
  if (!s) return [];
  const out = [parseInt(s.slice(0, 3), 36)];
  for (let i = 3; i < s.length;) {
    if (s[i] === '~') { out.push(out.at(-1) + parseInt(s.slice(i + 1, i + 4), 36)); i += 4; } else { out.push(out.at(-1) + parseInt(s[i], 36)); i++; }
  }
  return out;
}
// 'HH:MM:SS', 'HHMM', 'YYYYMMDDHHMMSS' 를 분으로. 새벽 0~3시는 운행일 기준으로 1440 을 더한다(막차가 자정 넘어 감)
const SERVICE_START = 3 * 60;
export function toMin(t, late = true) {
  let s = String(t ?? '').trim();
  if (/^\d{12}(?:\d{2})?$/.test(s)) s = s.slice(8);
  else s = s.replace(/^\d{4}-\d{2}-\d{2}[T ]/, '');
  const time = /^(\d{1,2}):([0-5]\d)(?::[0-5]\d)?$/.exec(s) || /^(\d{2})([0-5]\d)(?:[0-5]\d)?$/.exec(s);
  if (!time) return NaN;
  const m = +time[1] * 60 + +time[2];
  if (m >= 1440 + SERVICE_START) return NaN;
  return late && m < SERVICE_START ? m + 1440 : m;
}
export const hhmm = m => { m = ((Math.round(m) % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
// 지금(서울 시각, 분) 다음 출발: { wait(분), at(분) } 또는 null(오늘 운행 끝). 새벽 0~3시는 전날 운행일의 1440 뒤로 본다
export function nextDeparture(times, nowMin) {
  if (!times?.length) return null;
  const now = nowMin < SERVICE_START ? nowMin + 1440 : nowMin;
  for (const t of times) if (t >= now) return { wait: t - now, at: t };
  return null;
}
// 서울 시각(분). Date 를 주면 그 때
export function seoulMin(d = new Date()) {
  const u = d.getUTCHours() * 60 + d.getUTCMinutes() + 540;
  return u % 1440;
}
export const seoulHour = d => Math.floor(seoulMin(d) / 60);
// 시간표 요일 종류: 1 평일, 2 토요일, 3 휴일. 막차는 nextDeparture와 같은 운행일을 쓴다.
// 승하차 통계는 실제 시각인 seoulHour를 그대로 쓴다.
// Apply the 03:00 cutoff once, using the game clock if it differs from Seoul time.
export function seoulDayTag(d = new Date(), minute = seoulMin(d)) {
  const service = d.getTime() - (minute < SERVICE_START ? 86400000 : 0);
  const day = new Date(service + 9 * 3600e3).getUTCDay();
  return day === 0 || holidayOf(service) ? 3 : day === 6 ? 2 : 1;
}

// 24시간 모양 압축(버스 정류소): 그 정류소 최대 시간 값 대비 0~35 를 한 글자씩. 값은 mx 와 곱해 되살림(반올림 오차 약 3%)
export function encProfile(v24) {
  const mx = Math.max(0, ...v24);
  return mx ? v24.map(v => Math.round(35 * v / mx).toString(36)).join('') : '';
}
export function decProfile(s, mx) { const o = new Array(24).fill(0); if (!s) return o; for (let h = 0; h < 24; h++) o[h] = parseInt(s[h] || '0', 36) * mx / 35; return o; }

// 혼잡 단계: 그 시간 승차+하차 v 를 서울 전체 기준 분위 q [50%, 80%, 95%] 와 비교. 0 여유, 1 보통, 2 혼잡, 3 매우 혼잡
export const crowdLevel = (v, q) => (!q || !(v >= 0) ? -1 : v >= q[2] ? 3 : v >= q[1] ? 2 : v >= q[0] ? 1 : 0);
export const CROWD_KO = ['여유', '보통', '혼잡', '매우 혼잡'];
export function quantiles(vals, ps = [0.5, 0.8, 0.95]) {
  const a = vals.filter(v => v > 0).sort((x, y) => x - y);
  return a.length ? ps.map(p => Math.round(a[Math.min(a.length - 1, Math.floor(p * a.length))])) : null;
}

// 서울 버스 노선 종류(BIS routeType) 이름과 차체 색 무리(blue 간선, green 지선, red 광역, yellow 순환)
// 10 is the game's night-service category for the monthly release.
export const ROUTE_TYPE = { 1: ['공항', 'blue'], 2: ['마을', 'green'], 3: ['간선', 'blue'], 4: ['지선', 'green'], 5: ['순환', 'yellow'], 6: ['광역', 'red'], 7: ['인천', 'blue'], 8: ['경기', 'red'], 0: ['공용', 'blue'], 10: ['심야버스', 'blue'] };
export const routeKind = t => ROUTE_TYPE[t]?.[0] || '';
export const routeColor = t => ROUTE_TYPE[t]?.[1] || 'blue';

// seoul-bus-real.json 을 읽기 쉬운 꼴로. routes[i] = [번호, 종류, 배차(분), 첫차(분), 막차(분), 기점, 종점, 정류소 차례 "i,i,...", 운행시간(분)]
// stops[j] = [x, z, 이름, ARS, 노선 "i,i", 하루 승차, 하루 하차, 승차 모양 24자, 하차 모양 24자]
function* indexBus(j) {
  if (!j?.routes?.length || !j?.stops?.length) return null;
  const routes = [], stops = [];
  for (const [no, type, term, first, last, st, ed, seq, duration = 0] of j.routes) {
    routes.push({ i: routes.length, no: String(no), type, kind: routeKind(type), color: routeColor(type), term: term || 0, first, last, st, ed, duration, seq: seq ? String(seq).split(',').map(Number) : [] });
    if (!(routes.length & 63)) yield;
  }
  const grid = new Map(), C = 250, gk = (gx, gz) => gx * 100003 + gz;
  for (const [x, z, name, ars, rs, on, off, pOn, pOff] of j.stops) {
    const s = { i: stops.length, x, z, name, ars: String(ars || ''), routes: rs ? String(rs).split(',').map(n => routes[+n]).filter(Boolean) : [], on: on || 0, off: off || 0, pOn: pOn || '', pOff: pOff || '' };
    stops.push(s);
    const k = gk(Math.floor(x / C), Math.floor(z / C));
    (grid.get(k) || grid.set(k, []).get(k)).push(s);
    if (!(stops.length & 255)) yield;
  }
  // (x, z) 에서 r m 안 정류소, 가까운 차례
  const near = (x, z, r = 300) => {
    const out = [], n = Math.ceil(r / C), gx = Math.floor(x / C), gz = Math.floor(z / C);
    for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) for (const s of grid.get(gk(gx + a, gz + b)) || []) { const d = Math.hypot(s.x - x, s.z - z); if (d <= r) out.push([d, s]); }
    return out.sort((p, q) => p[0] - q[0]);
  };
  // 이 시간 정류소 승차와 하차 (하루 평균, 사람/시간). 기록이 없으면 null.
  const atHour = (p, total, h) => parseInt(p[h] || '0', 36) * maxOf(p, total) / 35;
  const hourly = (s, h) => !s.pOn && !s.pOff ? null : { on: atHour(s.pOn, s.on, h), off: atHour(s.pOff, s.off, h) };
  const stopHour = (s, h) => { const p = hourly(s, h); return p ? Math.round(p.on + p.off) : 0; };
  return { src: j.src, ym: j.ym, routes, stops, near, stopHour, hourly, ...busArrivals(stops, near, hourly), q: j.q || null, byNo: new Map(routes.map(r => [r.no, r])) };
}
function finishIndex(it) {
  let step;
  do { step = it.next(); } while (!step.done);
  return step.value;
}
export function readBus(j) { return finishIndex(indexBus(j)); }
// 모양 문자열과 하루 합으로 그 정류소 최대 시간 값을 되찾는다(합 = 모양 합 x mx / 35)
function maxOf(p, total) { let s = 0; for (const c of p) s += parseInt(c, 36); return s ? total * 35 / s : 0; }

// seoul-subway-real.json 을 읽기 쉬운 꼴로. st["노선|역 열쇠"] = { on: [24], off: [24], tt: [[방면 이름, 시간표 문자열, 요일 종류], ...] }
export function readSubway(j) { return finishIndex(indexSubway(j)); }
function* indexSubway(j) {
  if (!j?.st || !Object.keys(j.st).length) return null;
  const st = new Map();
  for (const [k, v] of Object.entries(j.st)) st.set(k, { on: v.on || null, off: v.off || null, tt: (v.tt || []).map(([dest, s, day = 1, dir = 0]) => ({ dest, times: decTimes(s), day, dir })) });
  // Local trains are grouped by identical stop sequence. Preserve train continuity
  // for transfers and group phone departures by next stop, not a guessed terminus.
  const runs = [], next = new Map(), names = new Map();
  if (j.runs) {
    for (const [key, v] of Object.entries(j.st)) if (v.id) names.set(v.id, key.split('|')[1]);
    for (const [line, day, path, clocks] of j.runs) {
      yield;
      const trips = clocks.map(s => decTimes(s).map(t => t / 12));
      runs.push({ line, day, path, trips });
      for (let i = 0; i < path.length - 1; i++) {
        const id = path[i], to = path[i + 1], k = line + '|' + names.get(id);
        const key = [k, day, to].join('|');
        if (!next.has(key)) {
          const row = { dest: names.get(to), day, to, times: [] };
          st.get(k).tt.push(row);
          next.set(key, row);
        }
        const times = next.get(key).times;
        for (const trip of trips) times.push(trip[i]);
      }
    }
    let i = 0;
    for (const { times } of next.values()) {
      if (!(i++ & 31)) yield;
      times.sort((a, b) => a - b);
    }
  }
  const get = (line, name) => st.get(line + '|' + stnKey(name)) || null;
  // 이 역(여러 노선이면 합) 이 시간 승하차 합
  const hourAt = (lines, name, h) => { let v = 0, any = false; for (const l of lines) { const e = get(l, name); if (e?.on) { any = true; v += (e.on[h] || 0) + (e.off[h] || 0); } } return any ? v : -1; };
  return { src: j.src, ym: j.ym, q: j.q || null, get, hourAt, size: st.size, runs };
}

// 한 번만 받는 지연 로더(없거나 깨진 파일이면 null)
const _ld = new Map();
const once = (k, url, read) => { let p = _ld.get(k); if (!p) _ld.set(k, p = fetch(url).then(r => (r.ok ? r.json() : null)).then(read).catch(() => null)); return p; };
// The NPC and stop panels reuse the street/phone request without starting
// another download at boot. They still work before the optional file loads.
let loadedBus = null;
export const loadedBusReal = () => loadedBus;
// Yield during grid and timetable construction on the renderer. Workers and
// command-line validators can build the same indexes without timer delays.
async function indexInSlices(it) {
  if (typeof document === 'undefined') return finishIndex(it);
  let step, start = performance.now();
  while (!(step = it.next()).done) if (performance.now() - start >= 2) {
    await new Promise(resolve => setTimeout(resolve, 0));
    start = performance.now();
  }
  return step.value;
}
export const loadBusReal = url => once('bus', url, async data => (loadedBus = await indexInSlices(indexBus(data))));
export const loadSubwayReal = url => once('sub', url, data => indexInSlices(indexSubway(data)));
