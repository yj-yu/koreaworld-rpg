// [BLDG-B] Regional taxi demand by hour and place (out of the bundle; public/traffic-ext/regional.js nightTaxi and createTaxiRanks use it).
// On top of the Friday and Saturday downtown nights (nightlife.js), taxis gather where the late fares are on any night:
// - Downtowns (the nightlife.js spots and radii), every night: from 23:00 (none yet) to NIGHT_ANY_TAXI at 23:30, held to 01:30 and gone by
//   02:00, after the last buses and trains, when drinkers go home by taxi. Weaker than a Friday night, and none at 23:00 itself, so the
//   Friday night still stands out (tests/korea-nightlife.mjs compares 23:00 Friday with Wednesday).
// - Stations: the regional KTX stations (public/props-ext/ktx-stations.json) and metro stations (public/props-ext/regional-metro.json),
//   plus uncovered regional rail exits from the travel guide (public/journey/rail-data.js),
//   within STATION_R (fading over STATION_FADE more): round the first trains, 05:00 (none) to full at 05:30, held to 06:30, gone by 07:00, and
//   round the last trains, 23:30 (none) to full at 23:45, held to 00:30, gone by 01:00 (people off the last train, or to the first, with
//   no bus yet or no more). KTX stations also take the late KTX arrivals: 22:00 (none) to full at 22:30, held to 00:30, gone by 01:00
//   (ktxLateTime; the last trains from Seoul reach the regional stations between about 22:00 and 00:30). Hours are typical of Korean regional metro and KTX timetables, not a station's real timetable.
// Levels: share of the taxi fleet running at the player (as nightlife.js NIGHT_TAXI, 1 = every taxi), and rank boost (as NIGHT_RANK and
// the KTX arrival boost in regional.js rankBoost: 1 = fares every 4 to 10 s instead of 40 to 90 s). All ESTIMATED (no taxi call data).
import { NIGHT_SPOTS, NIGHT_FADE } from './nightlife.js';

export const NIGHT_ANY_TAXI = 0.7, NIGHT_ANY_RANK = 0.4, STATION_TAXI = 0.75, STATION_RANK = 0.6, STATION_R = 300, STATION_FADE = 400;
// piecewise linear 0..1 over the hour (h in 0..24): [start, full, hold until, gone]; a window may wrap past midnight
const win = (h, a, b, c, d) => {
  const w = x => ((x - a) % 24 + 24) % 24, t = w(h), B = w(b), C = w(c), D = w(d);
  if (t >= D) return 0;
  if (t < B) return t / B;
  if (t <= C) return 1;
  return 1 - (t - C) / (D - C);
};
const hr = h => (((h % 24) + 24) % 24);
// every night in the downtowns: 23:00 .. 23:30 .. 01:30 .. 02:00
export const nightAnyTime = h => (Number.isFinite(h) ? win(hr(h), 23, 23.5, 1.5, 2) : 0);
// at the stations: first trains 05:00 .. 05:30 .. 06:30 .. 07:00, last trains 23:30 .. 23:45 .. 00:30 .. 01:00
export const stationTime = h => (Number.isFinite(h) ? Math.max(win(hr(h), 5, 5.5, 6.5, 7), win(hr(h), 23.5, 23.75, 0.5, 1)) : 0);
// at the KTX stations only, the late KTX arrivals: 22:00 .. 22:30 .. 00:30 .. 01:00
export const ktxLateTime = h => (Number.isFinite(h) ? win(hr(h), 22, 22.5, 0.5, 1) : 0);
// 행사(news.js 소식의 crowd: 야구, 축구, 실내 경기, 축제 등) 가까이: 행사 인파 배율 v(도시 전체 배율 빼고)에서 (v - 1) / EVENT_SPAN을
// 0..1 무게로, 택시 몫 EVENT_TAXI, 승강장 EVENT_RANK까지(경기 끝나고 택시 잡는 사람, 추정; 호출 자료 없음). 걷는 사람 무게 w에는 안 넣음
// (보행 인파는 npc-places가 이미 소식 배율을 곱함)
export const EVENT_TAXI = 0.6, EVENT_RANK = 0.5, EVENT_SPAN = 1.5;
export const eventW = (x, z, N = globalThis.__game?.news) => { const v = N?.crowd?.(x, z, 1); return Number.isFinite(v) ? Math.min(1, Math.max(0, (v - 1) / EVENT_SPAN)) : 0; };
// 1 within r, fading to 0 over fade more
const near = (d, r, fade) => (d <= r ? 1 : Math.max(0, 1 - (d - r) / fade));

