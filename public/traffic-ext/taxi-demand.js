// [BLDG-B] Regional taxi demand by hour and place (out of the bundle; public/traffic-ext/regional.js nightTaxi and createTaxiRanks use it).
// On top of the Friday and Saturday downtown nights (nightlife.js), taxis gather where the late fares are on any night:
// - Downtowns (the nightlife.js spots and radii), every night: from 23:00 (none yet) to NIGHT_ANY_TAXI at 23:30, held to 01:30 and gone by
//   02:00, after the last buses and trains, when drinkers go home by taxi. Weaker than a Friday night, and none at 23:00 itself, so the
//   Friday night still stands out (tests/korea-nightlife.mjs compares 23:00 Friday with Wednesday).
// - Stations: the regional KTX stations (public/props-ext/ktx-stations.json) and metro stations (public/props-ext/regional-metro.json),
//   within STATION_R (fading over STATION_FADE more): round the first trains, 05:00 (none) to full at 05:30, held to 06:30, gone by 07:00, and
//   round the last trains, 23:30 (none) to full at 23:45, held to 00:30, gone by 01:00 (people off the last train, or to the first, with
//   no bus yet or no more). Hours are typical of Korean regional metro and KTX timetables, not a station's real timetable.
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
// 1 within r, fading to 0 over fade more
const near = (d, r, fade) => (d <= r ? 1 : Math.max(0, 1 - (d - r) / fade));

// toXZ(lat, lon) -> [x, z]; stations: [{ name, x, z }] (load() fills them from the two station files when run in a page)
export function createTaxiDemand(toXZ, stations = []) {
  const spots = NIGHT_SPOTS.map(([name, la, lo, r]) => { const [x, z] = toXZ(la, lo); return { name, x, z, r }; });
  const S = stations.slice();
  // grid of stations by 1 km cell
  let G = null;
  const grid = () => { G = new Map(); for (const s of S) { const k = Math.floor(s.x / 1000) + ',' + Math.floor(s.z / 1000); (G.get(k) || G.set(k, []).get(k)).push(s); } };
  const place = {
    downtown(x, z) { let w = 0, name = null; for (const s of spots) { const p = near(Math.hypot(s.x - x, s.z - z), s.r, NIGHT_FADE); if (p > w) { w = p; name = s.name; } } return { w, name }; },
    station(x, z) {
      if (!G) grid();
      let w = 0, name = null; const i = Math.floor(x / 1000), j = Math.floor(z / 1000);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const s of G.get((i + a) + ',' + (j + b)) || []) { const p = near(Math.hypot(s.x - x, s.z - z), STATION_R, STATION_FADE); if (p > w) { w = p; name = s.name; } }
      return { w, name };
    },
  };
  // { taxi, rank, why } at (x, z) and hour h (everyday demand only; regional.js takes the max with the Friday and Saturday nights)
  function at(x, z, h) {
    const tn = nightAnyTime(h), ts = stationTime(h);
    const d = tn ? place.downtown(x, z) : { w: 0 }, s = ts && S.length ? place.station(x, z) : { w: 0 };
    const nt = NIGHT_ANY_TAXI * tn * d.w, st = STATION_TAXI * ts * s.w;
    return { taxi: Math.max(nt, st), rank: Math.max(NIGHT_ANY_RANK * tn * d.w, STATION_RANK * ts * s.w), why: st > nt ? (st ? 'station ' + s.name : null) : (nt ? 'night ' + d.name : null) };
  }
  // in a page: the station files next to the props (fetched once; until then only the downtowns count)
  let loading = null;
  function load(base) {
    return loading ||= Promise.all(['ktx-stations.json', 'regional-metro.json'].map(f => fetch(new URL('../props-ext/' + f, base)).then(r => (r.ok ? r.json() : null)).catch(() => null)))
      .then(([k, m]) => {
        for (const [name, x, z] of k?.s || []) S.push({ name, x, z });
        for (const [name, la, lo] of m?.s || []) { const [x, z] = toXZ(la, lo); S.push({ name, x, z }); }
        G = null; return S.length;
      });
  }
  return { at, load, stations: S, place };
}
