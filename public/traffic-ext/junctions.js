// Rules of junctions without lights: a side road car waits in front of the main lanes, slow main road cars let one in, and nobody stops
// across a road that crosses. Asked by aheadLimit() in src/traffic/index.js for every car and step. It only ever lowers the speed limit and
// names the car that is waited for (ag._wr); without this file cars drive on the core's own rules.
import { hypot as Mhypot } from '../lib/hyp.js';

const Mabs = Math.abs, Mmax = Math.max, Mmin = Math.min, Msqrt = Math.sqrt, Mfloor = Math.floor;

// Stretches [from, to] of road e that lie on a road of the list crossing it on the level without a shared junction, in order.
export function crossSpans(e, list) {
  const P = e.pts, r = [];
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (let i = 0; i < P.length; i += 2) { x0 = Mmin(x0, P[i]); x1 = Mmax(x1, P[i]); z0 = Mmin(z0, P[i + 1]); z1 = Mmax(z1, P[i + 1]); }
  for (const g of list) {
    if (g === e || g.dead || g.ys || !g.c || g.c > 2 || g.u === e.u || g.u === e.v || g.v === e.u || g.v === e.v ||
        Mabs(g.mx - e.mx) > (g.L + e.L) * .5 || Mabs(g.mz - e.mz) > (g.L + e.L) * .5) continue;
    const Q = g.pts;
    for (let j = 0; j + 3 < Q.length; j += 2) {
      const cx = Q[j], cz = Q[j + 1], sx = Q[j + 2] - cx, sz = Q[j + 3] - cz;
      if (Mmax(cx, cx + sx) < x0 || Mmin(cx, cx + sx) > x1 || Mmax(cz, cz + sz) < z0 || Mmin(cz, cz + sz) > z1) continue;
      for (let i = 0; i + 3 < P.length; i += 2) {
        const rx = P[i + 2] - P[i], rz = P[i + 3] - P[i + 1], D = rx * sz - rz * sx, l = Mhypot(rx, rz), sin = Mabs(D) / (l * Mhypot(sx, sz) || 1);
        if (!(sin > .5)) continue;
        const t = ((cx - P[i]) * sz - (cz - P[i + 1]) * sx) / D, u = ((cx - P[i]) * rz - (cz - P[i + 1]) * rx) / D;
        if (t < 0 || t > 1 || u < 0 || u > 1) continue;
        const at = e.cumLen[i / 2] + t * l, h = (g.w * .5 + .5) / sin;
        r.push([at - h, at + h]);
      }
    }
  }
  r.sort((a, b) => a[0] - b[0]);
  // The two halves of one road make one stretch.
  const o = [];
  for (const c of r) { const l = o[o.length - 1]; if (l && c[0] < l[1] + 6) l[1] = Mmax(l[1], c[1]); else o.push(c); }
  return o;
}
// Where side road e runs into road f: [last point of e at which a car's front still leaves f's lanes free, how far from the end of f that
// crossing begins (negative), side it comes from (1 right, -1 left)], or null where the two roads meet too flat to cross.
const _yl = [0, 0, 0, 0, 0, 0, 0, 0];
export function sideLine(e, f, sampleEdgeAt, laneAt) {
  const dot = Mabs(e.dx1 * f.dx1 + e.dz1 * f.dz1), P = f.pts, X = P[P.length - 2], Z = P[P.length - 1];
  const at = s => {
    _yl[0] = s; sampleEdgeAt(e, _yl, _yl);
    const x = _yl[0] - X, z = _yl[1] - Z;
    return [x * f.dx1 + z * f.dz1, z * f.dx1 - x * f.dz1];
  };
  let s = Mmax(0, e.L - 30), from = 0;
  const side = at(s)[1] > 0 ? 1 : -1, edge = laneAt(side > 0) + side * (1.65 + .95 * dot);
  if (dot > .954 || (at(s)[1] - edge) * side <= 0) return null;
  while (s < e.L && (at(s + .5)[1] - edge) * side > 0) s += .5;
  for (let q = s; q < e.L; q += 1) from = Mmin(from, at(q)[0]);
  return s > 6 && s < e.L ? [s, from - 1.5, side] : null;
}
// Seconds a side road car waits for a real gap before it takes turns, and the gap it wants to a coming car in seconds (gap acceptance 3 to 5 s, estimated).
const YIELD_PATIENCE = 8, YIELD_GAP = 3.5, LET_IN = 12;