// toXZ(lat, lon) -> [x, z]; stations: [{ name, x, z, k }] (k: 1 for a KTX station; load() fills them from the two station files when run in a page)
export function createTaxiDemand(toXZ, stations = []) {
  const spots = NIGHT_SPOTS.map(([name, la, lo, r]) => { const [x, z] = toXZ(la, lo); return { name, x, z, r }; });
  const S = stations.slice();
  // grid of stations by 1 km cell
  let G = null;
  function grid() {
    G = new Map();
    for (const s of S) {
      const i = Math.floor(s.x / 1000), j = Math.floor(s.z / 1000);
      if (!G.has(i)) G.set(i, new Map());
      const column = G.get(i);
      if (!column.has(j)) column.set(j, []);
      column.get(j).push(s);
    }
  }
  const place = {
    downtown(x, z) { let w = 0, name = null; for (const s of spots) { const p = near(Math.hypot(s.x - x, s.z - z), s.r, NIGHT_FADE); if (p > w) { w = p; name = s.name; } } return { w, name }; },
    // ktx: KTX stations only
    station(x, z, ktx = false) {
      if (!G) grid();
      let w = 0, name = null; const i = Math.floor(x / 1000), j = Math.floor(z / 1000);
      for (let a = -1; a <= 1; a++) {
        const column = G.get(i + a);
        if (!column) continue;
        for (let b = -1; b <= 1; b++) {
          const cell = column.get(j + b);
          if (!cell) continue;
          for (const s of cell) {
            if (ktx && !s.k) continue;
            const p = near(Math.hypot(s.x - x, s.z - z), STATION_R, STATION_FADE);
            if (p > w) { w = p; name = s.name; }
            if (w === 1) return { w, name };
          }
        }
      }
      return { w, name };
    },
  };
  // { taxi, rank, w, why } at (x, z) and hour h (everyday demand only; regional.js takes the max with the Friday and Saturday nights)
  function at(x, z, h) {
    const tn = nightAnyTime(h), ts = stationTime(h), tk = ktxLateTime(h);
    if (baseURL && (ts || tk)) {
      if (retry && Date.now() >= retry) load(baseURL);
      if (ts && !rail && Date.now() >= railRetry) loadRail();
    }
    const d = tn ? place.downtown(x, z) : { w: 0 }, s0 = ts && S.length ? place.station(x, z) : { w: 0 }, k = tk && S.length ? place.station(x, z, true) : { w: 0 };
    // the station weight: the first and last trains at any station, the late KTX arrivals at KTX stations
    const s = ts * s0.w >= tk * k.w ? { w: ts * s0.w, name: s0.name } : { w: tk * k.w, name: k.name };
    const nt = NIGHT_ANY_TAXI * tn * d.w, st = STATION_TAXI * s.w;
    const ew = eventW(x, z), et = EVENT_TAXI * ew;
    // w: the demand weight (0..1, time x place) for the late walking crowd (public/npc/regional-crowd.js LATE_PED)
    return { taxi: Math.max(nt, st, et), rank: Math.max(NIGHT_ANY_RANK * tn * d.w, STATION_RANK * s.w, EVENT_RANK * ew), w: Math.max(tn * d.w, s.w), why: et > Math.max(nt, st) ? 'event' : st > nt ? (st ? 'station ' + s.name : null) : (nt ? 'night ' + d.name : null) };
  }
  // Each source publishes a complete list. Keep a successful file when
  // the other one fails and do not append duplicates on a later retry.
  const files = ['ktx-stations.json', 'regional-metro.json'];
  const sources = [null, null];
  let baseURL, loading, retry = 0, rail, railRetry = 0, exits;
  function rebuild() {
    S.length = stations.length;
    for (const rows of sources) if (rows) S.push(...rows);
    G = null;
    if (exits) {
      // Test against only the existing network. Do not let one new
      // entrance hide a second one just across a grid boundary.
      const extra = exits.filter(s => place.station(s.x, s.z).w < 1);
      S.push(...extra);
      G = null;
    }
    return S.length;
  }
  async function read(file, i) {
    if (sources[i]) return;
    try {
      const response = await fetch(new URL('../props-ext/' + file, baseURL));
      if (!response.ok) return;
      const { s } = await response.json();
      if (!Array.isArray(s) || !s.length) return;
      const points = [];
      for (const [name, a, b] of s) {
        if (typeof name !== 'string' || !name || !Number.isFinite(a + b)) return;
        const [x, z] = i ? toXZ(a, b) : [a, b];
        if (!Number.isFinite(x + z)) return;
        points.push({ name, x, z, k: i ? 0 : 1 });
      }
      sources[i] = points;
    } catch { /* Keep the other stations and retry after a minute. */ }
  }
  function load(base) {
    if (loading && (!retry || Date.now() < retry)) return loading;
    baseURL = base;
    retry = 0;
    return loading = Promise.all(files.map(read)).then(() => {
      if (sources.includes(null)) retry = Date.now() + 60000;
      return rebuild();
    });
  }
  // Wait for a first/last train window before importing the journey
  // catalogue. The regular exits never get the KTX-only 22:00 peak.
  function loadRail() {
    return rail ||= Promise.all([import('../journey/rail-data.js'), import('../journey/rail-points.js'), loading])
      .then(([{ RAIL_DATA }, { eachRailPoint }]) => {
        const rows = [];
        eachRailPoint(RAIL_DATA, (name, lat, lon) => {
          if (['서울역', '용산', '수서', '청량리'].includes(name)) return;
          const [x, z] = toXZ(lat, lon);
          if (Number.isFinite(x + z)) rows.push({ name, x, z });
        });
        exits = rows;
        return rebuild();
      }).catch(() => {
        rail = null;
        railRetry = Date.now() + 60000;
        return S.length;
      });
  }
  return { at, load, loadRail, stations: S, place };
}
