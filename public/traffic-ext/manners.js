// Traffic as a conversation with the player and between drivers: who lets whom in, who flashes the headlamps, who sounds the horn and
// who says thank you with the hazard lamps. Called once a frame by public/carjack/street-traffic.js, after the traffic itself has moved.
// It never moves a car. It only lowers a speed limit (ag.ease, m/s), leans a car inside its own lane (ag.shy, m to the right), asks for
// an ordinary overtake (ag.otE, ag.otL) and lights lamps (ag.lamp: 3 hazards, 8 headlamp flash). src/traffic keeps its own checks on top
// (gaps, red lights, free lanes), so nothing here can push a car into another or over a stop line.
// All shares, distances and times are estimates of Korean driving, not measurements.
import { hypot } from '../lib/hyp.js';
import { temperOf } from './driving.js';

const { min, max, abs, sqrt, floor, sin, cos, imul, sign } = Math;
export const M = {
  near: 110,              // m, a horn is heard this far (src/traffic/street-life.js)
  act: 70,                // m, where drivers behave with the player
  hornGap: 4, hornUrgent: 2.8, // s between two horns near the player, and before one that warns of a crash
  yield: .8, yieldTaxi: .55, yieldBike: .4, // share of drivers who let somebody in
  zebra: .92, zebraBike: .4, // share who stop for somebody waiting at a crossing without lights (Road Traffic Act art. 27 (1))
  wave: .5,               // share who wave a walker across
  thanks: .85, thanksCar: .35, // share who thank the player, and one another
  free: 999,              // m/s, no limit
};
const hash = (n, k) => {
  let h = imul(n + 1, 374761393) ^ imul(k + 11, 668265263);
  h = imul(h ^ h >>> 13, 1274126177);
  return ((h ^ h >>> 16) >>> 0) / 4294967296;
};
const CAR_L = 4.8, CAR_W = 2; // the player's car, as in src/traffic (PCB)

// The core brakes at 12/s on the speed error: this limit asks for no more than dec m/s² on the way to a lower speed.
export const soft = (v, to, dec) => max(to, v - dec / 12);
// Speed to roll to a stop in d metres at a comfortable 2.2 m/s²
export const stopIn = d => d < .3 ? 0 : sqrt(4.4 * d);

// The road line of edge e at s: point and direction. Bends would otherwise look like somebody pulling across.
const _at = { x: 0, z: 0, tx: 1, tz: 0 };
export function lineAt(e, s) {
  const c = e.cumLen, p = e.pts, n = c.length;
  let i = 1;
  while (i < n - 1 && c[i] < s) i++;
  const ax = p[2 * i - 2], az = p[2 * i - 1], dx = p[2 * i] - ax, dz = p[2 * i + 1] - az, l = hypot(dx, dz) || 1, t = s - c[i - 1];
  _at.tx = dx / l; _at.tz = dz / l; _at.x = ax + _at.tx * t; _at.z = az + _at.tz * t;
  return _at;
}

// Within 2.6 m of the end of a painted crossing, or on it. p: { x, z, ux, uz, w, depth } from npc/crosswalk.js. Returns 0 no, 1 waiting, 2 on it.
export function atZebra(p, x, z, fx, fz) {
  const dx = x - p.x, dz = z - p.z, u = dx * p.ux + dz * p.uz;
  if (abs(dx * p.uz - dz * p.ux) > p.depth + .8 || abs(u) > p.w + 2.6) return 0;
  if (abs(u) < p.w - .2) return 2;
  return -sign(u) * (fx * p.ux + fz * p.uz) > .3 ? 1 : 0; // facing the other side
}

