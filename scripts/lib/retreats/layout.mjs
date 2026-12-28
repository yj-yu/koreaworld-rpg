// How a retreat is set out: which pieces it gets and where they are looked for. Facilities come from the lists in data/retreats, numbers of pieces from the
// documented size where there is one. ESTIMATED: every single spot. It is the nearest free ground of its kind, not a survey.
import { buildings, createGround } from './ground.mjs';

const WIDE_ROAD = 4.6; // half width; nobody builds a wooden gate over a road wider than that
const LANE = 2.2;      // half width of a forest road that can be shut with a bar
const VILLAGE = 9;     // buildings within 200 m: the map already shows the houses of the place

/** Gate over the approach, booth and board beside it, a barrier on a lane further in */
function entrance(g, x, z, { gate, booth }) {
  const roads = g.roads(x, z, 160);
  const out = [];
  const over = gate && roads.find(r => r.half <= WIDE_ROAD && r.half >= 1.4);
  if (over) out.push(g.take('gate', over.x, over.z, over.yaw, over.half + 1.6));
  const [ax, az] = over ? [over.x, over.z] : [x, z];
  if (booth) out.push(...g.spread('booth', 1, ax, az, 3, 45));
  out.push(...g.spread('board', 1, ax, az, 3, 45));
  const lane = roads.find(r => r.half <= LANE && r.c >= 4 && Math.hypot(r.x - ax, r.z - az) > 45);
  if (gate && lane) out.push(g.take('barrier', lane.x, lane.z, lane.yaw, lane.half + 1));
  return { out, at: [ax, az] };
}

export function forest(f, keep) {
  const g = createGround(f.x, f.z, { keep });
  const has = letter => f.facilities.includes(letter);
  const houses = buildings(f.x, f.z, 200).length;
  const { out, at } = entrance(g, f.x, f.z, { gate: true, booth: true });
  if (has('l') && houses < VILLAGE) out.push(...g.spread('lodge', 1, ...at, 25, 140));
  if (has('c')) out.push(...g.spread('cabin', Math.max(0, VILLAGE - houses) && 5, ...at, 25, 190));
  if (has('w')) out.push(...g.spread('play', 1, ...at, 20, 170));
  if (has('d') || has('a')) {
    out.push(...g.spread('kitchen', 1, ...at, 30, 150));
    const [cx, cz] = out.at(-1)?.role === 'kitchen' ? [out.at(-1).x, out.at(-1).z] : at;
    out.push(...g.spread('deck', 8, cx, cz, 8, 60, g.wood), ...g.spread('bins', 1, cx, cz, 5, 40));
  }
  if (f.trees) out.push(...g.spread('stand', 4, ...at, 16, 150));
  return out;
}

/** Rows of pitches: a lattice turned with the nearest road, the squares next to the middle first */
function* pitches(g, count, cx, cz, yaw) {
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  const [across, along] = [10, 11.5]; // metres: the usual pitch is 8 by 8 to 10 by 10 m
  const squares = [];
  for (let i = -12; i <= 12; i++) for (let j = -12; j <= 12; j++) squares.push([i * across, j * along + (i & 1) * 2]);
  squares.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
  let left = count;
  for (const [u, v] of squares) {
    if (!left) return;
    const [x, z] = [Math.round(cx + c * u + s * v), Math.round(cz - s * u + c * v)];
    if (!g.fits(x, z, 4.5)) continue;
    left--;
    yield g.take('pitch', x, z, yaw + (left % 2 ? 0 : Math.PI));
  }
}

const MOST = 26; // pitches that are drawn; a bigger site shows this many next to its middle

export function camp(p, keep) {
  const g = createGround(p.x, p.z, { keep });
  const { out, at } = entrance(g, p.x, p.z, { gate: false, booth: true });
  out.push(...g.spread('kitchen', 1, ...at, 12, 90));
  const [cx, cz] = out.at(-1).role === 'kitchen' ? [out.at(-1).x, out.at(-1).z] : at;
  out.push(...g.spread('bins', 1, cx, cz, 5, 40));
  out.push(...g.spread('van', Math.min(4, p.caravans || 0), cx, cz, 25, 120));
  out.push(...pitches(g, Math.min(MOST, p.pitches || 18), cx, cz, g.toRoad(cx, cz, 120) ?? 0));
  return out;
}

const BIG = 420; // square metres: a bath house or hotel, not a home

export function spring(p, keep) {
  const g = createGround(p.x, p.z, { keep });
  const out = [];
  if (p.foot) {
    out.push(...g.spread('bath', p.foot === 'park' ? 3 : p.foot === 'path' ? 2 : 1, p.x, p.z, 0, 110));
  }
  const [cx, cz] = out[0] ? [out[0].x, out[0].z] : [p.x, p.z];
  out.push(...g.spread('board', 1, cx, cz, 4, 70), ...g.spread('mark', 1, cx, cz, 10, 90));
  const holes = [];
  for (const road of g.roads(p.x, p.z, 170)) {
    const [x, z] = [(road.ax + road.bx) / 2, (road.az + road.bz) / 2];
    if (holes.length < 6 && road.c < 6 && holes.every(h => Math.hypot(h.x - x, h.z - z) > 34)) holes.push(g.take('drain', x, z, road.yaw));
  }
  const roofs = buildings(p.x, p.z, 260).filter(b => b.area > BIG && b.high >= 6).sort((a, b) => b.area - a.area).slice(0, 4);
  return [...out, ...holes, ...roofs.map(b => ({ role: 'vent', x: Math.round(b.x), z: Math.round(b.z), yaw: 0, high: b.high, r: .5 }))];
}

/** Stands along a line from the first to the second point, or round the only one */
export function grove(p, keep) {
  const g = createGround(p.x, p.z, { keep });
  const out = [];
  if (!p.to) return [...g.spread('stand', 8, p.x, p.z, 14, 130), ...g.spread('board', 1, p.x, p.z, 4, 60)];
  const long = Math.hypot(p.to[0] - p.from[0], p.to[1] - p.from[1]);
  for (let d = 0; d <= long; d += 45) {
    const [x, z] = [0, 1].map(k => p.from[k] + (p.to[k] - p.from[k]) * d / long);
    out.push(...g.spread('stand', 1, x, z, 3, 40));
  }
  out.push(...g.spread('board', 1, ...p.from, 4, 60));
  return out;
}
