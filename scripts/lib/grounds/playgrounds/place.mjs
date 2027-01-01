// Where a mapped playground lies in the game: what stands round it, its setting, and its outline without the parts that buildings, roads and rails of the game take
import { readFileSync } from 'node:fs';
import { cellOf, inPoly, railOf, segD } from '../../korea-cells.mjs';
import { area, fromSegment, inside } from '../shapes.mjs';

const CELL = 500;
const NEAR = 20;   // metres round the outline from which buildings and roads are looked at
const FAR = 400;   // and no building is longer than this
const WALL = .4;   // metres between the surface and a building or the edge of a road
const RAIL = 3;
const HOUSE = 1;   // kind of a building with flats
const BLOCK = 12;  // metres from which it is a block of an estate

/** Distance to a segment squared, for what is asked millions of times */
export function from2(u, v, a, b) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((u - a[0]) * dx + (v - a[1]) * dy) / (dx * dx + dy * dy || 1)));
  const x = a[0] + dx * t - u;
  const y = a[1] + dy * t - v;
  return x * x + y * y;
}

function* cells(x0, z0, x1, z1, of) {
  for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) yield of(i, j);
}

const boxOf = P => [0, 1].flatMap(k => [Math.min(...P.map(p => p[k])), Math.max(...P.map(p => p[k]))]);
const pairs = P => Array.from({ length: P.length / 2 }, (_, i) => [P[2 * i], P[2 * i + 1]]);

/** Buildings and lines within NEAR metres of a ring. lines: { a, b, half, kind } with kind 0 for rails */
export function around(ring) {
  const [x0, x1, z0, z1] = boxOf(ring);
  const touches = ([a, b, c, d], m) => a < x1 + m && b > x0 - m && c < z1 + m && d > z0 - m;
  const [buildings, lines] = [[], []];
  for (const c of cells(x0 - 60, z0 - 60, x1 + 60, z1 + 60, cellOf)) {
    for (const B of c.b) {
      if (Math.abs(B[0] - x0) > FAR + x1 - x0 || Math.abs(B[1] - z0) > FAR + z1 - z0) continue;
      const P = pairs(B);
      if (touches(boxOf(P), NEAR)) buildings.push(P);
    }
    for (const [half, P, kind, bridge] of c.r) {
      if (bridge) continue;
      for (let i = 0; i + 3 < P.length; i += 2) {
        const [a, b] = [[P[i], P[i + 1]], [P[i + 2], P[i + 3]]];
        if (touches(boxOf([a, b]), NEAR + half)) lines.push({ a, b, half, kind });
      }
    }
  }
  for (const list of cells(x0 - NEAR, z0 - NEAR, x1 + NEAR, z1 + NEAR, railOf)) {
    for (const [ax, az, bx, bz] of list) if (touches(boxOf([[ax, az], [bx, bz]]), NEAR)) lines.push({ a: [ax, az], b: [bx, bz], half: RAIL, kind: 0, rail: true });
  }
  return { buildings, lines };
}

/** Nothing of the game within gap metres. upTo: last class of road that counts, 9 with footpaths */
export function isClear({ buildings, lines }, x, z, gap, upTo) {
  for (const { a, b, half, kind } of lines) if (kind <= upTo && from2(x, z, a, b) < (half + gap) ** 2) return false;
  for (const P of buildings) {
    if (inside(x, z, P)) return false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (from2(x, z, P[j], P[i]) < gap * gap) return false;
  }
  return true;
}

/** The part of a ring on the side n of a line through p, the largest where there are several */
export function cut(ring, p, n) {
  const side = q => (q[0] - p[0]) * n[0] + (q[1] - p[1]) * n[1];
  const chains = []; // from one crossing to the next on the side that stays
  let open = null;
  const first = ring.findIndex((q, i) => side(q) < 0 && side(ring[(i + 1) % ring.length]) >= 0);
  if (first < 0) return side(ring[0]) >= 0 ? ring : [];
  for (let i = 0; i < ring.length; i++) {
    const [q, o] = [ring[(first + i) % ring.length], ring[(first + i + 1) % ring.length]];
    const [s, t] = [side(q), side(o)];
    if (s >= 0) open.push(q);
    if ((s >= 0) === (t >= 0)) continue;
    const k = s / (s - t);
    const x = [q[0] + (o[0] - q[0]) * k, q[1] + (o[1] - q[1]) * k];
    if (t >= 0) open = [x];
    else {
      open.push(x);
      chains.push(open);
    }
  }
  // along the line the crossings belong together two by two
  const along = q => q[0] * n[1] - q[1] * n[0];
  const ends = chains.flatMap((c, i) => [{ i, at: along(c[0]), start: true }, { i, at: along(c.at(-1)), start: false }]).sort((a, b) => a.at - b.at);
  const next = new Map();
  for (let k = 0; k < ends.length; k += 2) {
    const [a, b] = ends[k].start ? [ends[k + 1], ends[k]] : [ends[k], ends[k + 1]];
    if (a.start || !b.start) return []; // the outline crosses itself
    next.set(a.i, b.i);
  }
  let best = [];
  const seen = new Set();
  for (let i = 0; i < chains.length; i++) {
    const loop = [];
    for (let k = i; !seen.has(k); k = next.get(k)) {
      seen.add(k);
      loop.push(...chains[k]);
    }
    if (loop.length > 2 && (!best.length || Math.abs(area(loop)) > Math.abs(area(best)))) best = loop;
  }
  return best;
}

