// Signalled approaches to junctions: approaches that run into each other share one signal.
import { buckets, union } from './grid.mjs';
import { isWalk } from './lamps.mjs';
import { AT_GRADE, EXPRESSWAY } from './rows.mjs';
const { hypot, abs, min, max } = Math;

const REACH = 60;     // from a stop line to where the crossing traffic passes (m)
const FACING = 60;    // between the stop lines of two opposing approaches
const STAGGER = 20;   // a crossing in two halves: the stop lines of the two directions have passed each other by this much
const ONE = 24;       // two groups this close are one signal of which a direction was not linked
const WIDE = 75;      // a stop line further than this from the middle: neighbours were strung together
const ROW = 130;      // flashing beacons of one direction this close stand in a row along a bend or a bridge, not at a junction
const WALK_GAP = 18;  // a pedestrian lamp stands this far outside the stop lines at most

// Distance to where approach a crosses the line of b, along a and along b.
function meet(a, b) {
  const det = a.ux * b.uz - a.uz * b.ux, X = b.x - a.x, Z = b.z - a.z;
  return [(X * b.uz - Z * b.ux) / det, (X * a.uz - Z * a.ux) / det];
}

function joins(a, b, k = 1) {
  const dot = a.ux * b.ux + a.uz * b.uz, X = b.x - a.x, Z = b.z - a.z, along = X * a.ux + Z * a.uz, side = abs(Z * a.ux - X * a.uz);
  if (dot > .8) return abs(along) < 15 && side < 25; // side by side: a frontage road, or a pocket behind an island
  if (dot < -.8) return along > -STAGGER && along < min(FACING * k, a.reach, b.reach) && side < 30;
  const [s, t] = meet(a, b);
  return s > -8 && t > -8 && s < min(a.reach, REACH * k) && t < min(b.reach, REACH * k);
}

const spread = J => max(...J.arms.map(a => hypot(a.x - J.x, a.z - J.z)));

// Beacons that mark a bend, a bridge or a tunnel mouth. Those of a junction stand alone in their direction, on two directions or more.
function beacons(list) {
  const at = buckets(ROW), rows = new Set(), F = list.filter(a => a.flash);
  for (const a of F) at.add(a.x, a.z, a);
  for (const a of F) for (const b of at.near(a.x, a.z, ROW)) if (b !== a && a.ux * b.ux + a.uz * b.uz > .8 && hypot(a.x - b.x, a.z - b.z) < ROW) rows.add(a);
  return a => rows.has(a) || a.lamps.some(l => l.on.road !== AT_GRADE || l.on.rank === EXPRESSWAY);
}

export function junctions(all, walks) {
  const along = beacons(all), list = all.filter(a => !(a.flash && along(a)));
  const at = buckets(80), one = union(list.length);
  list.forEach((a, i) => at.add(a.x, a.z, i));
  // Traffic that meets another stop line first belongs to the junction before it.
  for (const a of list) {
    a.reach = REACH;
    for (const j of at.near(a.x, a.z, REACH)) {
      const b = list[j], X = b.x - a.x, Z = b.z - a.z, s = X * a.ux + Z * a.uz;
      if (b !== a && a.ux * b.ux + a.uz * b.uz > .9 && s > 18 && s < a.reach && abs(Z * a.ux - X * a.uz) < 12) a.reach = s;
    }
  }
  list.forEach((a, i) => { for (const j of at.near(a.x, a.z, REACH * 1.5)) if (j > i && joins(a, list[j])) one.join(i, j); });
  const split = J => {
    if (spread(J) <= WIDE) return [J];
    const A = J.all, part = union(A.length);
    A.forEach((a, i) => A.forEach((b, j) => { if (j > i && joins(a, b, .6)) part.join(i, j); }));
    const G = part.groups();
    return G.length > 1 ? G.map(g => describe(g.map(i => A[i]))) : [J];
  };
  const out = together(one.groups().map(g => describe(g.map(i => list[i]))).flatMap(split)).filter(J => !J.flash || J.arms.length > 1 && J.r < 45);
  const near = buckets(100);
  for (const J of out) near.add(J.x, J.z, J);
  const alone = [];
  for (const w of walks) {
    if (!isWalk(w.type)) continue;
    let best = null, gap = WALK_GAP;
    for (const J of near.near(w.x, w.z, 100)) { const d = hypot(J.x - w.x, J.z - w.z) - J.r; if (d < gap) { gap = d; best = J; } }
    if (best) best.walk++; else alone.push(w);
  }
  return { list: out, alone };
}

function together(list) {
  const at = buckets(ONE), one = union(list.length);
  list.forEach((J, i) => at.add(J.x, J.z, i));
  list.forEach((J, i) => { for (const j of at.near(J.x, J.z, ONE)) if (j > i && !(J.cross && list[j].cross) && hypot(J.x - list[j].x, J.z - list[j].z) < ONE) one.join(i, j); });
  return one.groups().map(g => g.length > 1 ? describe(g.flatMap(i => list[i].all)) : list[g[0]]);
}

function describe(arms) {
  // A flashing beacon beside a full signal adds nothing to it.
  const full = arms.filter(a => !a.flash), A = full.length ? full : arms;
  let x = 0, z = 0, n = 0, cross = false;
  for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) {
    const a = A[i], b = A[j], dot = a.ux * b.ux + a.uz * b.uz;
    if (abs(dot) > .8) continue;
    const [s, t] = meet(a, b);
    if (s < -8 || t < -8 || s > REACH || t > REACH) continue;
    x += a.x + a.ux * s; z += a.z + a.uz * s; n++; cross = true;
  }
  if (!n) for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) if (A[i].ux * A[j].ux + A[i].uz * A[j].uz < -.8) { x += (A[i].x + A[j].x) / 2; z += (A[i].z + A[j].z) / 2; n++; }
  // One direction only (the other carriageway is not surveyed, or the road is one way): the crossing lies just past the line.
  if (!n) { for (const a of A) { x += a.x + a.ux * 8; z += a.z + a.uz * 8; } n = A.length; }
  x /= n; z /= n;
  return { x, z, arms: A, all: arms, cross, flash: !full.length, walk: 0, r: min(60, max(...A.map(a => hypot(a.x - x, a.z - z)))) };
}
