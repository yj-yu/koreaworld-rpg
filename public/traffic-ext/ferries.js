// [BLDG-B] Regional car ferries (out of the bundle; public/hanriver/han-water.js loads it with port-boats.js and runs it in the same update loop).
// One small double-ended car ferry per crossing (Mokpo, Yeosu, Tongyeong) shuttles between the port's coastal ferry berth and an island
// pier on a fixed cycle, with cars queuing on the quay at both ends, driving on, riding across and driving off.
// Data: ./ferries-data.js (written by scripts/bake-ferries.mjs; imported when the ferries are created, so the bake can import this file's helpers). Everything is estimated and generic: berths, island ends, routes, timetable,
//   car numbers and the vessel shape; no operator names, liveries or real timetables.
// - Double-ended (ramps at both ends, bridge tower on one side), so it never turns round: its +z end faces the quay at end a, it leaves
//   with its -z end leading and docks at end b face on; cars always drive on and off forwards.
// - Cycle (the clock all devices share, metro/metro-clock.js; the game hour is a time of day preset and does not run): DWELL s at a, crossing, DWELL s at b, crossing back.
//   Crossing speed: up to VMAX, slowing near the berths (ACC). Service SERVICE (game hour); outside it the ferry lies at a and no cars queue.
// - Cars: carsPerTrip cars (by hour; the island end gets fewer, never more than LOAD) reach each quay spread evenly over a cycle, so all
//   of them make the next sailing; they queue on the baked slots (up to SLOTS drawn), board one every BOARD s from UNLOAD s after the ferry
//   docks (when the last car of the other quay's load has driven off) and drive off at the other end one every OFF s.
// - Slipways: the queue runs along a regional road up to 60 m from the quay (the bake); a concrete strip SLIP_W wide runs straight in from
//   under the ferry's ramp to the quay point and on to the queue head and the exit lane. It lies on the ground, except that it starts
//   TIP m above the water (more at a high quay) and climbs evenly to the quay; laid once that end's terrain is in, and solid (cars and people use it).
// - Ramps: the leaf at the quay comes down on the slipway for RAMP_T s after docking and goes up before the ferry leaves; both stand up at sea.
// - The player's vehicle may drive on whenever the ramp is down and park anywhere on the deck: street cars never fill more than LOAD of the
//   DECK places and take the places it leaves free. It rides along (moving-solids.js). A moving car waits for a person or the player's
//   vehicle in its way, and the whole timetable of that ferry waits with it (hold); a vehicle left standing in the way is moved
//   by the crew after PATIENCE s (60 s with the player at the wheel), to a free place on the deck or, when it blocks cars driving off, to the exit lane on the quay.
// Draw calls: ferries 1, ramp leaves 1, hoisting wires 1, cars one per street car kind and level in view (instanced, only within SHOW_R of a route), slipways 1 (all ends in one mesh).
import { carFerry, carFerryRamp, RAMP } from './boat-models.js';
import { boatGeo, boatMaterial, fineOn, kit, litAt, tube } from './boat-geometry.js';
import { uploadTransforms } from '../npc/instance-uploads.js';
import { createFerryCars } from './ferry-cars.js';
import { SHAPES, solidsOf } from './moving-solids.js';
import { wear } from './vehicle-wear.js';
import { serviceClock } from '../metro/metro-clock.js';
const { abs, hypot, sin, cos, atan2, min, max, sqrt, PI } = Math;

// hull half length and half width the bake checks on water (the model hull is 40 x 11 m; the thin ramps reach 23.4 m and may overhang the quay)
import { lunarEve, lunarPhase, summerPeak } from '../lib/kr-holidays.js';
export const HULL = [21, 5.8];
export const VMAX = 6, ACC = 0.05, DWELL = 300, UNLOAD = 100, BOARD = 8, OFF = 6, CLOSE = 15, DECK = 12, LOAD = 10, SLOTS = 10, SERVICE = [6.5, 21];
export const DECK_Y = 1.45, SHOW_R = 3500, SLIP_W = 8, SLIP_OUT = 7, SLIP_SEG = 24, TIP = 1, RAMP_T = 8, PATIENCE = 25;
export const inService = h => Number.isFinite(h) && h >= SERVICE[0] && h < SERVICE[1];
// sailings held in a gale: the coastal passenger and car ferries stay at the quay under a sea wind warning (풍랑주의보, wind 14 m/s
// or more at sea). The live wind (weather.liveData.windSpeedMs) is the 10 m wind over land at the player's 0.1 degree cell, weaker
// than at sea: GALE_LAND 11 m/s stands in for the warning (ESTIMATED). A chosen 'wind' weather holds them too. Calm or no data: they sail
export const GALE_LAND = 11;
// 운항 시각은 게임 시계(__game.clockH: 시민의 하루, 미니맵 시계)를 따른다. 없으면 __game.hour, 그것도 없으면 한국 시각(브라우저 시간대가 아니라)
export function ferryHour(g = globalThis.__game, now = Date.now()) { const c = +g?.clockH?.(); if (c >= 0) return c % 24; const h = +g?.hour; return h >= 0 ? h % 24 : (now / 36e5 + 9) % 24; }
// 실황 바다 유의 파고(weather.liveData.waveM, Open-Meteo Marine)가 풍랑주의보 기준 3 m(WAVE_HOLD)를 넘어도 묶임
export const WAVE_HOLD = 3;
// 평년 날씨(climOn)면 그 바람(app-ext/weather.js climWind: 태풍 때 15 m/s 넘게)으로 같은 문턱
export const gale = (W = globalThis.__game?.weather) => !!W && (W.liveOn ? W.liveData?.windSpeedMs >= GALE_LAND || W.liveData?.waveM > WAVE_HOLD : W.climOn && W.liveData?.windSpeedMs >= GALE_LAND || W.mode === 'wind');
// 짙은 안개: 항만 해상교통관제(VTS)는 시정거리 1 km 미만이면 선박 운항을 통제한다(연안항로 해무관측망 연구, 2023). 실황 가시거리
// (liveData.visM, 육지 관측)가 FOG_VIS 아래거나 실황 안개(weather.foggy)면 출항하지 않음. 고른 날씨에는 안개가 없어 그대로
export const FOG_VIS = 1000;
export const fogHold = (W = globalThis.__game?.weather) => !!W?.liveOn && (W.liveData?.visM != null && W.liveData.visM < FOG_VIS || !!W.foggy) || !!W?.climOn && !!W.foggy; /* 평년 날씨(climOn)의 새벽 안개도 */
// cars per sailing from a quay by hour: full at the commute peaks, three quarters by day, under half early and late; island end x 0.6
// 명절 특별수송(설, 추석 연휴와 그 앞 사흘, kr-holidays lunarPhase, lunarEve): 해양수산부 2025 추석 특별교통대책은 연안여객선을 하루 평균
// 778회에서 884회로 늘림(+13.6 %). 늘린 배도 차는 만큼 차니 그동안은 시각, 섬 쪽 가림 없이 갑판이 가득(hol, 추정)
// 여름 휴가철 특별교통대책(7/25~8/10, kr-holidays summerPeak; 2026 해수부: 운항 6.8 % 늘림, 하루 평균 5만 명)도 같음
let hrT = -1e15, hrW, hrV = false; /* 1분 캐시(요일 고정이 바뀌면 다시) */
export const holRush = () => { const n = Date.now(), w = globalThis.__game?.weekday; if (Math.abs(n - hrT) > 6e4 || w !== hrW) { hrT = n; hrW = w; hrV = lunarPhase(n) > 0 || lunarEve(n) || !Number.isInteger(w) && summerPeak(n); } return hrV; };
export const carsPerTrip = (h, island = false, hol = false) => hol ? LOAD : max(1, Math.round(LOAD * (h >= 7 && h < 9.5 || h >= 16.5 && h < 19 ? 1 : h >= 9.5 && h < 16.5 ? 0.75 : 0.45) * (island ? 0.6 : 1)));

