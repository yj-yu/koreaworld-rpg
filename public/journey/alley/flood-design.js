import { words } from './words.js';
import { depthAt, flooded } from './high-water.js';

// CAT3 reserves 23 and 24 for infrastructure and nine consecutive codes
// for animal / behaviour pairs. Day, night and search markers stay stable.
export const BOAT = 23, PUMP = 24;
const kinds = ['pup', 'chick', 'rabbit'];
export const behaviours = ['outInOpen', 'shyAnimal', 'lateAnimal'];
export const floodFlags = ['boatAt', 'pumpAt', ...behaviours.flatMap(() => kinds)];
export const isPassenger = n => Number.isInteger(n) && n > PUMP && n <= PUMP + kinds.length * behaviours.length;
export const behaviourOf = n => Math.floor((n - PUMP - 1) / kinds.length);
export const withBehaviour = (n, index) => PUMP + 1 + (n - PUMP - 1) % kinds.length + index * kinds.length;
export const floodMark = n => [0, 1, 9, BOAT, PUMP].includes(n) || isPassenger(n);

// One tick is one accepted game action. The waterline is relative to the
// pavement. These fictional courses are independent of local weather.
export const tides = [
  { title: 'gradualTide', times: [25, 50, 70, 90], heights: [5, 31, 48, 68] },
  { title: 'suddenTide', times: [15, 30, 65, 90], heights: [9, 38, 63, 92] },
  { title: 'twinTide', times: [20, 35, 55, 70, 90], heights: [8, 54, 14, 48, 90] },
  { title: 'lateTide', times: [40, 55, 75, 85], heights: [15, 47, 77, 106] },
];
export const pumps = [
  { title: 'handPump', duration: 4, relief: 82 },
  { title: 'motorPump', duration: 7, relief: 57 },
  { title: 'longPump', duration: 11, relief: 35 },
];
export const releases = [2, 4, 6, 8];
export const floodSettings = { tide: tides, pump: pumps, release: releases };
export const floodDefaults = { flood: true, night: false, tide: 0, pump: 1, release: 3 };

export function schedule(plan, turns) {
  const tide = tides[plan.tide];
  return tide.times.map((percent, i) => [Math.ceil(turns * percent / 100), tide.heights[i]]);
}

export function floodProblem(plan, counts) {
  for (const [key, values] of Object.entries(floodSettings)) {
    if (!Number.isInteger(plan[key]) || !Object.hasOwn(values, plan[key])) return 'badBlueprint';
  }
  if (counts[1] !== 1 || counts[BOAT] !== 1 || counts[PUMP] !== 1) return 'needBoatPump';
  const count = counts.slice(PUMP + 1).reduce((a, b) => a + b, 0);
  return count === 2 || count === 3 ? null : 'needPassengers';
}

export function rescueCourse(plan, pads, turns) {
  const animals = [];
  let switchAt, boat;
  for (const { cell, id } of pads) {
    const n = plan.cells[cell][1];
    if (n === BOAT) boat = id;
    if (n === PUMP) switchAt = id;
    if (!isPassenger(n)) continue;
    const kind = kinds[(n - PUMP - 1) % kinds.length];
    const behaviour = behaviourOf(n);
    const from = behaviour === 2 ? releases[plan.release] : 0;
    animals.push({ kind, at: id, shy: behaviour === 1, from, message: words[kind + 'Aboard'] });
  }
  const { duration, relief } = pumps[plan.pump];
  return { boat, switchAt, duration, relief, animals, rises: schedule(plan, turns) };
}

// A preview can show an idealised button press. It cannot establish a
// legal walk. Only the ordinary turn engine and replay can verify that.
export function waterChart(block, activation = null) {
  const { duration, animals, switchAt } = block.flood;
  const perches = animals.map(a => block.byId.get(a.at));
  const rows = [];
  for (let turn = 0; turn <= block.turns; turn++) {
    const remaining = activation !== null && turn >= activation ? Math.max(0, duration - (turn - activation)) : 0;
    const depth = depthAt(block, turn, remaining);
    const submerged = block.pads.filter(p => flooded(p, depth)).map(p => p.cell);
    const danger = perches.filter(p => flooded(p, depth)).map(p => p.cell);
    rows.push({ turn, depth, remaining, submerged, danger, switchWet: flooded(block.byId.get(switchAt), depth) });
  }
  return rows;
}

export function evacuationReport(block, played) {
  const events = played.events;
  const activation = events.find(e => e.key === 'drainWater')?.next.turn ?? null;
  const actual = waterChart(block, activation);
  const timeline = events.map(({ key, next, event }) => ({
    turn: next.turn, cell: block.byId.get(next.at).cell,
    key, event, depth: actual[next.turn].depth, energy: next.energy,
  }));
  const pickups = block.flood.animals.map((animal, i) => {
    const cell = block.byId.get(animal.at).cell;
    const saved = events.find(e => e.next.found & (1 << i)).next.turn;
    const deadline = actual.find(row => row.danger.includes(cell))?.turn ?? null;
    return { kind: animal.kind, cell, saved, deadline, margin: deadline === null ? null : deadline - saved - 1 };
  });
  return { activation, timeline, pickups, spare: block.turns - events.length };
}