// ctx: G() the game, onWalk(x, z) on a pavement, road() the player's vehicle is a road vehicle
export function createManners({ G, onWalk = () => false, road = () => true }) {
  const near = [], asks = [], outs = [], book = new Map(), touched = new Set();
  const stat = { horns: 0, flashes: 0, thanks: 0, letIn: 0, refused: 0, waves: 0, zebra: 0, wrongWay: 0, cutOff: 0, overtakes: 0, shy: 0, carLetIn: 0, creeps: 0 };
  let t = 0, frame = 0, scan = 0, hk = globalThis.__koopHonk, hornT = -99, lights = false, lightX = NaN, lightZ = NaN, block = null, zeb = null, zebT = 0, zebIn = 0;
  // the player: place, velocity, facing, half length and width
  const pl = { x: NaN, y: 0, z: 0, vx: 0, vz: 0, v: 0, fx: 0, fz: 1, car: false, foot: false, walk: false };

  const fresh = (d, ag) => Object.assign(d, { n: ag.spawnN, f0: -9, fn: 0, hz: 0, ask: 0, askT: -9, let: -1, hold: 0, off: -9, bs: -9, bv: 0, bl: 0, be: null, crawl: 0, nudge: 0, wT: -9, cT: -9,
    shy: 0, shyT: 0, w: 0, zOn: null, zGo: 0, lane: ag.lane, e: ag.edge, lcT: 0, q: 0, ld: null, lead: 0, give: -99, hold0: 0, hn: 0, hnT: -99 });
  const of = ag => {
    let d = book.get(ag);
    if (!d) book.set(ag, d = fresh({ T: null }, ag));
    else if (d.n !== ag.spawnN) fresh(d, ag);
    return d;
  };
  const dice = (ag, k) => hash(ag.order, k + floor(t / 20)); // the same driver may think differently another time
  function flash(d, n) { if (t - d.f0 > 1.2) { d.f0 = t; d.fn = n; stat.flashes++; return true; } }

  // One horn for everybody near the player: after any horn the others keep their hands off it for a few seconds.
  function heard() { hornT = t; for (const a of near) a.honkCd = max(a.honkCd, M.hornGap + 3 * hash(a.order, floor(t))); }
  function horn(ag, long, urgent) {
    if (t - hornT < (urgent ? M.hornUrgent : M.hornGap) || ag.isBus && !urgent) return false;
    const m = ag.motion, far = hypot(m[4] - pl.x, m[6] - pl.z), g = .6 * (1 - far / 110);
    if (g < .05) return false;
    globalThis.__koopHonk = hk = { x: m[4], z: m[6], t: performance.now() }; // citizens turn their heads (npc.js)
    globalThis.__koopSfx?.cue?.('horn', long ? min(.7, g * 1.2) : g * .8, undefined, undefined, long ? { own: true, dur: 1.1 } : { own: true, rate: 1.05 });
    heard(); stat.horns++;
    ag.honkCd = 7 + 5 * hash(ag.order, floor(t));
    return true;
  }

  function look(tr) {
    near.length = asks.length = outs.length = 0;
    const ride = tr.riding, r2 = M.near * M.near;
    for (const ag of tr.agents) {
      if (!ag.active || !ag.edge || ag.sr || ag.pursuit || ag.skid || ag.condition === 0 || abs(ag.motion[5] - pl.y) > 5) continue;
      const m = ag.motion, d2 = (m[4] - pl.x) ** 2 + (m[6] - pl.z) ** 2;
      if (d2 > r2 || ride && d2 < 9) continue;
      if (!book.has(ag) && t - hornT < M.hornGap) ag.honkCd = max(ag.honkCd, M.hornGap + hornT - t + hash(ag.order, 3));
      near.push(ag);
      // wants to change lanes and has said so
      if ((ag.sig === 1 || ag.sig === 2) && ag.sigT > .6 && !ag.cv) asks.push(ag);
      // held at the mouth of a side road by a moving car
      if (ag.blockT > 2.5 && ag._who === 0 && ag.edge.el < 0 && ag._wr?.active && ag._wr.edge !== ag.edge && ag._wr.motion[1] > 1) outs.push(ag);
    }
    if (book.size > 300) for (const a of book.keys()) if (!near.includes(a)) book.delete(a);
    // Is the player held up too? Then nobody behind has a reason to hurry them.
    block = null;
    if (pl.car) for (const a of near) {
      const m = a.motion, dx = m[4] - pl.x, dz = m[6] - pl.z, al = dx * pl.fx + dz * pl.fz;
      if (al > 0 && al < 9 + a.len * .5 + pl.v * 2 && abs(dx * pl.fz - dz * pl.fx) < 1.8 && m[1] < max(1, pl.v + 1.5)) { block = a; break; }
    }
    if (!(abs(pl.x - lightX) + abs(pl.z - lightZ) < 4)) { // thousands of lights: only after a few metres
      lightX = pl.x; lightZ = pl.z; lights = false;
      for (const L of tr.graph?.lights || []) if (abs(L[0] - pl.x) < 34 && abs(L[1] - pl.z) < 34) { lights = true; break; }
    }
    // the crossing the player stands at. One with lights belongs to the lights.
    const was = zeb;
    zeb = null; zebIn = 0;
    if (pl.foot && !lights) for (const n of G().npc?.walkNets || []) for (const p of n?.bars || []) {
      if (abs(p.x - pl.x) > 40 || abs(p.z - pl.z) > 40) continue;
      const k = atZebra(p, pl.x, pl.z, pl.fx, pl.fz);
      if (k > zebIn) { zeb = p; zebIn = k; }
    }
    if (zeb !== was) zebT = t;
  }

  function player(st, dt) {
    const drive = st.mode === 'drive' && !!st.car?.pos, P = drive ? st.car.pos : st.pos;
    pl.car = drive && !st.car.raceMode && !st.car.raceLock && !st.car.wrecked && road();
    pl.foot = st.mode === 'walk' && !st.seat && !G().traffic?.riding && !st.metro;
    const dx = P.x - pl.x, dz = P.z - pl.z, far = !(abs(dx) + abs(dz) < 4), k = min(1, dt * 8);
    pl.vx = far ? 0 : pl.vx + (dx / dt - pl.vx) * k; pl.vz = far ? 0 : pl.vz + (dz / dt - pl.vz) * k;
    pl.v = hypot(pl.vx, pl.vz); pl.x = P.x; pl.y = P.y; pl.z = P.z;
    const yaw = drive ? st.car.yaw : st.yaw || 0, s = drive ? -1 : 1;
    pl.fx = s * sin(yaw); pl.fz = s * cos(yaw);
    if (!drive && pl.v > .5) { pl.fx = pl.vx / pl.v; pl.fz = pl.vz / pl.v; }
  }

  // What the driver of ag does this frame. Results in ease, shy and lamp (module variables, no garbage).
  let ease, shy;
  function drive(ag, d, m, v, dt) {
    const e = ag.edge, T = d.T;
    // the player in the frame of this driver's road
    let tx = m[7], tz = m[8], al = (pl.x - m[4]) * tx + (pl.z - m[6]) * tz, rt = -(pl.x - m[4]) * tz + (pl.z - m[6]) * tx;
    if (al > 4 && !ag.cv) {
      const s = m[0] + al, n = s <= e.L ? e : ag.nf === e && s - e.L <= ag.nx?.L ? ag.nx : null;
      if (n?.cumLen) {
        const q = lineAt(n, n === e ? s : s - e.L);
        // Round a real corner the player's place across the next road says nothing about this lane.
        if (n === e || q.tx * tx + q.tz * tz > .8) { tx = q.tx; tz = q.tz; rt = -(pl.x - q.x) * tz + (pl.z - q.z) * tx - ag.lo; }
      }
    }
    const dot = pl.fx * tx + pl.fz * tz, cr = pl.fz * tx - pl.fx * tz; // cr: nose to the right of the road
    const vA = pl.vx * tx + pl.vz * tz, vR = pl.vz * tx - pl.vx * tz, sd = rt < 0 ? -1 : 1, side = abs(rt);
    const cs = abs(dot), sn = abs(cr), pL = (cs * CAR_L + sn * CAR_W) * .5, pR = (sn * CAR_L + cs * CAR_W) * .5;
    const lim = ag.wid * .5 + pR, gap = al - ag.len * .5 - pL, closing = -sd * vR, inPath = side < lim + .35 && al > 0;

    // Oncoming on my side of the road. On a narrow road two cars pass with their sides close, the other one on my left: only a real
    // overlap counts there, and late.
    if (dot < -.8 && al > 0 && al < 70 && pl.v > 2 && vA < -1.5 && rt < lim + .3 && (rt > -1.2 || rt > .3 - lim && gap < (v + pl.v) * 1.5) && !ag.cv) {
      if ((d.ask += dt) > .3) {
        if (d.wT < t) { if (d.wT < t - 6) stat.wrongWay++; flash(d, 2); d.wT = t + 1.4 + hash(ag.order, 5); }
        if (gap < (v + pl.v) * 2.6) horn(ag, true, true);
        ease = min(ease, soft(v, stopIn(max(0, gap - 5 - pl.v * .9)), 6));
        shy = rt > .5 ? -1 : 1; d.shyT = t + 1;
      }
      return;
    }

    if (inPath && dot > .5) {
      // Cut off: the gap closed from the side a moment ago.
      if (t - d.off < .7 && v > 4 && t - d.cT > 8 && d.let !== 1 && gap < max(v * .35, (v - vA) * 1.5)) {
        d.cT = t; stat.cutOff++;
        flash(d, 3); horn(ag, true, true);
      }
      if (t - d.cT < 1.5) ease = min(ease, soft(v, max(0, vA - 1.5), 5)); // drops back to a safe distance
      d.let = -1;
      if (gap < 20) {
        if (block) { ag.honkCd = max(ag.honkCd, 1); d.crawl = max(0, d.crawl - dt); }
        else if (pl.v < .6) {
          // Standing on green (blockT is 0 on red, src/traffic): a flash first, the horn is the core's, after this driver's patience.
          if (ag._who === 3 && ag.blockT > T.patience * .3) { if (!d.nudge) { d.nudge = 1; flash(d, 1); } } else if (!ag.blockT) d.nudge = 0;
        } else {
          d.nudge = 0;
          const want = ag.maxSpeed;
          if (pl.v < want * .5 && want - pl.v > 4 && gap < v * 1.2 + 8 && e.L - m[0] > 45 && !ag.turn) d.crawl += dt; else d.crawl = max(0, d.crawl - dt * .5);
          if (d.crawl > T.patience * .7 && t - d.wT > 6) { d.wT = t; flash(d, 2); }
          if (d.crawl > T.patience && ag.otE !== e && e.L - m[0] > 60 && !ag.isBus && lanes(ag) > 1) {
            ag.otE = e; ag.otL = ag.lane > 0 ? ag.lane - 1 : 1; stat.overtakes++; d.crawl = T.patience * .5;
          }
          if (d.crawl > T.patience * 3 && horn(ag, false)) d.crawl = 0;
        }
      }
      return;
    }
    if (!inPath) d.off = t;

    // Side by side and the player drifts over
    if (dot > .7 && v > 1.5 && abs(al) < ag.len * .5 + pL + .6 && side > lim - .4) {
      const room = side - lim;
      if (room < .45 || closing > .15 && room < 1.1) {
        if (d.shyT < t) stat.shy++;
        shy = -sd; d.shyT = t + 1.2;
        if (al > -1) ease = min(ease, soft(v, max(0, vA - 1.5), 2.5)); // the one behind drops back, the one ahead just goes on
        if (room < .35 && closing > .3) horn(ag, false, true);
      }
    }

    // The player asks to come in: an angled nose or a drift towards this lane, from the next lane or from a side road
    const nose = -sd * cr, cross = dot < .5;
    const asking = al > 1 && al < 28 && side > lim && dot > -.35 && (cross ? !lights && pl.v < 3.5 && side < 7.5 && nose > .5 : side < 5.4 && (closing > .3 || pl.v < 3 && nose > .15));
    if (asking && !ag.turn) {
      if ((d.ask += dt) > .3) {
        if (t - d.askT > 6) {
          const p = ag.kind === 'taxi' ? M.yieldTaxi : ag.wid < 1.3 ? M.yieldBike : M.yield;
          // nobody stands on the brake for it
          d.let = dice(ag, 21) < p && (gap > 0 || pl.v > 3) && (pl.v > v - 2 || max(0, gap - 2) > (v - max(0, vA)) ** 2 / 6) ? 1 : 0; d.hold = 0;
          stat[d.let ? 'letIn' : 'refused']++;
          if (!d.let && !block && dice(ag, 22) < .35 && gap < 10) flash(d, 2); // no, I am coming through
        }
        d.askT = t;
        if (d.let === 1 && d.hold < 7) {
          const to = cross || pl.v < 1.5 ? stopIn(gap - 2.5) : max(0, vA + (gap - 5) * .5);
          ease = min(ease, soft(v, to, 2.8));
          if (v < .6 || !cross && gap > 2 && d.hold > .8) { if (!d.hold0) { d.hold0 = 1; flash(d, 1); } } // after you
          d.hold += dt;
        }
      }
    } else {
      d.ask = max(0, d.ask - dt * 2);
      if (t - d.askT > 1.5) d.let = -1, d.hold0 = 0;
    }

    // The other way round: this car was beside the player's lane and came in ahead of a player who made room.
    const back = -al;
    if (dot > .8 && back > 3 && back < 30) {
      if (side > 1.9 && side < 5) {
        if (t - d.bs > 1.5) { d.bv = pl.v; d.bl = ag.lane; d.be = e; }
        d.bv = max(d.bv, pl.v); d.bs = t;
      } else if (side < 1.1 && t - d.bs < 6) {
        if (d.be === e && d.bl !== ag.lane && back < 22 && (pl.v < d.bv - .7 || pl.v < 2.5) && dice(ag, 31) < M.thanks) { d.hz = t + .5; stat.thanks++; }
        d.bs = -9;
      }
    }
  }

  function foot(ag, d, m, v, dt) {
    const e = ag.edge, T = d.T, bike = ag.wid < 1.3;
    if (ag.reck) return; // has not seen anybody (carjack.js)
    let tx = m[7], tz = m[8], al = (pl.x - m[4]) * tx + (pl.z - m[6]) * tz, rt = -(pl.x - m[4]) * tz + (pl.z - m[6]) * tx;
    // A crossing without lights
    if (zeb) {
      const p = zeb, dx = p.x - m[4], dz = p.z - m[6], a = dx * tx + dz * tz, l = abs(dx * tz - dz * tx);
      if (a > 0 && a < 60 && l < p.w + 1.5 && abs(p.ux * tx + p.uz * tz) < .5) {
        const stop = a - p.depth - ag.len * .5 - 1.4;
        if (d.zOn !== p) { d.zOn = p; d.zGo = 0; d.w = 0; if (dice(ag, 41) < (bike ? M.zebraBike : M.zebra) && stop > v * v / 9) { d.zGo = 1; stat.zebra++; } }
        // Go again once the player has passed this car's path, or never set off.
        const gone = zebIn === 2 && abs(rt) > ag.wid * .5 + 1.4 && sign(rt) * (pl.vz * tx - pl.vx * tz) > .2;
        if (d.zGo === 1 && (gone || t - zebT > 12 && zebIn === 1)) d.zGo = 2;
        if (d.zGo === 1 && stop > -1.5) {
          ease = min(ease, soft(v, stopIn(stop), 5));
          if (v < .4 && stop < 4 && (d.w += dt) > .6 && !d.nudge) { d.nudge = 1; if (dice(ag, 42) < .6) flash(d, 1); }
          return;
        }
      }
    } else d.zOn = null;
    if (pl.walk || al < 0 || al > 50) { d.w = 0; d.nudge = 0; return; }
    if (al > 4 && !ag.cv && m[0] + al <= e.L) { const q = lineAt(e, m[0] + al); tx = q.tx; tz = q.tz; rt = -(pl.x - q.x) * tz + (pl.z - q.z) * tx - ag.lo; }
    const vR = pl.vz * tx - pl.vx * tz, gap = al - ag.len * .5 - .5, late = rt + vR * min(3, gap / max(v, 1)), lim = ag.wid * .5 + 1.2;
    const cross = abs(rt) < lim || abs(late) < lim || rt * late < 0;
    if (!cross) { // in the next lane: past somebody standing in the road at 20 km/h or so
      if (gap < 30 && abs(rt) < lim + 2.4) ease = min(ease, soft(v, max(5.5, stopIn(max(0, gap - 2))), 3));
      d.w = 0; d.nudge = 0; return;
    }
    if (bike) { // riders look for the way round
      shy = late > 0 ? -1 : 1; d.shyT = t + .6;
      if (gap < 25) ease = min(ease, soft(v, 4.2, 3));
      return;
    }
    if (v > .5) { ease = min(ease, soft(v, stopIn(max(0, gap - 2)), 4.5)); d.w = 0; return; }
    if (gap > 9) return;
    d.w += dt;
    if (dice(ag, 51) < M.wave) {
      if (d.w < 9) { // go ahead: stands and flashes once
        ease = 0;
        if (d.w > .7 && !d.nudge) { d.nudge = 1; flash(d, 1); stat.waves++; }
      }
    } else if (d.w < T.patience * .55) ag.honkCd = max(ag.honkCd, .2); // then the core's horn, and round the player when the other side is free
  }

  // More lanes on this road? Surveyed or mapped counts only (src/traffic/lanes.js); the core checks that the lane is free.
  const lanes = ag => ag.lane > 0 ? 2 : ag.edge.fitLanes || ag.edge.hd?.ln?.n || ag.edge.deckLanes || min(ag.edge.nl || 1, floor(ag.edge.w / (ag.edge.ow || ag.edge.sep ? 3.4 : 6.8)));

  // Drivers among themselves
  function others(ag, d, m, v) {
    const e = ag.edge;
    if (d.lane !== ag.lane || d.e !== e) { if (d.e === e) d.lcT = t; d.lane = ag.lane; d.e = e; d.ld = null; }
    // somebody made room: thank them once the car sits in its new lane
    if (d.lcT && t - d.lcT > 1.8) {
      d.lcT = 0;
      if (dice(ag, 61) < M.thanksCar) for (const o of near) {
        const g = o !== ag && o.edge === e && o.lane === ag.lane ? m[0] - o.motion[0] : 0;
        if (g > 0 && g < 16) { d.hz = t; break; }
      }
    }
    if (ag.isBus && m[2] > 0) return;
    // let a signalling car (or a bus) into this lane
    for (const b of asks) {
      if (b === ag || b.edge !== e || b.lane + (b.sig === 2 ? 1 : -1) !== ag.lane) continue;
      const g = b.motion[0] - m[0];
      if (g < 1 || g > 18) continue;
      if (t - d.lead > 9) { d.lead = t; d.give = dice(ag, 71) < (ag.kind === 'taxi' ? M.yieldTaxi : M.yield) || b.isBus ? t + 4 : -99; if (d.give > t) stat.carLetIn++; }
      if (d.give > t) ease = min(ease, soft(v, max(0, b.motion[1] - 1.5), 1.8));
      return;
    }
    // or out of a side road
    for (const b of outs) if (b._wr === ag && v < 9 && !ag.turn) {
      const g = hypot(b.motion[4] - m[4], b.motion[6] - m[6]);
      if (t - d.lead > 25 && g > 9 && g < 26) { d.lead = t; if (dice(ag, 72) < .5) { d.give = t + 3.5; flash(d, 1); stat.carLetIn++; } }
      if (d.give > t && g > 8) ease = min(ease, soft(v, 0, 2.2));
      return;
    }
    // Some stop well short in a queue and creep up later.
    const o = d.ld || ag._who === 0 && ag._wr;
    if (o && o.edge === e && o.lane === ag.lane && o.active && o.motion[1] < .2 && o.motion[2] <= 0 && !ag.cv && m[0] > ag.len * .5 + 12) {
      const g = o.motion[0] - m[0] - (o.len + ag.len) * .5, k = hash(ag.order, floor(e.id) % 97), extra = k > .45 ? .8 + 2.4 * (k - .45) : 0;
      if (extra && g > 1 && v < 2) {
        if (d.ld !== o) { d.ld = o; d.q = t + 3 + 9 * hash(ag.order, floor(t)); }
        if (g < 1.9 + extra && t < d.q) ease = 0;
        else if (t >= d.q && g < 5) { if (d.q > 0) { stat.creeps++; d.q = -1; } ease = min(ease, .6); }
        return;
      }
      // an impatient one takes the shorter queue beside
      if (v > 2 && e.L - m[0] > 45 && !ag.turn && !ag.isBus && ag.otE !== e && g < 30 && hash(ag.order, 81) < .3 && lanes(ag) > 1) {
        const to = ag.lane > 0 ? ag.lane - 1 : 1;
        if (!near.some(q => q.edge === e && q.lane === to && q.motion[0] > m[0] && q.motion[0] < o.motion[0] + 12)) { ag.otE = e; ag.otL = to; }
      }
    } else d.ld = null;
  }

  function free(ag) { ag.ease = M.free; ag.shy = ag.lamp = 0; }

  return {
    stat, near, get zebra() { return zeb && zebIn; }, get quiet() { return t - hornT; },
    update(tr, dt) {
      const st = G().st;
      if (!(dt > 0) || !st?.pos) return;
      t += dt;
      player(st, dt);
      if (st.mode === 'fly') { if (touched.size) { for (const a of touched) free(a); touched.clear(); near.length = 0; } return; }
      if (globalThis.__koopHonk !== hk) { hk = globalThis.__koopHonk; if (hk && hypot(hk.x - pl.x, hk.z - pl.z) < 100) {
        heard();
        // The same driver gives up sooner each time: 5 s, 9 s, 13 s ... instead of a horn every 5 s for minutes.
        for (const a of near) if (abs(a.motion[4] - hk.x) + abs(a.motion[6] - hk.z) < .5) { const d = of(a); d.hn = t - d.hnT < 40 ? d.hn + 1 : 0; d.hnT = t; a.honkCd += 4 * min(8, d.hn); break; }
      } }
      if ((scan -= dt) <= 0) {
        scan = .25; look(tr);
        pl.walk = pl.foot && onWalk(pl.x, pl.z);
        for (const a of touched) if (!near.includes(a)) { free(a); touched.delete(a); }
      }
      // Nobody to talk to (on the pavement, on a bus): each driver thinks every third frame.
      const every = pl.car || pl.foot && (zeb || !pl.walk) ? 1 : 3, h3 = dt * every;
      frame++;
      for (let i = 0; i < near.length; i++) {
        if (every > 1 && (i + frame) % every) continue;
        const ag = near[i], m = ag.motion;
        if (!ag.active || !ag.edge) continue;
        const d = of(ag), v = m[1];
        d.T ||= temperOf(tr.agents, ag);
        ease = M.free; shy = 0;
        if (abs(m[4] - pl.x) < M.act && abs(m[6] - pl.z) < M.act) {
          if (!(ag.swT > 0)) {
            if (!(m[2] > 0) && !ag.hl) { if (pl.car) drive(ag, d, m, v, h3); else if (pl.foot) foot(ag, d, m, v, h3); }
            if (ease === M.free) others(ag, d, m, v);
          }
        }
        if (shy) d.shy = shy; else if (d.shyT > t) shy = d.shy;
        const h = t - d.hz, f = (t - d.f0) / .3;
        const lamp = (h > 0 && h < 2 && d.hz ? 3 : 0) + (f < d.fn && f % 1 < .55 ? 8 : 0);
        if (ease !== M.free || shy || lamp) { ag.ease = ease; ag.shy = shy; ag.lamp = lamp; touched.add(ag); }
        else if (touched.delete(ag)) free(ag);
      }
    },
  };
}
