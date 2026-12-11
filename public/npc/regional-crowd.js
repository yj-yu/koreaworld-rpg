import { createNightlife, NIGHT_PED, NIGHT_SPOTS, NIGHT_FADE } from '../traffic-ext/nightlife.js';
import { TERMINALS, inService as termOpen } from '../traffic-ext/terminals.js';
// [BLDG-B] Regional citizens by hour, and five-day market crowds (outside Seoul only; npc.js uses it when korea.detectRegion hits).
// The Seoul crowd shape comes from the citizen capacity grid (public/data/citizens/capacity.bin, Seoul cells only); regional cells
// had none, so their crowd was flat (crowdMix 0.35) apart from 4 coarse sidewalk periods, and the 40-person cap flattened the day.
// PED_SHARE: ESTIMATED share of people out on the street by hour, from the seoulsim weekday departure histogram in the repo
// (public/data/news/pulse.json dep, simulated, not measured), smoothed over the hour either side (1/4, 1/2, 1/4) for time spent out,
// scaled to its peak, floor 0.04. It peaks at 18 and 12 to 13 (lunch) and 07 to 08, near empty 23 to 05; the regional traffic curve
// (public/traffic-ext/regional.js RUSH_SHARE) peaks at the same 08 and 18. tests/korea-regional-crowd.mjs re-derives it from pulse.json.
export const PED_SHARE = [0.04, 0.04, 0.04, 0.04, 0.04, 0.05, 0.41, 0.94, 0.91, 0.53, 0.45, 0.78, 0.93, 0.59, 0.37, 0.34, 0.38, 0.71, 1, 0.86, 0.54, 0.34, 0.15, 0.04];
// a five-day market (public/journey/market-data.js, real places and market days, approximate position) on its day, while open
// (in-game hour within its hours): walking crowd x MKT_HOUR by hour (MKT_MUL was a flat 1.8; kept for callers) within MKT_R of it, and MKT_CAP more
// people allowed in view
export const MKT_R = 260, MKT_MUL = 1.8, MKT_CAP = 18, CROWD_FLOOR = 4;
// an intercity bus terminal (traffic-ext/terminals.js, approximate place) in service hours: travellers about, like a market day:
// walking crowd x TERM_MUL within TERM_CR of it and TERM_CAP more people in view (the boarding queues borrow from this crowd)
export const TERM_CR = 250, TERM_MUL = 1.8, TERM_CAP = 14;
// PED_SHARE_WE: the weekend street curve (Saturday and Sunday; PED_SHARE is a weekday). ESTIMATED, from pulse.json gus: the seoulsim
// weekend living population by district and hour (fitted to Seoul Open Data OA-15439, weekend shape median 0.96). People away from
// their 03:00 district, summed over the 25 districts and halved (each move counted once), is the share of people out and about; smoothed
// (1/4, 1/2, 1/4), scaled to its peak x WE_PEAK. Trips within a district do not show in it, so it is kept at WE_LOCAL of the weekday
// curve at least (an estimated share of local errands and walks near home), floor 0.04. On weekdays that sum is office time (indoors), so
// weekdays keep the trip curve. It is quiet before 10 (a quarter of a weekday morning), rises through the late morning, peaks at 14 and thins into the evening (Friday and Saturday nights
// are the night lift, traffic-ext/nightlife.js). WE_PEAK: the weekend peak against the weekday 18:00 peak, estimated.
// tests/korea-crowd-time.mjs re-derives it from pulse.json.
export const WE_PEAK = 0.9, WE_LOCAL = 0.25;
export const PED_SHARE_WE = [0.04, 0.04, 0.04, 0.04, 0.04, 0.04, 0.1, 0.24, 0.23, 0.23, 0.45, 0.64, 0.77, 0.87, 0.9, 0.86, 0.76, 0.64, 0.53, 0.45, 0.34, 0.21, 0.1, 0.04];
export const isWeekendDay = wd => wd === 0 || wd === 6;
// on the hour = halfway between the hour buckets either side (as PED_SHARE); a 24-entry table T by hour
const byHour = (T, h) => { const t = (((h - 0.5) % 24) + 24) % 24, i = Math.floor(t), f = t - i; return T[i] * (1 - f) + T[(i + 1) % 24] * f; };
// we: a weekend day (isWeekendDay(wd)); without it the weekday curve, as before
export function pedDensity(h, we = false) {
  if (!Number.isFinite(h)) return 1;
  return byHour(we ? PED_SHARE_WE : PED_SHARE, h);
}
// Places with their own day (multipliers on the street curve, by hour, weekday / weekend; ESTIMATED shapes, the reasons below):
// DOWN: the regional downtowns (traffic-ext/nightlife.js NIGHT_SPOTS, full within their radius, fading over NIGHT_FADE). Shops open
//   from 10 to 11: below the street curve early, above it from late morning into the evening; on weekends the shoppers come in the
//   afternoon (pulse.json: the commercial districts Jung-gu, Jongno-gu, Gangnam-gu fill on weekends from 10, most at 13 to 15, about
//   0.6 of their weekday daytime, and those are visitors out on the street, not office staff inside). 1 at 22 and 23 (the night lift
//   takes over).
// UNI: regional university quarters (UNI_SPOTS, named by their dong, approximate middle of the student streets outside the main gate,
//   estimated). Weekday classes 09 to 18 and student evenings to 23 well above the street; quiet weekends (pulse.json Seodaemun-gu, the
//   most university-heavy district: weekend daytime presence about a fifth of the weekday one). No term calendar in the game (no
//   vacation dip).
export const DOWN_WD = [1, 1, 1, 1, 1, 1, 1, 0.9, 0.9, 1, 1.1, 1.3, 1.4, 1.35, 1.3, 1.3, 1.35, 1.4, 1.4, 1.4, 1.3, 1.1, 1, 1];
export const DOWN_WE = [1, 1, 1, 1, 1, 1, 1, 0.9, 0.9, 1, 1.3, 1.6, 1.8, 1.9, 1.9, 1.9, 1.8, 1.7, 1.6, 1.5, 1.3, 1.1, 1, 1];
export const UNI_WD = [1, 1, 1, 1, 1, 1, 1, 1, 1.2, 1.7, 1.7, 1.7, 1.8, 1.7, 1.7, 1.7, 1.7, 1.6, 1.5, 1.5, 1.5, 1.4, 1.3, 1.1];
export const UNI_WE = [1, 1, 1, 1, 1, 1, 1, 1, 0.8, 0.7, 0.7, 0.7, 0.75, 0.75, 0.75, 0.75, 0.75, 0.75, 0.8, 0.85, 0.9, 0.9, 1, 1];
export const UNI_SPOTS = [
  // [dong (area label, no institution name), lat, lon, full radius m]
  ['Jangjeon-dong', 35.2318, 129.0868, 400],
  ['Sangyeok-dong', 35.8920, 128.6095, 400],
  ['Yongbong-dong', 35.1765, 126.9115, 400],
  ['Gung-dong', 36.3620, 127.3495, 400],
  ['Mugeo-dong', 35.5445, 129.2565, 350],
  ['Deokjin-dong', 35.8465, 127.1295, 400],
];
// markets by the hour: from opening (08) busy by 10, busiest 10 to 13, thinning to the close (16); x MKT_WE on a weekend market day.
// Terminals: Friday 15 to 21 (going home for the weekend) and Sunday 13 to 20 (coming back) x TERM_PEAK, Saturday morning x 1.2 (out).
export const MKT_HOUR = [1, 1, 1, 1, 1, 1, 1, 1, 1.4, 1.7, 2, 2, 2, 2, 1.8, 1.5, 1.3, 1, 1, 1, 1, 1, 1, 1], MKT_WE = 1.15, TERM_PEAK = 1.35;
export const PLACE_CAP = 0.3;
const spotW = (s, x, z) => { const d = Math.hypot(s.x - x, s.z - z); return d <= s.r ? 1 : Math.max(0, 1 - (d - s.r) / NIGHT_FADE); };