// route table over a flat [x, z, ...] polyline: length, point at s, and the time to s at the crossing speed
export function routeTable(path) {
  const n = path.length / 2, cum = new Float64Array(n);
  for (let i = 1; i < n; i++) cum[i] = cum[i - 1] + hypot(path[2 * i] - path[2 * i - 2], path[2 * i + 1] - path[2 * i - 1]);
  const L = cum[n - 1];
  const at = s => {
    s = max(0, min(L, s)); let lo = 0, hi = n - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] <= s) lo = m; else hi = m; }
    const f = (s - cum[lo]) / ((cum[hi] - cum[lo]) || 1);
    return [path[2 * lo] + (path[2 * hi] - path[2 * lo]) * f, path[2 * lo + 1] + (path[2 * hi + 1] - path[2 * lo + 1]) * f];
  };
  // speed at s: VMAX, less near either end (0.6 m/s at the berth); time table every 2 m
  const v = s => min(VMAX, 0.6 + sqrt(2 * ACC * max(0, min(s, L - s))));
  const step = 2, m = Math.ceil(L / step) + 1, t = new Float64Array(m);
  for (let k = 1; k < m; k++) { const s0 = (k - 1) * step, s1 = min(L, k * step); t[k] = t[k - 1] + (s1 - s0) / v((s0 + s1) / 2); }
  const T = t[m - 1];
  // distance travelled after time u of a crossing
  const sAt = u => {
    if (u <= 0) return 0; if (u >= T) return L;
    let lo = 0, hi = m - 1; while (hi - lo > 1) { const k = (lo + hi) >> 1; if (t[k] <= u) lo = k; else hi = k; }
    return min(L, (lo + (u - t[lo]) / ((t[hi] - t[lo]) || 1)) * step);
  };
  // The water layer also ticks inland. Reject distant routes without walking
  // the path and include the entire final approach to the island pier.
  let x0 = path[0], x1 = x0, z0 = path[1], z1 = z0;
  for (let i = 2; i < path.length; i += 2) {
    x0 = min(x0, path[i]); x1 = max(x1, path[i]);
    z0 = min(z0, path[i + 1]); z1 = max(z1, path[i + 1]);
  }
  const near = (x, z) => {
    if (x < x0 - SHOW_R || x > x1 + SHOW_R || z < z0 - SHOW_R || z > z1 + SHOW_R) return false;
    const radius2 = SHOW_R * SHOW_R;
    // Fast paths for the two quays. Inland corners of the bounds can still
    // be outside the radius, so test the actual polyline in between.
    const ax = x - path[0], az = z - path[1];
    const bx = x - path[path.length - 2], bz = z - path[path.length - 1];
    if (ax * ax + az * az < radius2 || bx * bx + bz * bz < radius2) return true;
    for (let i = 2; i < path.length; i += 2) {
      const dx = path[i] - path[i - 2], dz = path[i + 1] - path[i - 1];
      const px = x - path[i - 2], pz = z - path[i - 1];
      const len2 = dx * dx + dz * dz;
      if (!len2) continue;
      const u = max(0, min(1, (px * dx + pz * dz) / len2));
      const ex = px - u * dx, ez = pz - u * dz;
      if (ex * ex + ez * ez < radius2) return true;
    }
    return false;
  };
  return { L, T, at, sAt, path, near };
}
// yaw of the ferry's +z end at s: it points back towards end a (the -z end leads from a to b), from the route direction over 40 m
export function headingAt(R, s) {
  const [x0, z0] = R.at(s - 20), [x1, z1] = R.at(s + 20);
  return atan2(-(x1 - x0), -(z1 - z0));
}
// where the ferry is at clock t: { s, at: 'a' | 'b' | null, u (phase), P (cycle) }; tA, tB = seconds since it last left a, b
export function ferryState(R, t, off = 0) {
  const P = 2 * (DWELL + R.T), u = (((t + off) % P) + P) % P;
  const tA = (((u - DWELL) % P) + P) % P, tB = (((u - 2 * DWELL - R.T) % P) + P) % P;
  if (u < DWELL) return { s: 0, at: 'a', u, P, tA, tB };
  if (u < DWELL + R.T) return { s: R.sAt(u - DWELL), at: null, u, P, tA, tB };
  if (u < 2 * DWELL + R.T) return { s: R.L, at: 'b', u, P, tA, tB };
  return { s: R.L - R.sAt(u - 2 * DWELL - R.T), at: null, u, P, tA, tB };
}
// boarding plan at a quay for one cycle of P s with n cars (times in seconds since the ferry last left that quay): arr = when each car
// joins the queue (spread evenly, the last one BOARD s before boarding closes), st = when it starts to board. Boarding runs from UNLOAD s
// after docking to CLOSE s before leaving, one car every BOARD s; n <= LOAD cars always fit in that window.
export function boardPlan(P, n) {
  const b0 = P - DWELL + UNLOAD, b1 = P - CLOSE - BOARD, arr = [], st = [];
  n = min(LOAD, n);
  for (let k = 0, t = b0; k < n; k++) { arr.push((k + 1) * (b1 - BOARD) / n); t = max(t, arr[k]); st.push(t); t += BOARD; }
  return { arr, st };
}

