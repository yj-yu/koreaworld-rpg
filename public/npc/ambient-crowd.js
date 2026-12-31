import { fullWalkerLimit, outerWalkerLimit } from './ambient-budget.js';
// Far street crowd: hundreds of cheap pedestrians on the same pavement graph as the near citizens (npc.js chunk nets).
// The near tier (npc.js active and crowd, about 50 people) keeps the detailed life: names, talk, plans, benches, shops.
// This tier only walks, so it scales: typed arrays, no per person objects, one sort per frame, no allocation per frame.
// Rules (all estimated, simplified for a game, not a forecast):
//   Density: a chunk's outdoor people (citizen-density.js outdoorAt, living population fit) times a pavement share by zone,
//     split over the chunk's chains by length x habitability x road class (main streets and station streets carry most,
//     alleys little), capped per metre by class. Rebuilt every quarter hour or when the nets change (npc.js ambFrame).
//   Keep right: most people keep to the right of the pavement (Seoul right-hand walking campaign since 2010), some drift.
//   Speed: free speed 1.0 to 1.6 m/s (mean about 1.3, older people slower), slowed by local density with Weidmann's
//     fundamental diagram v = v0 (1 - exp(-1.913 (1/rho - 1/5.4))), and by the person ahead (0.8 s headway).
//   Passing: a faster walker passes on the left, oncoming walkers both step to their own right. The near citizens and the
//     player are obstacles too (E.oth), and within 45 m of the player the carjack avoid() keeps them off lamps, trees,
//     shelters and the player (same code as the near tier, staggered, through small proxy objects).
//   Crossings: wait at the kerb until the walk light is steady (traffic pedGo, same rule as the near citizens) and no
//     vehicle is in the way (crosswalk.js crossingClear), then cross a little faster. Waiting people spread along the kerb.
//   Direction: at rush hours the walking direction follows the commute flow of the area (citizen-density flowAt).
//   Churn: people step into shops and doorways and others come out, but only out of view or far away, never in front of
//     the camera (E.seen). Dead ends in view make people turn back instead of vanishing.
//   Pairs: about one in five walk with a companion side by side; they glance at each other now and then (head turn).
//   Stops: on busy streets some stop by the building side to look at a window or a phone.
//   Player car: a car coming along the pavement makes people jump aside and stop.
//   Events (blast, accident, car on the pavement, police chase): ambient-events.js decides who runs, looks on or turns the head.
// The sim part (createAmbientSim) has no THREE and no DOM so it can be tested in node (tests/ambient-crowd.mjs).

import { crossingPace } from './crosswalk.js';
import { kerbDelay, crossLook } from './walk-style.js';
import { uploadTransforms } from './instance-uploads.js';
import { createCrowdEvents, GAIT } from './ambient-events.js';
import { behind } from '../people/behind.js';
export { counted, onCounted, hourOf, hongdaeHour, inHongdae, markHongdae } from './street-counts.js';
import { hypot } from '../lib/hyp.js'; // Math.hypot와 같은 값, 호출마다 배열을 만들지 않음
const { abs, min, max, exp, floor, ceil, atan2, cos, sin, round, sqrt } = Math;
// Most steps change heading by only a few degrees. Wrap only turns across ±π.
const TAU = 2 * Math.PI;
const turnDelta = a => abs(a) <= Math.PI ? a : a - round(a / TAU) * TAU;
// Local metre offsets between pavement samples and between successive
// steps are bounded. Their squares fit comfortably in a double.
const length2 = (x, z) => sqrt(x * x + z * z);
const FREE = 0, WALK = 1, WAIT = 2, CROSS = 3, STOP = 4;
// own random stream (mulberry32): the far crowd steps by a time budget, so drawing from Math.random shifted every other system's
// random sequence by machine speed (a seeded test of a friend walk passed or failed by run)
export function ambRand(seed) { let t = seed >>> 0; return () => { t = (t + 0x6D2B79F5) >>> 0; let r = Math.imul(t ^ (t >>> 15), 1 | t); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; }

export const AMB = {
  share: { commercial: .45, subway: .5, campus: .35, park: .3, residential: .15 }, // outdoor people on the pavements (estimated)
  shareOther: .2,
  cap: { main: 1.2, side: .8, alley: .35, residential: .25, walk: .9 }, // people per metre of chain
  classW: [1.8, 1.8, 1.3, 1.3, 1, .55, .55, .5], // by road class c (0..7)
  keepRight: .78,  // share keeping right (estimated)
  pairs: .2,       // share walking in pairs (estimated)
  rIn: 0,          // drawn from here (0: no hole around the player; the near citizens and avoid() keep them apart)
  band: 1,
  rOut: 200,       // simulated and drawn up to here
  seen: 110,       // within this distance nobody appears or vanishes in view
  turn: 25,        // nor within this distance of it at all, in view or not (estimated)
  lowPeople: 280,  // phones and low spec machines: at most this many
  lowTail: 240,    // and this many in the outer ring
  tIn: 130,        // the light outer ring (tail) lives past here; the full walkers fill the streets inside it
  tHand: 122,      // a tail walker coming nearer than this becomes a full walker (same look, place and pace)
  cOut: 145,       // a full walker going further than this becomes a tail walker
  airFull: 80,     // seen from the air everybody glides like the outer ring; at most this many full walkers, for the zebra crossings
  airMost: 560,    // people in reach then, and on phones
  airLow: 330,
  hid: 30,         // past this distance a walker behind a building is not handed to the drawing at all
  near: 60,        // over the cap: streets this close count as open to the eye, whoever turns the corner finds them full
  open: .3,        // over the cap: the share of their people that streets out of sight keep at the least
  stopRate: 1 / 70, // stops per second of walking on a commercial chain (window, phone), estimated
  churn: 1 / 240,  // doorway exits per second of walking (estimated)
};

// Seoul rail terminals: people walking between the station doors and the street (bus transfer, offices, hotels) on top of
// the building based density, which counts no travellers. [lat, lon, station users a day, share leaving by the street].
// Users a day are rounded estimates from Korail station figures as reported (Seoul about 100k, Yongsan, Yeongdeungpo,
// Cheongnyangni, Suseo less); the street share is a guess (many change to the subway underground). All estimated.
export const RAIL_HUBS = [[37.5547, 126.9707, 1e5, .45], [37.5298, 126.9648, 6e4, .35], [37.5156, 126.9073, 4e4, .35], [37.5804, 127.0469, 3.5e4, .35], [37.4876, 127.1016, 4e4, .35]];
const RAIL_H = [0, 0, 0, 0, 0, .01, .035, .065, .08, .07, .06, .06, .06, .06, .06, .06, .065, .07, .075, .065, .055, .045, .035, .02], RAIL_S = RAIL_H.reduce((a, b) => a + b, 0);
// people from one hub on the street within about 220 m at hour h: users x hour share x street share x 150 s each
export function railHubPeople(perDay, share, h, wkEnd) {
  const i = floor(((h % 24) + 24) % 24), f = h - floor(h), r = (RAIL_H[i] * (1 - f) + RAIL_H[(i + 1) % 24] * f) / RAIL_S;
  return perDay * (wkEnd ? 1.1 : 1) * r * share * 150 / 3600;
}

// Night: what share of a chunk's evening (20:30) outdoor people is still on the street at hour h (estimated, simplified).
// The offline day curves (citizen-density curves.json) send nearly everyone home by 22:00, but nightlife districts stay busy past
// midnight (bars, clubs, last trains, taxis) and Friday and Saturday nights run later. Rows: hour 21..29 (29 = 5 a.m.).
// Relative to 20:30 (the floor eases in from there). nl: nightlife district (npc-places nt), cm: other commercial or station chunk, else residential. late: Friday or Saturday night.
// Shape only from the general pattern (late card spending and living population in nightlife areas peak 20 to 23 h and fall
// through the small hours, quieter since 2020); the numbers are model estimates, not counts.
export const NIGHT = {
  nl: [.95, .85, .7, .5, .32, .18, .1, .06, .07],
  nlLate: [1, .95, .85, .7, .55, .38, .22, .12, .09],
  cm: [.6, .4, .24, .12, .06, .035, .02, .02, .04],
  res: [.35, .2, .1, .05, .025, .015, .01, .01, .03],
};
// How many walkers of the simulated day's field group (citizen-sim.js: a quarter of all employees, half of the shopkeepers and the
// night shift, about a quarter of the adults in a street at noon) are seen in work clothes. Most of them drive, cook, sell or work
// indoors. In Seoul 282,000 of 5,150,000 employed people work in construction (Statistics Korea, December 2025,
// https://mods.go.kr/boardDownload.es?bid=5106&list_no=443009&seq=2), 1 in 18, office staff of the builders among them, and those on a
// site are out in the street only for lunch and on the way. With street cleaners and repairers that makes about 2 in 100 adults by day
// and under 1 in the evening and on days off. The step from the jobs to the street is an estimate (추정), nobody has counted it.
export const workClothes = (h, rest) => (!rest && h >= 7 && h < 17.5 ? .08 : .03);
export function nightKeep(h, kind, late) {
  const t = h < 6 ? h + 24 : h; if (t < 20.5 || t > 30) return 0;
  const R = kind === 'nl' ? late ? NIGHT.nlLate : NIGHT.nl : kind === 'cm' ? NIGHT.cm : NIGHT.res;
  const x = max(0, t - 21), k = min(R.length - 1, floor(x)), f = min(1, x - k);
  const v = R[k] * (1 - f) + R[min(R.length - 1, k + 1)] * f;
  return t < 21 ? v * (t - 20.5) * 2 : v;
}

// Squares and setbacks beside a main road in a station or shopping zone (paved ground with no building and no carriageway, E.pave open):
// the pavement chains only follow the kerb, so open paving more than about 10 m back stayed empty. Sampled once per chain every 12 m on
// both sides (pave(x, z, true) out to 45 m, 1.5 m steps); where it runs 16 m or more deep, paths are added: a loop in and across to the
// next deep spot and back out to the road (a shortcut over the square), or where there is no neighbour a path in to the far side and
// back (a doorway, a station exit). Paths join the road chain at their arc t (hops with an arc), walkers take them in passing (p).
// All shares estimated. budgetMs splits the work over frames. Returns new chains (same fields as the net chains); marks the base chain with _pz entries.
export function plazaChains(chs, pave, ground, rnd = Math.random, budgetMs = Infinity) {
  const tEnd = performance.now() + budgetMs; // over budget: stop after the current chain and say so (out.more); done chains are marked
  const out = [], mk = (pts, base, t0, t1) => {
    const u = [0]; for (let k = 2; k < pts.length; k += 2) u.push(u.at(-1) + hypot(pts[k] - pts[k - 2], pts[k + 1] - pts[k - 1]));
    const y0 = ground?.(pts[0], pts[1]) ?? base.y0 ?? 0, y1 = ground?.(pts.at(-2), pts.at(-1)) ?? y0;
    const P = { p: Float32Array.from(pts), u, l: u.at(-1), c: 2, v: .5, zn: base.zn, tx: base.tx, tz: base.tz, x: (pts[0] + pts.at(-2)) / 2, z: (pts[1] + pts.at(-1)) / 2, y0, y1,
      n0: [], n1: [], hp0: [base, 0, false, t0], hp1: t1 == null ? null : [base, 0, false, t1], plaza: 1, _wr: 2.2, _wl: 2.2, _pv: false }; // open ground: spread 2 m either side
    out.push(P); return P;
  };
  const line = (ax, az, bx, bz) => { const L = hypot(bx - ax, bz - az), n = ceil(L / 1.5); for (let k = 1; k < n; k++) if (!pave(ax + (bx - ax) * k / n, az + (bz - az) * k / n, true)) return false; return true; };
  for (const c of chs) {
    if (c._pzDone || !c.u || !(c.c <= 1 && (c.zn === 'subway' || c.zn === 'commercial')) || c.plaza) continue;
    if (performance.now() > tEnd) { out.more = true; break; }
    c._pzDone = 1;
    const deep = [[], []], p = c.p, u = c.u, n = u.length - 1;
    for (let t = 6, g = 0; t < c.l - 6; t += 12) {
      while (g < n - 1 && u[g + 1] < t) g++;
      const L = u[g + 1] - u[g] || 1, f = (t - u[g]) / L, j = 2 * g, dx = p[j + 2] - p[j], dz = p[j + 3] - p[j + 1], dl = hypot(dx, dz) || 1;
      const x = p[j] + dx * f, z = p[j + 1] + dz * f, tx = dx / dl, tz = dz / dl;
      for (let k = 0; k < 2; k++) {
        const sg = k ? -1 : 1, nx = -tz * sg, nz = tx * sg;
        let r = 1.5; while (r < 45 && pave(x + nx * r, z + nz * r, true)) r += 1.5;
        deep[k].push(r >= 16 ? { t, x, z, nx, nz, r: r - 3 } : null);
      }
    }
    const pz = c._pz || (c._pz = []);
    for (const D of deep) for (let q = 0; q < D.length; q++) {
      const a = D[q]; if (!a) continue;
      const b = D[q + 1], r0 = 2.5, ax = a.x + a.nx * r0, az = a.z + a.nz * r0, aX = a.x + a.nx * a.r, aZ = a.z + a.nz * a.r;
      if (b) {
        const dd = min(a.r, b.r) * (.5 + rnd() * .4), A2x = a.x + a.nx * dd, A2z = a.z + a.nz * dd, B2x = b.x + b.nx * dd, B2z = b.z + b.nz * dd;
        if (line(A2x, A2z, B2x, B2z)) {
          const P = mk([ax, az, A2x, A2z, B2x, B2z, b.x + b.nx * r0, b.z + b.nz * r0], c, a.t, b.t);
          pz.push({ t: a.t, P, e: 0, p: .18 }, { t: b.t, P, e: 1, p: .18 }); continue;
        }
      }
      // in to the far side and back (a doorway or a station exit there)
      const P = mk([ax, az, aX, aZ], c, a.t, null); pz.push({ t: a.t, P, e: 0, p: .08 });
    }
    if (!pz.length) delete c._pz;
  }
  return out;
}

// Park footways and apartment yards: the near tier walks only pavements beside streets (and a few screened park walks), so parks
// and apartment complexes stood empty. A chunk net's left out footways and paths (OSM classes 6 and 7, on the line) and service
// lanes (class 5: the lanes inside apartment complexes, walked at the edge, both sides) become far crowd chains where the ground is
// walkable (A.foot: no water, roof or carriageway), within the chunk, not steeper than 14 % over 2 m (steps and steep hill paths
// drop out), more than 2.5 m (lanes) or 4.5 m (footways) from a pavement chain (no double lines) and within 90 m of one or inside a park's lawns (A.park: deep
// in a big park; no lone mountain trails). Each takes its zone from the nearest pavement chain and .6 of its liveliness (estimated). Ends meet each other (3 m) and join a pavement
// chain within 6 m (a hop with an arc, and the pavement chain lets passers turn in: p .07 in a park, .05 elsewhere, estimated).
// Budgeted like plazaChains (net._ydI resumes); returns the chains once the net is done, else out.more.
export function yardChains(net, A, budgetMs = Infinity) {
  const tEnd = performance.now() + budgetMs, out = [], CS = A.CS || 500, X0 = net.tx * CS, Z0 = net.tz * CS;
  const L = net._ydL ||= [], fw = net.fw || [], g0 = !net._ydG;
  // pavement chain segments on a 10 m grid
  const G = net._ydG ||= (() => { const g = new Map(); for (const c of net.chs) { if (!c.u || c.plaza) continue; const p = c.p; for (let j = 0; j + 3 < p.length; j += 2) {
    const ax = p[j], az = p[j + 1], bx = p[j + 2], bz = p[j + 3];
    for (let gx = floor(min(ax, bx) / 10) - 1; gx <= floor(max(ax, bx) / 10) + 1; gx++) for (let gz = floor(min(az, bz) / 10) - 1; gz <= floor(max(az, bz) / 10) + 1; gz++) {
      const k = gx * 65536 + gz, a = g.get(k); (a || (g.set(k, []), g.get(k))).push(c, j);
    } } } return g; })();
  if (g0 && budgetMs < Infinity) { out.more = true; return out; } // the grid took this frame's share
  const near = (x, z, R) => { // nearest pavement chain within R (R <= 10): [chain, arc t, distance]
    let best = null, bd = R; const a = G.get(floor(x / 10) * 65536 + floor(z / 10)); if (!a) return null;
    for (let q = 0; q < a.length; q += 2) {
      const c = a[q], j = a[q + 1], p = c.p, ax = p[j], az = p[j + 1], dx = p[j + 2] - ax, dz = p[j + 3] - az, ll = dx * dx + dz * dz || 1;
      const f = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / ll)), dd = hypot(x - ax - dx * f, z - az - dz * f);
      if (dd < bd) { bd = dd; best = [c, c.u[j >> 1] + f * (c.u[(j >> 1) + 1] - c.u[j >> 1]), dd]; }
    }
    return best;
  };
  const zoneOf = (x, z) => { let best = null, bd = 90; for (const c of net.chs) { if (!c.u || c.plaza) continue; const dd = hypot(c.x - x, c.z - z); if (dd < bd) { bd = dd; best = c; } } return best; };
  const mk = (pts, ys, c5, fwy) => { const low = fwy?.low;
    const u = [0]; for (let k = 2; k < pts.length; k += 2) u.push(u.at(-1) + hypot(pts[k] - pts[k - 2], pts[k + 1] - pts[k - 1]));
    const mx = pts[pts.length >> 2 << 1], mz = pts[(pts.length >> 2 << 1) + 1], b = zoneOf(mx, mz) || (fwy?.low || A.park?.(mx, mz) ? { zn: 'park', v: .4 } : null); if (!b) { if (A.why) A.why.nozone = (A.why.nozone || 0) + 1; return; }
    const w = c5 ? 1 : .9;
    L.push({ p: Float32Array.from(pts), u, l: u.at(-1), c: c5 ? 5 : 7, v: +((b.v || .5) * .6).toFixed(3), zn: low ? 'park' : b.zn === 'campus' ? 'campus' : b.zn === 'park' || A.park?.(mx, mz) ? 'park' : 'residential',
      tx: net.tx, tz: net.tz, x: mx, z: mz, y0: ys[0], y1: ys.at(-1), n0: [], n1: [], yd: 1, _wr: w, _wl: w, _pv: false, ...(low ? { low: 1, pkK: fwy.pk || 1 } : null) }); // low: a stream walkway (a linear park, its own visitor floor pkK x the park path floor)
  };
  for (net._ydI ||= 0; net._ydI < fw.length; net._ydI++) {
    if (performance.now() > tEnd) { out.more = true; return out; }
    const w = fw[net._ydI], P = w.pts, c5 = w.c === 5, hw = (w.w || (c5 ? 4 : 2.4)) * .5; if (!c5 && hw < .6) continue; // too narrow to meet anyone on
    for (const off of c5 ? [hw + .7, -hw - .7] : [0]) {
      let pts = [], ys = [], run = 0, lx = 0, lz = 0, ly = 0, keep = 0;
      const flush = () => { if (run >= 20 && pts.length >= 4) mk(pts, ys, c5, w); else if (A.why && pts.length) A.why.short = (A.why.short || 0) + 1; pts = []; ys = []; run = 0; };
      for (let i = 0; i + 1 < P.length; i++) {
        const [x0, z0] = P[i], [x1, z1] = P[i + 1], sl = hypot(x1 - x0, z1 - z0); if (sl < .3) continue;
        const ux = (x1 - x0) / sl, uz = (z1 - z0) / sl, n = max(1, round(sl / 2));
        for (let j = i && pts.length ? 1 : 0; j <= n; j++) {
          const x = x0 + (x1 - x0) * j / n - uz * off, z = z0 + (z1 - z0) * j / n + ux * off;
          // low: a walkway below street level (stream-walks.js) is not the pavement above it, and the land cover grid calls it water, so its own
          // height decides: the ground must be the walkway (w.ys), not a bridge deck over it
          const why = x < X0 || x >= X0 + CS || z < Z0 || z >= Z0 + CS ? 'out' : (w.low ? abs((A.groundLow || A.ground)(x, z) - (w.ys[i] + (w.ys[i + 1] - w.ys[i]) * j / n)) > .6 : !A.foot(x, z)) ? 'foot' : !w.low && near(x, z, c5 ? 2.5 : 4.5) ? 'pave' : ''; // footways mapped beside a street (OSM sidewalks) are that pavement again
          if (A.why) A.why[why || 'ok'] = (A.why[why || 'ok'] || 0) + 1;
          if (why) { flush(); continue; }
          const y = (w.low && A.groundLow || A.ground)(x, z);
          if (pts.length) { const dd = hypot(x - lx, z - lz); if (dd < .5) continue; if (dd > 6 || abs(y - ly) / dd > .14) { if (A.why) A.why.steep = (A.why.steep || 0) + 1; flush(); } }
          // a vertex every 4 m or where the line bends
          if (!pts.length || ++keep % 2 === 0 || j === n) { if (pts.length) run += hypot(x - pts.at(-2), z - pts.at(-1)); pts.push(x, z); ys.push(y); }
          lx = x; lz = z; ly = y;
          if (run >= 140) { const t = [x, z], ty = y; flush(); pts.push(...t); ys.push(ty); }
        }
      }
      flush();
    }
  }
  // links: ends that meet, and hops onto the pavement
  const ends = new Map(), ek = (x, z) => floor(x / 3) * 65536 + floor(z / 3);
  for (const c of L) for (const e of [0, 1]) { const x = e ? c.p.at(-2) : c.p[0], z = e ? c.p.at(-1) : c.p[1], k = ek(x, z); (ends.get(k) || (ends.set(k, []), ends.get(k))).push(c, e, x, z); }
  for (const c of L) for (const e of [0, 1]) {
    const x = e ? c.p.at(-2) : c.p[0], z = e ? c.p.at(-1) : c.p[1], to = e ? c.n1 : c.n0;
    for (let gx = floor(x / 3) - 1; gx <= floor(x / 3) + 1; gx++) for (let gz = floor(z / 3) - 1; gz <= floor(z / 3) + 1; gz++) {
      const a = ends.get(gx * 65536 + gz); if (a) for (let q = 0; q < a.length; q += 4) if (a[q] !== c && hypot(a[q + 2] - x, a[q + 3] - z) < 3) to.push([a[q], a[q + 1]]);
    }
    const b = !c.low && near(x, z, 6); // no hop from a sunken walkway up the wall
    if (b) { c[e ? 'hp1' : 'hp0'] = [b[0], 0, false, b[1]]; (b[0]._pz ||= []).push({ t: b[1], P: c, e, p: c.zn === 'park' ? .07 : .05 }); }
  }
  out.push(...L); net._ydL = null; net._ydG = null;
  return out;
}