// markets: [name, sido, lat, lon, [day digits]] as MARKET_DATA.markets; toXZ(lat, lon) -> [x, z]; day = KST day of month
// Friday and Saturday nights in the regional downtowns (traffic-ext/nightlife.js): the walking crowd is lifted toward NIGHT_PED of
// the 18:00 peak, by the night weight (time x place), until 01:00
export function createRegionalCrowd(data, toXZ) {
  const mk = (data?.markets || []).map(([name, , la, lo, ds]) => { const [x, z] = toXZ(la, lo); return { name, x, z, ds }; }), NL = createNightlife(toXZ);
  const tm = TERMINALS.map(t => { const [x, z] = toXZ(t.lat, t.lon); return { name: t.n, x, z }; });
  const dn = NIGHT_SPOTS.map(([name, la, lo, r]) => { const [x, z] = toXZ(la, lo); return { name, x, z, r }; });
  const un = UNI_SPOTS.map(([name, la, lo, r]) => { const [x, z] = toXZ(la, lo); return { name, x, z, r }; });
  const near = (L, x, z) => { let w = 0, s = null; for (const q of L) { const v = spotW(q, x, z); if (v > w) { w = v; s = q; } } return { w, name: s?.name || null }; };
  const hours = data?.hours || [8, 16];
  // f: multiplier on the regional walking crowd; cap(base): people allowed in view; market: the open market in reach, if any
  // wd: weekday (0 Sunday .. 6 Saturday) for the weekend curve, the night lift and the terminal peaks; npc.js passes the real one
  // (nightlife.js weekday()), callers without it get a weekday with no night lift
  // place: the downtown and university weights (0..1) at x, z; mul: the place multiplier on the street curve (1 elsewhere)
  function at(x, z, h, day, wd) {
    const we = isWeekendDay(wd), dw = near(dn, x, z), uw = near(un, x, z);
    const mul = 1 + (byHour(we ? DOWN_WE : DOWN_WD, h) - 1) * dw.w + (byHour(we ? UNI_WE : UNI_WD, h) - 1) * uw.w;
    const b = pedDensity(h, we) * mul, n = wd == null ? { w: 0, name: null } : NL.at(x, z, h, wd), p = b + Math.max(0, NIGHT_PED - b) * n.w;
    let m = null;
    if (h >= hours[0] && h < hours[1]) for (const q of mk) if (q.ds.includes(day % 10) && Math.hypot(q.x - x, q.z - z) < MKT_R) { m = q; break; }
    const t = termOpen(h) ? tm.find(q => Math.hypot(q.x - x, q.z - z) < TERM_CR) : null;
    const hh = ((h % 24) + 24) % 24, tp = !t ? 1 : (wd === 5 && hh >= 15 && hh < 21) || (wd === 0 && hh >= 13 && hh < 20) ? TERM_PEAK : wd === 6 && hh >= 8 && hh < 12 ? 1.2 : 1;
    const f = p * (m ? byHour(MKT_HOUR, h) * (we ? MKT_WE : 1) : 1) * (t ? TERM_MUL * tp : 1);
    // more people in view where the place lifts the street above its peak (busy downtown weekends, student streets), up to PLACE_CAP more
    const extra = base => Math.round(base * PLACE_CAP * Math.min(1, Math.max(0, b - 1)));
    return { f, market: m?.name || null, terminal: t?.name || null, night: n.name, nightW: n.w, down: dw.w > 0 ? dw.name : null, uni: uw.w > 0 ? uw.name : null, mul, we,
      cap: base => Math.max(CROWD_FLOOR, Math.round(base * Math.min(1, p)) + extra(base) + (m ? MKT_CAP : 0) + (t ? TERM_CAP : 0)) };
  }
  return { at, markets: mk };
}

