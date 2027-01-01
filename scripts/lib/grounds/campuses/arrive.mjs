// What every campus begins with: the gate, the way from it to the door, the trees and lamps along that way. ESTIMATED but for the place of a mapped gate and road.
import { LEVEL, PIER } from '../../../../public/grounds/campuses/format.js';
import { entrance } from './gate.mjs';
import { FREE, KEEP, ROAD, SPORT, TAKEN, facing } from './lay.mjs';
import { doorOf, mainOf, wayBetween } from './walk.mjs';

const PIECE = 20;  // metres of paving in one piece
const PATH = { school: 4, kindergarten: 2.2, university: 5, college: 5, hospital: 3, religious: 2.6 }; // metres wide
const LAMPS = 24;  // metres between two lamps

/** { gate, main, door, way } of a campus: what is not there is null */
export function arrival({ points, kind }, seen) {
  const main = mainOf(seen);
  const gate = entrance({ points, kind }, seen, main?.at);
  const door = main && doorOf(main, seen.raster, gate ? [gate.x, gate.z] : main.at);
  const way = gate && door && wayBetween(seen.raster, [gate.x + gate.nx * 3, gate.z + gate.nz * 3], outside(seen.raster, door));
  return { main, gate, door, way: way && thinned(way) };
}

/** The first open square before a door */
function outside(raster, { x, z, nx, nz }) {
  for (let d = 2; d < 8; d += .5) if ([FREE, KEEP, ROAD].includes(raster.at(x + nx * d, z + nz * d))) return [x + nx * d, z + nz * d];
  return [x + nx * 3, z + nz * 3];
}

const thinned = P => P.filter((p, i) => !i || i === P.length - 1 || Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) > 2.5);

/** Marks the way and the room behind the gate as kept open, before anything is laid */
export function keepOpen({ raster }, { gate, door, way }, half) {
  if (gate) raster.segment([gate.x, gate.z], [gate.x + gate.nx * 7, gate.z + gate.nz * 7], gate.wide / 2 + .6, KEEP);
  if (door) raster.segment([door.x, door.z], [door.x + door.nx * 6, door.z + door.nz * 6], 2.4, KEEP);
  if (way) for (let i = 1; i < way.length; i++) raster.segment(way[i - 1], way[i], half + .5, KEEP);
}

const posts = ({ x, z, nx, nz, wide }) => [-1, 1].map(e => [x - nz * e * (wide / 2 + PIER / 2), z + nx * e * (wide / 2 + PIER / 2)]);

/** A gate whose pillars would stand in the street moves back a little into the grounds */
function settled(gate, places) {
  if (gate.from === 'map') return gate;
  for (const back of [0, .8, 1.6, 2.6, 4]) {
    const g = { ...gate, x: gate.x + gate.nx * back, z: gate.z + gate.nz * back, gap: gate.gap === undefined ? undefined : gate.gap + back };
    if (posts(g).every(p => places.free(...p, PIER / 2 + .05))) return g;
  }
  return gate;
}

/** The gate itself. The map's own stays the only one. Answers why there is none, or nothing */
export function gateway(lay, arrive, places, level) {
  if (!arrive.gate) return 'no street at the outline';
  const gate = arrive.gate = settled(arrive.gate, places);
  if (gate.from === 'map') return 'the map has the gate';
  const { put, raster, seed, campus } = lay;
  const yaw = facing(-gate.nx, -gate.nz);
  if (places.clash(gate.x, gate.z, 1.5)) return 'another gate there'; // of a school on the same ground
  if (places.walls.near(gate.x, gate.z, gate.wide / 2 + .2).length) return 'a wall of the map across it';
  if (!posts(gate).every(p => places.free(...p, PIER / 2 + .05))) return 'no room for the pillars';
  const through = gate.from === 'road' && gate.road < 4 ? 1 : 0;
  const own = { sure: true, gap: .3 };
  const [cx, cz] = [gate.x, gate.z];
  if (level === LEVEL.university) {
    put('portal', cx, cz, yaw, { wide: gate.wide, level }, own);
    return null;
  }
  if (level === LEVEL.hospital || level === LEVEL.religious) return 'open grounds';
  // a leaf that slides needs its own width beside the gate, inside the outline
  const free = side => {
    const e = side ? -1 : 1; // +u of the gate, which faces out
    const [ux, uz] = [Math.cos(yaw) * e, -Math.sin(yaw) * e];
    return [.7, 1, 1.35, 1.6].every(k => {
      const [x, z] = [cx + ux * gate.wide * k + gate.nx * .6, cz + uz * gate.wide * k + gate.nz * .6];
      return ![0, TAKEN, SPORT].includes(raster.at(x + gate.nx, z + gate.nz)) && places.free(x, z, .25);
    });
  };
  const small = gate.wide < 4 || (level === LEVEL.kindergarten);
  const side = small ? undefined : [0, 1].find(free);
  if (side !== undefined && seed(1) < .85) put('slide', cx, cz, yaw, { wide: gate.wide, level, side, through }, own);
  else put('leaves', cx, cz, yaw, { wide: gate.wide, level, through }, own);
  if (campus.kind === 'school') {
    const list = [];
    for (const back of [2.6, 4, 6]) for (const e of seed(2) < .5 ? [1, -1] : [-1, 1]) for (const off of [2.6, 3.6]) {
      const u = e * (gate.wide / 2 + off);
      list.push([cx + gate.nx * back - gate.nz * u, cz + gate.nz * back + gate.nx * u, yaw]);
    }
    lay.first('booth', list, {}, { gap: .1 });
  }
  return null;
}