// Weidmann (1993) speed at density rho (people per m2), as a factor of the free speed.
export const weidmann = rho => rho <= .05 ? 1 : max(.08, 1 - exp(-1.913 * (1 / rho - 1 / 5.4)));
// Park visitors per metre of park path, by hour. Street density comes from where people live and work, which leaves big parks
// nearly empty, so park paths get a floor from visit counts instead. Base: the Han river parks log roughly 70 to 80 million
// visits a year over about 40 km2 (Seoul city counts), about 2 h a visit and some 20 km of path per km2, so about .036 people per
// metre on an average open hour. Hour shape, weekend lift, season and rain are estimates.
const PK_H = [.15, .08, .04, .03, .03, .1, .45, .7, .6, .55, .7, .9, 1.1, 1.25, 1.4, 1.55, 1.6, 1.6, 1.55, 1.4, 1.15, .85, .55, .3];
const PK_M = [.45, .5, .8, 1.25, 1.4, 1.2, 1.15, 1.15, 1.25, 1.4, 1, .55];
const PK_MEAN = PK_H.reduce((a, b) => a + b, 0) / 24;
export function parkPerM(h, wkEnd, month, rain) {
  const i = ((floor(h) % 24) + 24) % 24, f = h - floor(h), sh = PK_H[i] + (PK_H[(i + 1) % 24] - PK_H[i]) * f;
  // winter evenings empty out early, summer nights stay busy along the river (estimated)
  const m = PK_M[((month | 0) % 12 + 12) % 12], eve = h >= 19 || h < 5 ? (m < .7 ? .5 : m > 1.1 ? 1.25 : 1) : 1;
  return .036 * sh / PK_MEAN * (wkEnd ? 1.6 : .75) * m * eve * (rain ? .25 : 1);
}

export const classWeight = c => AMB.classW[min(7, max(0, c | 0))] || .5;
// A pedestrian street in a shopping quarter (c.ped: its width in metres, npc.js; one chain on either side) is the busiest street there,
// not an alley. Seoul counted 66,633 people a day (7 to 21 h) by the Myeongdong cinema and 37,000 to 58,000 at six more corners of
// Myeongdong (2009 count of 10,000 places). At 1.2 m/s that is 1.1 people per metre of street on average, so up to 1.8 on a
// busy afternoon (estimated). The wide ones carry more than the lanes between them (estimated, by width against 8 m).
const wide = c => max(.4, min(1.3, c.ped / 8));
export const chainWeight = c => c.ped ? 1.8 * wide(c) : classWeight(c.c);
// c.cnt: people per metre by a count of that very street (street-counts.js, npc.js), which no general limit cuts.
export const zoneCap = c => max(c.cnt || 0, c.ped ? AMB.cap.walk * wide(c) : c.zn === 'residential' ? AMB.cap.residential : c.c > 4 ? AMB.cap.alley : c.c <= 1 ? AMB.cap.main : AMB.cap.side);