// Regional building capacity for the crowd size (public/korea/cp_{gx}_{gz}.bin, scripts/bake-korea-capacity.mjs: 500 m chunks, the same
// columns and rules as Seoul's public/data/citizens/capacity.bin, scaled to sigungu population; estimated). Without it every regional
// chunk counted as empty (crowdMix 0.35, the floor) and Dongseong-ro drew a third of the crowd of a Seoul shopping street.
// need(tx, tz): fetch the 16 km tile holding that chunk once; onCells([[tx, tz, cap5], ...]) when it arrives. fetchBuf(path) -> ArrayBuffer|null
export const KCAP_MAGIC = 0x5041434b;
export function decodeKCapTile(ab, gx, gz) {
  const dv = new DataView(ab), out = [];
  if (dv.byteLength < 8 || dv.getUint32(0, true) !== KCAP_MAGIC) return out;
  for (let k = 0, n = dv.getUint16(4, true); k < n; k++) {
    const o = 8 + k * 16, sl = dv.getUint16(o, true);
    out.push([gx * 32 + (sl & 31), gz * 32 + (sl >> 5), [dv.getUint32(o + 2, true), dv.getUint32(o + 6, true), dv.getUint16(o + 10, true), dv.getUint16(o + 12, true), dv.getUint16(o + 14, true)]]);
  }
  return out;
}
export function createRegionalCap(fetchBuf, onCells) {
  const asked = new Set();
  return {
    need(tx, tz) {
      const gx = tx >> 5, gz = tz >> 5, k = gx + '_' + gz; if (asked.has(k)) return; asked.add(k);
      Promise.resolve(fetchBuf(`korea/cp_${k}.bin`)).then(ab => { if (ab) onCells(decodeKCapTile(ab, gx, gz)); }).catch(() => {});
    },
  };
}

// [BLDG-B] Regional bus riders: citizens board a dwelling regional bus by the front door and others step off by the rear door.
// There is no Seoul boarding code to reuse: Seoul stops only have a standing queue (npc-places.js 'bq:', which also stands at the
// regional shelters, so boarders come from it first). This reuses the npc.js target walk
// (a.st with h: the citizen hides on arrival, a.ab) that taxis and doorways use. Per stop call (one bus dwelling at a stop within
// 160 m of the player, where the citizens are):
//  board: waiting citizens within 14 m of the front door (the stop queue first), about 7 in 10 of them (the rest wait for another
//         line), up to 6; one that has not reached the door when it closes stays at the stop.
//  alight: 0 to 3 riders (hashed per call), one every 1.4 s from 1 s after the doors open, out of the rear door onto the pavement and
//         2.2 m in, then 25 m along it; at the end of that walk (or after 40 s) they are hidden again.
// Riders are citizens borrowed from the npc crowd: ones that boarded earlier, else crowd walkers out of view. Every borrowed citizen
// gets its own place and walk back (queue refills, crowds do not drain) once it is out of view and 30 s have passed, or at once when the
// npc manager drops it. Estimated behaviour (no ridership data).
// a borrowed citizen keeps its own state in a._rb (bus riders and metro flow); restoreRb puts it back exactly
const saveRb = a => { a._rb ||= { x: a.x, z: a.z, y: a.y, pts: a.pts, vi: a.vi, d: a.d, wt: a.wt, yaw: a.yaw, ab: a.ab | 0 }; };
const restoreRb = a => { const r = a._rb; if (!r) return; Object.assign(a, { x: r.x, z: r.z, y: r.y, pts: r.pts, vi: r.vi, d: r.d, wt: r.wt, yaw: r.yaw, ab: r.ab, st: 0, _tv: -1 }); a._rb = null; a._rd = 0; };
const RIDE_R = 14, RIDE_MAX = 6, RIDE_OUT = 0.7, RIDE_NEAR = 160;
export function createBusRiders() {
  const calls = new Map(), pool = [], walkers = [];
  const stats = { calls: 0, board: 0, alight: 0, perCall: [] };
  const save = saveRb, restore = restoreRb;
  function frame(dt, now, agents, crowd, ctx) {
    const live = new Set(crowd || []);
    // a borrowed citizen the npc manager dropped gets its own state back now (it is not drawn; if it comes back it is as it was)
    for (const L of [pool, walkers]) for (let i = L.length - 1; i >= 0; i--) if (!live.has(L[i].a)) { restore(L[i].a); L.splice(i, 1); }
    for (const ag of agents) {
      const m = ag.motion, dw = ag.isBus && ag.active && ag.edge?.kr && m[2] > 0 && ag._dw > 0 && (calls.has(ag) || Math.hypot(m[4] - ctx.px, m[6] - ctx.pz) < RIDE_NEAR);
      let c = calls.get(ag);
      if (dw && !c) {
        const fx = m[7], fz = m[8], rx = -fz, rz = fx, fo = ag.len * 0.36, ro = -ag.len * 0.04, out = 1.25 + RIDE_OUT, h = (Math.imul((ag.slot | 0) + 1, 0x9e3779b1) ^ Math.imul((ag.edge.id | 0) + stats.calls * 131 + 7, 0x85ebca6b)) >>> 0;
        const door = [m[4] + fx * fo + rx * out, m[6] + fz * fo + rz * out], rear = [m[4] + fx * ro + rx * (1.25 + 0.3), m[6] + fz * ro + rz * (1.25 + 0.3)];
        c = { t0: now, board: [], alight: [], nb: 0, na: 0, near: 0, q: 0, qd: -1 };
        // boarders: idle citizens near the front door, queue first, then nearest
        const near = (crowd || []).filter(a => !a.ab && !a.st && !(a.wt > 99 && a.activity !== 'commute_transit') && !a._rd && Math.hypot(a.x - door[0], a.z - door[1]) < RIDE_R)
          .sort((a, b) => (b.activity === 'commute_transit') - (a.activity === 'commute_transit') || Math.hypot(a.x - door[0], a.z - door[1]) - Math.hypot(b.x - door[0], b.z - door[1]));
        c.near = near.length; c.q = near.filter(a => a.activity === 'commute_transit').length;
        for (const q of crowd || []) if (q.activity === 'commute_transit' && !q._rd) { const d = Math.hypot(q.x - door[0], q.z - door[1]); if (c.qd < 0 || d < c.qd) c.qd = Math.round(d); }
        for (const a of near) {
          if (c.board.length >= RIDE_MAX) break;
          if (((h >>> 3) + Math.imul(a.hs0 | 0, 7)) % 10 >= 7) continue;
          save(a); a._rd = 1; a.st = { x: door[0], z: door[1], y: a.y, yaw: Math.atan2(-rx, -rz), s: 1, h: 1 }; a.wt = 20; c.board.push(a);
        }
        // alighters: 0 to 3, staggered; from earlier boarders, else crowd walkers out of view
        const na = (h >>> 11) % 4;
        for (let k = 0; k < na; k++) {
          let a = pool.shift()?.a;
          if (!a) a = (crowd || []).find(q => !q.ab && !q.st && !q._rd && !(q.wt > 0) && ctx.unseen(q.x, q.z));
          if (!a) break;
          save(a); a._rd = 2; a.ab = 1; a.st = 0;
          const sd = (h >>> 19) & 1 ? 1 : -1, p1 = [rear[0] + rx * 2.2, rear[1] + rz * 2.2], p2 = [p1[0] + fx * 25 * sd, p1[1] + fz * 25 * sd];
          c.alight.push({ a, at: now + 1 + 1.4 * k, pts: [rear[0], rear[1], p1[0], p1[1], p2[0], p2[1]] });
        }
        calls.set(ag, c); stats.calls++;
      }
      if (!c) continue;
      // the rear door: riders appear one by one and walk off
      for (const r of c.alight) if (!r.on && now >= r.at && live.has(r.a)) {
        const a = r.a; r.on = true; c.na++; stats.alight++;
        Object.assign(a, { x: r.pts[0], z: r.pts[1], y: null, pts: r.pts, vi: 0, d: 1, _tv: -1, ab: 0, st: 0, wt: 0, yaw: Math.atan2(r.pts[2] - r.pts[0], r.pts[3] - r.pts[1]) });
        walkers.push({ a, t: now, end: [r.pts[4], r.pts[5]] });
      }
      for (const a of c.board) if (a._rd === 1 && a.ab) { a._rd = 3; c.nb++; stats.board++; pool.push({ a, t: now }); }
      if (!dw) {
        // doors closed: anyone still walking to the door stays at the stop; riders not yet out stay aboard (hidden, back to the pool)
        for (const a of c.board) if (a._rd === 1) { a.st = 0; a.wt = a._rb ? a._rb.wt : 0; a._rb = null; a._rd = 0; }
        for (const r of c.alight) if (!r.on) pool.push({ a: r.a, t: now });
        stats.perCall.push([c.nb, c.na, c.near, c.q, c.qd]); if (stats.perCall.length > 200) stats.perCall.shift();
        calls.delete(ag);
      }
    }
    // walkers: hidden again at the end of their walk or after 40 s, then wait in the pool
    for (let i = walkers.length - 1; i >= 0; i--) { const w = walkers[i], a = w.a; if (Math.hypot(a.x - w.end[0], a.z - w.end[1]) < 0.8 || now - w.t > 40) { a.ab = 1; a._rd = 3; walkers.splice(i, 1); pool.push({ a, t: now }); } }
    // the pool gives citizens back to their own place once that is out of view and 30 s have passed
    for (let i = pool.length - 1; i >= 0; i--) { const p = pool[i], r = p.a._rb; if (now - p.t > 30 && (!r || ctx.unseen(r.x, r.z))) { restore(p.a); pool.splice(i, 1); } }
  }
  return { frame, stats, get pool() { return pool.length; }, get walking() { return walkers.length; } };
}