const OPEN = c => c === FREE || c === KEEP;

/** Paving from the street over the gate to the door, where the game has no road. Pieces of a straight way end on the line of the next */
export function paving(lay, { gate, way }, open) {
  const { campus, raster, put } = lay;
  const wide = PATH[campus.kind];
  const paved = campus.kind === 'religious' ? 2 : campus.kind === 'kindergarten' ? 1 : lay.seed(3) < .5 ? 0 : 1;
  let laid = 0;
  const line = (a, b, half = wide, sure = false) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l < 1) return;
    const [ux, uz] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    const at = t => [a[0] + ux * t, a[1] + uz * t];
    const n = Math.max(1, Math.ceil(l / 2));
    let from = null;
    const close = to => {
      if (from === null || to - from < 1.5) return;
      const m = Math.ceil((to - from) / PIECE);
      for (let k = 0; k < m; k++) {
        const [p, q] = [from + (to - from) * k / m, from + (to - from) * (k + 1) / m];
        put('path', ...at((p + q) / 2), Math.atan2(-uz, ux), { long: q - p, wide: half, paving: paved }, { sure: true, gap: -.4 });
        laid += q - p;
      }
    };
    for (let i = 0; i < n; i++) {
      const good = [.02, .5, .98].every(k => {
        const p = at(l * (i + k) / n);
        if (!sure && !OPEN(raster.at(...p)) && raster.at(...p) !== TAKEN) return false;
        return [-.5, 0, .5].every(e => open(p[0] - uz * half * e, p[1] + ux * half * e, .1)); // both edges off roads and walls
      });
      if (good && from === null) from = l * i / n;
      if (!good) {
        close(l * i / n);
        from = null;
      }
    }
    close(l);
  };
  if (gate?.from === 'street' && gate.gap > 1.2) line([gate.x - gate.nx * gate.gap, gate.z - gate.nz * gate.gap], [gate.x, gate.z], Math.min(gate.wide, wide + 1), true);
  if (gate && way) {
    const P = [[gate.x, gate.z], ...way];
    for (let i = 1; i < P.length; i++) line(P[i - 1], P[i], wide, i === 1); // the first metres lie on the outline itself
  }
  return laid;
}

/** Points beside the way every `step` metres: [x, z, yaw towards the way], on both sides or one after the other */
export function beside(way, off, step, from = step / 2) {
  const out = [];
  let t = from;
  for (let i = 1, gone = 0; way && i < way.length; i++) {
    const [a, b] = [way[i - 1], way[i]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [ux, uz] = [(b[0] - a[0]) / (l || 1), (b[1] - a[1]) / (l || 1)];
    for (; t < gone + l; t += step) for (const e of [1, -1]) out.push([a[0] + ux * (t - gone) - uz * off * e, a[1] + uz * (t - gone) + ux * off * e, facing(uz * e, -ux * e)]);
    gone += l;
  }
  return out;
}

/** Trees on both sides of the way, and lamps */
export function avenue(lay, { way }, tree, { most = 14, lamps = 3 } = {}) {
  if (!way) return;
  const off = PATH[lay.campus.kind] / 2 + 1.5;
  let left = most;
  for (let i = 1; i < way.length && left > 0; i++) {
    const [a, b] = [way[i - 1], way[i]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l < 9) continue;
    const [ux, uz] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    for (const e of [1, -1]) left -= lay.trees([a[0] + ux * 2 - uz * off * e, a[1] + uz * 2 + ux * off * e], [b[0] - ux * 2 - uz * off * e, b[1] - uz * 2 + ux * off * e], tree, { most: left });
  }
  let count = 0;
  for (const p of beside(way, off - .6, LAMPS, 8)) if (count < lamps && lay.put('lamp', ...p, {}, { gap: .1 })) count++;
}