// A manifest runs from the start of boarding until the end of unloading on the
// opposite shore. Demand can change in the meantime, but only for the next queue.
// Key by actual sailing, even after skipping several cycles in a background tab.
function prepareSailing(r, st, time, hour) {
  const holiday = holRush();
  const mainland = carsPerTrip(hour, false, holiday), island = carsPerTrip(hour, true, holiday);
  if (r.aPlan?.st.length !== mainland) r.aPlan = boardPlan(st.P, mainland);
  if (r.bPlan?.st.length !== island) r.bPlan = boardPlan(st.P, island);
  const half = st.P / 2;
  const leg = 2 * Math.round((time - st.u) / st.P) +
    (st.u < UNLOAD ? -1 : st.u < half + UNLOAD ? 0 : 1);
  if (r.leg === leg) return;
  r.leg = leg;
  const from = leg % 2 ? 'b' : 'a';
  r.manifest = from === 'a' ? r.aPlan : r.bPlan;
  r.load[from].length = 0;
  r.over[from].length = 0;
}

// hoisting wire of a ramp: 1 m along +z, stretched to length by its instance matrix
const wire = () => { const G = kit(0); tube(G, [[0, 0, 0], [0, 0, 1]], 0.03, [0.05, 0.055, 0.06], [0.42, 0], 5); return G; };

// ── model ──
// the ferry itself: carFerry in ./boat-models.js (deck lanes x -3.1 and -0.6, deck height DECK_Y, ramps out to 23.4 m, bridge tower on the +x side)
// the cars: the street car models (./ferry-cars.js)
// deck slot k of a load that drove on at end e: lane x, along z (first car goes deepest), facing (+1 = +z)
export const deckSlot = (k, e) => { const x = k & 1 ? -0.6 : -3.1, row = k >> 1; return e === 'a' ? [x, -14 + row * 5.6, -1] : [x, 14 - row * 5.6, 1]; };

// how far the ramp at the quay is down (0 up .. 1 down), since = seconds since docking of a stay of DWELL s
export const rampDown = since => max(0, min(1, since / RAMP_T, (DWELL - 3 - since) / RAMP_T));
const UP = -1.1; // angle of a leaf standing up, radians (0 = level, + = tip down)
const SAY = {
  on: '카페리에 차를 실었어요. 내려서 계단으로 객실과 위층 갑판까지 다닐 수 있어요.',
  go: '카페리가 떠나요. {n}분쯤 걸려요.',
  near: '곧 도착해요. 차를 실었으면 차로 돌아가 주세요.',
  land: '도착했어요. 램프가 내려오면 나가세요.',
  wait: '뒤차가 기다려요. 길을 비켜 주세요.',
  in: '길을 막은 차를 선원이 갑판 빈자리로 옮겼어요.',
  out: '길을 막은 차를 선원이 부두로 옮겼어요.',
  back: '배에 두고 온 차를 부두로 내려 두었어요.',
};

// A failed import can stay rejected for the whole document. After a successful
// retry, reuse that URL on later visits without retaining the scene or its API.
let routesRecovered = false, detailsRecovered = false;

