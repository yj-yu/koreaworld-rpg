// Universities, colleges and hospitals. ESTIMATED: which of these things a campus has and where they stand.
import { LEVEL } from '../../../../public/grounds/campuses/format.js';
import { avenue, beside } from './arrive.mjs';
import { BUILT, FREE, KEEP, facing } from './lay.mjs';
import { frontOf, planted } from './school.mjs';

const PI = Math.PI;
const { hypot, min } = Math;
const SHELTER = 150;   // metres to a bus shelter of the game beside which a campus gets none
const FRONT = 14;      // metres before a hospital that the game lays out itself (public/props/civic-sites.js)
const STREET = 30;     // metres at which that looks for the street

/** Roads of the game that run on the campus: [a, b, half] with both ends on it */
function drives({ seen, raster }) {
  return seen.roads.flatMap(({ P, half, c }) => (c < 3 ? [] : P.slice(1).map((b, i) => [P[i], b, half]))).filter(([a, b]) => raster.at(...a) && raster.at(...b) && hypot(b[0] - a[0], b[1] - a[1]) > 10);
}

/** Rows of trees and now and then a bench on both sides of the roads of the campus */
function lined(lay, tree, most) {
  let [left, seats, lamps] = [most, 0, 0];
  for (const [a, b, half] of drives(lay)) {
    const l = hypot(b[0] - a[0], b[1] - a[1]);
    const [ux, uz] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    for (const e of [1, -1]) {
      const at = (t, off) => [a[0] + ux * t - uz * off * e, a[1] + uz * t + ux * off * e];
      const yaw = facing(uz * e, -ux * e); // to the road
      for (let t = 12; t < l - 4 && seats < 12; t += 40) if (lay.put('bench', ...at(t, half + 2), yaw, {}, { gap: .1 })) seats++;
      for (let t = 22; t < l - 4 && lamps < 10 && e > 0; t += 36) if (lay.put('lamp', ...at(t, half + 1.6), yaw, {}, { gap: .1 })) lamps++;
      if (left > 0) left -= lay.trees(at(3, half + 2.6), at(l - 3, half + 2.6), tree, { apart: 8, most: left });
    }
  }
}

export function university(lay, arrive, { places, shelters }) {
  const { seen, seed, raster } = lay;
  const { gate, way, door, main } = arrive;
  if (gate) {
    lay.first('board', [6, 9, 13].flatMap(d => [1, -1].map(e => {
      const u = e * (gate.wide / 2 + 3);
      return [gate.x + gate.nx * d - gate.nz * u, gate.z + gate.nz * d + gate.nx * u, facing(-gate.nx, -gate.nz)];
    })), {});
    if (!shelters(gate.x, gate.z, SHELTER)) lay.seek('shelter', {}, (x, z) => hypot(x - gate.x, z - gate.z), [facing(-gate.nx, -gate.nz)], { near: [gate.x, gate.z, 40], step: 3 });
  }
  if (door) {
    const { at, yaw } = frontOf(door);
    lay.first('poles', [9, -9, 13, -13].map(a => [...at(a, 8), yaw]), {});
    planted(lay, door, { pots: false });
  }
  // a rack and a lawn at the largest buildings
  const large = [...seen.buildings].filter(b => b.high > 6).map(b => ({ b, box: [0, 1].map(k => b.P.reduce((s, p) => s + p[k], 0) / b.P.length) }))
    .map(q => ({ ...q, size: raster.size && hypot(...[0, 1].map(k => Math.max(...q.b.P.map(p => p[k])) - Math.min(...q.b.P.map(p => p[k])))) })).sort((a, b) => b.size - a.size);
  for (const { box, size } of large.slice(0, 6)) lay.seek('rack', { wide: 7.5 }, (x, z) => hypot(x - box[0], z - box[1]), (x, z) => [facing(x - box[0], z - box[1])], { near: [...box, size / 2 + 22], step: 3 });
  const green = c => c === FREE;
  let lawns = 0;
  for (const { box, size } of large.slice(0, 5)) {
    if (lawns > 2) break;
    for (const [long, wide] of [[24, 15], [16, 11]]) {
      const l = lay.seek('lawn', { long, wide }, (x, z) => (lay.woods(x, z) ? null : hypot(x - box[0], z - box[1])), main && door ? [frontOf(door).yaw, frontOf(door).yaw + PI / 2] : [0, PI / 2], { near: [...box, size / 2 + 40], step: 6, pass: green, gap: .5 });
      if (!l) continue;
      lawns++;
      const [s, c] = [Math.sin(l.yaw), Math.cos(l.yaw)];
      for (const e of [1, -1]) lay.put('bench', l.x + s * e * (wide / 2 + 1.7), l.z + c * e * (wide / 2 + 1.7), l.yaw + (e > 0 ? PI : 0), {}, { gap: .1 });
      break;
    }
  }
  if (way) for (const p of beside(way, 4.6, 45, 20).slice(0, 4)) lay.put('bench', ...p, {}, { gap: .1 });
  const tree = Math.floor(seed(41) * 3);
  avenue(lay, arrive, tree, { most: 16, lamps: 4 });
  lined(lay, seed(42) < .5 ? 0 : 2, min(70, 20 + raster.area(1) / 2500));
  lay.hedge(1, { most: min(24, 8 + raster.area(1) / 8000), inset: 4, apart: 9 });
  if (seen.buildings.length > 4 && main) {
    for (let k = 0; k < 2; k++) lay.seek('shade', {}, (x, z) => hypot(x - main.at[0], z - main.at[1]) + k * 30, [0, PI / 2], { near: [...main.at, 130], step: 5, pass: green });
  }
  return { places: !!places };
}

