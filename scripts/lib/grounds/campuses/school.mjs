// Schools and kindergartens. ESTIMATED: which of these things a school has and where they stand; by its level where the map tells it (isced:level).
import { LEVEL } from '../../../../public/grounds/campuses/format.js';
import { onBuilding, onRoad } from '../clear.mjs';
import { fenceAlong } from '../training/dogs.mjs';
import { avenue, beside } from './arrive.mjs';
import { facing } from './lay.mjs';
import { guessedYards, mappedYard } from './yard.mjs';

const PI = Math.PI;
const RURAL = 9;          // buildings within 150 m of its edge below which a school counts as one in the country, whose children come by bus
const INSET = .5; // metres from the outline to the fence of a kindergarten
const { hypot } = Math;

export const levelOf = tags => ({ 1: LEVEL.elementary, 2: LEVEL.middle, 3: LEVEL.high }[String(tags['isced:level'] || '').split(';').at(-1)] ?? LEVEL.none);

/** Places before the front of a building: at(along the wall, away from it), and the yaw that looks away from the wall */
export function frontOf(door) {
  const at = (a, d) => [door.x + door.ux * a + door.nx * d, door.z + door.uz * a + door.nz * d];
  return { at, yaw: facing(door.nx, door.nz), half: door.long / 2 };
}

/** Beds of flowers and pots along the front of the main building, free of its door */
export function planted(lay, door, { most = 4, pots = true } = {}) {
  const { at, yaw, half } = frontOf(door);
  let count = 0;
  for (const e of [1, -1]) {
    for (let a = 7; a < half - 2 && count < most; a += 8.5) {
      const long = Math.min(7, half - a + 2.5);
      if (long > 2.4 && lay.put('bed', ...at(e * a, 3.6), yaw, { long }, { gap: .1 })) count++;
    }
    if (pots) lay.put('pots', ...at(e * 3.9, 5.2), yaw, { long: 2.4 }, { gap: .1 });
  }
}

/** The platform at the middle of the long side of a mapped yard that lies nearer to the school, and the poles beside it */
function platformAt(lay, yard, main) {
  const [s, c] = [Math.sin(yard.yaw), Math.cos(yard.yaw)];
  const at = (u, v) => [yard.x + c * u + s * v, yard.z - s * u + c * v];
  const sides = [1, -1].sort((a, b) => hypot(at(0, a * yard.wide / 2)[0] - main.at[0], at(0, a * yard.wide / 2)[1] - main.at[1]) - hypot(at(0, b * yard.wide / 2)[0] - main.at[0], at(0, b * yard.wide / 2)[1] - main.at[1]));
  for (const e of sides) {
    const look = yard.yaw + (e > 0 ? PI : 0); // to the middle of the yard
    for (const back of [4.2, 5.4, 7, 9]) {
      for (const u of [0, 4, -4, 9, -9]) {
        const p = lay.put('platform', ...at(u, e * (yard.wide / 2 + back)), look, { roof: lay.seed(11) < .55 ? 1 : 0 }, { gap: .2 });
        if (!p) continue;
        lay.first('poles', [7.6, -7.6, 9.5, -9.5].map(d => [...at(u + d, e * (yard.wide / 2 + back)), look]), {}, { gap: .2 });
        return p;
      }
    }
  }
  return null;
}