// TN: the light outer ring (tail). Past AMB.tIn people only glide along the pavement lines in straight pieces of at most 12 m
// (start point, velocity, start time), with no avoiding, stopping or crossing: a few pixels tall, nobody can tell, and each costs a
// few multiplications a frame instead of the full step. They take the outer streets' share of the density, so the full walkers
// (capped by time, capN) are all spent inside 130 m; at the boundary they are handed over both ways with the same look.
// Ground under a walker: the pavement surface, except on a walkway below street level (chain.low, stream-walks.js), where a street
// pavement can overhang the channel and the terrain itself is the walkway (E.groundLow).
const GROUND_T = .5; // seconds between two looks at the ground of somebody walking
const gAt = (E, c, x, z) => c && c.low && E.groundLow ? E.groundLow(x, z) : E.ground(x, z);
export function createAmbientSim(N, rand = Math.random, TN = 0) {
  const ch = new Array(N).fill(null), pv = new Array(N).fill(null), path = new Array(N).fill(null), nx = new Array(N).fill(null), plan = new Array(N).fill(null), px = new Array(N).fill(null);
  const F = () => new Float32Array(N);
  const landed = F(), still = F(), edge = F(), pausePose = new Int8Array(N);
  const s = F(), lat = F(), latT = F(), rr = F(), v0 = F(), v = F(), tm = F(), fade = F(), x = F(), y = F(), z = F(), yaw = F(), ph = F(), yT = F(), yG = F(), cap = F(), ev = F(), hd = F(), hdT = F(), hdA = F(), sdT = F(), planD = new Int8Array(N), planL = F(), pvT = F(), nxW = F(), nzW = F(), stk = F(), lrT = F(), scT = F(), hold = F(), rest = F(), tried = F(), wayT = F(), wayX = F(), wayZ = F(), owed = F();
  const hl = new Uint8Array(N), tp = new Uint8Array(N), hlT = new Float32Array(N), dr = new Uint8Array(N), drX = new Float32Array(N), drZ = new Float32Array(N), d = new Int8Array(N), st = new Uint8Array(N), sg = new Int16Array(N), fdir = new Int8Array(N), mate = new Int16Array(N).fill(-1), g3 = new Int16Array(N).fill(-1), gait = new Int8Array(N), sd = new Int8Array(N);
  const seed = new Uint32Array(N), arch = new Uint8Array(N), order = new Int32Array(N), okey = new Float64Array(N), inO = new Uint8Array(N), far = new Uint8Array(N), hid = new Uint8Array(N), red = new Uint8Array(N), hur = new Uint8Array(N), vxS = new Float32Array(N), vzS = new Float32Array(N);
  const ordOk = i => ch[i] && (st[i] === WALK || st[i] === STOP || st[i] === WAIT);
  // A country road can have tens of walkers in a pool sized for a city.
  // Stop at the last occupied slot. Keep gaps and IDs so companions, taxi
  // callbacks and the stable interaction order all see the same people.
  let slotEnd = 0, tailEnd = 0, firstTailHole = 0;
  let live = 0, cid = 0, cands = [], candW = [], candD = [], capped = false, candT = 0, target = 0, sinceCand = 1e9, nOrd = 0, frameN = 0, shareN = 0;
  // tail bodies: chain, segment, direction, lateral offset, speed, piece (start arc, end arc, start time, end time, start point,
  // velocity), pose, look, leader (-1) or follower of tlead, fade
  const tc = new Array(TN).fill(null), tg = new Int32Array(TN), td = new Int8Array(TN), tl = new Float32Array(TN), tv = new Float32Array(TN);
  const tsB = new Float64Array(TN), tt0 = new Float64Array(TN), tEnd = new Float64Array(TN), tAx = new Float32Array(TN), tAy = new Float32Array(TN), tAz = new Float32Array(TN);
  // Velocity is constant until a piece changes, including for followers.
  // Keep the same double precision stride for rendering and handoff.
  const tSpeed = new Float64Array(TN);
  const tVx = new Float32Array(TN), tVy = new Float32Array(TN), tVz = new Float32Array(TN), tyaw = new Float32Array(TN), tph = new Float32Array(TN), tarch = new Uint8Array(TN), tseed = new Uint32Array(TN);
  const tlead = new Int16Array(TN).fill(-1), tfol = new Int16Array(TN).fill(-1), tpid = new Uint32Array(TN), tfade = new Float32Array(TN), tfd = new Int8Array(TN), tx = new Float32Array(TN), ty = new Float32Array(TN), tz = new Float32Array(TN), tpv = new Array(TN).fill(null);
  // running (tRun: until when, tv0: the pace before) from event tEv
  const tRun = new Float64Array(TN), tv0 = new Float32Array(TN), tEv = new Array(TN).fill(null); let tLast = 0;
  let tLive = 0, tTarget = 0, tOn = false, tcands = [], tcandW = [], tcandT = 0, tPid = 0;
  const stats = { tail: 0, tailTarget: 0, handIn: 0, handOut: 0, hails: 0, taxis: 0, boarded: 0, plaza: 0, n: 0, walk: 0, wait: 0, cross: 0, stop: 0, target: 0, spawned: 0, left: 0, crossings: 0, redStarts: 0, turned: 0, dodged: 0, jumps: 0 };
  const ob = [];
  const id = c => c._ai || (c._ai = ++cid);
  const chainOk = (E, c) => !E.ok || (c._okF === frameN ? c._ok : (c._okF = frameN, c._ok = E.ok(c))); // once a chain a frame
  // Reuse a 64 x 64 grid of 2 m cells. Distant cells share a bucket, but
  // all occupants are retained and tested in world coordinates below.
  const heads = new Int32Array(64 * 64);
  // Broad phase: the 2.2 m by 0.7 m avoidance check cannot reach beyond
  // the neighbouring 4 m cells. Mark them once, before computing headings.
  const occupied = new Uint32Array(64);
  const cellKey = (gx, gz) => (gx & 63) * 64 + (gz & 63);
  let nextOther = new Int32Array(0);
  const SH = new Int32Array(1024), SN = new Int32Array(N);
  // Reuse a bucket every 32 m, never twice inside the same search.
  const shk = (gx, gz) => (gx & 31) * 32 + (gz & 31);

  // Point and tangent at arc length t on chain c. g is a segment hint, returns the segment.
  const P = { x: 0, z: 0, tx: 1, tz: 0 };
  function at(c, t, g) {
    const u = c.u, p = c.p, n = u.length - 1;
    if (!(g >= 0 && g < n)) g = 0;
    while (g < n - 1 && u[g + 1] < t) g++;
    while (g > 0 && u[g] > t) g--;
    const L = u[g + 1] - u[g] || 1, f = min(1, max(0, (t - u[g]) / L)), i = 2 * g;
    const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], l = length2(dx, dz) || 1;
    P.x = p[i] + dx * f; P.z = p[i + 1] + dz * f; P.tx = dx / l; P.tz = dz / l;
    return g;
  }
  // Lateral room on a chain. The chain line is not the middle of the pavement (it follows the kerb at a fixed offset), so the
  // pavement on each side is measured once per chain at three points (E.width: metres of pavement along +lat and -lat, the
  // widest counts, so a station plaza beside the kerb is used too), else by road class. People keep .5 m off the edge and
  // spread over a wide pavement instead of filing along one line; each walker checks its own spot once a second (E.pave)
  // and pulls back where the pavement narrows.
  const latBase = c => c.c <= 3 ? .8 : c.c === 4 ? .6 : .55;
  let EE = null;
  // open paving beside the line (setbacks, station squares) counts only along main roads in station and commercial zones
  const openSide = c => c.c >= 5 && !c.yd && !c.plaza && !c.trail ? 2 : c.c <= 1 && (c.zn === 'subway' || c.zn === 'commercial');
  function room(c) {
    if (c._wr !== undefined) return;
    const b = latBase(c), op = openSide(c); let r = 1e9, l = 1e9, n = 0;
    // the narrowest of the samples: a setback or square at one point must not carry the spread into the buildings along the rest
    if (EE?.width) for (const f of [.15, .38, .62, .85]) { at(c, c.l * f, 0); const w = EE.width(P.x, P.z, -P.tz, P.tx, op); if (w) { n++; r = min(r, w[0]); l = min(l, w[1]); } }
    c._wr = n ? max(b, min(10, r - .5)) : b; c._wl = n ? max(b, min(10, l - .5)) : b; c._pv = n > 0;
    // the kerb side: trees, poles and the tactile strip take the metre or so next to the carriageway, so walkers keep 1.2 m off
    // it (estimated furnishing zone); c._kz is that strip, used by people who step to the kerb on purpose (taxi hails)
    if (n && c.c <= 4 && EE?.kerb) { at(c, c.l * .5, 0); const k = EE.kerb(P.x, P.z, -P.tz, P.tx), m = c.c <= 3 ? 1.2 : .8; if (k > 0) { const w = max(.15, min(c._wr, r - m)); c._kz = c._wr - w; c._wr = w; } else if (k < 0) { const w = max(.15, min(c._wl, l - m)); c._kz = c._wl - w; c._wl = w; } }
  }
  const latMax = (c, sgn) => c._wr === undefined ? latBase(c) : sgn < 0 ? c._wl : c._wr;
  // Where a walker keeps, q from -1 (one edge of the usable pavement) to 1 (the other). The chain line lies near the kerb, so both
  // directions share the whole width: counted from the line, everyone whose right hand is the kerb had a few centimetres and filed along it.
  const latOf = (c, q) => c._wr === undefined ? q * latBase(c) : (c._wr - c._wl) * .5 + q * (c._wr + c._wl) * .5;
  function clampLat(c, v) {
    if (c._wr !== undefined) return max(-c._wl, min(c._wr, v));
    const b = latBase(c);
    return max(-b, min(b, v));
  }
  const react = createCrowdEvents({ N, ch, s, sg, d, st, lat, latT, x, y, z, yaw, v, tm, hold, tried, gait, ph, seed, mate, g3, nx, hl, dr, rr, fdir, hd, planD, rest, at, P, latMax, latOf, clampLat, STATES: { WALK, WAIT, CROSS, STOP }, rand, stats }), act = react.act;
  // kerb side of a chain in lat units (+1: the carriageway is on the +lat side (-tz, tx)), from E.kerb(x, z, nx, nz) once per chain
  const kerb = (c, E) => c._kb || (c._kb = (E.kerb ? (at(c, c.l * .5, 0), E.kerb(P.x, P.z, -P.tz, P.tx)) : 0) || 1);

  function placeFeet(i, c, E, offset) {
    const dir = d[i];
    sg[i] = at(c, s[i], 0);
    // Validate the position before the first visible frame. A width
    // sampled farther down the block can put a new walker inside a wall.
    if (c._pv && E.pave && abs(offset) > latBase(c) && !E.pave(P.x - P.tz * offset, P.z + P.tx * offset, openSide(c))) offset = clampLat(c, latBase(c) * dir * rr[i]);
    pvT[i] = edge[i] = 0;
    lat[i] = latT[i] = offset;
    // right of travel for d = +1 is (-tz, tx)
    x[i] = P.x - P.tz * lat[i]; z[i] = P.z + P.tx * lat[i];
    yaw[i] = atan2(P.tx * dir, P.tz * dir);
    vxS[i] = P.tx * dir * v0[i]; vzS[i] = P.tz * dir * v0[i];
    const g = gAt(E, c, x[i], z[i]); y[i] = yG[i] = Number.isFinite(g) ? g : (dir > 0 ? c.y0 : c.y1) ?? 0;
    const clear = E.avoid?.clear;
    if (clear && (x[i] - E.px) ** 2 + (z[i] - E.pz) ** 2 < 45 ** 2 && !clear(x[i], z[i], y[i])) {
      for (let k = 1; k <= 10; k++) {
        const side = offset + (k & 1 ? dir : -dir) * ceil(k / 2) * .55;
        if (abs(side) > latMax(c, side)) continue;
        const X = P.x - P.tz * side, Z = P.z + P.tx * side;
        if (!clear(X, Z, y[i]) || (c._pv && E.pave && abs(side) > latBase(c) && !E.pave(X, Z, openSide(c)))) continue;
        lat[i] = latT[i] = side; x[i] = X; z[i] = Z;
        const h = gAt(E, c, X, Z); if (Number.isFinite(h)) y[i] = yG[i] = h;
        break;
      }
    }
  }
  function place(i, c, t, dir, E) {
    id(c); EE = E; room(c); hooks(c); plan[i] = null; planD[i] = 0;
    t = max(c._e0 || 0, min(c._e1 ?? c.l, t));
    ch[i] = c; s[i] = t; d[i] = dir; owed[i] = 0; pv[i] = null; path[i] = null; nx[i] = null;
    placeFeet(i, c, E, latOf(c, dir * rr[i]));
    yT[i] = rand() * (c.groundDelay ?? .35); st[i] = WALK; v[i] = v0[i];
    ev[i] = 5 + rand() * 40; hd[i] = hdA[i] = 0; hdT[i] = 2 + rand() * 6; sd[i] = 0; sdT[i] = landed[i] = still[i] = pausePose[i] = 0;
    if (px[i]) { const o = px[i]; o.givingWay = false; o.route = o.vehicle = o.chain = null; o._cx = o._cz = o._sd = o._sdT = o._avT = o._avX = o._avZ = o._esc = undefined; }
  }

  // direction along the chain: the commute flow of the area at rush hours (E.flow(c) -> [ux, uz, bias] or null)
  function pickDir(c, E) {
    const f = E.flow?.(c);
    if (!f) return rand() < .5 ? 1 : -1;
    at(c, c.l * .5, 0);
    const dot = P.tx * f[0] + P.tz * f[1], p = .5 + .5 * f[2] * dot; // bias > 0: toward work (jobs gradient)
    return rand() < p ? 1 : -1;
  }

  let newView = false;
  function spawn(i, c, t, dir, E, fadeIn, look) {
    seed[i] = (rand() * 4294967295) >>> 0;
    const old = rand() < (E.oldShare ?? .17);
    v0[i] = ((old ? 1.05 : 1.34) + (rand() - .5) * .36) * (E.hurry || 1);
    // late at night in nightlife districts some people have had a few drinks: slower, a gentle sway (E.tipsy share, estimated)
    tp[i] = E.tipsy > 0 && !old && rand() < E.tipsy ? 1 : 0; if (tp[i]) v0[i] *= .8; hl[i] = 0;
    rr[i] = rand() < AMB.keepRight ? .1 + rand() * .9 : (rand() * 2 - 1) * .8;
    mate[i] = -1; g3[i] = -1; stk[i] = lrT[i] = scT[i] = hold[i] = rest[i] = tried[i] = wayT[i] = red[i] = hur[i] = 0; ph[i] = rand(); gait[i] = 1; cap[i] = 9;
    place(i, c, t, dir, E);
    fade[i] = fadeIn && !(newView && c.kp) ? 0 : 1; fdir[i] = 1;
    arch[i] = look ? look(i, seed[i], old) : 0;
    slotEnd = max(slotEnd, i + 1);
    live++; stats.spawned++; react.reset(i);
  }
  // from where they came down: the nearest place on their own line, as far to the side as the pavement goes
  function goOn(i) {
    const c = ch[i]; sg[i] = at(c, s[i], sg[i]); s[i] = max(0, min(c.l, s[i] + (x[i] - P.x) * P.tx + (z[i] - P.z) * P.tz)); sg[i] = at(c, s[i], sg[i]);
    lat[i] = clampLat(c, (z[i] - P.z) * P.tx - (x[i] - P.x) * P.tz); hold[i] = wayT[i] = stk[i] = 0;
  }
  // off their feet, or stopped by a fist: whoever was with them goes on alone, a taxi they waved at is let go
  function loosen(i) { part(i); fade[i] = fdir[i] = 1; dr[i] = 0; react.reset(i); }
  function knock(i, kick) { const f = { ...kick, t: 0, k: 0, down: null, lost: null }; falls.set(i, f); loosen(i); return f; }
  const falls = new Map(), LIE = 4.5, RISE = 1; // seconds on the ground after a light knock, and to get up again (estimated)
  function part(i) { const m = mate[i]; if (m >= 0 && mate[m] === i) mate[m] = -1; mate[i] = g3[i] = -1; hl[i] = 0; for (let j = 0; j < N; j++) if (g3[j] === i) g3[j] = -1; if (st[i] === STOP) st[i] = WALK; }
  function free(i) {
    const f = falls.get(i); if (f) { falls.delete(i); f.lost?.(); }
    // A contact can still be decaying in the player's impulse list.
    if (px[i]?.npc) px[i] = null;
    self.fights?.gone(i);
    if (!ch[i] && st[i] === FREE) return;
    ch[i] = pv[i] = path[i] = nx[i] = plan[i] = null; st[i] = FREE; fade[i] = 0; fdir[i] = 0; hl[i] = dr[i] = hid[i] = 0; react.reset(i);
    if (mate[i] >= 0 && mate[mate[i]] === i) mate[mate[i]] = -1;
    mate[i] = -1; g3[i] = -1; live--;
    while (slotEnd && !ch[slotEnd - 1]) slotEnd--;
    for (let j = 0; j < N; j++) if (g3[j] === i) g3[j] = -1;
  }
  // a couple in the rain: about half share one umbrella held by the leader (estimated), walking closer
  const shareUmb = m => (seed[m] >>> 9 & 3) < 2;
  const leave = i => { if (fdir[i] >= 0) { fdir[i] = -1; stats.left++; const m = mate[i]; if (m >= 0 && fdir[m] >= 0) fdir[m] = -1; } };
  const seen = (i, E) => !!E.seen && E.seen(x[i], z[i], y[i]);

  // Chains within reach and their weight (people). Rebuilt every 2 s or when the nets change.
  function candidates(E) {
    cands = []; candW = []; candD = []; candT = 0; tcands = []; tcandW = []; tcandT = 0; const tcandD = [];
    const R = AMB.rOut; tOn = TN > 0 && (E.air || (E.tcap ?? TN) >= 40); let all = 0, raw = 0;
    for (const net of E.nets) for (const c of net.chs) {
      if (!(c.l > 0) || !c.u || !chainOk(E, c)) continue;
      const dx = c.x - E.px, dz = c.z - E.pz, r = R + c.l * .5;
      if (abs(dx) > r || abs(dz) > r) continue;
      const dd = hypot(dx, dz); if (dd > r) continue;
      const rho = min(max(c.cnt || 0, zoneCap(c) * (E.capF ? E.capF(c) : 1)), E.density(c)); if (!(rho > 0)) continue; // capF: night share of the cap
      const inside = min(1, max(.15, (R - dd) / c.l + .5)), w = rho * c.l * inside;
      all += w; raw += E.density(c) * c.l * inside;
      if (tOn) { // the part of the chain inside AMB.tIn goes to the full walkers, the rest to the tail (5 samples)
        let n = 0; if (!E.air) for (let k = 0; k < 5; k++) { at(c, c.l * (k + .5) / 5, 0); if (hypot(P.x - E.px, P.z - E.pz) < AMB.tIn) n++; }
        if (n < 5) { tcands.push(c); if (E.air) tcandD.push(dd); tcandW.push(w * (5 - n) / 5); tcandT += w * (5 - n) / 5; }
        if (!n) continue;
        const wi = w * n / 5; cands.push(c); candW.push(wi); candT += wi; candD.push(dd); continue;
      }
      cands.push(c); candW.push(w); candT += w; candD.push(dd);
    }
    // more people than are drawn from the air: the wide streets keep theirs, since a slanting look hides most of what walks between the
    // buildings of a side street, and the edge thins out as below
    if (E.air && tcandT > AMB.airMost) { tcandT = 0; for (let k = 0; k < tcands.length; k++) { const dd = tcandD[k]; tcandW[k] *= (tcands[k].c <= 2 ? 1 : .35) * (dd < 120 ? 1 : max(.3, 1 - (dd - 120) / 115)); tcandT += tcandW[k]; } }
    tTarget = tOn ? min(E.air ? E.low ? AMB.airLow : min(AMB.airMost, (E.capN || N) + (E.tcap ?? TN)) : E.tcap ?? TN, TN, round(tcandT)) : 0; stats.tailTarget = tTarget;
    const NC = min(N, E.capN || N); // the render side lowers the cap when the far crowd runs over its time (capN)
    target = E.air ? min(live, AMB.airFull) : min(NC, round(candT));
    stats.target = target; stats.want = round(all); stats.raw = round(raw); // before the cap, and before the most a metre of street takes
    // over the cap: fill the near streets first (beyond 120 m people are a few pixels tall), the outer ring thinned to 30% at 200 m
    capped = candT > NC * 1.05;
    if (capped && E.open && !E.air) share(E, NC);
    else if (capped) { candT = 0; for (let k = 0; k < cands.length; k++) { const dd = candD[k]; candW[k] *= dd < 120 ? 1 : max(.3, 1 - (dd - 120) / 115); candT += candW[k]; } }
  }
  // More people than can be simulated: they go where somebody can see them. The streets that lie open to the eye, whichever way it
  // looks, and all within AMB.near get everybody they should have. What is left goes to the streets behind the buildings, which keep
  // at least AMB.open of theirs. People move over unseen: a street with too many lets some go through a doorway (_over), one with too
  // few gets the next to come out.
  function share(E, NC) {
    const f = [], n2 = AMB.near ** 2; let a = 0, b = 0; shareN++;
    for (let k = 0; k < cands.length; k++) {
      const c = cands[k]; let n = 0, all = 0;
      for (let j = 0; j < 5; j++) {
        const u = (j + .5) / 5; at(c, c.l * u, 0); const q = (P.x - E.px) ** 2 + (P.z - E.pz) ** 2; if (tOn && q > AMB.tIn ** 2) continue;
        all++; if (q < n2 || E.open(P.x, P.z, c.y0 + (c.y1 - c.y0) * u)) n++;
      }
      f[k] = all ? n / all : 0; a += candW[k] * f[k]; b += candW[k] * (1 - f[k]); c._n = 0;
    }
    const q = b > 0 ? min(1, max(AMB.open, (NC - a) / b)) : 1, m = min(1, NC / (a + b * q)); stats.open = round(a * m); candT = 0;
    for (let i = 0; i < slotEnd; i++) if (ch[i] && fdir[i] > 0) ch[i]._n++;
    for (let k = 0; k < cands.length; k++) {
      const c = cands[k], want = candW[k] * (f[k] + (1 - f[k]) * q) * m; c._over = c._n - want * 1.2 - 2; c._shN = shareN;
      candT += candW[k] = max(0, want - c._n) + want * .15;
    }
  }
  function pickChain(spread) {
    // At first fill, sample one interval per person in street order.
    // A group takes several intervals. One pass avoids both empty
    // streets by chance and a fresh scan of all streets per group.
    if (spread) {
      const w = (live + rand()) / target * candT;
      while (w > spread.end && spread.k + 1 < cands.length) spread.end += candW[++spread.k];
      return cands[spread.k];
    }
    let r = rand() * candT;
    for (let k = 0; k < cands.length; k++) if ((r -= candW[k]) <= 0) return cands[k];
    return cands[cands.length - 1];
  }
  // A point on the chain inside reach and, after the first fill, out of sight: nobody appears in front of the camera.
  function spawnPoint(c, E, first) {
    for (let k = 0; k < 6; k++) {
      const t = rand() * c.l; at(c, t, 0);
      const dd = hypot(P.x - E.px, P.z - E.pz);
      if (dd > (tOn ? AMB.tIn : AMB.rOut) || react.closed(P.x, P.z)) continue;
      if (dd < 45 && E.avoid?.clear) {
        const h = gAt(E, c, P.x, P.z);
        if (!E.avoid.clear(P.x, P.z, h) || !E.avoid.clear(P.x - P.tz * .75, P.z + P.tx * .75, h) || !E.avoid.clear(P.x + P.tz * .75, P.z - P.tx * .75, h)) continue;
      }
      if (first || !E.seen || !E.seen(P.x, P.z, (c.y0 + c.y1) * .5)) return t;
    }
    return -1;
  }

  // Next way at a chain end: on along a linked chain, across a marked crossing, a hop at a dead end, or into a doorway.
  // A pavement piece that leads back the way somebody came is only taken when there is no other (cosine of about 130 degrees).
  const BACK = -.64;
  // They stand and think before they turn back (estimated 1 to 2.5 s). tried -1: this pause is not a failed attempt to get past somebody.
  // Promenades smooth their own strides and do not tick this timer: a stale pause would wait there for a later street. They have rest.
  function pauseBeforeTurn(i) { if (!ch[i].strideGain) { hold[i] = 1 + rand() * 1.5; tried[i] = -1; } else rest[i] = 1 + (seed[i] >>> 9) % 16 * .1; }
  // The way on from arc t, sign to the far or the near end, over two metres: the first centimetres of a line can point anywhere.
  const W = { x: 0, z: 1 };
  function way(c, t, sign) {
    let a = t, b = max(0, min(c.l, t + sign * 2)); if (abs(b - a) < .4) a = max(0, min(c.l, b - sign * 2));
    at(c, a, 0); const X = P.x, Z = P.z; at(c, b, 0); const L = hypot(P.x - X, P.z - Z);
    if (L > .02) { W.x = (P.x - X) / L; W.z = (P.z - Z) / L; } else { W.x = P.tx * sign; W.z = P.tz * sign; }
    return W;
  }
  // Where a line doubles back on itself: _hk, and where it only does so at its very end, the hook is left out: _e0 and _e1 are the ends people use.
  function hooks(c) {
    if (c._hk) return; c._hk = []; c._e0 = 0; c._e1 = c.l; if (c.l < 3) return;
    for (let k = 1; k < c.u.length - 1; k++) {
      const t = c.u[k]; if (t < .5 || t > c.l - .5) continue; way(c, t, 1); const ax = W.x, az = W.z; way(c, t, -1); if (ax * W.x + az * W.z < -BACK) continue;
      if (t < 6 && c.l - t > 6) c._e0 = t; else if (c.l - t < 6 && t > 6) { c._e1 = t; break; } else if (!(t - c._hk.at(-1) < 3)) c._hk.push(t);
    }
  }
  const ROUND = -.5; // from 120 degrees on, a turn at walking pace looks like a change of mind
  // Do they turn back, coming from heading hx, hz: by the way the new piece leads, or by the walk over to it when it starts some metres off?
  function turnsBack(i, hx, hz) {
    way(ch[i], s[i], d[i]); if (W.x * hx + W.z * hz < ROUND) return true;
    // A sidestep can change the angle of approach to this corner.
    const dot = vxS[i] * W.x + vzS[i] * W.z;
    if (dot < -.45 && dot * dot > .4 * (vxS[i] ** 2 + vzS[i] ** 2)) return true;
    at(ch[i], s[i], sg[i]); const gx = P.x - P.tz * lat[i] - x[i], gz = P.z + P.tx * lat[i] - z[i], L = hypot(gx, gz); return L > 1 && (gx * hx + gz * hz) / L < ROUND;
  }
  // which way along a piece they come upon: on in their own direction, either way when it lies across
  function onward(i, B, t) {
    // Either partner can reach the other kerb first. Follow the one
    // already walking, even when the group's leader arrives second.
    const other = mate[i] >= 0 && mate[mate[i]] === i ? mate[i] : g3[i];
    if (other >= 0 && ch[other] === B && st[other] !== CROSS) return d[other];
    const hx = sin(yaw[i]), hz = cos(yaw[i]);
    way(B, t, 1); const a = hx * W.x + hz * W.z;
    way(B, t, -1); const b = hx * W.x + hz * W.z;
    return abs(a - b) > .3 ? (a > b ? 1 : -1) : seed[i] >>> 3 & 1 ? 1 : -1;
  }
  // How far a way leads on (cosine of its sharpest turn): from the pavement onto the crossing, and off it onto the next pavement.
  function ahead(l, tx, tz, bx, bz, X, Z) {
    if (!l[2]) return tx * bx + tz * bz;
    const B = l[0], e = l[1] ? B.p.length - 2 : 0, q = l[3]?.length >= 4 ? l[3] : [X, Z, B.p[e], B.p[e + 1]];
    const cx = q.at(-2) - q[0], cz = q.at(-1) - q[1], L = hypot(cx, cz) || 1; return min(tx * cx + tz * cz, cx * bx + cz * bz) / L;
  }
  function leads(l, tx, tz, X, Z) { const B = l[0]; way(B, l[1] ? B.l : 0, l[1] ? -1 : 1); return ahead(l, tx, tz, W.x, W.z, X, Z); }
  // no way on at this end but back
  function deadEnd(B, end, from) {
    if (end ? B.hp1 : B.hp0) return false; const links = end ? B.n1 : B.n0; if (!links?.length) return true;
    way(B, end ? B.l : 0, end ? -1 : 1); const tx = -W.x, tz = -W.z, k = end ? B.p.length - 2 : 0;
    for (const l of links) if (l[0]?.u && l[0] !== from && leads(l, tx, tz, B.p[k], B.p[k + 1]) >= BACK) return false;
    return true;
  }
  function chooseNext(i, E) {
    const c = ch[i], end = d[i] > 0 ? 1 : 0, links = (end ? c.n1 : c.n0) || [];
    let best = null, bw = 0, any = null;
    // A companion may land first. While the leader is still coming
    // across, their old pavement is not a request to cross back.
    const L = turnOf(i);
    if (L !== i && path[L]?.l[0] !== c && nx[L]?.[0] !== c) {
      for (const l of links) if (l === nx[L] || l === path[L]?.l || l[0] === ch[L]) return l;
    }
    const flee = react.flees(i); if (flee) { const w = react.way(i, links, B => chainOk(E, B), pv[i]); if (w) return w; }
    way(c, end ? c._e1 ?? c.l : c._e0 || 0, end ? -1 : 1); const tx = -W.x, tz = -W.z;
    for (const l of links) {
      const B = l[0];
      if (!B?.u || !chainOk(E, B)) continue;
      any = l;
      if (B === pv[i] && links.length > 1 || flee) continue;
      // Mostly straight on, but turns are common: weight by heading change, random per person. A busier street draws more.
      const dot = leads(l, tx, tz, x[i], z[i]);
      // a short piece that ends blind is for those who live there (estimated)
      const w = (dot < BACK ? .01 : .35 + max(0, dot)) * (.5 + rand()) * (.6 + .4 * min(1, (B.v || .5) * classWeight(B.c))) * (B.l < 60 && l[1] !== -1 && deadEnd(B, !l[1], c) ? .15 : 1);
      if (w > bw) { bw = w; best = l; }
    }
    best ||= flee ? null : any;
    if (best) return best;
    const hop = end ? c.hp1 : c.hp0;
    // Plaza links carry an arc length. At an alley the fourth entry is
    // the gap to a vertex, followed by the direction along the pavement.
    if (hop && hop[0]?.u && chainOk(E, hop[0])) return [hop[0], -1, !!hop[2], null, hop[1], hop.length === 4 ? hop[3] : null, null, hop[4]];
    return null;
  }
  // Neighbouring pieces of pavement overlap at their ends by up to some metres. Somebody joins the next one beside where they are
  // (JOIN: metres from its end that are looked at), not at its first point, which can lie behind them. e: 1 for its far end.
  const JOIN = 9;
  function joinAt(B, e, X, Z) {
    // An unused hook can lie closer than the pavement itself. Project only
    // onto the part people walk, or the first step leads back along the hook.
    const p = B.p, u = B.u, n = u.length - 1, lo = B._e0 || 0, hi = B._e1 ?? B.l;
    let best = 1e9, t = e ? hi : lo;
    for (let k = e ? n - 1 : 0; e ? k >= 0 && hi - u[k + 1] < JOIN : k < n && u[k] - lo < JOIN; k += e ? -1 : 1) {
      if (u[k] >= hi || u[k + 1] <= lo) continue;
      const ax = p[2 * k], az = p[2 * k + 1], bx = p[2 * k + 2] - ax, bz = p[2 * k + 3] - az, L2 = bx * bx + bz * bz || 1, f = max(0, min(1, ((X - ax) * bx + (Z - az) * bz) / L2));
      const q = (ax + bx * f - X) ** 2 + (az + bz * f - Z) ** 2; if (q < best - 1e-6) { best = q; t = u[k] + (u[k + 1] - u[k]) * f; }
    }
    return e ? max(hi - JOIN, t) : min(lo + JOIN, t);
  }
  function enterChain(i, B, e, vi, sA, dir) {
    pv[i] = ch[i]; ch[i] = B;
    landed[i] = clk + .9;
    plan[i] = null; planD[i] = 0; pvT[i] = edge[i] = 0; id(B); room(B); hooks(B);
    if (e === -1 && sA != null) { // a square path ends on this chain at arc sA: either way along it
      // The centre of a plaza path lands at sA. Someone on either
      // shoulder can already be several steps farther along the kerb.
      if (pv[i].plaza) {
        at(B, sA, vi);
        const shift = (x[i] - P.x) * P.tx + (z[i] - P.z) * P.tz;
        sA += max(-3, min(3, shift));
      }
      s[i] = max(B._e0 || 0, min(B._e1 ?? B.l, sA)); d[i] = onward(i, B, s[i]);
    } else if (e === -1) { // hop onto vertex vi, either way
      const n = B.u.length - 1;
      s[i] = B.u[min(n, max(0, vi))]; d[i] = vi <= 0 ? 1 : vi >= n ? -1 : dir || onward(i, B, s[i]);
    } else { d[i] = e ? -1 : 1; s[i] = joinAt(B, e, x[i], z[i]); }
    sg[i] = at(B, s[i], d[i] > 0 ? 0 : B.u.length - 2);
    lat[i] = clampLat(B, (x[i] - P.x) * -P.tz + (z[i] - P.z) * P.tx); // the same spot, counted from the new line
    latT[i] = latOf(B, d[i] * rr[i]);
  }
  // Face, check the light and walk to the same spot where we will
  // join. A plaza path can meet a long segment between two vertices.
  function landing(l) {
    const B = l[0];
    if (l[1] === -1 && l[5] != null) { at(B, l[5], l[4]); return; }
    const k = l[1] === -1 ? 2 * l[4] : l[1] ? B.p.length - 2 : 0;
    P.x = B.p[k]; P.z = B.p[k + 1];
  }
  function justLeft(i, j, l) {
    if (j < 0 || path[j]?.l !== l) return false;
    const a = path[j].pts;
    return (x[j] - a[0]) ** 2 + (z[j] - a[1]) ** 2 < .45 ** 2 ||
      (x[i] - x[j]) ** 2 + (z[i] - z[j]) ** 2 < .72 ** 2;
  }
  function startCross(i, l, E, bx, bz) {
    const c = ch[i];
    const pts = [x[i], z[i]], site = l[6]?.site;
    if (site?.gateSlope && l[3]?.length === 4) {
      // Keep right on the open paint. File through the same narrow
      // landing in both directions, without randomising the kerb points.
      const [ax,az,ex,ez] = l[3], dx = ex-ax, dz = ez-az;
      const side = min(site.gateSlope / 3, .55 / (hypot(dx,dz) || 1));
      pts.push(ax,az, ax+dx/3-dz*side,az+dz/3+dx*side,
        ex-dx/3-dz*side,ez-dz/3+dx*side, ex,ez, bx,bz);
    } else {
      if (l[3]?.length >= 4) pts.push(...l[3]);
      // When the paint already ends at the kerb, a second landing a
      // few centimetres back would send them back into the road.
      if (pts.length === 2 || (bx - pts.at(-2)) ** 2 + (bz - pts.at(-1)) ** 2 > 2.25)
        pts.push(bx + (rand() - .5) * .8, bz + (rand() - .5) * .8);
      // Keep right on ordinary crossings as on the pavement.
      const q = l[3], marked = q?.length >= 4;
      const ex = marked ? q.at(-2) - q[0] : pts.at(-2) - pts[0], ez = marked ? q.at(-1) - q[1] : pts.at(-1) - pts[1];
      const L = hypot(ex, ez) || 1, o = rr[i] * 1.2, ox = -ez / L * o, oz = ex / L * o;
      for (let k = 2; k < pts.length; k += 2) { pts[k] += ox; pts[k + 1] += oz; }
    }
    path[i] = { pts, k: 0, l, c };
    st[i] = CROSS; sdT[i] = 0; stats.crossings++;
    if (E.red?.(pts[0], pts[1], pts.at(-2) - pts[0], pts.at(-1) - pts[1])) stats.redStarts++;
  }
  // Kerb spot: back from the edge by a queue row. They stop there on their way to the kerb instead of walking up to it and back.
  const row = i => .2 + (seed[i] >>> 3) % 4 * .55;
  // Metres before the end. Keep room for the second person at a dead
  // end, and round a tight corner before their feet reach the old kerb.
  function leaveAt(i, c, l) {
    if (!l) return mate[i] > i ? min(1.3, ((c._e1 ?? c.l) - (c._e0 || 0)) * .19) : 0;
    if (!l[2]) {
      if (l[1] === -1 || c.strideGain || l[0].strideGain) return 0;
      way(c, d[i] > 0 ? c._e1 ?? c.l : c._e0 || 0, -d[i]);
      const dot = leads(l, -W.x, -W.z, x[i], z[i]);
      const follows = mate[i] >= 0 && mate[i] < i || g3[i] >= 0;
      return dot > ROUND && dot < -.24 ? min(follows ? 1 : 1.2, ((c._e1 ?? c.l) - (c._e0 || 0)) * .14) : 0;
    }
    const q = l[3]?.length >= 4 && l[3]; if (!q) return row(i);
    // Leave abreast of the first stripe in their own lane. A short
    // queue row on the right can otherwise overshoot it by half a step.
    const ex = q.at(-2) - q[0], ez = q.at(-1) - q[1];
    const side = l[6]?.site?.gateSlope ? 0 : rr[i] * 1.2 / (hypot(ex, ez) || 1);
    const e = d[i] > 0, t = joinAt(c, e ? 1 : 0, q[0] - ez * side, q[1] + ex * side);
    return row(i) + (e ? (c._e1 ?? c.l) - t : t - (c._e0 || 0));
  }

  // For the first step on the pavement build up the sideways pace
  // gradually. Otherwise picking a lane can take them straight back
  // towards the road, especially when their companion is still on it.
  function sideStep(i, dt) {
    const pace = min(.7, .15 + v[i] * .8);
    return (landed[i] > clk ? pace * (1 - (landed[i] - clk)) : pace) * dt;
  }
  // A wide block can narrow between samples. Look just beyond the
  // outside shoulder about once a second, also for companions. Remember
  // a blocked side so passing traffic cannot immediately push them back.
  function pavement(i, c, target, dt) {
    const aim = clampLat(c, target);
    if (!c._pv || !EE?.pave) return aim;
    if ((pvT[i] -= dt) <= 0) {
      pvT[i] = .8 + rand() * .4;
      const b = latBase(c), lat0 = lat[i], outer = abs(aim) >= abs(lat0) ? aim : lat0;
      edge[i] = 0;
      if (abs(outer) > b) {
        at(c, s[i], sg[i]);
        const sign = outer < 0 ? -1 : 1, test = clampLat(c, outer + sign * .55);
        if (!EE.pave(P.x - P.tz * test, P.z + P.tx * test, openSide(c))) edge[i] = sign * max(b, abs(test) - .85);
      }
    }
    return edge[i] > 0 ? min(aim, edge[i]) : edge[i] < 0 ? max(aim, edge[i]) : aim;
  }
  // A short shuffle, like a turn off the crossing, can point back over
  // a shoulder. Ease towards it, limiting the angle in each display frame.
  function face(i, target, amount, dt) {
    const turn = turnDelta(target - yaw[i]) * min(1, amount);
    yaw[i] += max(-8 * dt, min(8 * dt, turn));
  }
  // Only nearby walkers with a car in their way use this. Keep the
  // chosen side across obstacle grid rebuilds, until a bend or turn.
  function detour(i, o, E, leader, wx, wz) {
    const c = ch[i], dir = d[i], r = o.vehicle;
    const offset = (z[i] - P.z) * P.tx - (x[i] - P.x) * P.tz;
    const a = offset + dir * o.left, b = offset + dir * o.right;
    const prev = o.route;
    const keep = prev && prev.ax === r.ax && prev.az === r.az && prev.bx === r.bx && prev.bz === r.bz &&
      prev.r === r.r && dir === o.dir && o.fx * wx + o.fz * wz > .96;
    const ahead = o.near - r.r - .3;
    if (!keep) {
      const fits = side => {
        if (abs(side) > latMax(c, side) + 2.3) return false;
        // Arriving right by the bumper, make sure we can actually
        // reach that side without cutting across a corner of the car.
        const end = o.far + r.r;
        const edge = side > 0 ? .09 : -.09;
        const sx = x[i] - P.tz * (side - offset), sz = z[i] + P.tx * (side - offset);
        if (ahead < .2 && !canReach(i, sx, sz, E.avoid.clear)) return false;
        for (let k = max(0, ahead); k < end + .3; k += .8) {
          const x0 = sx + k * wx, z0 = sz + k * wz;
          if (E.pave && !E.pave(x0 - P.tz * edge, z0 + P.tx * edge, openSide(c))) return false;
          if (E.avoid.clear && !E.avoid.clear(x0, z0, y[i])) return false;
        }
        return true;
      };
      o.chain = c; o.fx = wx; o.fz = wz; o.dir = dir;
      o.passA = -o.left <= o.right;
      o.closed = false;
      if (!fits(o.passA ? a : b)) {
        o.passA = !o.passA;
        if (!fits(o.passA ? a : b)) o.closed = true;
      }
    }
    o.route = r; o.line = o.closed ? lat[i] : o.passA ? a : b;
    o.stop = (x[i] - P.x) * wx + (z[i] - P.z) * wz + dir * s[i] + ahead;
    if (o.closed && ahead < .7) {
      const L = ch[leader] === c && st[leader] === WALK ? leader : i;
      if (hold[L] <= 0 && dir === d[L]) {
        d[L] = -dir; latT[L] = latOf(c, -dir * rr[L]); pauseBeforeTurn(L);
        stats.turned++;
      }
      o.route = null;
    }
  }
  function proxyFor(i) {
    return px[i] ||= {
      x: 0, y: 0, z: 0, alongX: null, alongZ: null, walkBy: false, givingWay: false,
      route: null, chain: null, vehicle: null, dir: 0, fx: 0, fz: 0,
      line: 0, stop: 0, closed: false, passA: false, left: 0, right: 0, near: 0, far: 0,
      _cx: undefined, _cz: undefined, _avT: 0, _avX: undefined, _avZ: undefined,
      _sd: 0, _sdT: 0, _esc: 0, _pk: 0
    };
  }
  function walkAround(i, E, dl, dist2, stride, L0, wx, wz) {
    const o = proxyFor(i);
    o.x = x[i]; o.z = z[i]; o.y = y[i];
    o.walkBy = stride !== GAIT.RUN;
    // Keep walking and avoiding props while the street is still loading.
    o.yieldToPlayer = dist2 < 4 && E.canMeet?.(i) === false;
    o.alongX = ch[i].strideGain ? null : wx;
    o.alongZ = ch[i].strideGain ? null : wz;
    if (o.chain !== ch[i] || o.dir !== d[i]) o.route = null;
    if (dist2 < 4) { o.yaw = yaw[i]; (o.npc ||= {}).age = self.ageOf(i); }
    o.vehicle = null;
    E.avoid(o, dl * 3);
    if (o.vehicle && o.alongX != null) detour(i, o, E, L0, wx, wz);
    else o.route = o.chain = null;
    // Only the real walker gets a recovery clock. A fallen proxy
    // would otherwise be skipped by avoid forever, even after reuse.
    if (o.kdT > 0) {
      px[i] = null;
      const vx = o.kdVx, vz = o.kdVz;
      knock(i, { vx, vy: 0, vz });
      yaw[i] = atan2(vx, vz); self.fights?.gone(i);
      return true;
    }
    if (o.shv?.fresh) { o.shv.fresh = false; o.shv.until = clk + 1.2; }
    if (o.x !== x[i] || o.z !== z[i]) {
      const mx = o.x - x[i], mz = o.z - z[i];
      const dl = -mx * P.tz + mz * P.tx, c2 = ch[i];
      const mg = o._pk ? 2.3 : .9; // 주차된 차를 돌아갈 때는 차 폭만큼 더 벗어날 수 있다 (carjack avoid가 표시)
      lat[i] = max(-latMax(c2, -1) - mg, min(latMax(c2, 1) + mg, lat[i] + dl)); latT[i] = clampLat(c2, lat[i]);
      if (c2.strideGain) { x[i] = o.x; z[i] = o.z; }
      else {
        // avoid() saves its suggested position for the next velocity
        // check. This walker still has to get there one step at a time.
        o._cx = x[i]; o._cz = z[i];
      }
    }
  }
  // A pause can be several metres off to the side. Don't walk
  // through a parked car on the way to the kerb or the shop window.
  function roomToStop(i, side, E) {
    if (E.avoid && px[i]?.route) return false;
    const clear = E.avoid?.clear;
    if (!clear || (x[i] - E.px) ** 2 + (z[i] - E.pz) ** 2 > 45 ** 2) return true;
    at(ch[i], s[i], sg[i]);
    return canReach(i, P.x - P.tz * side, P.z + P.tx * side, clear);
  }
  function canReach(i, X, Z, clear) {
    if (!clear) return true;
    const dx = X - x[i], dz = Z - z[i];
    const steps = max(1, ceil(length2(dx, dz) / .4));
    for (let k = 1; k <= steps; k++) {
      if (!clear(x[i] + dx * k / steps, z[i] + dz * k / steps, y[i])) return false;
    }
    return true;
  }
  function step(i, dt, E) {
    const c = ch[i];
    if (st[i] === CROSS) {
      const P2 = path[i], pts = P2.pts;
      // The walk light starts to blink with people still on the road: they step it out (1.35 x, at most 2.3 m/s, estimated).
      if (!hur[i] && !P2.l[6]?.site && E.red && (tm[i] -= dt) <= 0) {
        tm[i] = .4;
        const n = pts.length, dx = pts[n - 2] - pts[0], dz = pts[n - 1] - pts[1];
        if (hypot(pts[n - 2] - x[i], pts[n - 1] - z[i]) > 2 && E.red((pts[0] + pts[n - 2]) * .5, (pts[1] + pts[n - 1]) * .5, dx, dz)) { hur[i] = 1; v[i] = min(2.3, v[i] * 1.35); stats.hurried = (stats.hurried || 0) + 1; }
      }
      const ox = x[i], oz = z[i];
      let rem = v[i] * dt;
      while (rem > 0 && P2.k < pts.length - 2) {
        const bx = pts[P2.k + 2], bz = pts[P2.k + 3];
        const dx = bx - x[i], dz = bz - z[i], L = length2(dx, dz);
        if (L <= rem) { x[i] = bx; z[i] = bz; rem -= L; P2.k += 2; continue; }
        x[i] += dx / L * rem; z[i] += dz / L * rem; rem = 0;
      }
      // The first frame picks the path and the last can be a fraction
      // of a step. Use the ground actually covered, also at a bend.
      const dx = x[i] - ox, dz = z[i] - oz, ml = length2(dx, dz);
      const heading = ml > 1e-4 ? atan2(dx, dz) : yaw[i];
      if (ml) {
        face(i, heading, dt * 9, dt);
        ph[i] = E.phase ? E.phase(ph[i], ml, arch[i], i) : (ph[i] + ml * .7) % 1;
      }
      if (P2.k >= pts.length - 2) {
        const l = P2.l; path[i] = null; st[i] = WALK; vxS[i] = vzS[i] = 0;
        enterChain(i, l[0], l[1], l[4], l[5], l[7]);
        if (turnsBack(i, sin(heading), cos(heading))) pauseBeforeTurn(i);
      }
      return;
    }
    if (st[i] === WAIT) {
      if (sdT[i] > 0) sdT[i] -= dt;
      if ((tm[i] -= dt) <= 0) {
        tm[i] = .3 + rand() * .2;
        const l = nx[i], P2 = l && l[0];
        if (!P2?.u || !chainOk(E, P2)) { st[i] = WALK; d[i] = -d[i]; nx[i] = null; return; }
        landing(l);
        const pts = l[3]?.length >= 4 ? l[3] : null, bx = P.x, bz = P.z;
        const ex = pts ? pts.at(-2) : bx, ez = pts ? pts.at(-1) : bz, sx = pts ? pts[0] : x[i], sz = pts ? pts[1] : z[i];
        const dx = ex - sx, dz = ez - sz;
        const site = l[6]?.site;
        let speed = v0[i] * 1.1;
        if (site?.gateSlope) {
          const length = hypot(dx,dz), approach = hypot(x[i]-sx,z[i]-sz);
          // Leave room to file through the opening and match the pace
          // ahead. Meet opposing walkers on the wide part of the paint.
          speed = crossingPace(speed,length + approach);
          let deadline = Infinity;
          for (let j = 0; j < N; j++) if (path[j]?.l[6]?.site === site) {
            const ahead = ((x[j]-sx)*dx + (z[j]-sz)*dz) / length;
            if (path[j].l[0] === P2) {
              if (ahead < 1.2) { speed = 0; break; }
              speed = min(speed, v[j]);
            } else deadline = min(deadline,(ahead - length/4) / v[j]);
          }
          if (!speed || (approach + length/4) / speed > deadline) speed = 0;
        }
        // At the kerb a companion may just have started along the
        // same approach. Leave a step and check the light again.
        if (speed && !site?.gateSlope && !act[i]) {
          const j = g3[i] >= 0 ? g3[i] : mate[i];
          if (j >= 0 && (justLeft(i, j, l) || g3[i] >= 0 && justLeft(i, mate[j], l))) { tm[i] = .11; return; }
        }
        if (react.flees(i)) speed = min(2.6, max(speed, react.want(i, 0, 1)));
        if (speed && E.walk(sx + dx * .5, sz + dz * .5, dx, dz, x[i], z[i], y[i], l, speed)) {
          // Nobody leaves the kerb in step with the light: each one takes their own moment, the rows behind a little longer. Companions
          // share the leader's (kerbDelay, estimated). Who comes up while the light is already on walks straight over.
          if (red[i]) { red[i] = 0; const L = mate[i] >= 0 && mate[i] < i ? mate[i] : g3[i] >= 0 ? g3[i] : i; tm[i] = kerbDelay(seed[L], (seed[i] >>> 3) % 4); return; }
          nx[i] = null; gait[i] = 1; v[i] = speed; startCross(i, l, E, bx, bz);
          hur[i] = 0; tm[i] = .4; if (crossLook(seed[i])) lrT[i] = 1.35;
        }
        else if (red[i] = 1, (cap[i] -= .4) < -110) { st[i] = WALK; d[i] = -d[i]; nx[i] = null; } // a light that never turns: give up (about 2 min)
      }
      return;
    }
    if (st[i] === STOP) {
      if (!dr[i] && (tm[i] -= dt) <= 0) {
        // a taxi stopped for them (out of sight), or they give up and walk on
        if (hl[i] && !seen(i, E)) { leave(i); hl[i] = 0; tm[i] = 99; gait[i] = 0; stats.taxis++; return; }
        hl[i] = pausePose[i] = 0; st[i] = WALK; gait[i] = 0; latT[i] = latOf(c, d[i] * rr[i]);
      }
      return;
    }
    // walking along the chain; off the measured pavement (a plaza that ended, a kiosk) the lateral aim comes back toward the line
    latT[i] = pavement(i, c, latT[i], dt);
    // Most steps have no sway. The pavement target is already clamped.
    if (tp[i] || lat[i] !== latT[i]) {
      const aim = tp[i] ? clampLat(c, latT[i] + .32 * sin(clk * 1.9 + (seed[i] & 63)) * min(1, latMax(c, 1) / .8)) : latT[i];
      const side = sideStep(i, dt);
      lat[i] += max(-side, min(side, aim - lat[i]));
    }
    const s0 = s[i]; s[i] += d[i] * v[i] * dt;
    // a square beside the road (plazaChains): now and then a walker turns off across it (solo walkers, estimated share)
    if (c._pz && landed[i] <= clk && mate[i] < 0 && !hl[i] && !act[i]) for (const q of c._pz) if ((q.t - s0) * (q.t - s[i]) < 0 && rand() < q.p && chainOk(E, q.P)) {
      // Near the first corner of a square take the path that comes
      // out ahead. Otherwise a step off the kerb can reverse the walk.
      const exit = q.e ? q.P.hp0 : q.P.hp1;
      if (exit?.[0] === c && (exit[3] - q.t) * d[i] < 0) {
        const p = q.P.p, k = q.e ? p.length - 4 : 2;
        if ((p[k] - x[i]) ** 2 + (p[k + 1] - z[i]) ** 2 < 16) continue;
      }
      const hx = sin(yaw[i]), hz = cos(yaw[i]);
      enterChain(i, q.P, q.e, 0);
      if (turnsBack(i, hx, hz)) pauseBeforeTurn(i);
      stats.plaza++; break;
    }
    if (ch[i] === c && c._hk?.length && !act[i]) for (const q of c._hk) if ((q - s0) * (q - s[i]) < 0) { pauseBeforeTurn(i); break; }
    const e0 = c._e0 || 0, e1 = c._e1 ?? c.l, left = d[i] > 0 ? e1 - s[i] : s[i] - e0;
    if (ch[i] === c && left < JOIN && (planD[i] !== d[i] || plan[i] && !chainOk(E, plan[i][0]))) { plan[i] = chooseNext(i, E); planD[i] = d[i]; planL[i] = leaveAt(i, c, plan[i]); }
    if (ch[i] === c && left < JOIN && (left <= 0 || left < planL[i])) {
      s[i] = max(0, min(c.l, s[i]));
      const l = plan[i]; plan[i] = null; planD[i] = 0;
      if (!l) {
        // A walker already leaving through a doorway must not roll a new
        // choice on every fade frame and turn around halfway through.
        if (fdir[i] < 0) return;
        // Dead end: a doorway or a shop when nobody watches; in view, turn back (vanishing in front of the camera looks wrong).
        if (rand() < .6 && !seen(i, E)) leave(i); else if (react.flees(i)) react.corner(i); else { d[i] = -d[i]; latT[i] = latOf(c, d[i] * rr[i]); pauseBeforeTurn(i); stats.turned++; }
      } else if (l[2]) {
        // back over the road they came along: a moment first here too
        way(c, s[i], -d[i]); nx[i] = l; st[i] = WAIT; sdT[i] = 0; const hx = -W.x, hz = -W.z, gx = (l[3]?.[0] ?? x[i]) - x[i], gz = (l[3]?.[1] ?? z[i]) - z[i], gl = hypot(gx, gz);
        const back = leads(l, hx, hz, x[i], z[i]) < ROUND || gl > .3 && (gx * hx + gz * hz) / gl < ROUND;
        // A partner can already be past the first stripe. Wait where
        // their feet are, instead of walking farther away during the pause.
        if (back) s[i] = joinAt(c, d[i] > 0, x[i], z[i]);
        tm[i] = back ? 1 + rand() * 1.5 : 0; cap[i] = 0; latT[i] = lat[i];
      } else {
        way(c, s[i], -d[i]); const hx = -W.x, hz = -W.z; enterChain(i, l[0], l[1], l[4], l[5], l[7]);
        // no other way than back: they stop and think first
        if (!act[i] && turnsBack(i, hx, hz)) { pauseBeforeTurn(i); stats.back = (stats.back || 0) + 1; }
      }
    }
    // events: a stop by the building side on a busy street, a doorway out of sight
    // Finish the turn before picking a side. The previous kerb can
    // point in the opposite direction on the very frame of a join.
    if ((ev[i] -= dt) <= 0 && st[i] === WALK && mate[i] < 0 && !act[i] && landed[i] <= clk && hold[i] <= 0 && rest[i] <= 0) {
      const busy = c.zn === 'commercial' || c.zn === 'subway' || c.v >= .75;
      ev[i] = 8 + rand() * 30;
      const r = rand();
      // late night by a main or side road: hail a taxi at the kerb, facing the traffic (E.hail by hour and district, estimated)
      if (E.hail > 0 && c.c <= 3 && rand() < E.hail) {
        const k = kerb(c, E), side = k * (latMax(c, k) + (c._kz || 0));
        if (!roomToStop(i, side, E)) { ev[i] = 2; return; }
        latT[i] = side;
        st[i] = STOP; pausePose[i] = 1; hl[i] = 1; hlT[i] = rand() * 3; tm[i] = 25 + rand() * 70; gait[i] = 0; stats.hails++;
      }
      else if (r < (busy ? AMB.stopRate : AMB.stopRate * .4) * 30 * (E.stopMul || 1)) {
        const k = -kerb(c, E), side = k * latMax(c, k);
        if (!roomToStop(i, side, E)) { ev[i] = 2; return; }
        latT[i] = side;
        st[i] = STOP; tm[i] = (3 + rand() * 9) * (E.stopMul > 1 ? 1.6 : 1); pausePose[i] = rand() < .4 && !E.umb ? -1 : 1; // no phone pose under an umbrella
      }
      else if (r > 1 - AMB.churn * 30 * (busy ? 1.6 : .8) && !seen(i, E)) leave(i);
    }
  }

  // Walkers behind a building step every eighth frame, companions in the same one.
  const turnOf = i => g3[i] >= 0 ? g3[i] : mate[i] >= 0 && mate[i] < i ? mate[i] : i;
  // Keep to the same side while overtaking. Measure at the feet.
  // The preferred lane can be several steps ahead around a bend.
  // Return a speed cap, or null if the ordinary grid should steer.
  function alongside(i, E, player, clearance) {
    const c = ch[i], dx = x[i] - E.px, dz = z[i] - E.pz;
    const nx = nxW[i], nz = nzW[i], side = dx * nx + dz * nz;
    const along = (dx * nz - dz * nx) * d[i];
    if (abs(side) > clearance + .25 || along > 1 || along < -2.2 || px[i]?.route) return null;
    const forward = (player.ux * nz - player.uz * nx) * d[i];
    const drift = player.ux * nx + player.uz * nz;
    if (forward <= 0 || abs(drift) >= .5) return null;
    if (along < -clearance) {
      // The player has passed us and is pulling away. Return to our
      // strip behind them instead of following them across the pavement.
      if (px[i]?.givingWay !== 'beside' || forward * player.speed < v0[i]) return null;
      latT[i] = latOf(c, d[i] * rr[i]);
      return Infinity;
    }
    if (abs(side) < .15) return null;
    // Allow a quarter second of lateral movement while the feet catch up.
    at(c, s[i], sg[i]);
    const sign = side < 0 ? -1 : 1;
    const lane = (E.px - P.x) * nx + (E.pz - P.z) * nz;
    const closing = max(0, sign * drift) * player.speed;
    const aim = lane + sign * (clearance + closing * .25);
    if (clampLat(c, aim) !== aim) return null;
    const X = P.x + aim * nx, Z = P.z + aim * nz;
    if ((E.pave && !E.pave(X, Z, openSide(c))) || !canReach(i, X, Z, E.avoid.clear)) return null;
    if (sign * (latT[i] - aim) < 0) latT[i] = aim;
    // If the player's lane converges on ours, fall behind by the time
    // they reach our line. Otherwise we could be pressed against a wall.
    return closing > 0
      ? max(0, forward * player.speed - (max(0, along) + clearance) * closing / abs(side))
      : Infinity;
  }
  // Leader to follower and passing, from the chain order; other people (near citizens, player) from a 2 m grid.
  function insertWalker(i) {
    const key = okey[i] = ch[i]._ai * 1e5 + s[i];
    let q = nOrd++;
    while (q > 0) {
      const prev = order[q - 1];
      if (okey[prev] < key || okey[prev] === key && prev < i) break;
      order[q--] = prev;
    }
    order[q] = i;
  }
  function interact(dt, E) {
    // Keep last frame's almost sorted order by pavement, position and slot.
    // Compact and insert together. The write cursor never overtakes k.
    const prev = nOrd; nOrd = 0;
    for (let k = 0; k < prev; k++) {
      const i = order[k];
      if (ordOk(i)) insertWalker(i); else inO[i] = 0;
    }
    if (nOrd < live) for (let i = 0; i < slotEnd; i++) if (!inO[i] && ordOk(i)) {
      inO[i] = 1; insertWalker(i);
    }
    const oth = E.oth, no = E.nOth | 0;
    const player = no && E.avoid?.passBehind && E.avoid.walking?.();
    if (no) {
      heads.fill(-1); occupied.fill(0);
      if (nextOther.length < no) nextOther = new Int32Array(no * 2);
      // Prepend backwards to keep the original order within each cell.
      for (let k = no - 1; k >= 0; k--) {
        const X = oth[k * 2], Z = oth[k * 2 + 1], key = cellKey(floor(X / 2), floor(Z / 2));
        nextOther[k] = heads[key]; heads[key] = k;
        const col = floor(X / 4), row = floor(Z / 4);
        const bits = (1 << (col - 1)) | (1 << col) | (1 << (col + 1));
        occupied[(row - 1) & 63] |= bits;
        occupied[row & 63] |= bits;
        occupied[(row + 1) & 63] |= bits;
      }
    }
    // under umbrellas people keep wider gaps: canopies about 1 m across (gk 1 dry)
    const uk = E.umb > 0 ? 1.45 : 1;
    for (let k = 0; k < nOrd; k++) {
      const i = order[k];
      if (st[i] !== WALK) {
        if (px[i]?.givingWay) px[i].givingWay = false;
        v[i] = 0; continue;
      }
      if (far[i] && (turnOf(i) + frameN) & (far[i] - 1)) continue; // stepped on a later frame (frame lod)
      const c = ch[i], di = d[i];
      let gap = 99, lead = -1, cnt = 0, oncoming = 0; const clear = gait[i] ? .5 * uk : .62 * uk; // who stands sets off once they are well clear, not at the first gap
      for (let q = k + 1, dir = 1; ; q += dir) {
        if (q >= nOrd) { dir = -1; q = k; continue; }
        if (q < 0) break;
        const j = order[q], ds = s[j] - s[i];
        if (ch[j] !== c || ds * dir > 6) { if (dir > 0) { dir = -1; q = k; continue; } break; }
        if (abs(ds) < 5) cnt++;
        const ahead = ds * di; if (ahead <= 0) continue;
        // A companion has matched this pace already. If we stop for them
        // at the turn nobody can get going again.
        if (st[j] === WALK && (g3[j] === i || mate[i] === j && j > i)) continue;
        const dl = abs(lat[j] - lat[i]);
        if (d[j] === di || st[j] !== WALK) { if (dl < clear && ahead < gap) { gap = ahead; lead = j; } }
        else if (dl < .6 * uk && ahead < 4) oncoming = 1;
      }
      // Point zero in the near grid is the player. Crossing walkers
      // shorten their stride instead of steering twice around the
      // player's current position (the grid and the obstacle proxy).
      let crossing = Infinity, beside = null;
      if (player && !act[i] && !c.strideGain && abs(x[i] - E.px) < 3 && abs(z[i] - E.pz) < 3 && abs(y[i] - player.y) <= 1.5) {
        const o = proxyFor(i);
        crossing = E.avoid.passBehind(x[i], y[i], z[i], nzW[i] * di, -nxW[i] * di, v0[i], .7 * uk, o.givingWay === 'behind', player);
        if (crossing === Infinity) beside = alongside(i, E, player, .7 * uk);
        o.givingWay = beside !== null ? 'beside' : crossing < Infinity ? 'behind' : false;
      } else if (px[i]?.givingWay) px[i].givingWay = false;
      // other people (near citizens, player) within 1.7 m ahead: like a slower leader
      let blockLat = 0, blocked = false;
      if (no && (occupied[floor(z[i] / 4) & 63] & (1 << floor(x[i] / 4)))) {
        const fx = sin(yaw[i]), fz = cos(yaw[i]), gx = floor((x[i] + fx * .8) / 2), gz = floor((z[i] + fz * .8) / 2);
        for (let ax = -1; ax <= 1; ax++) for (let az = -1; az <= 1; az++) {
          for (let q = heads[cellKey(gx + ax, gz + az)]; q >= 0; q = nextOther[q]) {
            if (q === 0 && (crossing < Infinity || beside !== null)) continue;
            const ox = oth[q * 2] - x[i], oz = oth[q * 2 + 1] - z[i], ah = ox * fx + oz * fz, lt = -ox * fz + oz * fx;
            if (ah > -.3 && ah < 2.2 && abs(lt) < .7 && ah < gap) { gap = max(0, ah); lead = -1; blocked = true; blockLat = ox * nxW[i] + oz * nzW[i]; }
          }
        }
      }
      // local density over 10 m of the pavement (measured width when known, else about 3 m)
      const rho = cnt / (10 * (c._wr !== undefined ? c._wl + c._wr + 1 : c.c <= 3 ? 3 : 2.2));
      const flow = weidmann(rho);
      let vc = v0[i] * flow * (E.pace ? E.pace(i) : 1); // 휴대폰을 보거나 통화하면 느리다(walk-style.js pace)
      const run = act[i] && react.flees(i); if (act[i]) vc = react.want(i, vc, flow);
      if (mate[i] >= 0 && mate[mate[i]] === i && i > mate[i]) vc = v[mate[i]] || vc;
      if (blocked) {
        // slow, never a full stop: sliding around a standing person is what people do
        vc = min(vc, gap < .3 ? .2 : max(.4, (gap - .5) / .8));
        // step to the nearer side with room for a body beside them, remembered 1.2 s so nobody wobbles. By the nearer side alone,
        // whoever kept to the edge was pressed against it and walked through the person.
        const at0 = lat[i] + blockLat;
        if (sdT[i] <= 0) {
          const near1 = blockLat * di >= 0 ? -1 : 1, free1 = q => abs(clampLat(c, at0 + q * di * .6) - at0);
          sd[i] = free1(near1) >= .45 || free1(near1) >= free1(-near1) ? near1 : -near1; sdT[i] = 1.2; stats.dodged++;
        }
        latT[i] = clampLat(c, at0 + sd[i] * di * .6);
      } else if (lead >= 0) {
        vc = min(vc, max(0, (gap - .7 * uk) / .8));
        if (vc < .5 && !run && !gait[i] && v[i] < .1) vc = 0; // who stands behind somebody waits until there is room for a real step, no creeping up by centimetres
        const slower = st[lead] !== WALK || v0[lead] < v0[i] - .06 || run && v[lead] < v[i] - .3;
        if (gap < 2.6 * uk && slower && mate[i] !== lead) {
          const left = lat[lead] - di * .7 * uk;
          latT[i] = left === clampLat(c, left) ? left : lat[lead] + di * .7 * uk;
        }
      } else if (crossing < Infinity && !oncoming) {
        // Don't drift back towards the preferred side while waiting.
        latT[i] = lat[i];
      } else if (!oncoming && beside === null) latT[i] += (latOf(c, di * rr[i]) - latT[i]) * min(1, dt * .5);
      if (oncoming && !blocked) latT[i] = lat[i] + di * .45 * uk;
      const dI = far[i] ? dt * far[i] : dt;
      if (sdT[i] > 0) sdT[i] -= dI;
      if (crossing < vc) vc = crossing;
      if (beside !== null && beside < vc) vc = beside;
      v[i] += max(-3 * dI, min(run ? dI * 4.5 : dI, vc - v[i]));
      if (v[i] < 0) v[i] = 0;
    }
    separateWalkers(E);
  }
  function separateWalkers(E) {
    // bodies apart across chains (junctions, a square path beside the pavement, the two ends of a crossing) and oncoming people on
    // one chain: the chain pass above only sees people on the same chain. Under .55 m centre to centre (about a shoulder width and
    // a little), a walker steers off along its chain normal. 1 m cells, people standing or crossing
    // count as obstacles
    const sR = E.umb > 0 ? 1 : .55; // umbrellas: canopies about 1 m across
    // Only entries inserted in the local grid can have neighbours.
    // Distinguish an empty end (-1) from a skipped slot (-2).
    SN.fill(-2, 0, slotEnd);
    SH.fill(-1);
    const ex = E.px, ez = E.pz, R2 = 75 * 75; // only where it can be seen up close (bodies passing through each other read at street distance)
    for (let i = 0; i < slotEnd; i++) if (ch[i] && fade[i] > .3 && (x[i] - ex) ** 2 + (z[i] - ez) ** 2 < R2) { const q = shk(floor(x[i]), floor(z[i])); SN[i] = SH[q]; SH[q] = i; }
    for (let k = 0; k < nOrd; k++) {
      const i = order[k]; if ((i ^ frameN) & 1 || SN[i] === -2 || st[i] === STOP) continue; // half of them a frame
      // Only visit cells within a shoulder of the feet. A dry day
      // normally needs four cells, an umbrella at most nine.
      const x1 = floor(x[i] + sR), z0 = floor(z[i] - sR), z1 = floor(z[i] + sR);
      let pl = 0, rowGap = 0;
      for (let ax = floor(x[i] - sR); ax <= x1; ax++) for (let az = z0; az <= z1; az++) {
        for (let j = SH[shk(ax, az)]; j >= 0; j = SN[j]) {
          if (j === i) continue;
          const ox = x[i] - x[j], oz = z[i] - z[j], r2 = ox * ox + oz * oz;
          if (r2 >= sR * sR) continue;
          // friends keep beside each other by themselves while they walk; at a red light they only have to stand clear
          if (!(st[i] === WAIT && r2 < .16) && (mate[i] === j && mate[j] === i || g3[i] === j || g3[j] === i || g3[i] >= 0 && g3[i] === mate[j] || g3[j] >= 0 && g3[j] === mate[i])) continue;
          // Two people can reach a full row at the same kerb. If the
          // shoulders to either side are taken, the one behind leaves
          // a half-step of space instead of leaning against the edge.
          if (st[i] === WAIT && st[j] === WAIT && r2 < .16 && ch[j] === ch[i] && d[j] === d[i]) {
            const ahead = (s[j] - s[i]) * d[i];
            const front = (oz * nxW[i] - ox * nzW[i]) * d[i];
            if (abs(ahead) < .45 && (front > 0 || !front && j < i)) rowGap = max(rowGap, .45 - ahead);
          }
          if (r2 < 1e-8) continue;
          const dd = sqrt(r2);
          // one behind the other their line has nothing to the side: two at one spot of the kerb stood in each other until the light turned
          const across = (ox * nxW[i] + oz * nzW[i]) / dd;
          pl += (dd < .35 && abs(across) < .4 && (st[i] === WAIT || cos(yaw[i] - yaw[j]) > 0) ? i < j === nxW[i] * nxW[j] + nzW[i] * nzW[j] >= 0 ? .7 : -.7 : across) * (sR - dd);
        }
      }
      // A waiting crowd at the kerb shuffles apart: one sidestep, then they stand (sdT) before the next. Pushed every frame, two people
      // between others swung to and fro without end. A touch of shoulders moves nobody.
      if (st[i] === WAIT) {
        const c = ch[i];
        if (rowGap > 0) s[i] = max(c._e0 || 0, min(c._e1 ?? c.l, s[i] - d[i] * rowGap));
        if (abs(pl) > .1 && sdT[i] <= 0) {
          lat[i] = latT[i] = clampLat(c, lat[i] + pl * .5);
          sdT[i] = 1.6 + (seed[i] >>> 7) % 8 * .1;
        }
      } else if (pl) latT[i] = clampLat(ch[i], lat[i] + pl * 1.6);
    }
  }

  // the player's car on or beside the pavement: people within reach jump aside and stop (estimated reach 7 m ahead of the car)
  function carScare(i, E, dt) {
    const car = E.car; if (!car || st[i] === CROSS) return;
    const ox = x[i] - car.x, oz = z[i] - car.z, ah = ox * car.fx + oz * car.fz, lt = -ox * car.fz + oz * car.fx;
    if (ah < -1 || ah > 7 + car.v * .8 || abs(lt) > 2.4) return;
    const c = ch[i];
    // away from the car's line: the car's side direction (lt sign) projected on the chain normal (-tz, tx)
    at(c, s[i], sg[i]);
    const sx = -car.fz, sz = car.fx, nl = sx * -P.tz + sz * P.tx;
    const side = (lt >= 0 ? 1 : -1) * (nl >= 0 ? 1 : -1);
    latT[i] = clampLat(c, lat[i] + side * .8);
    lat[i] += max(-2.5 * dt, min(2.5 * dt, latT[i] - lat[i]));
    if (st[i] === WALK || st[i] === STOP) { st[i] = STOP; tm[i] = react.flees(i) ? .3 : max(tm[i], 1.5 + rand()); gait[i] = pausePose[i] = 0; }
    scT[i] = 2.4;
  }

  let lastPx = NaN, lastPz = NaN, freshT = 0;
  let clk = 0;

  // ---- tail (light outer ring) ----
  function tPick() { let r = rand() * tcandT; for (let k = 0; k < tcands.length; k++) if ((r -= tcandW[k]) <= 0) return tcands[k]; return tcands[tcands.length - 1]; }
  // Filling the outer ring used to rescan the whole prefix per arrival.
  function tSlot() {
    while (firstTailHole < tailEnd && tc[firstTailHole]) firstTailHole++;
    if (firstTailHole === TN) return -1;
    tailEnd = max(tailEnd, firstTailHole + 1);
    return firstTailHole++;
  }
  // the next straight piece from where the body is (A = the last end, so a junction never jumps) to at most 12 m on along the
  // segment; followers take the leader's piece at their own lateral offset and the leader's ground heights
  function tPiece(b, E, fresh) {
    const c = tc[b], dir = td[b], L = tlead[b];
    if (L >= 0) {
      if (tc[b] !== tc[L] || td[b] !== td[L]) { const q = tl[b] * td[b]; tc[b] = tc[L]; td[b] = td[L]; tl[b] = clampLat(tc[b], q * td[b]); } // keeps its side of travel
      tg[b] = tg[L]; tsB[b] = tsB[L]; tt0[b] = tt0[L]; tEnd[b] = tEnd[L]; tpid[b] = tpid[L]; tyaw[b] = tyaw[L];
      // the chain's +lat side is (-tz, tx) of the chain direction; travel is dir times that direction (yaw = atan2(dx, dz))
      const nx0 = -td[L] * cos(tyaw[L]), nz0 = td[L] * sin(tyaw[L]), o = tl[b] - tl[L];
      // from where the follower is to beside the leader's end point, in the leader's time (a turn is walked round, not jumped)
      const du = max(.05, tEnd[L] - tt0[L]), ex = tAx[L] + tVx[L] * du + nx0 * o, ez = tAz[L] + tVz[L] * du + nz0 * o, ey = tAy[L] + tVy[L] * du;
      if (fresh) { tAx[b] = tAx[L] + nx0 * o; tAz[b] = tAz[L] + nz0 * o; tAy[b] = tAy[L]; } else { tAx[b] = tx[b]; tAy[b] = ty[b]; tAz[b] = tz[b]; }
      // the leader stopped: step level at walking pace, then stand (the place holds at tEnd)
      const fd = tVx[L] === 0 && tVz[L] === 0 ? min(du, max(.05, hypot(ex - tAx[b], ez - tAz[b]) / 1.2)) : du;
      tVx[b] = (ex - tAx[b]) / fd; tVy[b] = (ey - tAy[b]) / fd; tVz[b] = (ez - tAz[b]) / fd; tSpeed[b] = hypot(tVx[b], tVz[b]); tEnd[b] = tt0[b] + fd;
      return;
    }
    const s0 = tsB[b], g = tg[b] = at(c, min(c.l, max(0, s0 + dir * 1e-3)), tg[b]);
    if (fresh) { tAx[b] = P.x - P.tz * tl[b]; tAz[b] = P.z + P.tx * tl[b]; const y0 = gAt(E, c, tAx[b], tAz[b]); tAy[b] = Number.isFinite(y0) ? y0 : c.y0 ?? 0; }
    else { tAx[b] = tx[b]; tAy[b] = ty[b]; tAz[b] = tz[b]; }
    const sE = dir > 0 ? c.u[g + 1] : c.u[g], s1 = dir > 0 ? min(sE, s0 + 12) : max(sE, s0 - 12);
    at(c, s1, g);
    const bx = P.x - P.tz * tl[b], bz = P.z + P.tx * tl[b], gy = gAt(E, c, bx, bz), by = Number.isFinite(gy) ? gy : tAy[b];
    const dx = bx - tAx[b], dz = bz - tAz[b], len = hypot(dx, dz), dur = max(.05, len / tv[b]);
    tVx[b] = dx / dur; tVy[b] = max(-.5, min(.5, (by - tAy[b]) / dur)); tVz[b] = dz / dur; tSpeed[b] = hypot(tVx[b], tVz[b]);
    if (len > .05) tyaw[b] = atan2(dx, dz);
    tsB[b] = s1; tt0[b] = clk; tEnd[b] = clk + dur; tpid[b] = ++tPid;
  }
  function tFree(b) {
    if (!tc[b]) return;
    if (tRun[b]) tRest(b); tc[b] = null; tLive--; const f = tfol[b]; tfol[b] = -1;
    firstTailHole = min(firstTailHole, b);
    while (tailEnd && !tc[tailEnd - 1]) tailEnd--;
    if (tlead[b] >= 0 && tfol[tlead[b]] === b) tfol[tlead[b]] = -1;
    tlead[b] = -1; if (f >= 0 && tlead[f] === b) { tlead[f] = -1; tFree(f); }
  }
  function tRest(b) { tv[b] = tv0[b]; tRun[b] = 0; tEv[b] = null; }
  // the way somebody of the outer ring came
  function tBack(b, E) {
    const sNow = tsB[b] - td[b] * tSpeed[b] * max(0, tEnd[b] - clk), c = tc[b];
    tCut(b, E); td[b] = -td[b]; tl[b] = clampLat(c, -tl[b]); tsB[b] = min(c.l, max(0, sNow)); tPiece(b, E, false);
  }
  // Something has happened out there: those near it run, straight away from it as far as their pavement goes. Nobody that far off
  // is seen to look on, so the others walk past.
  function tailEvents(E) {
    for (const e of react.list) if (e.id > tLast) for (let b = 0; b < TN; b++) {
      if (!tc[b] || tlead[b] >= 0 || tRun[b] || tfd[b] < 0) continue; tPos(b);
      const q = hypot(tx[b] - e.x, tz[b] - e.z); if (q > e.K.run * (.6 + .4 * e.power) || abs(ty[b] - e.y) > 12) continue;
      const f = tfol[b], kid = E.tkid?.(b) || f >= 0 && E.tkid?.(f); tEv[b] = e; tv0[b] = tv[b]; tRun[b] = clk + 5 + 6 * rand() + (e.K.run - q) / 5;
      tv[b] = kid ? 2.8 : tv[b] < 1.15 ? 1.9 : 3 + rand();
      if (tVx[b] * (e.x - tx[b]) + tVz[b] * (e.z - tz[b]) > 0) tBack(b, E); else { const s1 = tsB[b] - td[b] * tSpeed[b] * max(0, tEnd[b] - clk); tCut(b, E); tsB[b] = min(tc[b].l, max(0, s1)); tPiece(b, E, false); }
    }
    for (const e of react.list) tLast = max(tLast, e.id);
  }
  // on along a linked chain at a chain end (no crossings: a crossing needs the full step), else out of sight (past 122 m)
  function tNext(b, E) {
    const c = tc[b], end = td[b] > 0, links = (end ? c.n1 : c.n0) || [];
    const tx0 = end ? c.p.at(-2) - c.p.at(-4) : c.p[0] - c.p[2], tz0 = end ? c.p.at(-1) - c.p.at(-3) : c.p[1] - c.p[3], tl0 = hypot(tx0, tz0) || 1;
    let best = null, bw = 0;
    for (const l of links) {
      const B = l[0]; if (l[2] || l[1] === -1 || !B?.u || !chainOk(E, B) || (B === tpv[b] && links.length > 1)) continue;
      const p = B.p, j = l[1] ? p.length - 2 : 0, k = l[1] ? p.length - 4 : 2;
      const bx = p[k] - p[j], bz = p[k + 1] - p[j + 1], bl = hypot(bx, bz) || 1, dot = (tx0 * bx + tz0 * bz) / (tl0 * bl);
      const q = tEv[b], away = q ? max(.05, 1 + ((bx * (tx[b] - q.x) + bz * (tz[b] - q.z)) / (bl * (hypot(tx[b] - q.x, tz[b] - q.z) || 1)))) : 1;
      const w = (dot < BACK ? .01 : .35 + max(0, dot)) * (.5 + rand()) * (.6 + .4 * min(1, (B.v || .5) * classWeight(B.c))) * away;
      if (w > bw) { bw = w; best = l; }
    }
    if (!best) return false;
    const B = best[0], q = tl[b] * td[b]; id(B); EE = E; room(B); tpv[b] = c; tc[b] = B; td[b] = best[1] ? -1 : 1; tsB[b] = joinAt(B, best[1], tx[b], tz[b]); tg[b] = best[1] ? B.u.length - 2 : 0; at(B, tsB[b], tg[b]);
    tl[b] = clampLat(B, q * td[b]); // the same side of travel (keeping right)
    return true;
  }
  function tSpawn(c, t, dir, E, fadeIn, lead) {
    const b = tSlot(); if (b < 0) return -1;
    id(c); EE = E; room(c);
    tc[b] = c; td[b] = dir; tsB[b] = t; tg[b] = at(c, t, 0); tpv[b] = null; tLive++;
    tseed[b] = (rand() * 4294967295) >>> 0;
    const old = rand() < (E.oldShare ?? .17);
    tv[b] = ((old ? 1.05 : 1.34) + (rand() - .5) * .36) * (E.hurry || 1);
    const r = rand() < AMB.keepRight ? .1 + rand() * .9 : (rand() * 2 - 1) * .8;
    tl[b] = latOf(c, dir * r); tph[b] = rand(); tfade[b] = fadeIn ? 0 : 1; tfd[b] = 1;
    tlead[b] = -1; tfol[b] = -1;
    if (lead >= 0) { tlead[b] = lead; tfol[lead] = b; tv[b] = tv[lead]; tl[b] = clampLat(c, tl[lead] - dir * .6); }
    tarch[b] = E.tlook ? E.tlook(b, tseed[b], old, lead >= 0 && E.tkid?.(lead)) : 0;
    tPiece(b, E, true);
    tx[b] = tAx[b]; ty[b] = tAy[b]; tz[b] = tAz[b];
    return b;
  }
  // a full walker past AMB.cOut goes on as a tail walker (with its companion), when the tail has room
  function toTail(i, E, swap) {
    if (act[i]) return false;
    const m = mate[i], pr = m > i && mate[m] === i && ch[m] === ch[i] && st[m] === WALK;
    if (m >= 0 && !pr) return false;
    if (tLive + (pr ? 2 : 1) > tTarget + 2 + (swap ? 2 : 0)) return false;
    const ids = pr ? [i, m] : [i]; let L = -1;
    for (const k of ids) {
      const b = tSlot(); if (b < 0) { if (L >= 0) tFree(L); return false; }
      tc[b] = ch[k]; td[b] = d[k]; tsB[b] = s[k]; tg[b] = sg[k]; tpv[b] = pv[k]; tLive++;
      tseed[b] = seed[k]; tarch[b] = arch[k]; tv[b] = max(.6, v0[k] * (E.pace ? E.pace(k) : 1)); tl[b] = lat[k]; tph[b] = ph[k]; tfade[b] = fade[k]; tfd[b] = 1; tyaw[b] = yaw[k];
      tx[b] = x[k]; ty[b] = y[k]; tz[b] = z[k]; tlead[b] = L; tfol[b] = -1; if (L >= 0) tfol[L] = b;
      E.toTail?.(b, k);
      tPiece(b, E, false); if (L < 0) L = b;
    }
    for (const k of ids) { if (mate[k] >= 0) mate[k] = -1; free(k); }
    stats.handOut++;
    return true;
  }
  // a tail walker nearer than AMB.tHand becomes a full walker (its companion too), else it turns off out of sight
  function fromTail(b, E) {
    const f = tfol[b], need = f >= 0 ? 2 : 1, NC = min(N, E.capN || N);
    // full: the full walker furthest out (past the ring edge, walking alone) goes on as a tail walker, making room
    for (let k = 0; k < need && live + need > NC; k++) {
      let far = -1, fd = AMB.tIn; for (let i = 0; i < N; i++) if (ch[i] && st[i] === WALK && mate[i] < 0 && g3[i] < 0 && !hl[i] && fade[i] >= 1) { const dd = hypot(x[i] - E.px, z[i] - E.pz); if (dd > fd) { fd = dd; far = i; } }
      if (far < 0 || !toTail(far, E, true)) break;
    }
    if (live + need > NC) { stats.tailFade = (stats.tailFade || 0) + 1; return false; }
    let i0 = -1; tPos(b); if (f >= 0) tPos(f);
    for (const q of f >= 0 ? [b, f] : [b]) {
      let i = -1; for (let k = 0; k < N; k++) if (!ch[k] && st[k] === FREE) { i = k; break; } if (i < 0) break;
      spawn(i, tc[q], min(tc[q].l, max(0, tsB[q] - td[q] * hypot(tVx[q], tVz[q]) * max(0, tEnd[q] - clk))), td[q], E, false, null);
      const wk = hypot(tVx[q], tVz[q]) * (min(clk, tEnd[q]) - tt0[q]);
      const hot = tRun[b] && tEv[b]; seed[i] = tseed[q]; arch[i] = tarch[q]; E.adopt?.(i, q); if (hot) { gait[i] = GAIT.RUN; react.adopt(i, hot, max(1, tRun[b] - clk), tv[b]); } tph[q] = E.phase ? E.phase(tph[q], wk, tarch[q], null, q) : tph[q]; v0[i] = v[i] = (hot ? tv0[b] : tv[q]) / (E.pace ? E.pace(i) || 1 : 1); if (hot) v[i] = tv[b]; x[i] = tx[q]; y[i] = yG[i] = ty[q]; z[i] = tz[q]; yaw[i] = tyaw[q]; ph[i] = tph[q];
      lat[i] = latT[i] = clampLat(tc[q], tl[q]); const lm = latOf(tc[q], 1) - latOf(tc[q], 0) || 1; rr[i] = max(-.8, min(1, td[q] * (lat[i] - latOf(tc[q], 0)) / lm)); fade[i] = tfade[q];
      if (i0 >= 0) { mate[i] = i0; mate[i0] = i; v0[i] = v0[i0]; rr[i0] = .65; rr[i] = .05; } else i0 = i;
    }
    stats.handIn++; tFree(b);
    return true;
  }
  // place now on the piece; at the piece end the stride phase moves on by the piece length (the renderer adds the part walked)
  function tPos(b) { const e = min(clk, tEnd[b]) - tt0[b]; tx[b] = tAx[b] + tVx[b] * e; ty[b] = tAy[b] + tVy[b] * e; tz[b] = tAz[b] + tVz[b] * e; }
  function tEndAt(b, E) {
    const du = tEnd[b] - tt0[b], len = tSpeed[b] * du;
    tx[b] = tAx[b] + tVx[b] * du; ty[b] = tAy[b] + tVy[b] * du; tz[b] = tAz[b] + tVz[b] * du;
    if (len > 1e-5) tph[b] = E.phase ? E.phase(tph[b], len, tarch[b], null, b) : (tph[b] + len * .7) % 1;
  }
  // cut the piece short where the body is now (a turn back): place now, stride phase on by the part walked
  function tCut(b, E) {
    const e = max(0, min(clk, tEnd[b]) - tt0[b]), len = tSpeed[b] * e;
    tx[b] = tAx[b] + tVx[b] * e; ty[b] = tAy[b] + tVy[b] * e; tz[b] = tAz[b] + tVz[b] * e;
    if (len > 1e-5) tph[b] = E.phase ? E.phase(tph[b], len, tarch[b], null, b) : (tph[b] + len * .7) % 1;
  }
  function tailFrame(dt, E, fresh, first) {
    if (!TN) return;
    if (tOn && tcands.length && tLive < tTarget) fillTail(dt, E, fresh, first);
    stepTail(dt, E);
  }
  function fillTail(dt, E, fresh, first) {
    // fill toward the tail target out past AMB.tIn (out of the seen range, so no fade is needed, but they fade in all the same)
    let budget = first ? TN : fresh ? max(12, ceil(TN * dt / 2.5)) : 6;
    while (tLive < tTarget && budget-- > 0) {
      const c = tPick();
      let t = -1; for (let k = 0; k < 6; k++) { const u = rand() * c.l; at(c, u, 0); const dd = hypot(P.x - E.px, P.z - E.pz); if (dd >= (E.air ? 0 : AMB.tIn) && dd <= AMB.rOut && !react.closed(P.x, P.z) && !(E.air && !fresh && E.seen?.(P.x, P.z, c.y0))) { t = u; break; } }
      if (t < 0) continue;
      const dir = pickDir(c, E), b = tSpawn(c, t, dir, E, !first, -1);
      // a child is never out alone here (no school gate check this far out): always with an adult
      if (b >= 0 && (E.tkid?.(b) || rand() < (E.pairs ?? AMB.pairs) && tLive < tTarget)) tSpawn(c, t, dir, E, !first, b);
    }
  }
  function stepTail(dt, E) {
    if (react.on) tailEvents(E);
    let tHands = 0, over = tOn ? tLive - tTarget - max(4, tTarget * .1) | 0 : tLive;
    // per frame only the piece ends and the fades; the place (tPos) is worked out where needed: by the renderer for the
    // bodies in view, here for the distance checks every 8th frame
    for (let b = 0; b < tailEnd; b++) {
      if (!tc[b]) continue;
      const L = tlead[b];
      if (L >= 0) { if (!tc[L]) { tFree(b); continue; } if (tpid[b] !== tpid[L]) { if (clk < tEnd[b]) tCut(b, E); else tEndAt(b, E); tPiece(b, E, false); } }
      else if (clk >= tEnd[b]) {
        tEndAt(b, E);
        const c = tc[b], moving = tVx[b] !== 0 || tVz[b] !== 0, atEnd = td[b] > 0 ? tsB[b] >= c.l - 1e-3 : tsB[b] <= 1e-3;
        // a stop now and then (a shop window, a phone, waiting for someone), as the full walkers do: about one a minute of
        // walking on a busy street, 3 to 12 s (AMB.stopRate, estimated); a companion comes level and waits too
        const busy = c.zn === 'commercial' || c.zn === 'subway' || c.v >= .75;
        if (tRun[b] && clk > tRun[b]) tRest(b);
        if (react.on && moving && react.into(tx[b], tz[b], sin(tyaw[b]), cos(tyaw[b]))) { td[b] = -td[b]; tl[b] = clampLat(c, -tl[b]); tPiece(b, E, false); }
        else if (moving && !atEnd && !tRun[b] && rand() < (tEnd[b] - tt0[b]) * (busy ? AMB.stopRate : AMB.stopRate * .4) * (E.stopMul || 1)) {
          tAx[b] = tx[b]; tAy[b] = ty[b]; tAz[b] = tz[b]; tSpeed[b] = tVx[b] = tVy[b] = tVz[b] = 0; tt0[b] = clk; tEnd[b] = clk + (3 + rand() * 9) * (E.stopMul > 1 ? 1.6 : 1); tpid[b] = ++tPid;
          stats.tailStops = (stats.tailStops || 0) + 1;
        } else {
          // from the air: where a zebra crossing leaves the end of the pavement a full walker takes over, waits for the light and
          // crosses, and glides on from the other side (toTail)
          if (atEnd && E.air && live < AMB.airFull && ((td[b] > 0 ? c.n1 : c.n0) || []).some(l => l[2]) && fromTail(b, E)) continue;
          if (atEnd && !tNext(b, E)) { tFree(b); continue; }
          tPiece(b, E, false);
        }
      }
      if (tfade[b] < 1 || tfd[b] < 0) tfade[b] = min(1, tfade[b] + tfd[b] * dt / (tfd[b] > 0 ? 1.4 : .9));
      if (L >= 0) continue;
      if (tfd[b] < 0) { if (tfade[b] <= 0) tFree(b); continue; }
      if ((b + frameN) & 7) continue;
      tPos(b);
      const dd = hypot(tx[b] - E.px, tz[b] - E.pz);
      if (dd > AMB.rOut + 25 || !chainOk(E, tc[b])) { tFree(b); continue; }
      // after a landing a whole street comes over at once: a few a frame
      if (dd < AMB.tHand && !E.air && tHands++ > 11) continue;
      if (dd < AMB.tHand && !E.air && !fromTail(b, E)) {
        // no room nearer: half go into a doorway (fade), half turn back the way they came, as people do
        // (already walking away and still too near, the player catching up: a doorway)
        if (tseed[b] >>> 19 & 1 || tVx[b] * (tx[b] - E.px) + tVz[b] * (tz[b] - E.pz) > 0) { tfd[b] = -1; const f = tfol[b]; if (f >= 0) tfd[f] = -1; continue; }
        tBack(b, E); stats.tailTurn = (stats.tailTurn || 0) + 1;
        continue;
      }
      if (over > 0 && dd > AMB.seen) { tfd[b] = -1; const f = tfol[b]; if (f >= 0) tfd[f] = -1; over -= f >= 0 ? 2 : 1; }
    }
    stats.tail = tLive;
  }
  // A queue can step sideways with no forward speed. Finish a small
  // step before planting both feet, including while waiting at a light.
  function movingFeet(i, distance, dt, stride) {
    if (distance > .1 * dt) still[i] = 0;
    else if (gait[i] > 0) still[i] += dt;
    gait[i] = distance > .3 * dt || gait[i] > 0 && still[i] < .32 ? stride : 0;
  }
  // Return the time represented by this visible step for extrapolation.
  function moveOnPath(i, dl, rate, gain, dt, frames) {
    // A hard corner changes the normal in one step. Blend the two
    // shoulders on the approach and exit, so both reach the same point.
    const width = lat[i], c = ch[i];
    let dx = P.x - P.tz * width - x[i], dz = P.z + P.tx * width - z[i], fx = P.tx, fz = P.tz;
    if (c.u.length > 2 && !gain) {
      const g = sg[i], u = c.u, a = s[i] - u[g], b = u[g + 1] - s[i], start = a < b;
      const j = start ? g - 1 : g + 1, gap = max(0, start ? a : b);
      const reach = min(.5 * (u[g + 1] - u[g]), 3.6);
      if (gap < reach && j >= 0 && j + 1 < u.length) {
        const p = c.p, k = 2 * j, m = u[j + 1] - u[j];
        if (m > 1e-4) {
          const tx = (p[k + 2] - p[k]) / m, tz = (p[k + 3] - p[k + 1]) / m;
          const w = 1 - gap / reach, side = w * width * .5;
          dx += (P.tz - tz) * side;
          dz += (tx - P.tx) * side;
          fx += (tx - P.tx) * w * .5;
          fz += (tz - P.tz) * w * .5;
          const bend = (start ? -1 : 1) * w * w * min(reach, .5 * m) * .25;
          dx += (tx - P.tx) * bend;
          dz += (tz - P.tz) * bend;
        }
      }
    }
    if (gain) { const k = gain(dt, frames, v[i], dx, dz); x[i] += dx * k; z[i] += dz * k; return dt || 1; }
    // Beside a line that bends, the spot at their side slides back for a moment, as it does in a queue: they wait for it, nobody walks backwards.
    // A queue or the rear of a group at a parked car can shuffle back.
    let back = (dx * fx + dz * fz) * d[i];
    if (st[i] === WAIT) back += .13;
    else if (back < 0 && turnOf(i) !== i && px[i]?.route) back += .05;
    back = back < 0 ? back * d[i] / max(.01, fx * fx + fz * fz) : 0;
    // Far walkers have already covered the skipped frames by extrapolation.
    // Spend one visible step now and carry its velocity until the next sample.
    const k = frames > 1 && !hid[i] ? 1 / frames : 1;
    walkTo(i, dx - back * fx, dz - back * fz, dl, min(k, dl * rate)); return dl;
  }
  // A step can be no longer than legs allow: a new lane, a push by a post or the end of a slow frame is walked, not jumped.
  // A third over the own pace plus a sidestep (estimated).
  function walkTo(i, dx, dz, dl, k = 1) { const r2 = dx * dx + dz * dz, most = min(2.7, max(v[i], .3) * 1.3 + .4) * dl; if (r2 * k * k > most * most) k = most / sqrt(r2); x[i] += dx * k; z[i] += dz * k; }
  // Whoever gets nowhere (a post against their way, a knot of people) does not tremble on the spot: they stand for a moment, then
  // go on, and if that does not help either they turn back. True while they stand.
  function stuck(i, dl) {
    if (hold[i] > 0) { hold[i] -= dl; if (hold[i] <= 0) { wayT[i] = 0; if (tried[i] < 0) tried[i] = 0; else if (tried[i] > 0) { tried[i] = 0; d[i] = -d[i]; latT[i] = latOf(ch[i], d[i] * rr[i]); } else tried[i] = 5; } return hold[i] > 0; }
    if (tried[i] > 0) tried[i] -= dl;
    if (v[i] <= .3) { wayT[i] = 0; return false; } // waiting in a queue is not being stuck: measure from the first step on
    if (!wayT[i]) { wayX[i] = x[i]; wayZ[i] = z[i]; }
    if ((wayT[i] += dl) > .7) { const got = hypot(x[i] - wayX[i], z[i] - wayZ[i]); if (got < v[i] * wayT[i] * .35) { hold[i] = .8 + rand() * .9; stats.held = (stats.held || 0) + 1; } wayT[i] = 0; }
    return false;
  }
  // A companion may still be alongside even though the target for
  // their feet has fallen in line. Leave room until they really pass.
  function makeSpace(i, j, from, side) {
    if (j < 0 || ch[j] !== ch[i] || st[j] !== WALK) return;
    const dx = x[j] - x[i], dz = z[j] - z[i];
    if (dx * dx + dz * dz > .65 * .65) return;
    const dir = d[i], latGap = dx * nxW[i] + dz * nzW[i], ahead = (dx * nzW[i] - dz * nxW[i]) * dir;
    const dl = lat[i] - side, rr = .48 * .48;
    if (dl * latGap > 0 && ahead * ahead < rr) {
      const room = max(0, abs(latGap) - sqrt(rr - ahead * ahead));
      if (abs(dl) > room) lat[i] = side + (dl > 0 ? room : -room);
    }
    if (ahead > 0 && latGap * latGap < rr) {
      const room = max(0, ahead - sqrt(rr - latGap * latGap));
      if ((s[i] - from) * dir > room) s[i] = from + dir * room;
    }
  }
  // Coming off a corner the path and both pairs of feet can be some
  // distance apart. Spend only the part of this step that is clear.
  function shoulder(i, j, ox, oz) {
    if (j < 0) return;
    const dx = x[j] - ox, dz = z[j] - oz, d2 = dx * dx + dz * dz;
    if (d2 > .8 * .8 || d2 < 1e-6) return;
    const step = (x[i] - ox) * dx + (z[i] - oz) * dz;
    if (step <= 0) return;
    // Yield a little more to the leader so two companions can get moving again.
    const spare = max(0, d2 - (i < j ? .37 : .45) * sqrt(d2));
    if (step <= spare) return;
    const k = spare / step;
    x[i] = ox + (x[i] - ox) * k; z[i] = oz + (z[i] - oz) * k;
  }
  function roomForGroup(i, m, leader, ox, oz) {
    shoulder(i, m >= 0 ? m : leader, ox, oz);
    if (g3[i] >= 0) shoulder(i, mate[leader], ox, oz);
  }
  function keepBeside(i, target, dl) {
    const side = sideStep(i, dl);
    lat[i] += max(-side, min(side, (pavement(i, ch[i], target, dl) - lat[i]) * min(1, dl * 3)));
  }
  const pairGap = (i, E) => E.umb > 0 ? shareUmb(i) ? .5 : .95 : .6;
  function pairSide(i) {
    // On a turn keep the companion on the side they already occupy.
    const j = mate[i], dir = d[i];
    if (j < 0 || dir * (lat[j] - lat[i]) <= .04) return -dir;
    return abs(s[j] - s[i]) < .64 || abs(lat[i] + dir * .52) <= latMax(ch[i], dir) ? dir : -dir;
  }
  function thirdLane(i, c, E) {
    const step = -pairSide(i) * (E.umb > 0 ? .95 : .62);
    const a = lat[i] + step, b = lat[i] - 2 * step;
    if (abs(a) <= .8 * latMax(c, a)) return a;
    return abs(b) <= .8 * latMax(c, b) ? b : null;
  }
  // The leader has already taken this step. Match it once, then
  // close the remaining gap gradually, including on a four-frame step.
  function follow(i, leader, target, dl) {
    const next = s[i] + d[leader] * v[leader] * dl;
    s[i] = max(0, min(ch[i].l, abs(target - next) < .02 ? target : next + (target - next) * min(1, dl * 2.5)));
  }
  // Ease into place after a turn. If the leader is held up, shuffle at the pace of the queue.
  function groupStep(i, dl, E, m, L0, last, near) {
    const priorT = s[i], priorLat = lat[i], prior = ch[i];
    if (m >= 0 && m < i && mate[m] === i && ch[m] === ch[i] && st[m] === WALK && st[i] === WALK) {
      // follower keeps beside the leader, unless stepping around somebody (sdT)
      d[i] = d[m]; v[i] = v[m];
      // pressed against the leader by somebody in the way, or changing sides after both turned round: a step behind, not through them
      const wing = pairSide(m), gap = pairGap(m, E), aim = lat[m] + wing * gap;
      const across = abs(lat[i] - lat[m]), level = abs(s[i] - s[m]) < .09;
      const need = gap === .5 ? (level ? .38 : .44) : (level ? .49 : .55);
      const narrow = across < need || abs(aim) > latMax(ch[i], aim) + .15;
      const ahead = (s[i] - s[m]) * d[m] > .3;
      const back = narrow ? (ahead ? -1.02 : .9) : 0;
      follow(i, m, s[m] - d[m] * back, dl);
      keepBeside(i, sdT[i] > 0 ? latT[i] : aim, dl);
    } else if (g3[i] >= 0 && ch[g3[i]] === ch[i] && st[g3[i]] === WALK && st[i] === WALK && sdT[i] <= 0) {
      // the third keeps level with the leader, one shoulder width past it (the pair's other side)
      // (or past the pair's second, or a step behind the leader when the pavement has no room for three abreast)
      const L3 = g3[i], c3 = ch[i], tl = thirdLane(L3, c3, E);
      d[i] = d[L3]; v[i] = v[L3];
      const second = mate[L3];
      const single = second >= 0 && ch[second] === c3 && st[second] === WALK &&
        (abs(lat[second] - lat[L3]) < .43 || abs(s[L3] - s[second]) > .45);
      let sT = s[L3];
      if (single || tl === null || abs(tl - lat[i]) > .3) {
        // Queue beyond both companions. After a U-turn the third
        // walker can be in front. Let them keep that place.
        const heading = d[L3], gap = single ? (s[second] - s[L3]) * heading : 0;
        const ahead = (s[i] - s[L3]) * heading > .44;
        sT += heading * (ahead ? max(0, gap) + 1.1 : min(0, gap) - .9);
      }
      follow(i, L3, sT, dl);
      keepBeside(i, tl === null ? lat[L3] : tl, dl);
    } else step(i, dl, E);
    if (st[i] !== WALK || prior !== ch[i]) return;
    if (last?.route && last.dir === d[i] && !last.closed) {
      // Move sideways at walking speed. Slow down before the bumper
      // if the remaining distance cannot accommodate that sidestep.
      const delta = last.line - priorLat;
      const reach = .9 * dl;
      lat[i] = priorLat + max(-reach, min(reach, delta)); latT[i] = clampLat(prior, lat[i]);
      if (abs(delta) > .02) {
        const room = max(0, last.stop - d[i] * priorT);
        const limit = room * .9 / (abs(delta) + .05);
        if (limit < 2.7 && (s[i] - priorT) * d[i] > limit * dl) s[i] = priorT + d[i] * limit * dl;
      }
    }
    if (near && L0 !== i && !prior.strideGain) {
      makeSpace(i, L0, priorT, priorLat);
      if (g3[i] >= 0) makeSpace(i, mate[L0], priorT, priorLat);
    }
  }
  function fillWalkers(dt, E, first, fresh) {
    // spawn toward the target: everyone at the first fill, the whole cap within about 2.5 s while the place is fresh (so a slow
    // frame rate fills it just as fast), else a few per frame out of sight
    let budget = first ? N : fresh ? max(12, ceil(N * dt / 2.5)) : 4;
    let spread = first && capped && E.open ? { k: 0, end: candW[0] } : null;
    const arrival = (first || newView) && !live && target >= 3 && E.arrival?.(cands, E, rand);
    for (let i = 0; i < N && live < target && budget > 0; i++) {
      if (ch[i] || st[i] !== FREE) continue;
      const lead = !live && arrival;
      const c = lead ? lead.ch : pickChain(spread), t = lead ? lead.t : spawnPoint(c, E, fresh);
      if (t < 0) { spread = null; budget--; continue; } // Try elsewhere if this part is out of reach.
      spawn(i, c, t, pickDir(c, E), E, !first, E.look); budget--;
      // young children are not out alone away from the school gates: a parent or grandparent walks with them, at the child's pace
      const esc = !!E.escort?.(i); if (E.escort && !esc && E.kidAt?.(i)) stats.kidsFree = (stats.kidsFree || 0) + 1;
      if ((esc || rand() < (E.pairs ?? AMB.pairs)) && live < target) for (let j = i + 1; j < N; j++) if (!ch[j] && st[j] === FREE) {
        spawn(j, c, t, d[i], E, !first, esc ? E.lookAdult : E.look);
        if (esc) { v0[i] = min(v0[i], 1.15); stats.escorted = (stats.escorted || 0) + 1; }
        mate[j] = i; mate[i] = j; v0[j] = v0[i]; rr[i] = .65; rr[j] = .05;
        // Start in the same formation they will walk in. Changing just
        // the offsets left the old feet and height for the first few steps.
        placeFeet(i, c, E, latOf(c, d[i] * .65));
        placeFeet(j, c, E, clampLat(c, lat[i] - d[i] * pairGap(i, E)));
        // a third (coworkers going to lunch, friends out at night: E.trio of the pairs, estimated) walks on the leader's other side
        if (E.trio > 0 && rand() < E.trio && live < target) for (let k = j + 1; k < N; k++) if (!ch[k] && st[k] === FREE) {
          const side = thirdLane(i, c, E);
          const start = side === null ? s[i] - d[i] * .9 : s[i];
          if (start < (c._e0 || 0) || start > (c._e1 ?? c.l)) break;
          if (E.avoid?.clear) {
            at(c, start, sg[i]);
            const width = side ?? lat[i];
            if (!E.avoid.clear(P.x - P.tz * width, P.z + P.tx * width, y[i])) break;
          }
          spawn(k, c, start, d[i], E, !first, E.look);
          g3[k] = i; v0[k] = v0[i];
          placeFeet(k, c, E, side ?? lat[i]);
          stats.trios = (stats.trios || 0) + 1;
          break;
        }
        break;
      }
    }
  }
  let wasAir = false;
  function frame(dt, E) {
    frameN++; EE = E; clk += dt;
    if (!E.nets?.length) { ob.length = 0; stats.n = live; return; }
    // a teleport (subway, warp, shot): drop the walkers left behind and fill the new place as at the start, in view too, fading in
    const jump = hypot(E.px - lastPx, E.pz - lastPz); lastPx = E.px; lastPz = E.pz;
    if (jump > 120) { for (let i = 0; i < N; i++) if (ch[i] && hypot(x[i] - E.px, z[i] - E.pz) > AMB.rOut) free(i); for (let b = 0; b < TN; b++) tFree(b); sinceCand = 1e9; freshT = 5; stats.jumps++; }
    if ((sinceCand += dt) > (E.air ? 1 : 2) || E.netsChanged || !!E.air !== wasAir) { wasAir = !!E.air; sinceCand = 0; candidates(E); }
    const first = !stats.spawned; if (first) freshT = 5;
    // On a jump between disjoint views, populate the destination plaza immediately.
    newView = jump > 2 * AMB.rOut;
    const fresh = first || (freshT -= dt) > 0;
    react.frame(dt, E);
    if (live < target && cands.length) fillWalkers(dt, E, first, fresh);
    interact(dt, E);
    advanceWalkers(dt, E);
    stats.n = live;
    tailFrame(dt, E, fresh, first);
  }
  // a run for whoever flees or keeps beside somebody who does. Older people (under 2.2 m/s) hurry with quick steps: a slow run floats.
  const runs = i => v[i] > (gait[i] === GAIT.RUN ? 1.95 : 2.2) && (act[i] === 1 || gait[i] === GAIT.RUN) ? GAIT.RUN : 1;
  function advanceWalkers(dt, E) {
    let over = live - target - max(4, target * .1) | 0;
    stats.walk = stats.wait = stats.cross = stats.stop = 0;
    ob.length = 0;
    const out2 = (AMB.rOut + 25) ** 2, handoff2 = E.air ? 0 : AMB.cOut ** 2;
    self.fights?.frame(dt); const av = E.avoid, avR = 45, phase3 = frameN % 3;
    for (let i = 0; i < slotEnd; i++) {
      if (!ch[i]) continue;
      const dx = x[i] - E.px, dz = z[i] - E.pz, dist2 = dx * dx + dz * dz;
      // Near the car use the same impulse as the individually simulated citizens.
      let fall = falls.size && falls.get(i);
      if (!fall && E.car && dist2 < 15 * 15 && fade[i] > .5) {
        const kick = E.pedestrianHit?.({ x:x[i], y:y[i], z:z[i] },dt);
        if (kick) {
          fall = knock(i, kick);
          yaw[i] = atan2(kick.vx,kick.vz); self.fights?.gone(i);
          E.injure?.(i, fall, self);
        }
      }
      if (fall) {
        // fall.down: the entry of life/casualties.js of somebody who cannot get up. They lie until it is over, on the stretcher where it is.
        fall.t = fall.down ? min(fall.t + dt, LIE - .1) : fall.t + dt;
        const bed = fall.down?.bed; fall.bed = !!bed;
        fall.k = fall.t < LIE ? min(1, fall.t / .6) : 0; gait[i] = fall.k > .5 ? GAIT.LIE : 0; hd[i] = v[i] = 0;
        if (bed) { x[i] = bed.x; y[i] = bed.y; z[i] = bed.z; yaw[i] = bed.yaw; fall.vx = fall.vy = fall.vz = 0; continue; }
        x[i] += fall.vx*dt; z[i] += fall.vz*dt;
        const ground = gAt(E, ch[i], x[i], z[i]);
        if (Number.isFinite(ground)) yG[i] = ground;
        fall.vy -= 9.81*dt;
        y[i] = max(yG[i],y[i]+fall.vy*dt);
        if (y[i] <= yG[i]) {
          const drag = Math.exp(-7*dt);
          fall.vx *= drag; fall.vz *= drag;
        }
        if (fall.t >= LIE + RISE) { falls.delete(i); v[i] = 0; if (st[i] !== CROSS) goOn(i); }
        continue;
      }
      if (self.fights?.size && self.fights.step(i, dt)) { vxS[i] = vzS[i] = 0; stats.stop++; continue; } // reeling or fighting (ambient-fight.js)
      // Update every other frame past 50 m and every fourth past 110 m.
      // Use the last velocity in between. Past the 75 m shoulder
      // check, stagger whole groups together by their leader's slot.
      const calm = dist2 > 50 * 50 && st[i] === WALK && !hl[i] && fade[i] >= 1 && !act[i] && gait[i] !== GAIT.RUN;
      const away = calm && hid[i] > 0, lod = calm && (away || dist2 > 75 * 75 || mate[i] < 0 && g3[i] < 0);
      const lk = away ? 8 : lod ? dist2 > 110 * 110 ? 4 : 2 : 1;
      far[i] = lod ? lk : 0;
      if (lod && (turnOf(i) + frameN) & (lk - 1)) {
        owed[i] += dt; stats.walk++; if (away) continue; const ex = vxS[i] * dt, ez = vzS[i] * dt; x[i] += ex; z[i] += ez;
        const e = length2(ex, ez); if (e > 1e-5) ph[i] = E.phase ? E.phase(ph[i], e, arch[i], i) : (ph[i] + e * .7) % 1;
        continue;
      }
      const dl = dt + owed[i]; owed[i] = 0; // the time really passed: counting two frames where only one was skipped threw them forward at the 50 m line
      if (E.hidden && (lk > 1 || !((i + frameN) & 7))) hid[i] = E.hidden(x[i], z[i], y[i]) ? 1 : 0;
      if (dist2 > out2 || !chainOk(E, ch[i]) && st[i] !== CROSS) { free(i); continue; }
      if (tOn && dist2 > handoff2 && fdir[i] > 0 && st[i] === WALK && fade[i] >= 1 && g3[i] < 0 && !hl[i] && !(E.air && (d[i] > 0 ? ch[i].l - s[i] : s[i]) < 1.5) && toTail(i, E)) continue;
      // The target drops while tiles ahead are still being linked. A passing car (E.passing) keeps the people beside it.
      if (over > 0 && fdir[i] > 0 && st[i] === WALK && !(E.passing && dist2 < 80 * 80) && !seen(i, E)) { leave(i); over--; }
      // over the cap the outer ring keeps its thinner share: walkers who drift past 150 m turn off unseen (a doorway, a side
      // street) about once a minute, and their places respawn by the weights above, mostly near the player
      else if (capped && dist2 > 150 * 150 && fdir[i] > 0 && st[i] === WALK && mate[i] < 0 && g3[i] < 0 && ((seed[i] + frameN) % 1800) < lk && !seen(i, E)) leave(i);
      else if (capped && ch[i]._over > 0 && ch[i]._shN === shareN && fdir[i] > 0 && st[i] === WALK && !hl[i] && !act[i] && (mate[i] < 0 || mate[i] > i) && g3[i] < 0 && ((seed[i] + frameN) & 31) < lk && !seen(i, E)) { ch[i]._over -= mate[i] < 0 ? 1 : 2; leave(i); }
      if (fdir[i] < 0) {
        if ((fade[i] -= dl / .9) <= 0) { free(i); continue; }
      } else if (fade[i] < 1) fade[i] = min(1, fade[i] + dl / 1.4);
      if (act[i] && react.tick(i, dl, E)) { // startled or crouched
        vxS[i] = vzS[i] = 0; stats.stop++; hd[i] += ((react.gazes(i) ? react.turned(i) : 0) - hd[i]) * min(1, dl * 6);
        if (E.car && dist2 < 60 * 60 && gait[i] !== GAIT.DUCK) carScare(i, E, dl);
        continue;
      }
      const last = px[i];
      if (last?.route && (!av || dist2 >= avR * avR || st[i] !== WALK || last.chain !== ch[i] ||
          last.dir !== d[i] || ch[i].strideGain)) last.route = last.vehicle = last.chain = null;
      const was = st[i], m = mate[i], alone = !(m >= 0 && mate[m] === i) && g3[i] < 0;
      // Standing a moment (blocked, or about to turn back): alone, or with the one who leads the group.
      const L0 = m >= 0 && m < i ? m : g3[i] >= 0 ? g3[i] : i;
      if (rest[i] > 0 && !ch[i].strideGain) rest[i] = 0;
      if (st[i] === WALK && (rest[i] > 0 || L0 !== i && rest[L0] > 0 && ch[L0] === ch[i])) { rest[i] -= dl; gait[i] = 0; vxS[i] = vzS[i] = 0; stats.stop++; hd[i] += (0 - hd[i]) * min(1, dl * 3.5); continue; }
      if (st[i] === WALK && !ch[i].strideGain && ((hold[i] > 0 || L0 === i && !lod) && stuck(i, dl) || L0 !== i && hold[L0] > 0)) {
        gait[i] = 0; vxS[i] = vzS[i] = 0; stats.stop++; hd[i] += (0 - hd[i]) * min(1, dl * 3.5);
        // A deliberate about-turn starts on the spot. A blocked walker
        // still faces the way ahead, and the pair turn together.
        const leader = hold[i] > 0 ? i : L0;
        if (tried[leader] < 0 && hold[leader] < .55 && ch[i] === ch[leader]) {
          way(ch[i], s[i], d[leader]);
          face(i, atan2(W.x, W.z), dl * 7, dt);
        }
        if (E.car && dist2 < 60 * 60) carScare(i, E, dl);
        continue;
      }
      if (last?.route || L0 !== i) groupStep(i, dl, E, m, L0, last, dist2 < avR * avR);
      else step(i, dl, E);
      if (!ch[i]) continue;
      if (E.car && dist2 < 60 * 60) carScare(i, E, dl);
      const S = st[i];
      // The turn may have begun in this very step. Don't take a
      // single stride in the new direction before the rest of the pause.
      if (S === WALK && (hold[i] > 0 || L0 !== i && hold[L0] > 0 && ch[i] === ch[L0])) {
        stats.stop++; gait[i] = 0; vxS[i] = vzS[i] = 0;
      } else if (S === WALK && was !== CROSS) {
        stats.walk++;
        // a jam (a narrow path blocked by someone standing, a short dead-end piece): after 6 s at a standstill a walker gives up the
        // way, out of sight it leaves, in sight it turns back (as people do), so a queue never grows without end
        if (v[i] < .05 && !(mate[i] >= 0 && mate[mate[i]] === i && mate[i] < i) && g3[i] < 0) { if ((stk[i] += dl) > 6) { stk[i] = 0; stats.unjam = (stats.unjam || 0) + 1; if (!seen(i, E)) leave(i); else { d[i] = -d[i]; latT[i] = latOf(ch[i], d[i] * rr[i]); v[i] = v0[i] * .5; } } }
        else stk[i] = 0;
        sg[i] = at(ch[i], s[i], sg[i]);
        const ox = x[i], oz = z[i]; nxW[i] = -P.tz; nzW[i] = P.tx; const wx = P.tx * d[i], wz = P.tz * d[i];
        const interval = moveOnPath(i, hid[i] ? dl : dt, 7, ch[i].strideGain, dt, lk);
        if (!alone && !hid[i] && !ch[i].strideGain) roomForGroup(i, m, L0, ox, oz);
        const stride = runs(i);
        // props, the player and the near citizens: the carjack avoid() through a proxy, every third frame near the player
        if (av && dist2 < avR * avR && i % 3 === phase3) {
          if (walkAround(i, E, dl, dist2, stride, L0, wx, wz)) continue;
        }
        const mx = x[i] - ox, mz = z[i] - oz, ml = length2(mx, mz);
        vxS[i] = mx / interval; vzS[i] = mz / interval;
        movingFeet(i, ml, interval, stride);
        if (ml > 1e-4) {
          const own = v[i] < .35 || mx * wx + mz * wz < 0;
          face(i, own ? atan2(wx, wz) : atan2(mx, mz), dl * 6, dt);
        }
        ph[i] = E.phase ? E.phase(ph[i], ml, arch[i], i) : (ph[i] + ml * .7) % 1;
      } else if (S === WAIT) {
        stats.wait++;
        sg[i] = at(ch[i], s[i], sg[i]);
        nxW[i] = -P.tz; nzW[i] = P.tx;
        const ox = x[i], oz = z[i];
        moveOnPath(i, dt, 3);
        if (!alone) roomForGroup(i, m, L0, ox, oz);
        const ml = length2(x[i] - ox, z[i] - oz);
        movingFeet(i, ml, dt, 1);
        if (gait[i] && ml) ph[i] = E.phase ? E.phase(ph[i], ml, arch[i], i) : (ph[i] + ml * .7) % 1;
        // face the crossing
        if (nx[i]) {
          const q = nx[i][3];
          if (q?.length >= 4 && (q[0] - x[i]) ** 2 + (q[1] - z[i]) ** 2 > 1) { P.x = q[0]; P.z = q[1]; }
          else landing(nx[i]);
          face(i, atan2(P.x - x[i], P.z - z[i]), dl * 4, dt);
        }
      } else if (S === CROSS || was === CROSS) { // who steps off the crossing has made this frame's step already: a second one looked like a dart
        stats.cross++; gait[i] = runs(i);
        ob.push(i);
      } else if (dr[i]) {
        // a taxi stopped for them: walk off the kerb to its door (the traffic sets the door point and takes them in, door())
        stats.stop++;
        const dx = drX[i] - x[i], dz = drZ[i] - z[i], L = length2(dx, dz), stride = min(L, 1.25 * dl);
        if (L > .02) {
          x[i] += dx / L * stride; z[i] += dz / L * stride;
          face(i, atan2(dx, dz), dl * 6, dt);
          gait[i] = 1;
          ph[i] = E.phase ? E.phase(ph[i], stride, arch[i], i) : (ph[i] + stride * .7) % 1;
        } else gait[i] = 0;
      } else {
        stats.stop++;
        // Finish the walk to the building or kerb before taking out a phone or hailing a taxi.
        sg[i] = at(ch[i], s[i], sg[i]);
        lat[i] += max(-.5 * dl, min(.5 * dl, latT[i] - lat[i]));
        const ox = x[i], oz = z[i];
        moveOnPath(i, dt, 2);
        if (pausePose[i]) {
          const dx = x[i] - ox, dz = z[i] - oz, ml = length2(dx, dz);
          if (!act[i] && (ml > .1 * dt || abs(latT[i] - lat[i]) > .06)) {
            gait[i] = 1;
            ph[i] = E.phase ? E.phase(ph[i], ml, arch[i], i) : (ph[i] + ml * .7) % 1;
            if (ml > .1 * dt) face(i, atan2(dx, dz), dl * 5, dt);
          } else {
            if (!act[i]) gait[i] = min(0, pausePose[i]);
            pausePose[i] = 0;
          }
        }
        if (hl[i] && !pausePose[i]) {
          // hailing: turn to the road, arm up for about 2.5 s every 7 s (the wave clip, -3), else stand watching the traffic
          const kb = kerb(ch[i], E), ry = atan2(-P.tz * kb, P.tx * kb);
          face(i, ry, dl * 3, dt);
          const c7 = ((hlT[i] += dl) % 7);
          if (c7 < 2.5 && abs(lat[i] - latT[i]) < .3) { gait[i] = -3; ph[i] = .4 + .1 * sin(c7 * 7); } else gait[i] = 0;
        }
      }
      // head: companions glance at each other, people glance at a player within 5 m ahead (like the near citizens), else ahead
      let ht = 0;
      if ((hdT[i] -= dl) <= 0) { hdT[i] = 3 + rand() * 7; hdA[i] = m >= 0 && mate[m] === i ? (rand() < .6 ? 1.2 : 0) : rand() < .25 ? 1 : 0; }
      if (scT[i] > 0 && E.car) {
        // jumped aside: the eyes stay on the car until it is well past
        scT[i] -= dl;
        const r = atan2(E.car.x - x[i], E.car.z - z[i]) - yaw[i]; ht = max(-1, min(1, turnDelta(r)));
      } else if (lrT[i] > 0) {
        // stepping off the kerb: left first, where the near lane's cars come from, then right
        lrT[i] -= dl; ht = lrT[i] > .65 ? .95 : -.85;
      } else if (act[i] && react.gazes(i)) ht = react.turned(i);
      else if (hdA[i] > 0) {
        hdA[i] -= dl;
        if (m >= 0 && mate[m] === i) { const r = atan2(x[m] - x[i], z[m] - z[i]) - yaw[i]; ht = max(-1, min(1, turnDelta(r))); }
        else ht = (seed[i] >>> 2) & 1 ? .6 : -.6;
      } else if (dist2 < 5 * 5 && S !== CROSS) {
        const r = atan2(E.px - x[i], E.pz - z[i]) - yaw[i], rr2 = turnDelta(r);
        if (abs(rr2) < 1.6 && ((seed[i] >>> 5) % 10) < 6) ht = max(-1, min(1, rr2));
      }
      hd[i] += (ht - hd[i]) * min(1, dl * 3.5);
      // A two-frame stride must not turn an old half-second timer into
      // a short, apparently fresh one when we come close to steps.
      const delay = ch[i]?.groundDelay;
      if (delay && dist2 < 55 * 55 && (yT[i] > Math.fround(delay) || yT[i] <= dl)) {
        // Carry this stride to the round-robin pass, to take the step on
        // the same frame the new height arrives, not another stride later.
        yT[i] = -dl;
        continue;
      }
      yT[i] = max(0, yT[i] - dl);
      followGround(i, dl);
    }
    groundPass(dt, E);
  }
  function followGround(i, dl) {
    y[i] += max(-2 * dl, min(2 * dl, yG[i] - y[i]));
    if (abs(yG[i] - y[i]) > 1.5) y[i] = yG[i];
  }
  // The ground under the walkers. Asking for it is the dear part, so each walker asks twice a second (somebody standing every 2 s) and
  // a frame answers only its share. The round goes on where the last frame stopped: when it began with the first walker every time, a
  // full street at 30 frames a second never got to the last third, who walked on at the height they came in at, in the air or in the ground.
  let gNext = 0;
  function groundPass(dt, E) {
    let left = max(32, ceil(live * dt / GROUND_T * 1.25));
    for (let k = 0, i = gNext < slotEnd ? gNext : 0; k < slotEnd; k++, i = i + 1 === slotEnd ? 0 : i + 1) {
      if (!ch[i] || yT[i] > 0 && !(v[i] > .05 && yT[i] > GROUND_T)) continue;
      if (left-- <= 0) { gNext = i; return; }
      const g = gAt(E, ch[i], x[i], z[i]); if (Number.isFinite(g)) yG[i] = g;
      if (yT[i] < 0 && ch[i].groundDelay) {
        if (!falls.has(i)) followGround(i, -yT[i]);
        yT[i] = ch[i].groundDelay;
      } else yT[i] = st[i] === CROSS ? .2 : v[i] > .05 ? GROUND_T : 2; // off the kerb and up the other one
    }
  }

  const self = {
    N, frame, stats, ob, falls, react, knock, loosen,
    bump(i) { const b = px[i]?.shv; return b?.until > clk ? b : null; },
    get slotEnd() { return slotEnd; }, get tailEnd() { return tailEnd; },
    // ambient-fight.js holds a walker for a while: their age, a step to a place, the ground under them, and back to their own way
    fights: null, ageOf: i => EE?.age?.(i) ?? 35,
    stride(i, X, Z, pace) { const L = hypot(X - x[i], Z - z[i]); x[i] = X; z[i] = Z; v[i] = pace; gait[i] = pace > 2.2 ? GAIT.RUN : 1; ph[i] = EE?.phase ? EE.phase(ph[i], L, arch[i], i) : (ph[i] + L * .7) % 1; },
    level(i, dt) { const g = gAt(EE, ch[i], x[i], z[i]); if (Number.isFinite(g)) yG[i] = g; y[i] += max(-2 * dt, min(2 * dt, yG[i] - y[i])); },
    settle(i) { v[i] = 0; if (st[i] !== CROSS) goOn(i); }, shareUmb, hl, tp, dr,
    // the traffic's taxi called this hailer to its door (x, z), or let them go (null); board: they got in
    door(i, X, Z) { if (!hl[i] || st[i] !== STOP) return; if (X == null) { dr[i] = 0; return; } dr[i] = 1; drX[i] = X; drZ[i] = Z; },
    board(i) { if (!ch[i]) return; stats.boarded++; free(i); }, hid, st, x, y, z, yaw, ph, gait, fade, arch, seed, ch, d, lat, s, v, v0, mate, g3, hd,
    get live() { return live; }, get target() { return target; },
    tail: { TN, tRun, tc, tx, ty, tz, tyaw, tph, tarch, tseed, tfade, tlead, tpid, tAx, tAy, tAz, tVx, tVy, tVz, tSpeed, tt0, tEnd, pos: tPos, get clk() { return clk; }, get live() { return tLive; } },
    clear() { ob.length = 0; self.fights?.clear(); for (let i = 0; i < N; i++) if (ch[i]) free(i); for (let b = 0; b < TN; b++) tFree(b); stats.spawned = 0; sinceCand = 1e9; },
    STATES: { FREE, WALK, WAIT, CROSS, STOP },
  };
  return self;
}

