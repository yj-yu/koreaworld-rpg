// Steering for the surveyed circles outside Seoul. The graph still handles
// yielding, stop positions and route choices. Fit a curve once per turn.
//
// Use local metres for the fit. The dimensions come from the traffic pack.
// The run-up distances, steering limits and margins are driving estimates.
const { abs, max, min, sqrt } = Math;
const STEPS = 24;
const BASE = [.3, .65, 1], EXTRA = [.15, .22, .45, .8, 1.2];

// Uniform curve parameters give very uneven speeds. Accumulate chord
// lengths and allow time for the ends of the body to swing around a bend.
function measure(c, radius) {
  const vx = c[2] - c[0], vz = c[3] - c[1], dx = c[4] - c[0], dz = c[5] - c[1];
  const s = c.distances = new Float32Array(STEPS + 1);
  const h = 1 / (sqrt(vx*vx + vz*vz) || 1);
  let x0 = 0, z0 = 0, tx = vx*h, tz = vz*h;
  for (let i = 1; i <= STEPS; i++) {
    const t = i / STEPS, u = t*2*(1-t), k = t*(2-3*t);
    const x = u*(vx + t*c[9]) + t*t*dx, z = u*(vz + t*c[10]) + t*t*dz;
    const a = (1-2*t)*vx + t*dx + k*c[9], b = (1-2*t)*vz + t*dz + k*c[10];
    const inv = 1 / (sqrt(a*a + b*b) || 1), ex = a*inv, ez = b*inv;
    s[i] = s[i-1] + sqrt(max((x-x0)**2 + (z-z0)**2, radius*radius*((tx-ex)**2 + (tz-ez)**2)));
    tx = ex; tz = ez; x0 = x; z0 = z;
  }
  return c;
}

// Ease the difference between the driven length and the graph distance in
// the middle. Keep the same speed as the straight at entry and exit where possible.
export function ringTime(s, span, t) {
  const length = s[STEPS], d = t*length + min(span - length, length*.4)*t*(1-t)*(1-2*t);
  let i = 1;
  while (i < STEPS && s[i] < d) i++;
  return (i-1 + (d-s[i-1]) / (s[i]-s[i-1] || 1)) / STEPS;
}

// The last metres of an approach can bend sharply. Extending the last
// tangent misses that bend and can put the back of a bus on the pavement.
function ribbon(e, end, site) {
  if (e.ring) return null;
  const a = [], p = e.pts, dir = end ? -2 : 2;
  let i = end ? p.length - 2 : 0, length = 0;
  for (; i + dir >= 0 && i + dir < p.length && length < 25; i += dir) {
    const dx = p[i+dir] - p[i], dz = p[i+dir+1] - p[i+1], d = dx*dx + dz*dz;
    if (d < 1e-6) continue;
    a.push(p[i] - site.x, p[i+1] - site.z, dx, dz, 1/d);
    length += sqrt(d);
  }
  return a;
}

function beyond(d, road, width, x, z) {
  if (d <= 0 || !road) return d;
  let best = (d+width)**2;
  for (let i = 0; i < road.length; i += 5) {
    const a = x-road[i], b = z-road[i+1], u = road[i+2], v = road[i+3];
    const t = max(0, min(1, (a*u+b*v)*road[i+4]));
    best = min(best, (a-t*u)**2 + (b-t*v)**2);
  }
  return sqrt(best) - width;
}

// Rank cubics with the same end positions and tangents. Include the
// endpoints themselves, where the curvature can be the greatest.
function scoreTurn(ax, az, tx, tz, bx, bz, dx, dz, island, outer, l, w, incoming, inW, outgoing, outW) {
  function distance(x, z) {
    const d = beyond(sqrt(x*x + z*z) - outer, incoming, inW, x, z);
    return beyond(d, outgoing, outW, x, z);
  }
  const offX = bx-ax, offZ = bz-az;
  return (h, j) => {
    const cx = tx*h, cz = tz*h, ex = offX-dx*j-cx, ez = offZ-dz*j-cz;
    let gap = Infinity, bend = 0, off = 0, center = 0, ux0 = tx, uz0 = tz, flip = 0;
    for (let i = 0; i <= 12; i++) {
      const t = i/12, u = 1-t, k = t*(2-3*t);
      const x = ax+2*t*u*(cx+t*ex)+t*t*offX, z = az+2*t*u*(cz+t*ez)+t*t*offZ;
      const vx = u*cx+t*(offX-cx)+k*ex, vz = u*cz+t*(offZ-cz)+k*ez;
      const d = sqrt(vx*vx + vz*vz) || 1e-6;
      // Closest point of the oriented body to the centre of the island.
      const end = max(0, abs(x*vx+z*vz)/d-l), side = max(0, abs(x*vz-z*vx)/d-w);
      gap = min(gap, end*end + side*side);
      const dk = 2-6*t;
      bend = max(bend, abs(vx*(offZ-2*cz+dk*ez)-vz*(offX-2*cx+dk*ex))/(2*d*d*d));
      flip = max(flip, 1-(ux0*vx + uz0*vz)/d);
      ux0 = vx/d; uz0 = vz/d;
      const ux = ux0*l, uz = uz0*l, wx = -uz0*w, wz = ux0*w;
      off = max(off, distance(x+ux+wx,z+uz+wz), distance(x+ux-wx,z+uz-wz),
        distance(x-ux+wx,z-uz+wz), distance(x-ux-wx,z-uz-wz));
      center = max(center, distance(x,z));
    }
    // A near strike is more costly than losing part of the 45 cm allowance
    // for delayed body yaw. Keep the centre on the road and avoid folds.
    const clear = sqrt(gap) - island;
    return max(0,.45-clear)*50 + max(0,.1-clear)*220 + max(0,off-.1)*1.6 + max(0,off-1.5)*12 +
      center*60 + 50*max(0,flip-.2) + min(18,bend*(l+1)) + max(0,min(3,bend)-.6)*5;
  };
}