export function createFerries({ THREE, scene, assetUrl }) {
  const api = { routes: [], stats: { routes: 0, ferries: 0, cars: 0, queued: [], aboard: [] }, update() {}, dispose() {}, state: () => null };
  let disposed = false, R = [];
  // Close-up geometry can only be requested after the routes are installed.
  // The two downloads therefore never need simultaneous retry timers.
  let retryTimer;
  function load(request, install, retry) {
    request.then(install, error => {
      if (disposed) return;
      console.warn('[ferries]', error);
      if (retry) retryTimer = setTimeout(() => {
        retryTimer = undefined;
        if (!disposed) retry();
      }, 5000);
    }).catch(error => console.warn('[ferries]', error));
  }
  function recoverRoutes() {
    load(import('./ferries-data.js?retry=1'), module => {
      routesRecovered = true;
      installRoutes(module);
    });
  }
  if (routesRecovered) recoverRoutes();
  else load(import('./ferries-data.js'), installRoutes, recoverRoutes);
  function installRoutes({ FERRIES: d }) {
    if (disposed || !d?.routes) return;
    R = d.routes.map((r, i) => {
      const T = routeTable(r.path); let h = 0; for (const c of r.id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
      // exit lane: the queue slots 3.3 m to the cars' left (the other side of the road), driven away from the ferry
      const exitOf = q => q.map(([x, z, y]) => [x - cos(y) * 3.3, z + sin(y) * 3.3]);
      // quay points in line with the ramp, which stands off the ferry's centre line
      const join = (e, d) => { const y = headingAt(T, e === 'a' ? 0 : T.L), [x, z] = r[e].c, k = e === 'a' ? d : -d; return [x + cos(y) * RAMP.x + sin(y) * k, z - sin(y) * RAMP.x + cos(y) * k]; };
      return { ...r, T, off: h % 997, i, ax: exitOf(r.a.q), bx: exitOf(r.b.q), slip: { a: [join('a', 22.9), join('a', 30)], b: [join('b', 22.9), join('b', 30)] }, tip: { a: TIP, b: TIP }, load: { a: [], b: [] }, over: { a: [], b: [] }, wait: 0, run: false };
    });
    api.routes = R; api.stats.routes = R.length;
  }

  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.05 });
  // the ferries: normal model when one is within FERRY_NEAR m, else the same boat without rails and fittings; built when first drawn.
  // Within FERRY_FINE m at medium quality and above: the detailed boat (./boat-details.js, fetched when first needed)
  let details = null, asked = false, retryDetails = detailsRecovered;
  function installDetails(module) {
    if (retryDetails) detailsRecovered = true;
    if (!disposed) details = module;
  }
  const FERRY_NEAR = 500, FERRY_FINE = 220, fMat = boatMaterial(THREE), fGeo = [null, null, null], FM = new THREE.InstancedMesh(new THREE.BufferGeometry(), fMat, 4);
  FM.name = 'regional-car-ferries'; FM.count = 0; FM.frustumCulled = false; FM.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(FM);
  const RM = new THREE.InstancedMesh(new THREE.BufferGeometry(), fMat, 8), WM = new THREE.InstancedMesh(boatGeo(THREE, wire()), fMat, 16), rGeo = [null, null];
  for (const [m, name] of [[RM, 'regional-ferry-ramps'], [WM, 'regional-ferry-wires']]) { m.name = name; m.count = 0; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); }
  const cars = createFerryCars({ THREE, scene });
  // slipways: 6 ends x SLIP_SEG pieces of a top and two sides, degenerate (all at 0) until laid
  const slipVertices = SLIP_SEG * 18, SV = 6 * slipVertices, sg = new THREE.BufferGeometry(), sPos = new Float32Array(SV * 3), sCol = new Float32Array(SV * 3), sNor = new Float32Array(SV * 3);
  for (let k = 0; k < SV; k++) sCol.set([0.3, 0.3, 0.285], k * 3);
  sg.setAttribute('position', new THREE.BufferAttribute(sPos, 3)); sg.setAttribute('color', new THREE.BufferAttribute(sCol, 3)); sg.setAttribute('normal', new THREE.BufferAttribute(sNor, 3));
  const SM = new THREE.Mesh(sg, mat); SM.name = 'regional-ferry-slipways'; SM.frustumCulled = false; SM.visible = false; scene.add(SM);
  const laid = new Set();
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1), Yax = new THREE.Vector3(0, 1, 0), Xax = new THREE.Vector3(1, 0, 0), Q1 = new THREE.Quaternion(), S2 = new THREE.Vector3();
  const G = () => globalThis.__game;
  const ground = (x, z) => { const g = G(); return g?.streamer?.hasTerrainAt?.(x, z) && g.heightAt ? g.heightAt(x, z) : null; };
  const hour = () => ferryHour(G());
  // On a web page every device reads the same clock, so that people who play together ride the same ferry. Elsewhere (tests) it counts from zero
  const service = typeof location !== 'undefined' && /^https?:$/.test(location.protocol) ? serviceClock() : null, CATCH = .1;
  let clock = 0;
  const bodies = new Map(); // solid hull of each ferry in view, by route
  // point, heading and distance along a polyline of [x, z] at fraction f of its length
  const along = (pts, f) => {
    let L = 0; for (let k = 1; k < pts.length; k++) L += hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
    const D = max(0, min(1, f)) * L; let s = D;
    for (let k = 1; k < pts.length; k++) {
      const [x0, z0] = pts[k - 1], [x1, z1] = pts[k], l = hypot(x1 - x0, z1 - z0);
      if (s <= l || k === pts.length - 1) { const q = l ? min(1, s / l) : 0; return [x0 + (x1 - x0) * q, z0 + (z1 - z0) * q, atan2(x1 - x0, z1 - z0), D]; }
      s -= l;
    }
    return [pts[0][0], pts[0][1], 0, 0];
  };
  // slipway at end e of route r (slot j of 6): two straight legs, ramp to quay point and quay point to the middle of the queue head and the
  // exit lane head, each a little longer at the bend so that they overlap (null until the terrain is in at both ends)
  // A map change may replace the active collider before this scene closes.
  let owner = null;
  const registered = [];
  let awaySeconds = 0;
  function bindSolids(next) {
    if (next === owner) return false;
    for (const body of registered) owner.remove(body);
    registered.length = 0;
    // Terrain may already have generated a visible slipway before the
    // collider arrived. Rebuild its floor against the new terrain owner.
    laid.clear();
    owner = next;
    return true;
  }
  function rememberExit(r, e) {
    const lane = e === 'a' ? r.ax : r.bx, exit = lane[min(2, lane.length - 1)];
    const y = ground(exit[0], exit[1]);
    if (Number.isFinite(y)) (r.exitHeight ??= {})[e] = y;
  }
  const lay = (r, e, j) => {
    const E = r[e], X = e === 'a' ? r.ax : r.bx, [p0, p1] = r.slip[e], n1 = 6;
    // Avoid building both sampling grids every frame for an unloaded shore.
    const streamer = G()?.streamer;
    if (!streamer?.hasTerrainAt?.(p0[0], p0[1])) return false;
    const p2 = [(E.q[0][0] + X[0][0]) / 2, (E.q[0][1] + X[0][1]) / 2];
    if (!streamer.hasTerrainAt(p2[0], p2[1])) return false;
    const leg = (p, q, n, more) => { let dx = q[0] - p[0], dz = q[1] - p[1]; const L = hypot(dx, dz) || 1; dx /= L; dz /= L; const len = L + more; return { x: p[0], z: p[1], dx, dz, L, n, s: Array.from({ length: n + 1 }, (_, k) => len * k / n), y: [] }; };
    const legs = [leg(p0, p1, n1, SLIP_W * 0.3), leg(p1, p2, SLIP_SEG - n1, 0)];
    // the highest ground across the strip, so that nothing pokes through
    for (const l of legs) for (const s of l.s) { let y = -1e9; for (const w of [-1, -0.5, 0, 0.5, 1]) { const h = ground(l.x + l.dx * s - l.dz * w * SLIP_W / 2, l.z + l.dz * s + l.dx * w * SLIP_W / 2); if (h == null) return false; y = max(y, h); } l.y.push(max(y, 0.2) + 0.05); }
    // an even climb from the ramp to the steepest rise of the first 14 m, then the ground
    const at = [], base = [0, legs[0].L]; let m = 0, tip = max(TIP, legs[0].y[0]);
    legs.forEach((l, i) => l.s.forEach((s, k) => { const d = base[i] + s; at.push([l, k, d]); if (d <= 14) tip = max(tip, l.y[k] - 0.2 * d); })); // no steeper than 1 in 5, unless the ramp would have to climb too much
    tip = min(2.3, tip); for (const [l, k, d] of at) if (d > 0 && d <= 14) m = max(m, (l.y[k] - tip) / d);
    let top = 0; for (const [l, k, d] of at) if (d > 0 && d <= 14 && (l.y[k] - tip) / d >= m - 1e-9) top = max(top, d);
    for (const [l, k, d] of at) if (d <= top) l.y[k] = max(l.y[k], tip + m * d);
    r.tip[e] = legs[0].y[0];
    // Slipways are built once while their terrain is resident. Keep just
    // the exit height for a parked car left behind after a remote teleport.
    rememberExit(r, e);
    let o = j * SLIP_SEG * 54;
    const quad = (A, B, C, D, n) => { for (const p of [A, B, C, A, C, D]) { sNor.set(n, o); sPos[o++] = p[0]; sPos[o++] = p[1]; sPos[o++] = p[2]; } };
    const solids = owner;
    for (const l of legs) {
      const nx = -l.dz * SLIP_W / 2, nz = l.dx * SLIP_W / 2, at3 = (k, w, y) => [l.x + l.dx * l.s[k] + nx * w, y, l.z + l.dz * l.s[k] + nz * w], u = [nx / SLIP_W * 2, 0, nz / SLIP_W * 2];
      for (let k = 0; k < l.n; k++) {
        const a = l.y[k], b = l.y[k + 1];
        quad(at3(k, -1, a), at3(k, 1, a), at3(k + 1, 1, b), at3(k + 1, -1, b), [0, 1, 0]);
        quad(at3(k, 1, a), at3(k, 1, a - 2.5), at3(k + 1, 1, b - 2.5), at3(k + 1, 1, b), u); quad(at3(k, -1, a - 2.5), at3(k, -1, a), at3(k + 1, -1, b), at3(k + 1, -1, b - 2.5), [-u[0], 0, -u[2]]);
      }
      if (solids) {
        const w = SLIP_W / 2, b = solids.add(l.s.slice(1).map((s1, k) => ({ low: -9, top: max(l.y[k], l.y[k + 1]), pts: [[-w, l.s[k]], [w, l.s[k]], [w, s1], [-w, s1]], rise: [l.s[k], l.y[k], s1, l.y[k + 1]] })));
        solids.move(b, l.x, 0, l.z, l.dx, l.dz); registered.push(b);
      }
    }
    sg.attributes.position.needsUpdate = sg.attributes.normal.needsUpdate = true; sg.computeBoundingSphere(); return true;
  };

  // ── the player on board ──
  const say = (k, v = {}) => { const g = G(), t = globalThis.__i18n?.tr?.(SAY[k]) ?? SAY[k]; g?.toast?.(Object.entries(v).reduce((s, [n, x]) => s.replace('{' + n + '}', x), t)); };
  // a world point in the ferry's own axes: [side, ahead]
  const local = (b, p) => { const dx = p.x - b.x, dz = p.z - b.z; return [dx * b.fz - dz * b.fx, dx * b.fx + dz * b.fz]; };
  const onDeck = (b, p) => { if (!p || !b?.on || abs(p.x - b.x) > 24 || abs(p.z - b.z) > 24) return false; const [s, a] = local(b, p), y = p.y - b.y; return abs(s) < 5.6 && abs(a) < 19.6 && y > 1 && y < 11; };
  // the player's vehicle, unless it is a boat or in the air, with half its length and width
  const vehicle = () => { const g = G(), c = g?.st?.car, sp = g?.fleet?.currentSpec; return c?.pos && !g.fleet?.isBoat ? { c, p: c.pos, hl: (sp?.length || 4.6) / 2, hw: (sp?.width || 1.9) / 2, driving: g.st.mode === 'drive' } : null; };
  // can a car that boards at e reach place k: the player's vehicle neither covers it nor stands in that lane between it and the ramp
  const free = (k, e, b) => {
    const v = vehicle(); if (!v || !onDeck(b, v.p)) return true;
    const q = local(b, v.p), d = v.c.yaw - atan2(b.fx, b.fz), fx = abs(sin(d)), fz = abs(cos(d)), [x, z] = deckSlot(k, e);
    return abs(q[0] - x) >= v.hl * fx + v.hw * fz + 1.05 || (q[1] - z) * (e === 'a' ? 1 : -1) <= -(v.hl * fz + v.hw * fx + 2.35);
  };
  // the deepest place that no car of the load holds and that can be reached, -1 = none
  const place = (r, e, b) => { for (let k = 0; k < DECK; k++) if (!r.load[e].includes(k) && free(k, e, b)) return k; return -1; };
  // put the player's vehicle down somewhere else (the crew moved it)
  const shift = (v, x, y, z, yaw) => { const c = v.c; c.pos.x = x; c.pos.y = y; c.pos.z = z; c.yaw = yaw + PI; c.pitch = c.roll = c.speed = c.drift = 0; G().fleet?.pose?.(); };
  const ashore = (r, e, v, key, cached = false) => {
    const X = e === 'a' ? r.ax : r.bx, q = X[min(2, X.length - 1)];
    const y = cached ? r.exitHeight?.[e] : ground(q[0], q[1]);
    if (!Number.isFinite(y)) return false;
    const next = X[min(3, X.length - 1)], n = next === q ? X[0] : next;
    shift(v, q[0], y, q[1], atan2(n[0] - q[0], n[1] - q[1]));
    say(key);
    return true;
  };
  function recoverParkedCar(r, v) {
    // Keep the mainland preference when both exits are available. Check
    // both live shores before falling back to a measured elevation.
    for (const cached of [false, true]) {
      if (ashore(r, 'a', v, 'back', cached) || ashore(r, 'b', v, 'back', cached)) return;
    }
  }
  // parts for the cars around the player: boxes nobody walks or drives through (air: no standing on them)
  const carPart = () => ({ low: 0, top: 0, air: true, see: true, pts: [[0, 0], [0, 0], [0, 0], [0, 0]] });
  const wall = (b, x, y, z, hd, n) => {
    const p = b.pool[n] ||= carPart(), dx = x - b.x, dz = z - b.z, a = dx * b.fx + dz * b.fz, s = dx * b.fz - dz * b.fx, d = hd - atan2(b.fx, b.fz), S = sin(d), C = cos(d);
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([i, j], k) => { p.pts[k][0] = s + C * i * 0.92 + S * j * 2.25; p.pts[k][1] = a - S * i * 0.92 + C * j * 2.25; });
    p.low = y - b.y + 0.1; p.top = y - b.y + 1.5; b.parts.push(p); b.reach = max(b.reach, hypot(s, a) + 2.5);
  };
  api.update = (dt, P, tod) => {
    if (disposed || !R.length || !P) return;
    if (service) { service.sync(); clock = service.now() / 1000; } else clock += dt; cars.begin();
    const h = hour(), ok = inService(h) && !gale() && !fogHold(), solids = solidsOf(), st0 = G()?.st, veh = vehicle();
    // Retain the previous pose for one tick. A teleport can change the
    // collider on the same frame that a parked car needs to go ashore.
    const changed = bindSolids(solids);
    for (const b of bodies.values()) b.seen = false;
    let firstSlip = 6, lastSlip = -1, nearRoute = false;
    let nf = 0, nr = 0, nw = 0, dNear = 1e9, deckCar = false; const queued = [], aboard = [];
    for (const r of R) {
      if (!r.T.near(P.x, P.z)) { r.run = false; r.now = null; queued.push(0); aboard.push(0); continue; }
      nearRoute = true;
      // Keep terrain and solids cached, but submit only the nearby route's span.
      for (const e of ['a', 'b']) {
        const j = r.i * 2 + (e === 'b');
        if (j >= 6) continue;
        if (!laid.has(j)) {
          if (!lay(r, e, j)) continue;
          laid.add(j);
        }
        firstSlip = min(firstSlip, j); lastSlip = max(lastSlip, j);
      }
      // a damaged ferry falls behind its timetable, a sinking one stays where it was hit (vehicle-wear.js)
      const id = 'car-ferry-' + r.i, pace = wear().pace(id); if (r.sank && pace) r.lag = 0; r.lag = (r.lag || 0) + dt * (1 - pace); r.sank = !pace;
      // Having waited, it makes up for the time little by little: back on the timetable that everybody shares
      if (!r.wait && r.held > 0) { const k = min(r.held, dt * CATCH); r.held -= k; r.off += k; } if (service && pace === 1 && r.lag > 0) r.lag = max(0, r.lag - dt * CATCH);
      if (r.wait) { r.off -= dt; r.held = (r.held || 0) + dt; } // a car waits for the way to clear: this ferry's timetable stands still
      const body0 = bodies.get(r), meOn = onDeck(body0, st0?.mode === 'walk' ? st0.pos : null), carOn = !!veh && onDeck(body0, veh.p), P2 = 2 * (DWELL + r.T.T);
      let st = ferryState(r.T, clock - r.lag, r.off);
      // A player or vehicle can board the idle ferry with the ramp down. Never
      // jump out to sea under them when weather clears or the morning run opens.
      // Resume at boarding, then use the same bounded catch-up as a blocked ramp.
      if (ok && r.now?.on === false && (meOn || carOn)) {
        const delay = (st.u + P2 - UNLOAD) % P2;
        const held = r.held || 0;
        r.held = (held + delay) % P2;
        r.off += held - r.held;
        st = ferryState(r.T, clock - r.lag, r.off);
      }
      // service over (or a gale) while under way: the ferry still finishes its trip back to a, then lies there
      const on = ok || r.run && st.at !== 'a'; r.run = on;
      if (!on) st = { s: 0, at: 'a', u: DWELL / 2, P: P2, tA: 0, tB: 0 };
      const [fx, fz] = r.T.at(st.s), yaw = headingAt(r.T, st.s), bob = sin(clock * 0.5 + r.i) * 0.04 - wear().sunk(id);
      const since = st.at === 'a' ? st.u : st.at === 'b' ? st.u - DWELL - r.T.T : -1, left = st.at ? DWELL - since : (st.u < DWELL + r.T.T ? 2 * DWELL + r.T.T : P2 + DWELL) - st.u;
      // the bake keeps the route on water in both the online and the offline render; if the browser still draws land under the hull
      // (a render the bake did not see), the ferry is hidden and so is everything on its deck (cars at deck height with no hull would float)
      const g = G(), seaOK = !g?.streamer?.hasTerrainAt?.(fx, fz) || !g.coverAt || g.coverAt(fx, fz) === 3 || meOn || carOn, shown = seaOK && nf < 4;
      const down = st.at ? rampDown(since) : 0; let body = null;
      // The berth remains occupied while the ramp moves. Booths must
      // not send cars onto a moving ramp or an unavailable hull.
      r.now = { at: st.at, left, on, boarding: on && shown && down === 1 && left > CLOSE };
      if (shown) { Q.setFromAxisAngle(Yax, yaw); V.set(fx, bob, fz); M.compose(V, Q, S1); FM.setMatrixAt(nf++, M);
        const ang = [1, -1].map(k => { const e = k > 0 ? 'a' : 'b', to = Math.asin(max(-0.3, min(0.35, (RAMP.y + bob - r.tip[e]) / RAMP.len))); return st.at === e ? UP + (to - UP) * down * down * (3 - 2 * down) : UP; });
        if (solids) {
          body = bodies.get(r);
          if (!body) {
            bodies.set(r, body = solids.add(SHAPES.carFerry.map((p, k) => k > 1 ? p : { ...p }), 'carFerry', id));
            body.cars = Object.assign(solids.add([]), { pool: [] });
            registered.push(body, body.cars);
          } else if (changed) {
            // move() needs the last pose to carry riders through this frame.
            solids.list.push(body, body.cars);
            registered.push(body, body.cars);
          }
          solids.move(body, fx, bob, fz, sin(yaw), cos(yaw)); body.seen = true;
          // leaf down: a sloping floor; standing up: a gate across the deck end
          [1, -1].forEach((k, i) => { const p = body.parts[i], A = ang[i], flat = A > -0.45, z0 = k * RAMP.z, z1 = k * (RAMP.z + RAMP.len * cos(A)), yt = RAMP.y - sin(A) * RAMP.len; p.top = max(RAMP.y, yt);
            p.rise = flat ? [z0, RAMP.y, z1, yt] : undefined; p.low = flat ? min(RAMP.y, yt) - 0.7 : 1.2; p.pts = [[-4.85, min(z0, z1)], [1.15, min(z0, z1)], [1.15, max(z0, z1)], [-4.85, max(z0, z1)]]; });
          const c = body.cars; c.parts.length = 0; c.reach = 0; c.x = fx; c.y = bob; c.z = fz; c.fx = body.fx; c.fz = body.fz;
        }
        const d = hypot(fx - P.x, fz - P.z); dNear = min(dNear, d); if (down > 0 && down < 1) globalThis.__koopSfx?.hold?.('winch', .28, fx, fz, { rate: .7, ref: 25, far: 160 }); // 램프를 올리고 내린다
        [1, -1].forEach((k, i) => {
          const A = ang[i], y = yaw + (k > 0 ? 0 : PI), hx = fx + cos(yaw) * RAMP.x + sin(yaw) * k * RAMP.z, hz = fz - sin(yaw) * RAMP.x + cos(yaw) * k * RAMP.z;
          RM.setMatrixAt(nr++, M.compose(V.set(hx, bob + RAMP.y, hz), Q.setFromAxisAngle(Yax, y).multiply(Q1.setFromAxisAngle(Xax, A)), S1));
          if (d < FERRY_NEAR) for (const sx of [-3.1, 3.1]) { // wire from the post head to the eye on the leaf
            V.set(sx, 0.45, 4.2).applyMatrix4(M); const ex = V.x, ey = V.y, ez = V.z; V.set(hx + cos(y) * sx - sin(y) * 0.2, bob + 4.45, hz - sin(y) * sx - cos(y) * 0.2);
            const dx = ex - V.x, dy = ey - V.y, dz = ez - V.z, l = hypot(dx, dy, dz) || 1; S2.set(1, 1, l); Q.setFromAxisAngle(Yax, atan2(dx, dz)).multiply(Q1.setFromAxisAngle(Xax, -Math.asin(dy / l)));
            WM.setMatrixAt(nw++, M.compose(V, Q, S2));
          }
        }); }
      const c0 = body?.cars; if (c0) c0.on = hypot(fx - P.x, fz - P.z) < 140;
      // ── who is in the way ── a moving car looks LOOK m ahead of its nose, but not past the place it is going to (room m on)
      let block = null; const LOOK = 5;
      const ahead = (x, z, hd, p, hl, hw, room) => { const dx = p.x - x, dz = p.z - z, f = dx * sin(hd) + dz * cos(hd), s = dx * cos(hd) - dz * sin(hd); return f > 0 && f < 2.3 + min(LOOK, room) + hl && abs(s) < 0.95 + hw; };
      const looks = (x, z, hd, e, leaving, room = LOOK) => {
        if (block || !body) return;
        if (st0?.mode === 'walk' && st0.pos.y < DECK_Y + 2 && ahead(x, z, hd, st0.pos, 0.3, 0.3, room)) block = { e, leaving, me: true };
        else if (veh && veh.p.y < DECK_Y + 6) { const S = abs(sin(veh.c.yaw - hd)), C = abs(cos(veh.c.yaw - hd)); if (ahead(x, z, hd, veh.p, veh.hl * C + veh.hw * S, veh.hl * S + veh.hw * C, room)) block = { e, leaving }; }
      };
      // height and slope under a car: ground, slipway, ramp or deck
      const floorAt = (x, z) => { const y = ground(x, z), d = solids ? solids.top(x, z, max(y ?? -9, DECK_Y) + 2) : -Infinity; return d > -Infinity ? max(d, y ?? d) : y; };
      const put = (x, z, hd, seed, roll, onIt) => {
        if (onIt && !shown) return 0;
        let y = onIt ? DECK_Y + bob : ground(x, z), pitch = 0;
        if (solids && roll != null) { const sx = sin(hd) * 1.4, sz = cos(hd) * 1.4, f = floorAt(x + sx, z + sz), b = floorAt(x - sx, z - sz); if (f != null && b != null) { y = (f + b) / 2; pitch = atan2(f - b, 2.8); } }
        cars.put(x, y, z, hd, seed, roll, pitch); if (c0?.on && y != null) wall(c0, x, y, z, hd, c0.parts.length); return 1;
      };
      const sy = sin(yaw), cy = cos(yaw), toW = (lx, lz) => [fx + cy * lx + sy * lz, fz - sy * lx + cy * lz];
      let nq = 0, na = 0;
      if (on) prepareSailing(r, st, clock - r.lag + r.off, h);
      else r.leg = null;
      if (on) for (const e of ['a', 'b']) {
        const E = r[e], tau = e === 'a' ? st.tA : st.tB, quay = r.slip[e][1];
        const bp = st.at === e && since >= UNLOAD ? r.manifest : e === 'a' ? r.aPlan : r.bPlan;
        const plan = bp.st, other = r.manifest.st;
        const from = e === 'a' ? 'b' : 'a', seed0 = (r.i * 7 + (e === 'a' ? 0 : 3)) * 13;
        // ramp end at this quay in ferry local z: +z end at a, -z end at b
        const rz = e === 'a' ? 23 : -23, atHere = st.at === e, sinceDock = atHere ? since : -1;
        const placeOf = (load, k, at) => { const L = r.load[load]; if (!(L[k] >= 0)) { while (L.length < k) L.push(r.over[load].includes(L.length) ? -1 : place(r, load, at)); L[k] = r.over[load].includes(k) ? -1 : place(r, load, at); } return L[k]; };
        // waiting cars: arrived, not yet started boarding (drawn on the slots; the queue closes up over 3 s after each car leaves it)
        const arrived = bp.arr.filter(t => t <= tau).length, started = plan.filter(t => t <= tau).length, last = started ? plan[started - 1] : -1e9, shift1 = started ? min(1, (tau - last) / 3) : 1;
        // cars that found no place behind the player's vehicle stay at the head of the queue and take the next sailing
        if (atHere && !started && sinceDock > UNLOAD - 2) r.over[e] = [];
        const over = r.over[e], wait = min(SLOTS, atHere ? over.length + max(0, arrived - started) : max(over.length, arrived));
        for (let k = 0; k < wait; k++) {
          const a = E.q[min(E.q.length - 1, k)], b = E.q[min(E.q.length - 1, k + 1)], x = b[0] + (a[0] - b[0]) * shift1, z = b[1] + (a[1] - b[1]) * shift1;
          if (shift1 < 1) looks(x, z, a[2], e, false);
          put(x, z, a[2], seed0 + (k < over.length ? over[k] : atHere ? started + k - over.length : k), shift1 < 1 ? hypot(a[0] - b[0], a[1] - b[1]) * shift1 : null, false); nq++;
        }
        // boarding car: queue head, quay, ramp, deck slot over BOARD s; cars that finished ride on deck while the ferry is at this quay
        plan.forEach((t0, k) => {
          if (tau < t0 || !atHere) return;
          // still on the slipway when the player's vehicle came to stand before its place: it takes another one
          if (tau < t0 + BOARD * 0.6 && r.load[e][k] >= 0 && !free(r.load[e][k], e, body)) { const n1 = place(r, e, body); if (n1 >= 0) r.load[e][k] = n1; }
          const n = placeOf(e, k, body); 
          // hardly anybody gets on behind the player's vehicle: the crew has it moved. Otherwise the rest wait on the quay
          if (n < 0) { if (r.load[e].filter(v => v >= 0).length < min(5, plan.length)) block ||= { e, leaving: false, full: true }; else if (!over.includes(k)) over.push(k); return; }
          const [lx, lz, face] = deckSlot(n, e), slot = toW(lx, lz), ramp = toW(lx, rz);
          if (tau < t0 + BOARD) {
            const f = (tau - t0) / BOARD, [x, z, hd, m] = along([[E.q[0][0], E.q[0][1]], quay, ramp, slot], f); looks(x, z, hd, e, false, hypot(slot[0] - x, slot[1] - z));
            put(x, z, hd, seed0 + k, m, f > 0.6);
          } else na += put(slot[0], slot[1], yaw + (face > 0 ? 0 : PI), seed0 + k, null, true);
        });
        // load from the other quay: on deck during the crossing towards this quay, then driving off one every OFF s
        const seedO = (r.i * 7 + (from === 'a' ? 0 : 3)) * 13, exitL = e === 'a' ? r.ax : r.bx;
        const crossingHere = st.at === null && (e === 'b' ? st.u < DWELL + r.T.T : st.u >= 2 * DWELL + r.T.T);
        if (crossingHere || atHere && sinceDock < UNLOAD) { placeOf(from, other.length - 1, body); other.forEach((_, k) => {
          const n = placeOf(from, k, body); if (n < 0) return;
          const [lx, lz, face] = deckSlot(n, from), slot = toW(lx, lz), parked = () => { na += put(slot[0], slot[1], yaw + (face > 0 ? 0 : PI), seedO + k, null, true); };
          if (crossingHere) return parked();
          const t0 = 10 + r.load[from].filter(v => v >= 0 && v < n).length * OFF; if (sinceDock < t0) return parked(); // nearest to the ramp first
          const f = (sinceDock - t0) / 14; if (f >= 1) return;
          const pts = [slot, toW(lx, rz), quay, ...exitL.slice(0, 6)], [x, z, hd, m] = along(pts, f); looks(x, z, hd, e, true);
          put(x, z, hd, seedO + k, m, f < 0.25);
        }); }
      }
      queued.push(nq); aboard.push(na);
      // the ramp does not go up under somebody
      if (!block && body && st.at && since > DWELL - 16 && on) for (const [p, r2] of [[st0?.mode === 'walk' && st0.pos, 0.3], [veh?.p, veh ? veh.hl : 0]]) if (p) { const [s, a] = local(body, p), k = st.at === 'a' ? 1 : -1; if (s > -5.2 && s < 1.5 && a * k > 18.4 - r2 && a * k < 23.6 + r2 && abs(p.y - bob - DECK_Y) < 2) block = { e: st.at, leaving: false, me: r2 < 0.5 }; }
      // ── waiting, and the crew ──
      const w0 = r.wait; r.wait = block ? w0 + dt : 0;
      if (block && w0 < 4 && r.wait >= 4) say('wait');
      if (block && !block.me && veh && r.wait > (veh.driving ? abs(veh.c.speed || 0) < 0.3 ? 60 : 1e9 : PATIENCE)) {
        r.wait = 0; const n = block.leaving || veh.hl > 2.8 || !carOn ? -1 : place(r, block.e, null); // null: as if the player's vehicle were gone
        if (n >= 0) { const [lx, lz, face] = deckSlot(n, block.e), [x, z] = toW(lx, lz); shift(veh, x, DECK_Y + bob + 0.02, z, yaw + (face > 0 ? 0 : PI)); say('in'); }
        else ashore(r, block.e, veh, 'out');
      }
      // ── announcements to whoever is aboard ──
      const riding = body && (st0?.mode === 'walk' ? onDeck(body, st0.pos) : st0?.mode === 'drive' && onDeck(body, veh?.p)), carHere = !!body && !!veh && onDeck(body, veh.p);
      // At Mokpo the exit and ramp can stream in on different frames.
      if (carHere && st.at && r.exitHeight?.[st.at] == null) rememberExit(r, st.at);
      if (carHere && st0.mode === 'walk') { deckCar ||= !!riding; G().fleet?.pose?.(); } // the parked model follows its vehicle
      if (riding) {
        const still = carHere && veh.driving && abs(veh.c.speed || 0) < 0.3;
        if (still && !r.told && st.at) { r.told = true; say('on'); }
        if (r.at0 && !st.at) say('go', { n: Math.round(r.T.T / 60) });
        if (r.left0 > DWELL + 60 && left <= DWELL + 60 && !st.at) say('near');
        if (r.at0 === null && st.at) say('land');
      }
      if (!carHere) r.told = false;
      r.at0 = st.at; r.left0 = left;
    }
    for (const [r, b] of bodies) if (!b.seen) {
      // out of sight with the player's vehicle still aboard: it goes ashore instead of staying behind on open water
      if (b.on && veh && !veh.driving && onDeck(b, veh.p)) recoverParkedCar(r, veh);
      b.on = b.cars.on = false;
      if (changed) bodies.delete(r);
    }
    // Keep ramps warm for short detours, then stop inland collision queries
    // from visiting every landing and inactive hull from the last crossing.
    awaySeconds = !nearRoute && registered.length ? awaySeconds + dt : 0;
    if (awaySeconds >= 30) {
      bindSolids(null);
      bodies.clear();
      awaySeconds = 0;
    }
    SM.visible = lastSlip >= 0;
    if (SM.visible) sg.setDrawRange(firstSlip * slipVertices, (lastSlip - firstSlip + 1) * slipVertices);
    if (st0) st0.deckCar = deckCar;
    if (nf) {
      const hi = dNear < FERRY_FINE && fineOn(scene), l = hi && details ? 2 : dNear < FERRY_NEAR ? 0 : 1, lr = l === 1 ? 1 : 0;
      if (hi && !asked) {
        asked = true;
        if (retryDetails) load(import('./boat-details.js?retry=1'), installDetails);
        else load(import('./boat-details.js'), installDetails, () => {
          // Recheck distance and quality on the next update before downloading.
          retryDetails = true;
          asked = false;
        });
      }
      FM.geometry = fGeo[l] ||= boatGeo(THREE, l === 2 ? details.carFerry(false) : carFerry(l, false)); fMat.userData.lit.value = litAt(tod) * (ok ? 0.9 : 0.4);
      RM.geometry = rGeo[lr] ||= boatGeo(THREE, carFerryRamp(lr)); }
    FM.count = nf; RM.count = nr; WM.count = nw;
    for (const m of [FM, RM, WM]) {
      m.visible = m.count > 0;
      if (m.visible) uploadTransforms(m, m.count);
    }
    // Keep empty batches during a sailing, release them outside all routes.
    if (nearRoute) cars.end(P);
    else if (cars.meshes.length) cars.dispose();
    api.stats = { routes: R.length, ferries: nf, cars: cars.count, queued, aboard, hour: h, on: ok };
  };
  /** Timetable of route i (order of api.routes): at = berth it lies at or null, left = seconds to the next departure, on = running. null when far away */
  api.state = i => R[i]?.now || null;
  api.meshes = [FM, SM, RM, WM]; api.cars = cars;
  let host = G();
  if (host) host.ferries = api;
  api.dispose = () => {
    if (disposed) return;
    disposed = true;
    if (retryTimer !== undefined) clearTimeout(retryTimer);
    if (host?.ferries === api) {
      if (host.st?.deckCar) host.st.deckCar = false;
      delete host.ferries;
    }
    host = null;
    cars.dispose();
    bindSolids(null);
    bodies.clear();
    // The active hull and ramp also occur in their detail caches.
    const geometries = new Set([...fGeo, ...rGeo]);
    for (const mesh of api.meshes) {
      scene.remove(mesh);
      if (mesh.isInstancedMesh) mesh.dispose();
      geometries.add(mesh.geometry);
    }
    for (const geometry of geometries) geometry?.dispose();
    mat.dispose();
    fMat.dispose();
  };
  return api;
}
