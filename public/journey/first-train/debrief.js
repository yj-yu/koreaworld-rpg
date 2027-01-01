import { options, outcome } from './engine.js';
import { nights } from './nights.js';
import { neighbors } from './neighbors.js';

// Rebuild the receipt from accepted commands. Geography and fare rules
// stay in the engine. The report is disposable and never enters a save.
export function receipt(states, moves) {
  if (states.length !== moves.length + 1 || !states.length) throw new RangeError('Missing trip');
  const first = states[0];
  const end = states.at(-1);
  const legs = [];
  let total = 0, discounts = 0, walking = 0, riding = 0, waiting = 0, other = 0;
  let low = first.energy;
  const stops = new Set([first.at]);
  for (const [i, key] of moves.entries()) {
    const before = states[i], after = states[i + 1];
    const a = options(before).find(x => x.key === key);
    if (!a || a.blocked || a.minutes !== after.minute - before.minute ||
      a.cost !== before.cash - after.cash || after.at !== a.to) {
      throw new RangeError('Mismatched trip');
    }
    const mode = a.line || a.kind;
    total += a.cost;
    discounts += a.discount || 0;
    low = Math.min(low, after.energy);
    stops.add(after.at);
    if (a.kind === 'walk') walking += a.minutes;
    else if (a.kind === 'wait') waiting += a.minutes;
    else if (a.ride) {
      waiting += a.wait;
      riding += a.ride;
    } else other += a.minutes;
    const prev = legs.at(-1);
    if (mode === 'wait' && prev?.mode === mode) {
      prev.to = after;
      prev.minutes += a.minutes;
    } else {
      legs.push({ mode, action: a, at: i, from: before, to: after, minutes: a.minutes });
    }
  }
  return {
    first, end, stops: [...stops], legs, total, discounts, walking, riding,
    waiting, other, low, elapsed: end.minute - first.minute,
    remaining: nights[first.id].deadline - end.minute
  };
}

// A post-game suggestion points to an actual branch in this trip, never a
// hypothetical route from another start. Rewinding still needs confirmation.
export function alternatives(states, moves) {
  const recommendations = new Map();
  function remember(type, i, action, saved) {
    const previous = recommendations.get(type);
    if (!previous || previous.saved < saved) recommendations.set(type, { type, i, action, saved });
  }
  for (let i = moves.length - 1; i >= 0; i--) {
    const s = states[i], next = states[i + 1];
    const choices = options(s).filter(a => !a.blocked);
    const taken = choices.find(a => a.key === moves[i]);
    if (taken.loses || taken.kind === 'return') {
      const handoff = choices.find(a => a.kind === 'give' ||
        (a.to === neighbors[s.carry].to && !a.loses));
      if (handoff) remember('parcel', i, handoff, 1);
    }
    for (const a of choices) {
      if (a.key === moves[i] || a.loses || a.kind === 'return') continue;
      if (a.to !== next.at || a.to === s.at) continue;
      if (a.cost < taken.cost) remember('fare', i, a, taken.cost - a.cost);
      if (a.minutes < taken.minutes) remember('speed', i, a, taken.minutes - a.minutes);
      if (a.energy > taken.energy) remember('rested', i, a, a.energy - taken.energy);
    }
  }
  return [...recommendations.values()];
}

export function objectives(s) {
  const rows = [];
  function goal(name, met, value) {
    rows.push({ name, met, value });
  }
  goal('arrive', s.at === 'home', nights[s.id].deadline);
  switch (s.id) {
    case 'rain':
      goal('fitness', s.energy >= 40, s.energy);
      break;
    case 'frugal':
      goal('groceries', s.cash >= 18000, s.cash);
      break;
    case 'crossing':
      goal('cross', !!s.bridge);
      goal('delivery', s.done.length >= 1, s.done.length);
      break;
    case 'transfer':
      goal('change', s.transfers > 0, s.transfers);
      break;
    case 'wake':
      goal('wash', s.bathed);
      goal('train', s.train);
      break;
    case 'relay':
      goal('two', s.done.length >= 2, s.done.length);
      break;
  }
  return rows;
}

export function milestones(books) {
  const wins = [];
  const helped = new Set(), bridges = new Set(), routes = new Set();
  let saved = 0, walking = 0, bestEnergy = 0;
  for (const [id, book] of books) {
    const s = book.best;
    if (!s || outcome(s) !== 'won') continue;
    wins.push(id);
    for (const item of s.done) helped.add(item);
    if (s.bridge) bridges.add(s.bridge);
    if (s.train) routes.add('train');
    if (s.walked) routes.add('walk');
    if (s.bathed) routes.add('bath');
    if (s.transfers) routes.add('transfer');
    saved += s.cash;
    walking += s.walked;
    bestEnergy = Math.max(bestEnergy, s.energy);
  }
  return {
    wins, helped: [...helped], bridges: [...bridges], routes: [...routes],
    saved, walking, bestEnergy
  };
}