export function ringTurn(a, e, n, laneP, p, pickLane, laneCount, dt, split = false) {
  const m = a.motion, left = e.L - m[0], run = min(17, a.len*.7 + 9);
  if (left >= run) return null;
  const next = a.n2e === n && a.n2 && !a.n2.ys && a.n2.u === n.v && a.n2;
  const arm = min(run, 6.1 + a.len*.2);
  const entering = !e.ring, early = e.ring && n.ring;
  if (early && (!next || next.ring || n.L > run - 1)) return null;
  // Where the first exit is very close, the two turns would overlap.
  // Use one curve over the short arc, still traversing both graph nodes.
  const across = !split && entering && next && !next.ring && n.L < run*2.24 && n.L < 2.31*n.ring;
  const mid = e.ring ? e : n, site = mid.circle;

  // On a skew approach the outside lane can reach the island a bus
  // length before the centre line. Intersect that lane with a larger circle.
  function reach(edge, lane, from, offset) {
    laneP(a, edge, from ? edge.L : 0, lane, offset);
    const x = p[6]-site.x, z = p[7]-site.z;
    const along = (x*p[2] + z*p[3]) * (from ? 1 : -1), side = x*p[3]-z*p[2];
    const r = mid.ring + arm*.8;
    return min(run, max(arm, along + sqrt(max(0, r*r - side*side))));
  }
  const before = early ? min(run - n.L, e.L*.85) :
    min(e.ring ? run : reach(e, a.lane, true, a.lo), e.L * (e.ring ? .94 : .92));
  if (left >= before) return null;
  const start = min(before, left + m[1]*dt);
  if (start <= .2) return null;

  const take = next?.ring ? min(run, (n.L + next.L)*.5) : run;
  const more = entering && next?.ring && n.L < take - 1;
  const out = across || early || more ? next : n;
  const lane = out === n ? pickLane(a, n, 1) : laneCount(out) - 1;
  // Reserve room to steer out if the next arc is shorter than the arm.
  let end;
  if (!out.ring) end = min(reach(out, lane, false), out.L*.92);
  else if (more) end = min(take - n.L, out.L*.6);
  else if (!next?.ring) end = min(take, n.L*.48);
  else end = min(take, n.L * (next.L < arm && n.L > 1.5*arm ? .56 : .93));
  laneP(a, e, e.L - start, a.lane, a.lo);
  const ax = p[6], az = p[7], tx = p[2], tz = p[3];
  const incoming = ribbon(e, true, site), outgoing = ribbon(out, false, site);
  function fit(end) {
    laneP(a, out, end, lane);
    const qx = p[6], qz = p[7], dx = p[2], dz = p[3];
    // Two adjacent narrow arms can reverse direction within a few metres.
    // The chord alone then provides almost no steering room.
    const length = max(Math.hypot(qx-ax,qz-az), across ? (start + end)*.5 : 0);
    let h = length / 3;
    if (across) {
      laneP(a, n, n.L*.5, pickLane(a, n, 1));
      const rx = -p[3], rz = p[2], den = (tx-dx)*rx + (tz-dz)*rz;
      const target = (p[6]-(ax+qx)*.5)*rx + (p[7]-(az+qz)*.5)*rz + a.len*.125;
      h = den < -.1 ? max(length*.25, min(length*1.25, 4*target/den)) : length*.5;
    }
    const score = scoreTurn(ax-site.x, az-site.z, tx, tz, qx-site.x, qz-site.z, dx, dz,
      site.inner, site.inner+mid.w, a.len*.5, a.wid*.5, incoming, e.w*.5, outgoing, out.w*.5);
    let j = h, cost = score(h, j);
    if (cost > .18) {
      const alt = score(start, end);
      if (alt < cost) { h = start; j = end; cost = alt; }
    }
    // Bounded search over the two tangent lengths. A straight or gentle
    // turn normally needs only the first candidate.
    if (cost > .28 && length > .01) {
      const consider = (u, v) => {
        const rank = score(length*u, length*v) + .055*(u+v);
        if (rank < cost) { h = length*u; j = length*v; cost = rank; }
      };
      for (const u of BASE) for (const v of BASE) consider(u, v);
      if (cost > 12) for (const u of EXTRA) for (const v of EXTRA) consider(u, v);
      for (let step = .175; step > .04; step *= .5) {
        const u = h/length, v = j/length;
        consider(u+step, v);
        if (u > step+.1) consider(u-step, v);
        consider(u, v+step);
        if (v > step+.1) consider(u, v-step);
      }
    }
    const cx = ax + tx*h, cz = az + tz*h;
    return { cost, dot: tx*dx + tz*dz, curve: [ax, az, cx, cz, qx, qz, start, 0, 1,
      qx-dx*j-cx, qz-dz*j-cz, 0, 0, end, out === n ? 0 : n.L] };
  }

  let best = fit(end);
  if (across && best.cost > 18 && (n.L > n.ring*1.72 || best.dot > .85))
    return ringTurn(a, e, n, laneP, p, pickLane, laneCount, dt, true);
  // Only a tight turn needs more room, or a shorter transition that
  // straightens the bus before the outer edge of the next bend.
  if (best.cost > 8) {
    for (const k of [.75, 1.3]) {
      const option = fit(min(out.L*.96, end*k));
      if (option.cost < best.cost) best = option;
    }
  }
  return measure(best.curve, max(3, a.len*.5));
}