// [BLDG-B] Regional metro entrances (public/props-ext/metro-entrances.js puts each stair mouth on scene.userData.mx): citizens come up
// out of the stairs and walk off, and others walk to the mouth and go down (a passer-by within 12 m first). Same borrowing as the bus riders: the people coming up are
// crowd walkers out of view (or ones that went down earlier) and everyone gets its own place back later, so crowds do not drain.
// Rate per entrance, for the 4 entrances nearest the player within 150 m (the people borrowed are few, so they go where the player is): METRO_PEAK people a minute each way at the busiest hour, shaped by the departure curve
// (pedDensity, PED_SHARE above), at full rate only in the weekday commute hours 7 to 9 and 17:30 to 19:30 and x METRO_OFF (0.45) otherwise:
// metro trips are mostly commutes, so the metro is far quieter at noon than the street is. Estimated (no regional ridership data).
export const METRO_PEAK = 3, METRO_OFF = 0.45, METRO_NEAR = 150, METRO_MAX = 4;
export const metroRate = (h, wkEnd) => METRO_PEAK * pedDensity(h) * (!wkEnd && ((h >= 7 && h < 9) || (h >= 17.5 && h < 19.5)) ? 1 : METRO_OFF);
// opt.rate(m, ctx) -> [up, down] people a minute for one entrance (station doors after a train, createStationFlow below); default metroRate
export function createMetroFlow(opt = {}) {
  const acc = new Map(), pool = [], walkers = [], downs = [];
  const stats = { up: 0, down: 0, entrances: 0 };
  function frame(dt, now, mx, crowd, ctx) {
    const live = new Set(crowd || []);
    for (const L of [pool, walkers, downs]) for (let i = L.length - 1; i >= 0; i--) if (!live.has(L[i].a)) { restoreRb(L[i].a); L.splice(i, 1); }
    const r0 = metroRate(ctx.h, ctx.wkEnd) / 60;
    const near = (mx || []).map(m => [Math.hypot(m.mx - ctx.px, m.mz - ctx.pz), m]).filter(q => q[0] <= METRO_NEAR).sort((a, b) => a[0] - b[0]).slice(0, METRO_MAX);
    let n = 0;
    for (const [, m] of near) {
      n++;
      const k = m.x.toFixed(1) + ',' + m.z.toFixed(1), fx = -Math.sin(m.yaw), fz = -Math.cos(m.yaw);
      const hk = (Math.imul(Math.round(m.x * 10), 0x9e3779b1) ^ Math.imul(Math.round(m.z * 10), 0x85ebca6b)) >>> 0;
      // start phases hashed from the place (reproducible), each way in [0, 1)
      const t = (acc.get(k) || [(hk & 1023) / 1024, ((hk >>> 10) & 1023) / 1024])
        .map((v, i) => v + (opt.rate ? opt.rate(m, ctx)[i] / 60 : r0) * dt);
      // up: from 1.2 m inside the canopy (top of the stairs) out of the mouth, then 12 to 18 m along the pavement
      if (t[0] >= 1) {
        t[0] -= 1;
        let a = pool.shift()?.a;
        if (!a) a = (crowd || []).find(q => !q.ab && !q.st && !q._rd && !(q.wt > 0) && ctx.unseen(q.x, q.z));
        if (a) {
          saveRb(a);
          const h = (stats.up * 2654435761) >>> 0, L = 12 + (h % 7), x0 = m.mx + fx * -1.2, z0 = m.mz + fz * -1.2, x1 = m.mx + fx * 3, z1 = m.mz + fz * 3;
          const pts = [x0, z0, x1, z1, x1 + fx * L, z1 + fz * L];
          Object.assign(a, { x: x0, z: z0, y: null, pts, vi: 0, d: 1, _tv: -1, ab: 0, st: 0, wt: 0, _rd: 4, yaw: m.yaw + Math.PI });
          walkers.push({ a, t: now, end: [pts[4], pts[5]] }); stats.up++;
        }
      }
      // down: an idle passer-by within 12 m walks into the mouth (hidden 1 m inside, at the top of the stairs); with none, a borrowed
      // citizen starts 12 to 18 m out on the pavement where nobody sees it appear and walks in
      if (t[1] >= 1) {
        let a = (crowd || []).filter(q => !q.ab && !q.st && !q._rd && !(q.wt > 0) && Math.hypot(q.x - m.mx, q.z - m.mz) < 12)
          .sort((p, q) => Math.hypot(p.x - m.mx, p.z - m.mz) - Math.hypot(q.x - m.mx, q.z - m.mz))[0];
        const h = (stats.down * 2246822519 + 7) >>> 0, L = 12 + (h % 7), sx = m.mx + fx * (3 + L), sz = m.mz + fz * (3 + L);
        if (!a && ctx.unseen(sx, sz)) {
          a = pool.shift()?.a || (crowd || []).find(q => !q.ab && !q.st && !q._rd && !(q.wt > 0) && ctx.unseen(q.x, q.z));
          if (a) { saveRb(a); Object.assign(a, { x: sx, z: sz, y: null, ab: 0, wt: 0, _tv: -1, yaw: m.yaw }); }
        }
        if (a) { t[1] -= 1; saveRb(a); a._rd = 5; a.st = { x: m.mx - fx * 1, z: m.mz - fz * 1, y: m.y, yaw: m.yaw, s: 1, h: 1 }; a.wt = 25; downs.push({ a, t: now }); }
        else t[1] = Math.min(t[1], 1.5);
      }
      acc.set(k, t);
    }
    stats.entrances = n;
    for (let i = downs.length - 1; i >= 0; i--) { const d = downs[i], a = d.a; if (a.ab) { stats.down++; downs.splice(i, 1); pool.push({ a, t: now }); } else if (now - d.t > 25) { a.st = 0; a.wt = a._rb ? a._rb.wt : 0; a._rb = null; a._rd = 0; downs.splice(i, 1); } }
    for (let i = walkers.length - 1; i >= 0; i--) { const w = walkers[i], a = w.a; if (Math.hypot(a.x - w.end[0], a.z - w.end[1]) < 0.8 || now - w.t > 40) { a.ab = 1; walkers.splice(i, 1); pool.push({ a, t: now }); } }
    for (let i = pool.length - 1; i >= 0; i--) { const p = pool[i], b = p.a._rb; if (now - p.t > 30 && (!b || ctx.unseen(b.x, b.z))) { restoreRb(p.a); pool.splice(i, 1); } }
  }
  return { frame, stats, get pool() { return pool.length; }, get walking() { return walkers.length + downs.length; } };
}


