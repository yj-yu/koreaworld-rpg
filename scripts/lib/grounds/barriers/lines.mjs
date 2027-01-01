// From the mapped barriers to clean lines: { points, wide (metres, only of thin areas), items (kind and tags) }.
import { readFileSync } from 'node:fs';
import { area, lengthOf } from '../shapes.mjs';

const JOIN = .3;       // metres between two ends that are the same place
// metres up to which an area is the body of the thing itself and not a place with it all round
const THIN = { hedge: 6, city_wall: 6, wall: 3, retaining_wall: 3 };
const AREAS = new URL('../../../../data/grounds/barrier-areas.json', import.meta.url);

const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

export const areaIds = () => new Set(JSON.parse(readFileSync(AREAS)).areas);

const clean = P => P.filter((p, i) => !i || gap(p, P[i - 1]) > .05);

/** The place at a share of the length of a line */
export function along(P, share) {
  let left = share * lengthOf(P);
  for (let i = 1; i < P.length; i++) {
    const l = gap(P[i], P[i - 1]);
    if (left <= l || i === P.length - 1) {
      const t = l ? Math.min(1, left / l) : 0;
      return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t];
    }
    left -= l;
  }
  return P[0];
}

/** The line in the middle of a thin ring: its two short ends are the pair of edges that parts the outline most evenly */
export function middleOf(ring, width) {
  const n = ring.length;
  const at = i => ring[(i + n) % n];
  let best = null;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (gap(at(i), at(i + 1)) > 2 * width || gap(at(j), at(j + 1)) > 2 * width) continue;
      const one = Array.from({ length: j - i }, (_, k) => at(i + 1 + k));
      const two = Array.from({ length: n - (j - i) }, (_, k) => at(i - k));
      const uneven = Math.abs(lengthOf(one) - lengthOf(two));
      if (one.length > 1 && two.length > 1 && (!best || uneven < best.uneven)) best = { uneven, one, two };
    }
  }
  if (!best) return null;
  const long = Math.max(lengthOf(best.one), lengthOf(best.two));
  if (long < 3 * width || best.uneven > .35 * long) return null;
  const steps = Math.max(1, Math.ceil(long / 3));
  return Array.from({ length: steps + 1 }, (_, i) => {
    const [a, b] = [along(best.one, i / steps), along(best.two, i / steps)];
    return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  });
}

function shapeOf(item, areas) {
  const P = clean(item.points);
  if (!areas.has(item.id.split('/')[0])) return { points: P };
  const ring = gap(P[0], P.at(-1)) > .05 ? P : P.slice(0, -1);
  const round = [...ring, ring[0]];
  const wide = 2 * Math.abs(area(ring)) / lengthOf(round);
  const middle = wide < (THIN[item.kind] || 1) ? middleOf(ring, wide * 1.15) : null;
  if (middle) return { points: middle, wide: Math.max(.2, Math.min(item.kind === 'hedge' ? 2.5 : 2, wide)) };
  return { points: round };
}

/** Lines of one kind with the same tags that go on from one another become one. Where three meet nothing is joined */
export function join(lines) {
  const ends = new Map();
  const near = p => {
    const [i, j] = p.map(v => Math.floor(v / 5));
    return [-1, 0, 1].flatMap(a => [-1, 0, 1].flatMap(b => ends.get(`${i + a},${j + b}`) || [])).filter(e => gap(e.p, p) < JOIN);
  };
  for (const line of lines) {
    if (gap(line.points[0], line.points.at(-1)) < JOIN) continue; // a ring
    for (const last of [false, true]) {
      const p = line.points.at(last ? -1 : 0);
      const k = p.map(v => Math.floor(v / 5)).join();
      if (!ends.has(k)) ends.set(k, []);
      ends.get(k).push({ line, last, p });
    }
  }
  const used = new Set();
  const next = (line, last) => {
    const met = near(line.points.at(last ? -1 : 0));
    if (met.length !== 2) return null;
    const other = met.find(e => e.line !== line);
    return other && other.line.like === line.like && !used.has(other.line) ? other : null;
  };
  const out = [];
  for (const start of lines) {
    if (used.has(start)) continue;
    used.add(start);
    let points = [...start.points];
    for (const forward of [true, false]) {
      let [line, last] = [start, forward];
      for (let n = next(line, last); n; n = next(line, last)) {
        used.add(n.line);
        const more = n.last ? [...n.line.points].reverse() : n.line.points;
        points = forward ? [...points, ...more.slice(1)] : [...[...more].reverse().slice(0, -1), ...points];
        [line, last] = [n.line, !n.last];
      }
    }
    out.push({ ...start, points });
  }
  return out;
}

export function linesOf(items, areas = areaIds()) {
  const all = items.map(item => {
    const { points, wide } = shapeOf(item, areas);
    return { id: item.id, kind: item.kind, tags: item.tags, like: item.kind + JSON.stringify(Object.entries(item.tags).sort()) + (wide || ''), points, wide };
  });
  return join(all.filter(l => l.points.length > 1 && lengthOf(l.points) >= 1));
}
