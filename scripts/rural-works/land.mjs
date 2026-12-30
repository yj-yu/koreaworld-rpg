// The ground round a bus stop as a picture of 2 m squares: what is taken by roads, buildings, railways, water, parked cars and village things, and what is the
// yard of a works. Rectangles are laid into it and the best one is kept.
import { cellOf, inPoly, railOf, segD } from '../lib/korea-cells.mjs';
import { lcAt } from '../lib/korea-landcover.mjs';
import { pavement, standing } from '../lib/country/town-ground.mjs';
import { otherUse } from './satellite.mjs';

const CELL = 2;
const [HOUSE, FLATS, PUBLIC] = [2, 1, 4];
/** Metres a yard keeps from a building by its kind: the ground round homes and schools belongs to them. ESTIMATED */
const ROOM = { [HOUSE]: 12, [FLATS]: 25, [PUBLIC]: 20 };
const BUILDING = 3;
const VERGE = 1;
const TRACK = 7;
const [BUILT, GRASS, SOIL] = [0, 2, 12]; // land cover a works can stand on: no wood, field, marsh or water

function* cells(x, z, r) {
  for (let tx = Math.floor((x - r) / 500); tx <= Math.floor((x + r) / 500); tx++) {
    for (let tz = Math.floor((z - r) / 500); tz <= Math.floor((z + r) / 500); tz++) yield [cellOf(tx, tz), tx, tz];
  }
}

/** Buildings within r metres of a place: { P, kind, h } */
export function* buildings(x, z, r) {
  for (const [c] of cells(x, z, r)) {
    for (let i = 0; i < c.b.length; i++) if (Math.hypot(c.b[i][0] - x, c.b[i][1] - z) < r + 60) yield { P: c.b[i], kind: c.bm[i]?.[0], h: c.bm[i]?.[1] };
  }
}

/** Distance from a point to the outline of a building, 0 inside */
export function toBuilding(x, z, P) {
  if (inPoly(x, z, P)) return 0;
  let d = Infinity;
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) d = Math.min(d, segD(x, z, P[j], P[j + 1], P[i], P[i + 1]));
  return d;
}

const OTHER = 254; // no class of the land cover map
const TAKEN = 0;
const HARD = 1;
const SOFT = 2;

/** The ground within r metres. except: a building that may be built up to. taken: circles [x, z, r] nobody may use. any: fields count as grass too */
export function survey(x0, z0, r, { except = null, taken = [], any = false } = {}) {
  const n = Math.ceil(r / CELL) * 2;
  const map = new Uint8Array(n * n).fill(255);
  const ox = x0 - n / 2 * CELL;
  const oz = z0 - n / 2 * CELL;
  const stamp = (ax, az, bx, bz, m, hit) => {
    const i1 = Math.min(n - 1, Math.floor((bx + m - ox) / CELL));
    const j1 = Math.min(n - 1, Math.floor((bz + m - oz) / CELL));
    for (let j = Math.max(0, Math.floor((az - m - oz) / CELL)); j <= j1; j++) {
      for (let i = Math.max(0, Math.floor((ax - m - ox) / CELL)); i <= i1; i++) if (map[j * n + i] && hit(ox + (i + .5) * CELL, oz + (j + .5) * CELL)) map[j * n + i] = TAKEN;
    }
  };
  const line = (ax, az, bx, bz, m) => stamp(Math.min(ax, bx), Math.min(az, bz), Math.max(ax, bx), Math.max(az, bz), m, (x, z) => segD(x, z, ax, az, bx, bz) < m);
  const round = (x, z, m) => stamp(x, z, x, z, m, (a, b) => Math.hypot(a - x, b - z) < m);
  for (const [c, tx, tz] of cells(x0, z0, r + 160)) {
    if (c.seoul) stamp(tx * 500, tz * 500, tx * 500 + 500, tz * 500 + 500, 0, () => true);
    for (const [half, P, cls] of c.r) for (let i = 0; i + 3 < P.length; i += 2) line(P[i], P[i + 1], P[i + 2], P[i + 3], half + pavement(cls) + VERGE + CELL * .7);
    for (const q of railOf(tx, tz)) line(q[0], q[1], q[2], q[3], TRACK + CELL * .7);
  }
  for (const { P, kind } of buildings(x0, z0, r + 30)) {
    const own = P === except;
    const m = own ? 0 : except ? 1 : ROOM[kind] || BUILDING;
    const X = P.filter((_, i) => i % 2 === 0);
    const Z = P.filter((_, i) => i % 2);
    stamp(Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z), m, (x, z) => (own ? inPoly(x, z, P) : toBuilding(x, z, P) < m));
  }
  for (const [x, z, own] of standing(x0, z0, r + 12)) round(x, z, own + CELL);
  for (const [x, z, own] of taken) if (Math.hypot(x - x0, z - z0) < r + own) round(x, z, own);
  const cover = new Map();
  const at = (x, z) => {
    const i = Math.floor((x - ox) / CELL);
    const j = Math.floor((z - oz) / CELL);
    if (i < 0 || j < 0 || i >= n || j >= n) return TAKEN;
    if (map[j * n + i] !== 255) return map[j * n + i];
    const gx = Math.round(x / 10) * 10;
    const gz = Math.round(z / 10) * 10;
    const k = gx + ',' + gz;
    if (!cover.has(k)) cover.set(k, otherUse(gx, gz) ? OTHER : lcAt(gx, gz));
    const c = cover.get(k);
    return map[j * n + i] = c === BUILT || c === SOIL ? HARD : c === GRASS || any && c === 11 ? SOFT : TAKEN;
  };
  return { at };
}

/** Share of hard ground in a rectangle of the frame, or -1 if a part of it is taken. turned like sculpt(): u to the right, v to the front */
export function yard(land, x, z, yaw, w, d) {
  const s = Math.sin(yaw);
  const c = Math.cos(yaw);
  const nu = Math.ceil(w / 2);
  const nv = Math.ceil(d / 2);
  let hard = 0;
  for (let a = 0; a <= nu; a++) {
    for (let b = 0; b <= nv; b++) {
      const u = (a / nu - .5) * w;
      const v = (b / nv - .5) * d;
      const q = land.at(x + c * u + s * v, z - s * u + c * v);
      if (q === TAKEN) return -1;
      if (q === HARD) hard++;
    }
  }
  return hard / ((nu + 1) * (nv + 1));
}
