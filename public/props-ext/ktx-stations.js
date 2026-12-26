// [BLDG-B] Regional KTX stations (Dongdaegu, Busan, Gwangju-Songjeong, Daejeon): train arrivals for the passenger flows and the taxi ranks.
// Station doors: public/props-ext/ktx-stations.json (scripts/bake-ktx-stations.mjs, OpenStreetMap ODbL; estimated doors flagged there).
// Trains: the regional trains bldg-a added (trains.js, run by railways.js; sign-extras.js hands them over as scene.userData.trainsApi).
// They run through without stopping (a game interval, no timetable), so a KTX or Mugunghwa train whose head comes within ARR_R of a
// station point counts as an arrival there (300 m: the track under a station deck is covered, so not drawn, and a train ends its run
// there as at a tunnel mouth; Dongdaegu's nearest drawn track is 178 m from its station point): ARR_N passengers (estimated, how many
// the player sees leave, not a real load). The game sends a train every 15 to 45 s, so a station counts at most one arrival per ARR_GAP
// (240 s; trains in between pass through): a real KTX station sees a train every several minutes.
// Published, all stamped with performance.now() in seconds:
//   scene.userData.kx  = station doors as metro-flow entrances { x, z, yaw, mx, mz, y, name, nd (doors of the station), arr [[t, n, kind]] }
//   scene.userData.kxS = stations { name, x, z, arr }  (taxi ranks near a station take more fares after an arrival, traffic-ext/regional.js)
// Out of the bundle, loaded by sign-extras.js.
export const ARR_R = 300, ARR_KEEP = 600, ARR_GAP = 240, ARR_N = { ktx: 40, mugunghwa: 18, itx: 24 };
import { lifeWeekday, lunarPhase } from '../lib/kr-holidays.js';
// 내리는 사람 배율(추정): 쉬는 날 앞 저녁(금요일 15~22시, lifeWeekday 5)과 쉬는 날 마지막 날 오후(일요일 14~22시, 0)는 주말 오가는 사람으로
// KTX_PEAK배, 설, 추석 연휴(lunarPhase 1, 2)는 귀성, 귀경으로 KTX_HOL배(입석까지 차는 흔한 모습, 수치는 추정). 시각은 게임 시계(__game.clockH), 없으면 한국 시각
export const KTX_PEAK = 1.35, KTX_HOL = 1.6;
export function ktxLoad(t = Date.now(), g = globalThis.__game) {
  const c = +g?.clockH?.(), h = c >= 0 ? c % 24 : ((t / 36e5 + 9) % 24), wd = Number.isInteger(g?.weekday) ? g.weekday : lifeWeekday(t);
  if (lunarPhase(t)) return KTX_HOL;
  return (wd === 5 && h >= 15 && h < 22) || (wd === 0 && h >= 14 && h < 22) ? KTX_PEAK : 1;
}
// head of a trains.js train: distance along its run (dir > 0 from the first point), point [x, z] on the run
export function trainHead(t) {
  const r = t.r, s = Math.max(0, Math.min(r.L, t.dir > 0 ? t.u : r.L - t.u)), D = r.D;
  let lo = 0, hi = D.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (D[m] <= s) lo = m; else hi = m; }
  const a = r.pts[lo], b = r.pts[hi], f = (s - D[lo]) / ((D[hi] - D[lo]) || 1);
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
}
// one detection step: trains whose head is within ARR_R of a station (each train counted once per station); returns the new arrivals
export function detectArrivals(stations, trains, now, seen, load = 1) {
  const out = [];
  for (const t of trains || []) {
    const n = Math.round(ARR_N[t.kind] * load); if (!n || !(t.u > 0) || t.order && !t.plan.length) continue; // 시각표에서 이 근처 역에 서지 않는 열차는 아무도 내려 주지 않는다
    const [hx, hz] = trainHead(t);
    for (const S of stations) {
      if ((hx - S.x) ** 2 + (hz - S.z) ** 2 > ARR_R * ARR_R) continue;
      const s = seen.get(S) || seen.set(S, new WeakSet()).get(S);
      if (s.has(t)) continue;
      s.add(t);
      if (S.arr.length && now - S.arr.at(-1)[0] < ARR_GAP) continue;
      S.arr.push([now, n, t.kind]); out.push([S.name, t.kind]);
    }
  }
  for (const S of stations) while (S.arr.length && now - S.arr[0][0] > ARR_KEEP) S.arr.shift();
  return out;
}
export function createKtxStations(deps, scene, heightAt) {
  let dead = 0, S = [];
  const seen = new Map(), stats = { arrivals: 0, last: null };
  fetch(new URL('.', import.meta.url).href + 'ktx-stations.json').then(r => r.json()).then(j => {
    if (dead) return;
    S = j.s.map(([name, x, z, doors]) => ({ name, x, z, arr: [], doors }));
    const kx = [];
    for (const st of S) for (const [x, z, yd] of st.doors) {
      const y = yd * Math.PI / 180;
      // the door point is the mouth (outward (-sin y, -cos y), as the metro canopies); x, z 1 m inside
      kx.push({ x: x + Math.sin(y), z: z + Math.cos(y), yaw: y, mx: x, mz: z, y: heightAt(x, z), name: st.name, nd: st.doors.length, arr: st.arr });
    }
    scene.userData.kx = kx; scene.userData.kxS = S; scene.userData.kxV = (scene.userData.kxV | 0) + 1;
  }, e => console.warn('[ktx-stations] off', e.message));
  const iv = setInterval(() => {
    if (dead || !S.length) return;
    const a = detectArrivals(S, scene.userData.trainsApi?.()?.trains, performance.now() / 1e3, seen, ktxLoad());
    if (a.length) { stats.arrivals += a.length; stats.last = a.at(-1); }
  }, 250);
  return {
    stats, get stations() { return S; },
    update() {},
    dispose() { dead = 1; clearInterval(iv); scene.userData.kx = []; scene.userData.kxS = []; },
  };
}
