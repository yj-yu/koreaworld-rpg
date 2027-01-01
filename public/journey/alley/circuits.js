import { destinations, prepareRelay, relays } from './relays.js';
import { ENERGY, morning, replay } from './day.js';
import { trail } from './trail.js';

// The time limit is shared across the walk. Each stage has its own
// closing time too. Resting on a link costs two turns but restores more
// energy. The adult never carries inventory from the player's main save.
export const circuits = [
  {
    id: 'linen', title: 'laundryRun', blurb: 'laundryTale', turns: 51,
    streets: [['laundry'], ['greenhouse', 'rooftop'], ['bakery', 'tide']],
    passages: ['linenOne', 'linenTwo'], ending: 'linenEnd', quick: 'linenQuick',
    target: 41,
  },
  {
    id: 'awning', title: 'marketRun', blurb: 'marketTale', turns: 64,
    streets: [['greenhouse'], ['laundry', 'rooftop'], ['tide'], ['bakery']],
    passages: ['awningOne', 'awningTwo', 'awningThree'], ending: 'awningEnd', quick: 'awningQuick',
    target: 52,
  },
  {
    id: 'paper', title: 'lanternRun', blurb: 'lanternTale', turns: 74,
    streets: [['rooftop'], ['laundry', 'greenhouse'], ['bakery', 'tide'], ['lantern']],
    passages: ['paperOne', 'paperTwo', 'paperThree'], ending: 'paperEnd', quick: 'paperQuick',
    target: 70,
  },
  ...relays,
];

export function firstLeg() {
  return [[0, false, []]];
}

function place(route, stage, index) {
  return destinations.find(b => b.id === route.streets[stage]?.[index]);
}

// A night or day starts when we enter the new street. The neighbours
// keep walking on the shared street clock, even during the transfer.
export function arrival(route, previous, index, rest) {
  const stage = previous ? previous.stage + 1 : 0;
  if (!Number.isInteger(index) || index < 0 || typeof rest !== 'boolean') return null;
  if (previous ? previous.state.result !== 'home' : rest) return null;
  const source = place(route, stage, index);
  if (!source) return null;
  const transfer = previous ? rest ? 3 : 1 : 0;
  const elapsed = (previous?.elapsed ?? 0) + transfer;
  const turns = Math.min(source.turns, route.turns - elapsed);
  if (turns < 1) return null;
  const energy = previous ? Math.min(ENERGY, previous.state.energy + (rest ? 4 : 1)) : ENERGY;
  const visitors = source.visitors.map(v => ({
    ...v, phase: (v.phase + v.period - elapsed % v.period) % v.period,
  }));
  // Share each base street's precomputed launch graph. Geometry never
  // changes during a circuit and no game is allowed to edit a base map.
  const block = Object.create(source);
  Object.assign(block, {
    id: 'journey-' + route.id + '-' + stage + '-' + source.id,
    sourceId: source.id, initialEnergy: energy, visitors, turns,
    guest: { ...source.guest, end: Math.min(turns - 1, source.guest.end) },
    rain: source.rain.filter(([a]) => a < turns).map(([a, b]) => [a, Math.min(turns, b)]),
    leg: { route: route.id, stage, elapsed, transfer, rest },
  });
  if (route.chapters) prepareRelay(block, previous);
  return block;
}

// Only route decisions and legal actions are persisted. Time spent,
// energy and the final outcome are derived again after loading.
export function traceCircuit(route, legs) {
  if (!Array.isArray(legs) || !legs.length || legs.length > route.streets.length) return null;
  const log = [];
  for (const leg of legs) {
    if (!Array.isArray(leg) || leg.length !== 3) return null;
    const [index, rest, keys] = leg;
    const block = arrival(route, log.at(-1), index, rest);
    if (!block) return null;
    const walk = replay(block, keys);
    if (!walk) return null;
    const stage = log.length;
    const elapsed = block.leg.elapsed + walk.state.turn;
    log.push({ block, stage, elapsed, state: walk.state });
  }
  const current = log.at(-1);
  const complete = current.state.result === 'home' && log.length === route.streets.length;
  return { log, current, complete, left: route.turns - current.elapsed };
}

export function transfers(route, current) {
  const result = [];
  if (current.state.result !== 'home') return result;
  const choices = route.streets[current.stage + 1] || [];
  for (const [index, id] of choices.entries()) {
    for (const rest of [false, true]) {
      const block = arrival(route, current, index, rest);
      const moves = block ? trail(block, morning(block)) : null;
      result.push({
        index, rest, id, block,
        turns: moves?.length ?? null,
        left: moves ? route.turns - block.leg.elapsed - moves.length : null,
      });
    }
  }
  return result;
}

export function copyLegs(legs) {
  return legs?.map(([i, rest, keys]) => [i, rest, keys.slice()]) ?? null;
}

export function bestTime(legs) {
  if (!legs) return Infinity;
  return legs.reduce((sum, [, rest, keys], i) => sum + keys.length + (i ? rest ? 3 : 1 : 0), 0);
}

export function fastest(left, right) {
  return bestTime(left) <= bestTime(right) ? left : right;
}

function record(value) {
  return value && typeof value === 'object' && !Array.isArray(value);
}

export function readCircuits(value) {
  if (!record(value) || Object.keys(value).length > circuits.length) return null;
  const out = {};
  for (const [id, row] of Object.entries(value)) {
    const route = circuits.find(c => c.id === id);
    if (!route || !record(row) || Object.keys(row).length !== 2 ||
        !Object.hasOwn(row, 'legs') || !Object.hasOwn(row, 'record')) return null;
    const current = traceCircuit(route, row.legs);
    if (!current) return null;
    if (row.record !== null && !traceCircuit(route, row.record)?.complete) return null;
    if (current.complete && bestTime(row.record) > current.current.elapsed) return null;
    out[id] = { legs: copyLegs(row.legs), record: copyLegs(row.record) };
  }
  return out;
}

export function mergeCircuits(a, b) {
  const local = readCircuits(a), remote = readCircuits(b);
  if (!local || !remote) return null;
  const out = {};
  for (const route of circuits) {
    const x = local[route.id], y = remote[route.id];
    if (!x && !y) continue;
    if (!x || !y) {
      out[route.id] = x ?? y;
      continue;
    }
    const active = row => {
      const { complete, current } = traceCircuit(route, row.legs);
      return !complete && current.elapsed && current.state.result !== 'night';
    };
    const record = fastest(x.record, y.record);
    // Do not join the first half of one run to the end of another:
    // transfer time and starting energy belong to that exact prefix.
    const legs = active(x) ? x.legs : active(y) ? y.legs : record ?? x.legs;
    out[route.id] = { legs: copyLegs(legs), record };
  }
  return out;
}
