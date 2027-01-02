import { district, room, crossing, closing } from './district.js';

export const maxSteps = closing;
export function leave(map, cargo) {
  if (!room(map, cargo) || !cargo.length) return null;
  return {
    at: 0, time: 0, rack: cargo.slice(), mask: 0,
    gains: { coins: 0, wood: 0, clay: 0, water: 0 }, done: false,
  };
}

// Waiting for a stall or ferry is automatic. Departing earlier can never
// arrive later on the same leg, which also makes route comparisons exact.
export function advance(map, state, key) {
  if (!state || state.done) return { reason: 'over' };
  const next = { ...state };
  let event;
  if (key === 'w') {
    if (state.at !== 0 || state.time >= 4) return { reason: 'road' };
    next.time++;
    event = { wait: 1, depart: next.time };
  } else if (key === 'x') {
    const stall = map.stalls[state.at];
    if (!stall) return { reason: 'home' };
    const bit = 1 << state.at;
    if ((state.mask | map.closed) & bit) return { reason: 'served' };
    if (state.rack.at(-1) !== stall.shape) return { reason: 'shape' };
    const start = Math.max(state.time, stall.open);
    if (start + 1 > stall.close) return { reason: 'shut' };
    next.rack = state.rack.slice(0, -1);
    next.mask |= bit;
    next.gains = { ...state.gains };
    for (const [id, n] of Object.entries(stall.reward)) next.gains[id] += n;
    next.time = start + 1;
    event = { stall, wait: start - state.time, depart: start };
  } else {
    if (typeof key !== 'string' || !/^[0-8]$/.test(key)) return { reason: 'road' };
    const link = map.links[state.at].find(edge => edge.to === Number(key));
    if (!link) return { reason: 'road' };
    if (!link.to && state.rack.length) return { reason: 'loaded' };
    const trip = crossing(link, state.time);
    if (trip.arrival > closing) return { reason: 'late' };
    next.at = link.to;
    next.time = trip.arrival;
    next.done = link.to === 0;
    event = { link, ...trip };
  }
  return { next, event };
}

export function trace(map, cargo, path) {
  if (typeof path !== 'string' || path.length > maxSteps) return null;
  const first = leave(map, cargo);
  if (!first) return null;
  const frames = [first], events = [];
  for (const key of path) {
    const { next, event } = advance(map, frames.at(-1), key);
    if (!next) return null;
    frames.push(next);
    events.push(event);
  }
  return { frames, events, state: frames.at(-1) };
}

export function action(cargo, path) {
  return 'trip-' + cargo.join('') + '-' + path;
}

export function parse(action) {
  if (typeof action !== 'string' || action.length > 31) return null;
  const parts = /^trip-([012]{1,3})-([0-8xw]{1,22})$/.exec(action);
  return parts ? { cargo: Array.from(parts[1], Number), path: parts[2] } : null;
}

// The ledger accepts instructions only, never a client-supplied payout.
// Rebuild prices, weather, already-served stalls and the actual load.
export function settle(plan, state, action) {
  const manifest = parse(action);
  if (!manifest) return null;
  const map = district(plan, state);
  if (!map) return null;
  const run = trace(map, manifest.cargo, manifest.path);
  if (!run?.state.done) return null;
  const { mask, gains, time } = run.state;
  const receipt = { ...manifest, month: state.month, shift: state.shift, mask, gains, time };
  const finished = state.finished.slice();
  for (const id of manifest.cargo) finished[id]--;
  const next = { ...state, finished, sold: state.sold + manifest.cargo.length, trades: state.trades.concat(receipt) };
  for (const [id, n] of Object.entries(gains)) next[id] += n;
  return { next, receipt };
}