export function school(lay, arrive, { places, level, rural }) {
  const { seen, seed, campus, raster } = lay;
  const { main, door, gate, way } = arrive;
  const yard = mappedYard(seen, campus.points);
  const guessed = yard ? [] : guessedYards(seen, (x, z) => !onBuilding(x, z) && !onRoad(x, z, 1));
  if (yard && main) platformAt(lay, yard, main);
  const has = kind => lay.things.some(t => t.kind === kind);
  const far = (x, z, p) => (p ? hypot(p.x - x, p.z - z) : 0);
  if (door) {
    const { at, yaw } = frontOf(door);
    if (!guessed.length && !has('poles')) lay.first('poles', [9, -9, 13, -13].flatMap(a => [6.5, 9].map(d => [...at(a, d), yaw])), {}, { gap: .2 });
    planted(lay, door);
    if (level === LEVEL.elementary && seed(21) < .5) lay.first('reader', [6, -6, 10, -10, 14, -14].map(a => [...at(a, 6.4), yaw]), {});
  }
  if (way && seed(22) < .6) lay.first('stone', beside(way, 4.6, 5, 7), {}, { gap: .1 });
  if (seed(23) < (level === LEVEL.middle || level === LEVEL.high ? .8 : .55)) {
    const from = gate || door;
    if (from) lay.seek('rack', { wide: level === LEVEL.elementary ? 4.5 : 7.5 }, (x, z) => far(x, z, from) + (door ? .5 * far(x, z, door) : 0), (x, z) => lay.inwards(x, z), { near: [from.x, from.z, 45] });
  }
  if (rural && gate && level < LEVEL.high) lay.seek('shelter', {}, (x, z) => far(x, z, gate), [facing(-gate.nx, -gate.nz)], { near: [gate.x, gate.z, 26], step: 2.5 });
  if (main) {
    // behind the school: the sorted waste, off the way of the pupils
    const behind = (x, z) => (door ? (x - main.at[0]) * door.nx + (z - main.at[1]) * door.nz : 0);
    lay.seek('shed', {}, (x, z) => behind(x, z) + .6 * hypot(x - main.at[0], z - main.at[1]) + (gate ? -.1 * far(x, z, gate) : 0), (x, z) => lay.inwards(x, z), { near: [...main.at, 90] });
  }
  if (level < LEVEL.high) {
    const quiet = (x, z) => lay.toEdge(x, z) * 1.5 + (door ? .3 * far(x, z, door) : 0);
    if (level < LEVEL.middle && seed(24) < .6) {
      const long = 8;
      lay.seek('crop', { long, wide: 4.4 }, (x, z) => quiet(x, z) - (door ? .5 * far(x, z, door) : 0), (x, z) => lay.inwards(x, z));
    }
    if (seed(25) < .35) lay.seek('pond', {}, quiet, (x, z) => lay.inwards(x, z), { near: main && [...main.at, 80] });
    // 1.2 to 1.5 m over grass and off walls: a weather box needs open ground
    if (level < LEVEL.middle && seed(26) < .4) lay.seek('weather', {}, (x, z) => quiet(x, z) + (main ? Math.max(0, 30 - hypot(x - main.at[0], z - main.at[1])) : 0), [0], { near: main && [...main.at, 90] });
    if (seed(27) < .5) lay.seek('class', {}, quiet, (x, z) => lay.inwards(x, z), { near: main && [...main.at, 90] });
  }
  let seats = 0;
  for (const p of beside(way, 3.6, 13, 9)) if (seats < 2 && lay.put('bench', ...p, {}, { gap: .1 })) seats++;
  const [round, line] = [Math.floor(seed(28) * 3), seed(29) < .5 ? 0 : 2];
  avenue(lay, arrive, line, { most: 10 });
  lay.hedge(round, { most: Math.min(24, Math.round(raster.area(1) / 260)) });
  return { yard: yard ? 'mapped' : guessed.length ? 'guessed' : 'none' };
}

/** A fence of coloured pickets along the outline, open at the gate, not where the map has a wall or fence */
function fenced(lay, { gate }, places) {
  // the gate and its pillars: fenceAlong leaves 1.35 m open round each of these places
  const gaps = gate ? [-1, 0, 1].map(k => [gate.x - gate.nz * k * gate.wide * .45, gate.z + gate.nx * k * gate.wide * .45]).map(([x, z]) => ({ x, z })) : [];
  const free = (x, z) => places.free(x, z, .2);
  const walled = (x, z) => places.walls.near(x, z, 1.2).length > 0;
  for (const e of lay.edges) {
    if (e.long < 1.6) continue;
    const move = p => [p[0] + e.nx * INSET, p[1] + e.nz * INSET];
    for (const t of fenceAlong(move(e.a), move(e.b), gaps, free, walled)) lay.put('fence', t.x, t.z, t.yaw, { long: t.long, look: Math.floor(lay.seed(30) * 16) }, { sure: true, gap: 0 });
  }
}

export function kindergarten(lay, arrive, { places }) {
  const { seen, seed, campus } = lay;
  const { gate, door, main } = arrive;
  fenced(lay, arrive, places);
  const near = main && [...main.at, 45];
  if (gate && seed(31) < .7) lay.seek('bus', {}, (x, z) => hypot(x - gate.x, z - gate.z), (x, z) => lay.inwards(x, z).flatMap(y => [y + PI / 2, y]), { near: [gate.x, gate.z, 32], step: 2, gap: .2 });
  if (!seen.play.length) {
    for (let k = 0; k < 3; k++) lay.seek('play', { toy: (Math.floor(seed(32) * 4) + k) % 4 }, (x, z) => (door ? hypot(x - door.x, z - door.z) : 0) + (lay.toEdge(x, z) < 2.5 ? 20 : 0), [seed(33 + k) * PI], { near, step: 2 });
  }
  if (door) planted(lay, door, { most: 1 });
  if (seed(37) < .4) lay.seek('crop', { long: 4, wide: 2.4 }, (x, z) => lay.toEdge(x, z), (x, z) => lay.inwards(x, z), { near, step: 2 });
  lay.hedge(seed(38) < .5 ? 0 : 1, { most: Math.min(6, Math.round(Math.sqrt(lay.raster.area(1)) / 6)), inset: 2 });
  return { play: seen.play.length ? 'mapped' : 'ours', kind: campus.kind };
}

export const isRural = (seen) => seen.all.length - seen.buildings.length < RURAL;