// [BLDG-B] Regional KTX stations (public/props-ext/ktx-stations.js puts each station door on scene.userData.kx, with the trains that
// arrived): the metro flow at station doors, with its rate from the trains. Per door, people a minute:
//  out: STN_UP x the departure curve, plus each arrival's passengers (n, shared by the station's doors) released over STN_SPAN s,
//       most at once and tapering off (triangle);
//  in:  STN_DOWN x the departure curve (people coming for their train).
// The clock is performance.now() in seconds, the one ktx-stations.js stamps arrivals with. Estimated (no ridership data).
export const STN_UP = 0.6, STN_DOWN = 1.6, STN_SPAN = 180;
export function stationRate(m, h, now) {
  let up = STN_UP * pedDensity(h);
  for (const [t, n] of m.arr || []) { const age = now - t; if (age >= 0 && age < STN_SPAN) up += (n / (m.nd || 1)) * (2 / STN_SPAN) * (1 - age / STN_SPAN) * 60; }
  return [up, STN_DOWN * pedDensity(h)];
}
export function createStationFlow() {
  return createMetroFlow({ rate: (m, ctx) => stationRate(m, ctx.h, ctx.now ?? performance.now() / 1e3) });
}

// [BLDG-B] Regional intercity bus terminals (traffic-ext/terminals.js puts each bay on scene.userData.tb: door point on the pavement,
// travel direction, the coach standing there with left = seconds to its departure slot, arr = seconds since it came in). For the 2 bays
// nearest the player within TERM_NEAR:
//  queue: a line along the pavement from the bay door point, 0.9 m apart (ahead or behind, up to 1.4 m out: the longest run on the
//         pavement), people facing its front. 2 to 4 wait at any time in service
//         (later coaches); while a coach stands it fills to TERM_QMAX, one more every 2.5 s (else every 8 s). Joiners are idle passers-by
//         within 30 m, or citizens borrowed out of view starting 20 m back on the pavement where nobody sees them appear;
//  board: from TERM_BOARD s before the departure slot, the queue front walks to the coach door one every 1.6 s and gets on (hidden);
//         the rest move up; the coach leaves on its slot with whoever is aboard;
//  alight: when a coach comes in, 4 to 10 people step out of its door one every 1.3 s from 2 s and walk 25 m along the pavement.
// Same borrowing as the bus riders (saveRb / restoreRb), so crowds do not drain. Estimated behaviour (no ridership data).
export const TERM_NEAR = 170, TERM_MAX = 2, TERM_QMAX = 10, TERM_BOARD = 18, TERM_GAP = 0.9, TERM_HOLD = 150;
export function createTerminalFlow() {
  const Q = new Map(), pool = [], walkers = [], seenArr = new Map();
  const stats = { bays: 0, joined: 0, boarded: 0, alighted: 0, maxQueue: 0, departures: [] };
  const idle = q => !q.ab && !q.st && !q._rd && !(q.wt > 0);
  function frame(dt, now, tb, crowd, ctx) {
    const live = new Set(crowd || []);
    // (an alighting walker has no citizen until its turn: a null a is kept)
    for (const L of [pool, walkers]) for (let i = L.length - 1; i >= 0; i--) if (L[i].a && !live.has(L[i].a)) { restoreRb(L[i].a); L.splice(i, 1); }
    for (const q of Q.values()) for (let i = q.line.length - 1; i >= 0; i--) if (!live.has(q.line[i])) { restoreRb(q.line[i]); q.line.splice(i, 1); }
    const near = (tb || []).map(b => [Math.hypot(b.x - ctx.px, b.z - ctx.pz), b]).filter(v => v[0] <= TERM_NEAR).sort((a, b) => a[0] - b[0]).slice(0, TERM_MAX).map(v => v[1]);
    const nearSet = new Set(near);
    // a bay out of range gives its queue back
    for (const [b, q] of Q) if (!nearSet.has(b)) { for (const a of q.line) restoreRb(a); Q.delete(b); }
    stats.bays = near.length;
    for (const b of near) {
      let q = Q.get(b);
      if (!q) {
        // slots along the pavement from the door point: the longest run on the pavement of the lines ahead or behind, at 0 to 1.4 m out
        let slots = [];
        for (const dir of [1, -1]) for (const off of [0, 0.7, -0.7, 1.4]) {
          const run = [];
          for (let k = 0; k < TERM_QMAX; k++) { const x = b.x + b.fx * TERM_GAP * k * dir + b.rx * off, z = b.z + b.fz * TERM_GAP * k * dir + b.rz * off; if (ctx.ok && !ctx.ok(x, z)) break; run.push([x, z]); }
          if (run.length > slots.length) slots = run;
          if (slots.length >= TERM_QMAX) break;
        }
        const qd = slots.length > 1 ? Math.sign((slots[1][0] - slots[0][0]) * b.fx + (slots[1][1] - slots[0][1]) * b.fz) || 1 : 1;
        const hk = (Math.imul(Math.round(b.x), 0x9e3779b1) ^ Math.imul(Math.round(b.z), 0x85ebca6b)) >>> 0;
        Q.set(b, q = { slots, qd, line: [], t: 0, bt: 0, base: 2 + hk % 3, hk });
      }
      const yaw = Math.atan2(-b.fx * q.qd, -b.fz * q.qd), coach = b.left >= 0, cap = Math.min(q.slots.length, coach ? TERM_QMAX : q.base);
      // join
      q.t += dt;
      if (q.line.length < cap && q.t >= (coach ? 2.5 : 8)) {
        q.t = 0;
        let a = (crowd || []).filter(v => idle(v) && Math.hypot(v.x - b.x, v.z - b.z) < 30).sort((u, v) => Math.hypot(u.x - b.x, u.z - b.z) - Math.hypot(v.x - b.x, v.z - b.z))[0];
        const sx = b.x - b.fx * 20, sz = b.z - b.fz * 20;
        if (!a && ctx.unseen(sx, sz)) {
          a = pool.shift()?.a || (crowd || []).find(v => idle(v) && ctx.unseen(v.x, v.z));
          if (a) { saveRb(a); Object.assign(a, { x: sx, z: sz, y: null, ab: 0, wt: 0, _tv: -1, yaw }); }
        }
        if (a) { saveRb(a); a._rd = 6; q.line.push(a); stats.joined++; }
      }
      // board: the front walks to the coach door from TERM_BOARD s before the slot, one every 1.6 s
      const door = b.dx === b.dx ? [b.dx, b.dz] : [b.x, b.z];
      if (coach && b.left < TERM_BOARD && b.arr > 3) {
        q.bt += dt;
        const a = q.bt >= 1.6 && q.line.find(v => v._rd === 6);
        if (a) { q.bt = 0; a._rd = 7; a.st = { x: door[0], z: door[1], y: a.y, yaw: Math.atan2(-b.rx, -b.rz), s: 1, h: 1 }; a.wt = 20; }
      } else q.bt = 1.6;
      for (let i = q.line.length - 1; i >= 0; i--) {
        const a = q.line[i];
        if (a._rd === 7 && a.ab) { q.line.splice(i, 1); stats.boarded++; (q.dep ||= { n: 0 }).n++; pool.push({ a, t: now }); }
        else if (a._rd === 7 && !coach) { a._rd = 6; }
      }
      // everyone else stands in their slot (moves up as the front leaves)
      let k = 0;
      for (const a of q.line) { if (a._rd !== 6) continue; const [x, z] = q.slots[Math.min(k++, q.slots.length - 1)]; a.st = { x, z, y: a.y, yaw, s: 1 }; a.wt = 60; }
      stats.maxQueue = Math.max(stats.maxQueue, q.line.length);
      // a departure: the coach left (record who got on)
      if (q.was && !coach) { stats.departures.push(q.dep?.n | 0); if (stats.departures.length > 100) stats.departures.shift(); q.dep = null; }
      q.was = coach;
      // alight: once per coach arrival
      if (coach && b.arr >= 0) {
        const key = Math.round(now - b.arr);
        if (seenArr.get(b) !== key) {
          seenArr.set(b, key);
          const n = 4 + ((q.hk + key * 7) >>> 0) % 7;
          for (let i = 0; i < n; i++) walkers.push({ b, at: now + 2 + 1.3 * i, a: null });
        }
      }
    }
    // the alighting people: appear at the door, step onto the pavement and walk 25 m back along it
    for (let i = walkers.length - 1; i >= 0; i--) {
      const w = walkers[i];
      if (!w.a) {
        if (now < w.at) continue;
        const b = w.b; if (!nearSet.has(b)) { walkers.splice(i, 1); continue; }
        const a = pool.shift()?.a || (crowd || []).find(v => idle(v) && ctx.unseen(v.x, v.z));
        if (!a) { walkers.splice(i, 1); continue; }
        saveRb(a);
        const x0 = b.dx === b.dx ? b.dx : b.x, z0 = b.dz === b.dz ? b.dz : b.z;
        const x1 = x0 + b.rx * 2.5, z1 = z0 + b.rz * 2.5, x2 = x1 - b.fx * 25, z2 = z1 - b.fz * 25;
        Object.assign(a, { x: x0, z: z0, y: null, pts: [x0, z0, x1, z1, x2, z2], vi: 0, d: 1, _tv: -1, ab: 0, st: 0, wt: 0, _rd: 8, yaw: Math.atan2(b.rx, b.rz) });
        w.a = a; w.t = now; w.end = [x2, z2]; stats.alighted++;
        continue;
      }
      const a = w.a;
      if (Math.hypot(a.x - w.end[0], a.z - w.end[1]) < 0.8 || now - w.t > 40) { a.ab = 1; walkers.splice(i, 1); pool.push({ a, t: now }); }
    }
    // boarders are kept 150 s (not 30 s as the bus riders): the next coach in brings people off, out of this pool first
    for (let i = pool.length - 1; i >= 0; i--) { const p = pool[i], r = p.a._rb; if (now - p.t > TERM_HOLD && (!r || ctx.unseen(r.x, r.z))) { restoreRb(p.a); pool.splice(i, 1); } }
  }
  return { frame, stats, get queues() { return [...Q.values()].map(q => q.line.length); }, get places() { return [...Q.values()].map(q => q.slots.length); }, get pool() { return pool.length; }, get walking() { return walkers.filter(w => w.a).length + [...Q.values()].reduce((s, q) => s + q.line.length, 0); } };
}