/** Places on the edge and over the inside of a ring, every step metres */
export function* placesIn(ring, step) {
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = [ring[j], ring[i]];
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (let k = 0; k < n; k++) yield [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n];
  }
  const [x0, x1, z0, z1] = boxOf(ring);
  for (let x = x0 + step / 2; x < x1; x += step) for (let z = z0 + step / 2; z < z1; z += step) if (inside(x, z, ring)) yield [x, z];
}

const unit = (a, b) => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
};

/** Lines that free a ring from what covers one of its places: [point, side that stays] */
function* cuts({ buildings, lines }, [x, z]) {
  for (const { a, b, half, kind } of lines) {
    if (kind > 6 || fromSegment(x, z, a, b) >= half + WALL * .5) continue;
    const [dx, dz] = unit(a, b);
    for (const s of [-1, 1]) yield [[a[0] - dz * s * (half + WALL), a[1] + dx * s * (half + WALL)], [-dz * s, dx * s]];
    for (const [p, s] of [[a, -1], [b, 1]]) yield [[p[0] + dx * s * (half + WALL), p[1] + dz * s * (half + WALL)], [dx * s, dz * s]];
  }
  for (const P of buildings) {
    if (!inside(x, z, P) && !P.some((p, i) => fromSegment(x, z, p, P[(i + 1) % P.length]) < WALL * .5)) continue;
    const s = area(P) > 0 ? 1 : -1;
    for (let i = 0; i < P.length; i++) {
      const [dx, dz] = unit(P[i], P[(i + 1) % P.length]);
      const n = [dz * s, -dx * s];
      yield [[P[i][0] + n[0] * WALL, P[i][1] + n[1] * WALL], n];
    }
  }
}

/** A ring cut back until nothing of the game stands on it, keeping as much as can be, or null */
export function trim(ring, all) {
  const box = boxOf(ring);
  const meets = ([a, b, c, d], m) => a < box[1] + m && b > box[0] - m && c < box[3] + m && d > box[2] - m;
  const near = { buildings: all.buildings.filter(P => meets(boxOf(P), 1)), lines: all.lines.filter(l => meets(boxOf([l.a, l.b]), l.half + 1)) };
  if (!near.buildings.length && !near.lines.length) return ring;
  let P = ring;
  for (let round = 0; round < 16; round++) {
    let hit = null;
    for (const p of placesIn(P, .8)) {
      if (isClear(near, ...p, WALL * .5, 6)) continue;
      hit = p;
      break;
    }
    if (!hit) return P;
    let best = null;
    for (const [p, n] of cuts(near, hit)) {
      if ((hit[0] - p[0]) * n[0] + (hit[1] - p[1]) * n[1] >= 0) continue; // it would leave the place in
      const Q = cut(P, p, n);
      if (Q.length > 2 && (!best || Math.abs(area(Q)) > Math.abs(area(best)))) best = Q;
    }
    if (!best || Math.abs(area(best)) > Math.abs(area(P)) - 1e-6) return null;
    P = best;
  }
  return null;
}

// ---- the setting ----

/** Grounds of schools: rectangles of the school zones without the 18 m that scripts/build-school-zones.mjs adds */
function readSchools() {
  const bytes = readFileSync(new URL('../../../../public/data/school-zones-korea.bin', import.meta.url));
  const squares = new Map();
  for (let i = 0; i < bytes.readUInt32LE(4); i++) {
    const o = 8 + i * 14;
    const [x, z] = [bytes.readInt32LE(o) / 10, bytes.readInt32LE(o + 4) / 10];
    const turn = bytes.readInt16LE(o + 8) / 100 * Math.PI / 180;
    const k = Math.floor(x / CELL) + ',' + Math.floor(z / CELL);
    if (!squares.has(k)) squares.set(k, []);
    squares.get(k).push({ x, z, c: Math.cos(turn), s: Math.sin(turn), hx: bytes.readUInt16LE(o + 10) / 10 - 18, hz: bytes.readUInt16LE(o + 12) / 10 - 18 });
  }
  return squares;
}
let schools = null;

function inSchool(x, z) {
  schools ||= readSchools();
  for (const list of cells(x - CELL / 2, z - CELL / 2, x + CELL / 2, z + CELL / 2, (i, j) => schools.get(i + ',' + j) || [])) {
    for (const q of list) {
      const [dx, dz] = [x - q.x, z - q.z];
      if (Math.abs(dx * q.c + dz * q.s) < q.hx && Math.abs(dz * q.c - dx * q.s) < q.hz) return true;
    }
  }
  return false;
}

/** 'school', 'estate' (two blocks of flats within 70 m), 'village' (fewer than 25 buildings within 200 m and none high) or 'park' for the rest. ESTIMATED from the buildings */
export function settingOf(x, z) {
  if (inSchool(x, z)) return 'school';
  let [blocks, count, high] = [0, 0, 0];
  for (const c of cells(x - 200, z - 200, x + 200, z + 200, cellOf)) {
    c.b.forEach((P, i) => {
      const d = Math.hypot(P[0] - x, P[1] - z);
      if (d > 200) return;
      const [kind, h] = c.bm[i] || [0, 0];
      count++;
      if (h >= BLOCK) high++;
      if (kind === HOUSE && h >= BLOCK && (d < 70 || inPoly(x, z, P) || P.some((_, k) => k % 2 === 0 && segD(x, z, P[k], P[k + 1], P[(k + 2) % P.length], P[(k + 3) % P.length]) < 70))) blocks++;
    });
  }
  if (blocks > 1) return 'estate';
  return count < 25 && high < 2 ? 'village' : 'park';
}