export function createJunctions({ agents, edges, edgeBuckets, eachNear, laneCount, laneOffset, pickLane, sampleEdgeAt, turnOf }) {
  let simTime = 0;
  // sideLine() per pair of roads, worked out once.
  const yieldLines = new Map();
  function yieldLine(e, f) {
    let by = yieldLines.get(e);
    if (!by) yieldLines.set(e, by = new Map());
    let r = by.get(f);
    if (r !== undefined) return r;
    r = sideLine(e, f, sampleEdgeAt, right => laneOffset(f, right ? laneCount(f) - 1 : 0, 1.9, f.L - 1));
    by.set(f, r);
    return r;
  }
  // A car from a side road waits in front of the main road's lanes until its way through is free, instead of nosing in beside a passing bus and
  // standing there (Yeongdeungpo rotary). After YIELD_PATIENCE it takes turns with slow traffic, as drivers do in a queue (estimated).
  function yieldToMain(ag, sp) {
    const e = ag.edge, m = ag.motion, nx = ag.nx, front = m[0] + ag.len * .5;
    if (!nx || !e.ow || !(e.el < 0) || e.ring || nx.ring || e.ys || nx.ys || e.kr || e.laneRoutes || ag.nf !== e || ag.cv || ag.sr || !ag.turn || e.L - front > 30) return sp;
    let to = -1, wait = null, full = null, line = 0;
    const patient = !(simTime - ag.yT < 1 && simTime - ag.yS > YIELD_PATIENCE);
    for (const o of agents) {
      const g = o.edge, q = o.motion;
      if (!o.active || !g || o === ag || g === e || o.parked) continue;
      const f = g.v === e.v ? g : g === nx ? null : o.nx?.v === e.v && o.nf === g ? o.nx : 0;
      if (f === 0 || Mabs(q[5] - m[5]) > 3) continue;
      if (to < 0) to = pickLane(ag, nx, 1);
      if (!f) { // the way out: our whole car has to fit behind the last one, or we would stand across the lane
        if (patient && o.lane === to && q[1] < 2 && q[0] - o.len * .5 < ag.len + 1) full = o;
        continue;
      }
      if (f === e || !(f.el < 0) || g === f && o.nx !== nx || turnOf(f, nx)) continue;
      const Y = yieldLine(e, f);
      if (!Y || front > Y[0] + .8) continue; // already in: goes on (joinTurn)
      line = Y[0];
      const lane = g === f ? pickLane(o, nx, 1) : -1;
      if (lane >= 0 && (lane - to) * Y[2] < 0) continue; // keeps to a lane we do not cross
      const gap = Y[1] + (g === f ? 0 : f.L) + g.L - q[0] - o.len * .5, v = q[1];
      if (gap < 0 || (patient || v > 3 || gap < 2 + v * v * .2) && v > .5 && gap < v * YIELD_GAP) wait = o;
    }
    wait ||= full;
    if (!wait || !line || m[1] * m[1] * .12 > line - front + 1) return sp; // too late to stop: goes on
    const cap = Msqrt(4 * Mmax(0, line - front));
    if (cap < sp) { sp = cap; if (cap < .5) { 
      if (simTime - ag.yT > 1 || simTime - ag.yS > YIELD_PATIENCE + LET_IN) ag.yS = simTime;
      ag.yT = simTime;
      if (!patient) asking.set(e.v, ag);
    } ag._wr = wait; }
    return sp;
  }
  // The other half: a car on the main road that is slow enough lets one waiting car in, at most LET_IN seconds long.
  const asking = new Map(); // junction to the side road car that has waited long enough
  function letIn(ag, sp) {
    const e = ag.edge, w = asking.get(e?.v);
    if (!w || w === ag) return sp;
    if (simTime - w.yT > .5 || w.edge?.v !== e.v || !(simTime - w.yS > YIELD_PATIENCE)) { asking.delete(e.v); return sp; }
    if (ag.nx !== w.nx || w.edge === e || ag.nf !== e || ag.cv || ag.sr || !(e.el < 0) || turnOf(e, ag.nx)) return sp;
    const Y = yieldLine(w.edge, e), v = ag.motion[1];
    if (!Y || (pickLane(ag, ag.nx, 1) - pickLane(w, w.nx, 1)) * Y[2] < 0) return sp;
    const gap = e.L + Y[1] - ag.motion[0] - ag.len * .5;
    if (gap < 0 || gap > 15 || v * v * .25 > gap) return sp;
    const cap = Msqrt(4 * Mmax(0, gap - .5));
    if (cap < sp) { sp = cap; ag._wr = w; }
    return sp;
  }
  // Roads that cross on the level without a junction in the graph: [from, to] stretches of e that lie on such a road, found once per road.
  const crossed = new WeakMap(), NONE = [];
  function crossings(e) {
    let r = crossed.get(e);
    if (r) return r;
    r = NONE;
    if (e.c && !e.ys && !e.ring && !e.kr) {
      const by = [];
      eachNear(edgeBuckets, Mfloor(e.mx / 250), Mfloor(e.mz / 250), id => by.push(edges[id]), 2);
      r = crossSpans(e, by);
    }
    crossed.set(e, r);
    return r;
  }
  // Do not block the crossing: nobody drives onto a road that crosses while the queue beyond leaves no room for the whole car (Road Traffic
  // Act article 25). At Yeongdeungpo rotary a coach stood across it and closed the circle of waiting cars.
  function keepClear(ag, sp) {
    const e = ag.edge, nx = ag.nf === e ? ag.nx : null, m = ag.motion, front = m[0] + ag.len * .5;
    if (!e || ag.sr || ag.pursuit) return sp;
    const near = e.L - front < 35 && nx && !ag.turn ? crossings(nx) : NONE;
    for (let k = 0; k < 2; k++) {
      const off = k ? e.L : 0;
      for (const c of k ? near : crossings(e)) {
        const from = c[0] + off - 1, to = c[1] + off;
        if (front > from + .8 || from - front > 35 || m[1] * m[1] * .12 > from - front + 1) continue;
        let last = null, rear = to + ag.len + 1.5;
        const lane = nx ? pickLane(ag, nx, 1) : -1;
        for (const o of agents) {
          const q = o.motion, g = o.edge;
          if (!o.active || o === ag || !g || g !== e && g !== nx || q[1] > 1.5) continue;
          const b = q[0] - o.len * .5 + (g === e ? 0 : e.L);
          if (b < rear && b + o.len > from + 1 && b > front && o.lane === (g === e ? ag.lane : lane)) { rear = b; last = o; }
        }
        if (!last) continue;
        const cap = Msqrt(4 * Mmax(0, from - front));
        if (cap < sp) { sp = cap; ag._wr = last; }
      }
    }
    return sp;
  }
  return (ag, sp, now) => {
    simTime = now;
    sp = yieldToMain(ag, sp);
    if (asking.size) sp = letIn(ag, sp);
    return keepClear(ag, sp);
  };
}