/** Keeps the ground free that the game furnishes before a hospital: the whole front to the street, and a strip round the house */
export function hospitalFront({ raster, seen }, { main, door }) {
  if (!main) return;
  raster.polygon(main.P, 7.4, KEEP);
  if (!door) return;
  const free = d => raster.at(door.x + door.nx * d, door.z + door.nz * d);
  let deep = 2;
  while (deep < STREET && ![0, BUILT].includes(free(deep + 2))) deep++;
  raster.segment([door.x, door.z], [door.x + door.nx * min(deep, FRONT), door.z + door.nz * min(deep, FRONT)], door.long / 2, KEEP);
}

export function hospital(lay, arrive, { emergency, base }) {
  const { seed, raster, seen } = lay;
  const { gate, main, door, way } = arrive;
  if (!main) return {};
  const near = [...main.at, 110];
  const house = (x, z) => hypot(x - main.at[0], z - main.at[1]);
  const { P } = main;
  const walls = P.map((b, i) => [P.at(i - 1), b]).map(([a, b]) => ({ long: hypot(b[0] - a[0], b[1] - a[1]), x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, a, b })).filter(w => w.long > 11);
  const open = c => c === FREE || c === KEEP;
  let er = null;
  if (emergency) {
    // the roof over the entrance stands against a wall that is not the front, open to the side of the street
    const from = gate || door;
    const sides = walls.map(w => {
      const [ux, uz] = [(w.b[0] - w.a[0]) / w.long, (w.b[1] - w.a[1]) / w.long];
      const out = raster.at(w.x - uz * 5, w.z + ux * 5) !== BUILT ? 1 : -1;
      return { ...w, nx: -uz * out, nz: ux * out, cost: (from ? hypot(w.x - from.x, w.z - from.z) : 0) + (door && hypot(w.x - door.x, w.z - door.z) < 6 ? 60 : 0) };
    }).sort((a, b) => a.cost - b.cost);
    if (!base) er = lay.first('canopy', sides.map(w => [w.x + w.nx * 6.6, w.z + w.nz * 6.6, facing(w.nx, w.nz)]), {}, { gap: 0, pass: open });
    const at = er || base || sides[0];
    if (at) {
      const bay = lay.seek('bay', { count: 2, use: 1 }, (x, z) => hypot(x - at.x, z - at.z), (x, z) => lay.inwards(x, z).concat(er ? er.yaw : []), { near: [at.x, at.z, 50], step: 2.5, pass: open });
      if (bay) lay.put('ambulance', bay.x - Math.cos(bay.yaw) * 1.25, bay.z + Math.sin(bay.yaw) * 1.25, bay.yaw, {}, { sure: true, gap: 0 });
    }
  }
  if (gate && raster.area(1) > 1500) {
    const taxis = lay.seek('bay', { count: 2, use: 2 }, (x, z) => hypot(x - (door || gate).x, z - (door || gate).z), (x, z) => lay.inwards(x, z).flatMap(y => [y, y + PI / 2]), { near: [(door || gate).x, (door || gate).z, 55], step: 3 });
    if (taxis) {
      const [s, c] = [Math.sin(taxis.yaw), Math.cos(taxis.yaw)];
      lay.first('rank', [1, -1].map(e => [taxis.x + c * e * 3.4, taxis.z - s * e * 3.4, taxis.yaw]), {}, { gap: 0 });
    }
  }
  const away = (x, z) => (door ? -.6 * hypot(x - door.x, z - door.z) : 0) + house(x, z);
  if (seen.buildings.length && main.size > 900) lay.seek('oxygen', {}, away, (x, z) => [facing(x - main.at[0], z - main.at[1])], { near, step: 3 });
  // a garden: shade, seats, a bed of flowers and the sign that nobody smokes there
  const shade = lay.seek('shade', {}, (x, z) => house(x, z) + 4 * Math.max(0, 6 - lay.toEdge(x, z)), [0, PI / 2], { near, step: 3 });
  if (shade) {
    const round = [0, 1, 2, 3, 4, 5].map(k => k * PI / 3);
    let seats = 0;
    for (const t of round) {
      const [x, z] = [shade.x + 5.4 * Math.sin(t), shade.z + 5.4 * Math.cos(t)];
      if (seats < 3 && lay.put('bench', x, z, t + PI, {}, { gap: .1 })) seats++;
      else lay.put('bed', x, z, t, { long: 3.2 }, { gap: .1 });
    }
    lay.first('quiet', round.map(t => [shade.x + 3.6 * Math.sin(t + .4), shade.z + 3.6 * Math.cos(t + .4), t + .4]), {}, { gap: 0 });
  }
  avenue(lay, { way }, 0, { most: 8 });
  lay.hedge(seed(43) < .6 ? 0 : 1, { most: min(18, 4 + raster.area(1) / 400) });
  return { er: er ? 'ours' : base ? 'the game' : emergency ? 'no room' : 'none' };
}
export const levelOfHigher = kind => (kind === 'hospital' ? LEVEL.hospital : LEVEL.university);