// Drawing: people/walkers.js gives every walker a body, clothes and a recorded walk. Nobody is drawn, and nobody walks, before its
// files are there. Only the canopy of an umbrella can come from here.
import { pickStyle, crowdPerson, paceOf, switchOk } from './walk-style.js';

export function createAmbientCrowd(o) {
  const { THREE, scene, archs, look, low, umb } = o;
  const N = low ? 0 : (o.max || 360), TN = N ? o.tail || 0 : 0;
  const sim = createAmbientSim(N, ambRand(o.seed ?? 0x5eed), TN);
  // tail looks (the light outer ring): picked once, handed over with the walker both ways
  const tlooks = new Array(TN).fill(null), tpers = new Array(TN).fill(null), tsty = new Uint8Array(TN);
  const looks = new Array(N).fill(null), pers = new Array(N).fill(null), sty = new Uint8Array(N), styN = new Uint8Array(N), styT = new Float32Array(N);
  let styClock = 0, umbOn = false, umbT = -1e9, umbS = 0;
  let W = null, waiting = N > 0, closed = false; // W: people/walkers.js
  const kinds = archs.map(a => ({ id: a.id })), usable = kinds.map((_, k) => k);
  let lowOn = false;
  // Umbrellas in the rain: the near tier's canopy (npc-places k.umbrellaMesh), one InstancedMesh, for the moment until
  // people/walkers.js has the shape of its own.
  let U = null;
  if (N && umb?.mesh) {
    const { p, c, i } = umb.mesh, g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(c.flatMap(v => [v / 100, v / 100, v / 100]), 3));
    g.setIndex(i); g.scale(.001, .001, .001); g.computeVertexNormals();
    const m = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }), N + TN);
    Object.assign(m, { count: 0, visible: false, castShadow: true, frustumCulled: false, name: 'ambient-umbrellas' });
    m.setColorAt(0, new THREE.Color(1, 1, 1));
    scene.add(m);
    U = { m, n: 0, cl: [], hex: [] };
  }
  const fr = new THREE.Frustum(), pm = new THREE.Matrix4(), sp = new THREE.Sphere(new THREE.Vector3(), 1.4), col = new THREE.Color();
  let ms = 0, visible = 0, spentT = 0, capN = N, tcap = TN >> 1, wv = 16, lastW = 0; // spentT: all ms spent in frame() (tests take the far crowd out of the citizen budget)
  let kidSolo = false; // the last look picked was a child out alone (not by a school gate at school-out)
  const lookOf = (M, sd, k) => W.person(k, sd, M.id);
  const whoOf = (M, sd, L) => { const p = crowdPerson(M.id, sd); p.age = L.m.age; p.male = !L.m.female; p.cane = p.carry = false; return p; }; // sticks and bags are not drawn on them yet
  const lookAs = (i, sd, old, adult) => {
    const k = o.pick ? o.pick(sd, old, usable, sim.x[i], sim.z[i], adult) : usable[sd % usable.length];
    const M = kinds[k]; looks[i] = lookOf(M, sd, k); pers[i] = whoOf(M, sd, looks[i]); styT[i] = 0;
    kidSolo = !adult && /child/.test(M.id) && !o.pick?.school;
    return k;
  };
  const tLookAs = (b, sd, old, adult) => {
    let k = o.pick ? o.pick(sd, old, usable, undefined, undefined, adult) : usable[sd % usable.length];
    const M = kinds[k]; tlooks[b] = lookOf(M, sd, k); tpers[b] = whoOf(M, sd, tlooks[b]); tsty[b] = tpers[b] ? pickStyle(tpers[b], tctx) : 0;
    return k;
  };
  const tctx = { tempC: undefined, hour: 12, rain: false, t: 0, umbrella: false };
  const E0 = { canMeet: i => sim.fade[i] >= .5 && W.canMeet?.(looks[i]) !== false,
    tlook: tLookAs, tkid: b => /child/.test(kinds[sim.tail.tarch[b]]?.id || ''),
    adopt: (i, b) => { looks[i] = tlooks[b]; pers[i] = tpers[b]; sty[i] = styN[i] = tsty[b]; styT[i] = styClock + 1 + (i & 7) * .1; },
    toTail: (b, i) => { tlooks[b] = looks[i]; tpers[b] = pers[i]; tsty[b] = sty[i]; },
    look: (i, sd, old) => lookAs(i, sd, old, false), lookAdult: (i, sd, old) => lookAs(i, sd, old, true), escort: () => kidSolo, kidAt: i => /child/.test(kinds[sim.arch[i]]?.id || ''), phase: (p, dist, k, i, b) => stepOf(p, dist / snowK, i, b), age: i => pers[i]?.age ?? 35, pace: i => paceOf(sty[i]) * snowK * (umbOn && !umbSnow && styClock - umbT < 90 && caught(i) ? 1.22 : 1) };
  // on snow or ice (E.snowK, npc.js: the near tier's wxWalk speed) people step shorter at the same cadence; falling snow opens umbrellas
  // (E.umb) but nobody hurries as in a sudden shower (estimated)
  let snowK = 1, umbSnow = false;
  const tRunning = b => { const T = sim.tail; return T.tRun[T.tlead[b] >= 0 ? T.tlead[b] : b] > 0 && T.tVx[b] ** 2 + T.tVz[b] ** 2 > 4.8; };
  const stepOf = (p, dist, i, b) => { const w = i != null ? looks[i] : b != null ? tlooks[b] : null; return w ? W.phase(w, p, dist, i != null ? sty[i] : tsty[b], i != null ? sim.gait[i] === GAIT.RUN : tRunning(b)) : p; };
  // caught by the rain: in the first minute and a half, people with no umbrella yet (still getting it out, or none at all) walk faster
  const caught = i => { const sd = sim.seed[i], a = styClock - umbT; return a < 2 + ((sd >>> 17) % 64) * .9 || (sd >>> 5) % 100 >= umbS * 100; }; // 보폭이 짧은 걸음걸이는 발걸음이 잦다
  let camX = 0, camZ = 0;
  let pass = false; // in a passing car: people ahead come closer while they fade, so nobody starts to leave in view
  // close behind the camera counts as seen: a turn of the head is quicker than the fade
  const seenAt = (x, z, y) => { const dd = hypot(x - camX, z - camZ); if (dd < AMB.turn) return true; if (dd > (pass ? AMB.tIn : AMB.seen)) return false; sp.center.set(x, (y || 0) + .9, z); return fr.intersectsSphere(sp) && !behind(x, y || 0, z, 4, camX, camZ); }; // behind a building, three seconds of walking from its corner, nobody sees them come or go
  // for the sim: does the ground here lie open to the eye, whichever way it looks?
  const openAt = (x, z, y) => !behind(x, y || 0, z, 1, camX, camZ);
  // Behind a building nothing of a walker shows: no clip, no umbrella, no place in the lists. 6 m from its edge, or their shadow could
  // still be seen (levels.js draws shadows within 110 m) and the next look comes a few frames later.
  const hiddenAt = (x, z, y) => behind(x, y || 0, z, 6, camX, camZ);
  const gone = (L, x, y, z) => { if (!behind(x, y, z, 1, camX, camZ)) return false; L.ready = 1; return true; }; // the outer ring, past the shadows
  // a canopy leaning along u from the hand at h; cy, sy: which way its owner faces
  function putCanopy(hx, hy, hz, ux, uy, uz, cy, sy, sd) { ux /= .77; uz /= .77; const rd = cy * ux - sy * uz; let rx = cy - rd * ux, ry = -rd * uy, rz = -sy - rd * uz; const rn = hypot(rx, ry, rz); lay(hx, hy, hz, ux, uy, uz, rx / rn, ry / rn, rz / rn, sd); }
  function lay(hx, hy, hz, ux, uy, uz, rx, ry, rz, sd) {
    // the umbrella people close by carry, with fewer triangles; for a frame or two the plain canopy until its shape is there
    const ci = (sd >>> 11) % (umb.colors?.length || 1), e = pm.elements; e[0] = rx; e[1] = ry; e[2] = rz; e[4] = ux; e[5] = uy; e[6] = uz; e[8] = ry * uz - rz * uy; e[9] = rz * ux - rx * uz; e[10] = rx * uy - ry * ux; e[12] = hx; e[13] = hy; e[14] = hz; e[3] = e[7] = e[11] = 0; e[15] = 1;
    if (W.thing('umbrella', pm, U.hex[ci] ||= '#' + (umb.colors?.[ci] ?? 0x1f2937).toString(16).padStart(6, '0'))) return;
    const u = U.n++, ue = U.m.instanceMatrix.array, uq = u * 16;
    ue[uq] = rx; ue[uq + 1] = ry; ue[uq + 2] = rz; ue[uq + 3] = 0; ue[uq + 4] = ux; ue[uq + 5] = uy; ue[uq + 6] = uz; ue[uq + 7] = 0;
    ue[uq + 8] = ry * uz - rz * uy; ue[uq + 9] = rz * ux - rx * uz; ue[uq + 10] = rx * uy - ry * ux; ue[uq + 11] = 0;
    ue[uq + 12] = hx + .77 * ux; ue[uq + 13] = hy + .77 * uy; ue[uq + 14] = hz + .77 * uz; ue[uq + 15] = 1;
    // canopy colour converted to linear once per colour (setHex runs the sRGB curve on every call)
    const uc = U.cl[ci] || (U.cl[ci] = (col.setHex(umb.colors?.[ci] ?? 0x1f2937), [col.r, col.g, col.b]));
    const ua = U.m.instanceColor; if (ua) ua.array.set(uc, u * 3); else U.m.setColorAt(u, col.setRGB(uc[0], uc[1], uc[2]));
  }
  function openPeople() {
    waiting = false;
    (o.load || (() => import('../people/walkers.js')))().then(m => m.createWalkers({ archs: kinds,
      dress: o.dress, look: (id, sd, garment) => look(id, sd, 1.68, garment) }))
      .then(w => { if (closed) w.dispose(); else { W = w; sim.clear(); } })
      .catch(e => { if (closed) return; o.trouble?.('walkers', e); waiting = true; });
  }
  // The umbrella over a walker, its handle in the hand at H: upright, leaning back so that the crown is over the head.
  function canopy(H, X, Z, YW, sd, sh, sgn) {
    const cy = cos(YW), sy = sin(YW), cl = sh ? sgn * .25 : sgn * .03, cf = .1;
    let ux = X + cy * cl + sy * cf - H[0], uz = Z - sy * cl + cy * cf - H[2]; const hl = hypot(ux, uz), lim = .77 * .42; if (hl > lim) { ux *= lim / hl; uz *= lim / hl; }
    putCanopy(H[0], H[1], H[2], ux, sqrt(.5929 - ux * ux - uz * uz) / .77, uz, cy, sy, sd);
  }
  // The telephone of somebody who films, upright in the hand at H, turned as the palm is (props.js: phone).
  const CASES = ['#17181b', '#2b2f3a', '#d9d6cf'];
  function phoneUp(H, YW, sd) { pm.makeRotationY(YW + 2.4).setPosition(H[0], H[1] + .045, H[2]); W.thing('phone', pm, CASES[(sd >>> 9) % 3]); }
  const HOW = { plain: false, waiting: false, held: false, tipsy: false, turn: 0, seen: true, fall: 0, bed: false };
  function drawPeople(dt, E, camera) {
    const { x, y, z, yaw, ph, gait, fade, ch, hd, seed, mate, st, tp } = sim, T = sim.tail, tk = T.clk;
    const TN = sim.tailEnd; // Limit this draw pass to occupied slots.
    const solid = E.show ?? 1, wet = U ? E.umb || 0 : 0; if (U) U.n = 0;
    if ((wet > 0) !== umbOn) { umbOn = wet > 0; umbT = styClock < 3 ? -1e9 : styClock; if (wet > 0) umbS = wet; }
    const share = umbOn ? wet : umbS, umbAge = styClock - umbT, open = sd => share > 0 && (umbOn ? umbAge >= 2 + ((sd >>> 17) % 64) * .9 : umbAge < 2 + ((sd >>> 17) % 64) * .9) && (sd >>> 5) % 100 < share * 100;
    W.begin(dt, camera, o.height?.() || globalThis.__game?.renderer?.domElement.height || 900);
    HOW.plain = !!E.air; // from the air: nobody gets a full body, and whoever is out of the picture is left out
    for (let i = 0, n = sim.slotEnd; i < n; i++) {
      const L = looks[i]; if (!ch[i] || fade[i] <= .02 || !L) continue; const sd = seed[i], m2 = mate[i], pair = m2 >= 0 && mate[m2] === i, fol = pair && m2 < i, held = !!U && fade[i] * solid > .5 && open(sd) && !(fol && sim.shareUmb(m2)), fresh = styT[i] === 0;
      if (styT[i] <= styClock && pers[i]) { styT[i] = styClock + 1 + (i & 7) * .06; tctx.umbrella = held; tctx.wait = st[i] === 2; styN[i] = pickStyle(pers[i], tctx); }
      if (styN[i] !== sty[i] && (fresh || switchOk(ph[i], gait[i] === 1))) sty[i] = styN[i]; // in the middle of a step, where most walks look alike
      sp.center.set(x[i], y[i] + .9, z[i]); const f = sim.falls.size && sim.falls.get(i);
      HOW.waiting = st[i] === 2; HOW.held = held && gait[i] > -3; HOW.tipsy = !!tp[i]; HOW.turn = abs(hd[i]) > .01 ? hd[i] : 0; HOW.seen = fr.intersectsSphere(sp); if (sim.hid[i] && !f && !L.body && (x[i] - camX) ** 2 + (z[i] - camZ) ** 2 > AMB.hid ** 2) { L.ready = 1; continue; } HOW.fall = f ? f.k : 0; HOW.bed = !!f?.bed; HOW.knock = sim.fights?.size ? sim.fights.knock(i) : null; HOW.act = sim.fights?.size ? sim.fights.act(i) : null; if (HOW.plain && !HOW.seen) continue;
      if (!HOW.knock && HOW.seen && !f) HOW.knock = sim.bump(i);
      const H = W.add(L, x[i], y[i], z[i], yaw[i], ph[i], gait[i], sty[i], fade[i] * solid, HOW);
      if (H && HOW.seen && gait[i] === GAIT.FILM) { phoneUp(H, yaw[i], sd); continue; }
      if (H && HOW.seen) { const sh = pair && !fol && sim.shareUmb(i); canopy(H, x[i], z[i], yaw[i], sd, sh, sh ? (sin(yaw[i]) * (z[m2] - z[i]) - cos(yaw[i]) * (x[m2] - x[i]) > 0 ? -1 : 1) : -1); }
    }
    HOW.waiting = HOW.tipsy = false; HOW.turn = HOW.fall = 0; HOW.bed = false; HOW.knock = HOW.act = null;
    for (let b = 0; b < TN; b++) {
      const L = tlooks[b]; if (T.tfade[b] <= .02 || !T.tc[b] || !L) continue; const te = min(tk, T.tEnd[b]) - T.tt0[b], X = T.tAx[b] + T.tVx[b] * te, Y = T.tAy[b] + T.tVy[b] * te, Z = T.tAz[b] + T.tVz[b] * te;
      sp.center.set(X, Y + .9, Z); HOW.seen = fr.intersectsSphere(sp); if (HOW.plain && !HOW.seen || gone(L, X, Y, Z)) continue;
      const v = T.tSpeed[b], sd = T.tseed[b];
      HOW.held = !!U && T.tfade[b] * solid > .5 && open(sd);
      const H = W.add(L, X, Y, Z, T.tyaw[b], v > 0 ? stepOf(T.tph[b], v * te, null, b) : T.tph[b], v > 0 && tk < T.tEnd[b] ? tRunning(b) ? GAIT.RUN : 1 : 0, tsty[b], T.tfade[b] * solid, HOW); if (H && HOW.seen) canopy(H, X, Z, T.tyaw[b], sd, false, -1);
    }
    // people another module moves (the skaters of props-ext/plaza-rink.js): scene.userData.moved() gives [{ arch, seed, x, y, z, yaw, ph, sty }]
    const moved = scene.userData?.moved?.(); HOW.held = false;
    if (moved) for (const q of moved) {
      sp.center.set(q.x, q.y + .9, q.z); HOW.seen = fr.intersectsSphere(sp); if (HOW.plain && !HOW.seen) continue; if (q.by !== W) { q.by = W; q.who = W.person(usable[q.arch % usable.length], q.seed, kinds[q.arch % usable.length].id); }
      W.add(q.who, q.x, q.y, q.z, q.yaw, q.ph, 1, q.sty, solid, HOW);
    }
    W.end(); visible = W.stats().seen; if (U) { U.m.count = U.n; U.m.visible = U.n > 0; if (U.n) uploadTransforms(U.m, U.n); }
  }
  function frame(dt, E, camera) {
    if (!N || !camera) return; // 카메라 없이 도는 시험(perf-guard-regional)과 시작 전 프레임
    if (waiting && !o.away?.()) openPeople();
    if (!E.nets?.length || !W) return hide();
    obFrame++;
    const t0 = performance.now();
    // the tail costs little CPU to walk but its bodies are full meshes to draw: held by the frame interval (a GPU bound machine
    // draws fewer) and by the far crowd's own time (the same CPU budget as the full walkers)
    { const now = performance.now(); if (lastW) { const iv = now - lastW; if (iv < 250) wv = wv * .97 + iv * .03; } lastW = now;
      const f = globalThis.__koopTail; tcap = f != null ? min(TN, +f) : outerWalkerLimit(tcap, TN, wv, ms); E.tcap = tcap; }
    // low spec on or off: start again with the other number of people
    if (!!E.low !== lowOn) { lowOn = !!E.low; capN = min(N, lowOn ? AMB.lowPeople : N); sim.clear(); }
    if (lowOn) { E.tcap = tcap = min(tcap, AMB.lowTail); E.capN = capN; }
    E.canMeet = E0.canMeet;
    E.tlook = E0.tlook; E.tkid = E0.tkid; E.adopt = E0.adopt; E.toTail = E0.toTail;
    E.look = E0.look; E.lookAdult = E0.lookAdult; E.escort = E0.escort; E.kidAt = E0.kidAt; E.phase = E0.phase; E.age = E0.age; E.pace = E0.pace; E.seen = seenAt; E.open = openAt; E.hidden = hiddenAt;
    snowK = E.snowK > .5 && E.snowK <= 1 ? E.snowK : 1; umbSnow = globalThis.__game?.weather?.mode === 'snow';
    camera.updateMatrixWorld(); pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); fr.setFromProjectionMatrix(pm);
    camX = camera.position.x; camZ = camera.position.z; pass = !!E.passing;
    // The outer ring picks a style at spawn, inside sim.frame. Give both
    // tiers the same clock and reset the previous walker's umbrella.
    const gm = globalThis.__game, wx = gm?.weather;
    tctx.hour = E.hour ?? gm?.hour ?? 12;
    tctx.rain = E.rain ?? wx?.mode === 'rain';
    tctx.tempC = wx?.liveData?.tempC;
    tctx.t = styClock + dt;
    tctx.umbrella = false;
    sim.frame(dt, E);
    syncHail();
    styClock += dt;
    drawPeople(dt, E, camera); spent(t0, E);
  }
  function spent(t0, E) {
    const tq = performance.now() - t0; ms = ms * .95 + tq * .05; spentT += tq;
    // hold the far crowd near .5 ms a frame: a slow machine draws fewer of them (never under 300, on a phone 160), a fast one up to the cap
    capN = fullWalkerLimit(capN, lowOn ? min(N, AMB.lowPeople) : N, lowOn ? 160 : 300, ms); E.capN = capN;
  }
  function hide() {
    W?.hide();
    if (U) { U.m.visible = false; U.n = 0; }
    visible = 0;
    obs.length = obList.length = sim.ob.length = 0;
    for (const [i, h] of hp) {
      if (h.ab) sim.board(i);
      else { h.ab = 1; sim.door(i, null); }
    }
    hp.clear();
  }
  function dispose() { closed = true; hide(); for (const f of [...sim.falls.values()]) f.lost?.(); W?.dispose(); if (U) { scene.remove(U.m); U.m.geometry.dispose(); U.m.material.dispose(); U.m.dispose?.(); } sim.clear(); }
  // objects for the traffic obstacle grid (people on the carriageway)
  // Traffic stores the previous position on the object. A list index can
  // switch to a different pedestrian hundreds of metres away in one tick.
  const obs = [], obList = [];
  let obFrame = 0;
  // Hailers stand in the traffic's people grid as crowd citizens (isCrowd), so a passing taxi pulls over for them with the same rule as
  // for the near citizens (src/traffic hail): it sets st (the door point beside it) and, once they are there, ab (aboard).
  const hp = new Map();
  function syncHail() {
    const { hl, st, ch, x, y, z } = sim;
    for (const [i, h] of hp) {
      if (!ch[i] || !hl[i] || st[i] !== 4) { h.ab = 1; hp.delete(i); continue; } // walked on or gone: the taxi lets go (dropHail)
      if (h.ab) { hp.delete(i); sim.board(i); continue; }
      h.x = x[i]; h.y = y[i]; h.z = z[i];
      if (h.st?.tx) sim.door(i, h.st.x, h.st.z); else if (sim.dr[i]) sim.door(i, null);
    }
    for (let i = 0, n = sim.slotEnd; i < n && hp.size < 16; i++) if (ch[i] && hl[i] && st[i] === 4 && !hp.has(i) && sim.fade[i] >= 1) hp.set(i, { x: x[i], y: y[i], z: z[i], isCrowd: true, amb: 1, ab: 0, st: 0, wt: 0 });
  }
  return {
    sim, frame, hide, dispose, get people() { return W; },
    // everybody was put away (people/switch.js): the walkers go too, and are made again as soon as they may
    reopen() { if (N && !closed) { hide(); sim.clear(); W?.dispose(); W = null; waiting = true; } },
    // Some northern plazas supply their own paths without a road tile.
    prepareNets(nets, north, x, z) {
      north?.addPromenades?.(nets, x, z);
      if (nets.length) return true;
      hide();
      return false;
    },
    get ob() {
      obList.length = 0;
      for (let k = 0; k < sim.ob.length && k < 48; k++) {
        const i = sim.ob[k];
        let b = obs[i];
        if (!b || b.seed !== sim.seed[i] || b.frame < obFrame - 1) {
          b = obs[i] = { seed: sim.seed[i], ab: 0, amb: 1 };
        }
        b.frame = obFrame;
        b.x = sim.x[i]; b.y = sim.y[i]; b.z = sim.z[i];
        obList.push(b);
      }
      for (const [i, h] of hp) obList.push(h);
      return obList;
    },
    stats: () => ({ ...sim.stats, visible, umbrellas: U?.n || 0, people: W?.stats(), ms: +ms.toFixed(3), cap: N }), spent: () => spentT,
  };
}
