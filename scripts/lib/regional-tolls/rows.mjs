// Toll lanes side by side make a row with one booth line, and the rows of both directions on one line make a plaza.
import { clusters, crossings, frame } from './plane.mjs';

const { abs, atan2, hypot, min, max } = Math;
// Metres: between neighbouring lanes, along the road between two booths of a slanting row, the same without surveyed booths, across the
// median, along the road between the rows of both directions, and how far from a plaza a loose piece of toll lane still belongs to it.
const LANE_GAP = 13, STEP = 14, UNMARKED = 45, MEDIAN = 32, ONE_LINE = 6.5, STRAY = 330;
const median = a => [...a].sort((p, q) => p - q)[a.length >> 1];
const heading = l => { let x = 0, z = 0; for (const q of l) { x += q.ux; z += q.uz; } const h = hypot(x, z) || 1; return [x / h, z / h]; };

// Lanes of one direction. A lane without a surveyed booth joins its neighbours by where it runs, not by where its middle is.
export function laneRows(lanes) {
  const near = (a, b) => {
    if (a.ux * b.ux + a.uz * b.uz < .94) return false;
    const dx = b.x - a.x, dz = b.z - a.z, v = abs(dx * a.ux + dz * a.uz), o = abs(-dx * a.uz + dz * a.ux);
    return v < (a.marked && b.marked ? STEP : UNMARKED) && o < LANE_GAP;
  };
  return clusters(lanes, l => [l.x, l.z], 60, near).map(row).filter(Boolean);
}
function row(lanes) {
  const [ux, uz] = heading(lanes), marked = lanes.filter(l => l.marked), on = marked.length ? marked : lanes, a = on[0];
  const v = median(on.map(l => (l.x - a.x) * ux + (l.z - a.z) * uz)), f0 = frame(a.x + ux * v, a.z + uz * v, ux, uz), at = [];
  for (const l of lanes) { const [o] = [...crossings(l.P, f0, 0)].sort((p, q) => abs(p - f0.to(l.x, l.z)[1]) - abs(q - f0.to(l.x, l.z)[1])); if (o !== undefined) at.push({ o, l }); }
  // Two ways through one booth differ only before or behind it.
  at.sort((p, q) => p.o - q.o || +q.l.marked - +p.l.marked);
  const own = at.filter((q, i) => !i || q.o - at[i - 1].o > 1.4);
  for (const q of own) q.v = q.l.marked ? (q.l.x - f0.x) * ux + (q.l.z - f0.z) * uz : 0;
  return own.length ? { f: f0, lanes: own, marked: marked.length > 0 } : null;
}

// The survey also codes short pieces before and behind a plaza as toll lanes. Without a booth of their own they are no second plaza.
export function realRows(rows) {
  const booths = rows.filter(r => r.marked);
  return rows.filter(r => r.marked || r.lanes.length > 1 && !booths.some(b => {
    const [v, o] = b.f.to(...r.f.from(0, r.lanes[0].o));
    return abs(v) < STRAY && o > b.lanes[0].o - 40 && o < b.lanes.at(-1).o + 40;
  }));
}

// One plaza per booth line: { f, lanes: [{ o, v, dir (+1 with the frame, -1 against), hipass, P }], marked }, lanes from left to right.
// o is the place across the road, v how far the booth of the lane stands before or behind the common line.
export function plazas(rows) {
  const mid = r => r.f.from(0, (r.lanes[0].o + r.lanes.at(-1).o) / 2);
  const facing = (a, b) => {
    if (a.f.ux * b.f.ux + a.f.uz * b.f.uz > -.96) return false;
    const o = b.lanes.map(l => a.f.to(...b.f.from(0, l.o))), gap = max(a.lanes[0].o, min(...o.map(q => q[1]))) - min(a.lanes.at(-1).o, max(...o.map(q => q[1])));
    return abs(o.reduce((s, q) => s + q[0], 0) / o.length) < ONE_LINE && gap < MEDIAN;
  };
  return clusters(rows, mid, 120, facing).map(group => {
    const lead = group.sort((a, b) => b.lanes.length - a.lanes.length)[0], [ux, uz] = heading(group.flatMap(r => { const s = r.f.ux * lead.f.ux + r.f.uz * lead.f.uz > 0 ? 1 : -1; return [{ ux: s * r.f.ux, uz: s * r.f.uz }]; }));
    const pts = group.flatMap(r => r.lanes.map(l => ({ ...l, at: r.f.from(l.v, l.o), dir: r.f.ux * ux + r.f.uz * uz > 0 ? 1 : -1 })));
    const cx = pts.reduce((s, p) => s + p.at[0], 0) / pts.length, cz = pts.reduce((s, p) => s + p.at[1], 0) / pts.length, f = frame(cx, cz, ux, uz);
    const lanes = pts.map(p => ({ o: f.to(...p.at)[1], v: f.to(...p.at)[0], dir: p.dir, hipass: p.l.hipass, rank: p.l.rank, route: p.l.route, marked: p.l.marked, P: p.l.P })).sort((a, b) => a.o - b.o);
    return { f, lanes, marked: group.some(r => r.marked), angle: atan2(ux, uz) };
  });
}