// [BLDG-B] Waiting at regional bus shelters. The city shelters (src/props/bus-stops.js fitFixedStops: scene.userData.xsP, the fitted
// centre and road direction) and the compact shelters and sign poles where the city shelter did not fit (scene.userData.xsK) had no one
// waiting: a bus took on only passers-by within 14 m of its door (createBusRiders), so most calls took nobody on. For the WAIT_SH
// shelters nearest the player within WAIT_NEAR:
//  wait: waitTarget(h) people stand under the shelter (1.6 m apart along it, facing the road; by the pole for a pole-only stop):
//        WAIT_PEAK x the walking-crowd curve (pedDensity) x 0.6 to 1.4 by shelter, at most WAIT_MAX. One joins every 5 to 9 s: an idle
//        passer-by within 35 m walks over, else a citizen borrowed out of view appears 18 m along the pavement and walks in;
//  board: a regional bus standing with its front door within WAIT_DOOR of the shelter takes its riders: each waiter rides one of the
//        stop's routes (2 in 3 take this bus, by person and bus), and walks to the door one every 1.1 s while 2 s of the stop remain;
//        the bus holds its doors up to WAIT_HOLDBUS s for anyone still walking up; whoever is still out then goes back under the shelter;
//  give up: a waiter left WAIT_LONG s walks off 25 m along the pavement.
// Same borrowing as the bus riders (saveRb / restoreRb). Estimated behaviour (no ridership or stop-level demand data).
export const WAIT_NEAR = 140, WAIT_SH = 5, WAIT_MAX = 4, WAIT_PEAK = 4, WAIT_DOOR = 16, WAIT_LONG = 240, WAIT_HOLD = 60, WAIT_HOLDBUS = 8;
export const waitTarget = (h, hk, we = false) => Math.min(WAIT_MAX, Math.floor(WAIT_PEAK * pedDensity(h, we) * (0.6 + (hk % 5) * 0.2) + ((hk >>> 5) % 10) / 10));
export function createShelterWait() {
  const S = new Map(), pool = [], walkers = [], calls = new Map();
  const stats = { shelters: 0, joined: 0, boarded: 0, gaveUp: 0, maxWait: 0, calls: 0, perCall: [] };
  const idle = q => !q.ab && !q.st && !q._rd && !(q.wt > 0);
  const hash = (x, z) => (Math.imul(Math.round(x * 2), 0x9e3779b1) ^ Math.imul(Math.round(z * 2), 0x85ebca6b)) >>> 0;
  let tick = 0;
  function release(q, ctx) { for (const a of q.line) restoreRb(a); q.line.length = 0; void ctx; }
  function frame(dt, now, h, shelters, agents, crowd, ctx) {
    const live = new Set(crowd || []);
    for (const L of [pool, walkers]) for (let i = L.length - 1; i >= 0; i--) if (!live.has(L[i].a)) { restoreRb(L[i].a); L.splice(i, 1); }
    for (const q of S.values()) for (let i = q.line.length - 1; i >= 0; i--) if (!live.has(q.line[i])) { restoreRb(q.line[i]); q.line.splice(i, 1); }
    // the shelters in reach, once a second; one out of reach gives its people back once nobody sees it (or it is far)
    if ((tick -= dt) <= 0) {
      tick = 1;
      const keep = new Set();
      for (const [, s] of (shelters || []).map(s => [Math.hypot(s.x - ctx.px, s.z - ctx.pz), s]).filter(v => v[0] < WAIT_NEAR).sort((a, b) => a[0] - b[0]).slice(0, WAIT_SH)) {
        const k = Math.round(s.x) + ',' + Math.round(s.z); keep.add(k);
        if (S.has(k)) continue;
        const tl = Math.hypot(s.tx, s.tz) || 1, ux = s.tx / tl, uz = s.tz / tl, nx = -uz, nz = ux, hk = hash(s.x, s.z);
        // stand spots: along the shelter (or around the pole, 2.3 m back along the road, 0.9 m toward it), on the pavement if one is
        const base = s.k === 2 ? [[-2.3, -0.2], [-3.4, -0.2], [-1.2, -0.2], [-4.5, -0.2]] : s.k === 1 ? [[-1, -0.2], [1, -0.2], [0, 0.3], [-2.2, -0.4]] : [[-2.4, -0.3], [-0.8, -0.3], [0.8, -0.3], [2.4, -0.3]];
        const slots = base.map(([u, v]) => { for (const dv of [0, 0.5, -0.5]) { const x = s.x + ux * u + nx * (v + dv), z = s.z + uz * u + nz * (v + dv); if (!ctx.ok || ctx.ok(x, z)) return [x, z]; } return [s.x + ux * u + nx * v, s.z + uz * u + nz * v]; });
        S.set(k, { x: s.x, z: s.z, ux, uz, nx, nz, hk, slots, line: [], t: 2 + hk % 4, yaw: Math.atan2(-nx, -nz) });
      }
      for (const [k, q] of S) if (!keep.has(k) && (ctx.unseen(q.x, q.z) || Math.hypot(q.x - ctx.px, q.z - ctx.pz) > 260)) { release(q, ctx); S.delete(k); }
      stats.shelters = keep.size;
    }
    for (const q of S.values()) {
      const want = waitTarget(h, q.hk, !!ctx.we);
      if ((q.t -= dt) <= 0 && q.line.length < want) {
        q.t = 5 + (q.hk + stats.joined) % 5;
        let a = (crowd || []).filter(v => idle(v) && Math.hypot(v.x - q.x, v.z - q.z) < 35).sort((u, v) => Math.hypot(u.x - q.x, u.z - q.z) - Math.hypot(v.x - q.x, v.z - q.z))[0];
        const sd = (q.hk + stats.joined) & 1 ? 1 : -1, sx = q.x + q.ux * 18 * sd + q.nx * 0.2, sz = q.z + q.uz * 18 * sd + q.nz * 0.2;
        if (!a && ctx.unseen(sx, sz)) {
          a = pool.shift()?.a || (crowd || []).find(v => idle(v) && ctx.unseen(v.x, v.z));
          if (a) { saveRb(a); Object.assign(a, { x: sx, z: sz, y: null, ab: 0, wt: 0, _tv: -1, yaw: Math.atan2(-q.ux * sd, -q.uz * sd) }); }
        }
        if (a) { saveRb(a); a._rd = 10; a._wt0 = now; a._wh = (Math.imul(a.hs0 | 0, 0x27d4eb2d) ^ stats.joined) >>> 0; q.line.push(a); stats.joined++; }
      }
      stats.maxWait = Math.max(stats.maxWait, q.line.length);
    }
    // a regional bus standing at a shelter takes on its riders through the front door
    for (const ag of agents || []) {
      const m = ag.motion, dw = ag.isBus && ag.active && ag.edge?.kr && m[2] > 0 && ag._dw > 0;
      let c = calls.get(ag);
      if (dw && !c) {
        const fx = m[7], fz = m[8], rx = -fz, rz = fx, door = [m[4] + fx * ag.len * 0.36 + rx * 1.95, m[6] + fz * ag.len * 0.36 + rz * 1.95];
        let q = null, qd = WAIT_DOOR;
        for (const s of S.values()) { const d = Math.hypot(s.x - door[0], s.z - door[1]); if (d < qd) { qd = d; q = s; } }
        c = { q, door, yaw: Math.atan2(-rx, -rz), t: 0.6, n: 0, s: 0, h: 0, w: q ? q.line.length : 0, d: Math.round(qd), dw: Math.round(m[2]) };
        calls.set(ag, c); if (q) stats.calls++;
      }
      if (!c) continue;
      const q = c.q;
      if (dw && q) {
        if ((c.t -= dt) <= 0 && m[2] > 2) {
          const a = q.line.find(v => v._rd === 10 && ((v._wh + (ag.slot | 0) * 7) >>> 0) % 3 !== 0);
          if (a) { c.t = 1.1; c.s++; a._rd = 11; a._bus = ag; a.st = { x: c.door[0], z: c.door[1], y: a.y, yaw: c.yaw, s: 1, h: 1 }; a.wt = 20; }
        }
        let walking = 0;
        for (let i = q.line.length - 1; i >= 0; i--) { const a = q.line[i]; if (a._rd === 11 && a._bus === ag) { if (a.ab) { q.line.splice(i, 1); a._rd = 12; a._bus = null; c.n++; stats.boarded++; pool.push({ a, t: now }); } else walking++; } }
        // the driver waits for someone walking up to the door, up to WAIT_HOLDBUS s (motion m[2] = stop time left, m[3] = no new stop
        // until it runs out, kept past m[2] so the bus does not call again where it stands)
        if (walking && m[2] < 1.5 && c.h < WAIT_HOLDBUS) { c.h += 1.5 - m[2]; m[2] = 1.5; m[3] = Math.max(m[3], m[2] + 4); }
      }
      if (!dw) {
        if (q) { for (const a of q.line) if (a._rd === 11 && a._bus === ag) { a._rd = 10; a._bus = null; } stats.perCall.push([c.n, c.w, c.d, c.s, c.dw]); if (stats.perCall.length > 200) stats.perCall.shift(); }
        calls.delete(ag);
      }
    }
    // everyone waiting stands in a spot under the shelter; a long wait ends in a walk off along the pavement
    for (const q of S.values()) {
      let k = 0;
      for (let i = q.line.length - 1; i >= 0; i--) {
        const a = q.line[i];
        if (a._rd === 10 && now - a._wt0 > WAIT_LONG) {
          q.line.splice(i, 1); stats.gaveUp++;
          const sd = a._wh & 1 ? 1 : -1, x2 = a.x + q.ux * 25 * sd, z2 = a.z + q.uz * 25 * sd;
          Object.assign(a, { pts: [a.x, a.z, x2, z2], vi: 0, d: 1, _tv: -1, st: 0, wt: 0, _rd: 13 });
          walkers.push({ a, t: now, end: [x2, z2] });
        }
      }
      for (const a of q.line) { if (a._rd !== 10) continue; const [x, z] = q.slots[k++ % q.slots.length]; a.st = { x, z, y: a.y, yaw: q.yaw, s: 1 }; a.wt = 60; }
    }
    for (let i = walkers.length - 1; i >= 0; i--) { const w = walkers[i], a = w.a; if (Math.hypot(a.x - w.end[0], a.z - w.end[1]) < 0.8 || now - w.t > 30) { a.ab = 1; walkers.splice(i, 1); pool.push({ a, t: now }); } }
    for (let i = pool.length - 1; i >= 0; i--) { const p = pool[i], r = p.a._rb; if (now - p.t > WAIT_HOLD && (!r || ctx.unseen(r.x, r.z))) { restoreRb(p.a); pool.splice(i, 1); } }
  }
  return { frame, stats, get waiting() { return [...S.values()].map(q => q.line.length); }, get pool() { return pool.length; }, get walking() { return walkers.length + [...S.values()].reduce((n, q) => n + q.line.length, 0); }, get spots() { return [...S.values()]; } };
}
