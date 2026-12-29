// Churches, temples and others. ESTIMATED: which of these things a place has and where. A temple among the registered heritage gets neither lantern nor pagoda: the game has them.
import { avenue } from './arrive.mjs';
import { FREE, KEEP, TAKEN, facing } from './lay.mjs';
import { frontOf, planted } from './school.mjs';

const PI = Math.PI;
const { hypot, min, floor } = Math;
const HERITAGE = 90; // metres from the middle of a temple within which registered things stand for ours

export function faithOf({ religion = '', denomination = '' }) {
  if (/christian|개신교/.test(religion)) return /catholic/.test(denomination) ? 'catholic' : 'church';
  if (religion === 'buddhist') return /won|sgi/.test(denomination) ? 'other' : 'temple';
  return 'other';
}

/** The rule of public/props/civic-props.js for the towers it puts on religious buildings: only what is known in the bake. The game itself is asked again when it is built */
const steepled = seen => seen.buildings.some(b => b.type === 5 && b.high >= 6 && b.high <= 25);

function stalls(lay, gate, most) {
  for (const count of [8, 6, 4, 3]) {
    if (count > most) continue;
    const t = lay.seek('bay', { count, use: 0 }, (x, z) => (gate ? hypot(x - gate.x, z - gate.z) : lay.toEdge(x, z)), (x, z) => lay.inwards(x, z), { near: gate && [gate.x, gate.z, 60], step: 3 });
    if (t) return t;
  }
  return null;
}

function church(lay, { gate, door, main }, catholic) {
  const { seen, seed } = lay;
  const near = main && [...main.at, 60];
  const from = gate || door;
  const close = p => (x, z) => (p ? hypot(x - p.x, z - p.z) : 0);
  if (from && seed(51) < .75) lay.seek('tower', { cross: steepled(seen) ? 0 : 1 }, (x, z) => close(from)(x, z) + .5 * close(door)(x, z), [facing(-(gate || door).nx * (gate ? 1 : -1), -(gate || door).nz * (gate ? 1 : -1))], { near: [from.x, from.z, 40], step: 2.5 });
  if (catholic) lay.seek('grotto', {}, (x, z) => lay.toEdge(x, z) * 2 + .4 * close(door)(x, z), (x, z) => lay.inwards(x, z), { near, step: 2.5 });
  if (door) {
    const { at, yaw } = frontOf(door);
    lay.first('crib', [5.4, -5.4, 8, -8].flatMap(a => [6, 8].map(d => [...at(a, d), yaw])), {}, { gap: .1 });
    planted(lay, door, { most: 2 });
  }
}

function temple(lay, { door, main }, heritage) {
  const { seed } = lay;
  if (!door || !main) return;
  const { at, yaw, half } = frontOf(door);
  // lanterns of paper for the birthday of the Buddha hang over the court before the main hall
  let end = 9;
  for (const [long, wide] of [[14, 9], [10, 7], [8, 5]]) {
    const hung = lay.first('strings', [5.5, 7.5, 9.5].map(d => [...at(0, d + wide / 2 - 1), yaw]), { long: min(long, 2 * half + 6), wide }, { over: true, gap: 0, pass: c => [FREE, KEEP, TAKEN].includes(c) }); // the way to the door runs under them
    if (!hung) continue;
    end = hypot(hung.x - door.x, hung.z - door.z) + wide / 2;
    break;
  }
  if (!heritage) {
    // a pagoda beyond them on the axis of the hall or beside it, a lantern nearer to the hall, as in most temples of one pagoda
    if (seed(52) < .55) lay.first('pagoda', [2, 4, 7].flatMap(d => [0, 4, -4].map(a => [...at(a, end + d), yaw])), {}, { gap: .3, pass: c => c === FREE || c === KEEP });
    lay.first('lantern', [7.4, 9].flatMap(d => [3.4, -3.4, 5].map(a => [...at(a, d), yaw])), {}, { gap: .2 });
  }
  lay.seek('basin', {}, (x, z) => hypot(x - door.x, z - door.z), (x, z) => [facing(door.x - x, door.z - z)], { near: [...main.at, 45], step: 2.5 });
}

export function religious(lay, arrive, { heritage }) {
  const { campus, seed, raster } = lay;
  const faith = faithOf(campus.tags);
  const size = raster.area(FREE);
  const { gate, door } = arrive;
  if (faith === 'temple') temple(lay, arrive, heritage(...lay.middle, HERITAGE));
  else if (faith !== 'other') church(lay, arrive, faith === 'catholic');
  if (size > 700) stalls(lay, gate, faith === 'other' ? 6 : 8);
  if (door) for (const t of [6, -6, 9, -9].slice(0, 2 + floor(seed(53) * 2))) lay.put('bench', ...frontOf(door).at(t, 7), frontOf(door).yaw, {}, { gap: .1 });
  avenue(lay, arrive, faith === 'temple' ? 1 : 0, { most: 6, lamps: 2 });
  lay.hedge(faith === 'temple' ? 1 : floor(seed(54) * 3), { most: min(12, 2 + size / 350), inset: 2.2, apart: 7 + PI });
  return { faith };
}
