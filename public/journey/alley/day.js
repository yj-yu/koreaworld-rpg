import { postActions, mailAction, sweep } from './lamplight.js';
import { searchActions, investigate } from './tracking.js';
import { rescueAction, rescueActions, afterRise } from './high-water.js';
import { beckon } from './escort.js';

// The street clock moves only when a choice is accepted. Pausing, switching
// tabs or skipping a jump animation cannot change the weather or a visit.
export const ENERGY = 5;
export const actions = ['rest', 'watch', 'call', 'blink', 'eat'];
export function raining(block, turn) {
  return block.rain.some(([a, b]) => turn >= a && turn < b);
}

export function passing(block, at, turn) {
  return block.visitors.some(w => w.at === at && (turn % w.period) === w.phase);
}

export function sunny(place, turn) {
  return !!place.heat && turn >= place.heat[0] && turn <= place.heat[1];
}

export function present(block, turn) {
  return turn >= block.guest.start && turn <= block.guest.end;
}

export function heatMark(block, pad) {
  const i = block.pads.filter(p => p.heat).indexOf(pad);
  return i < 0 ? 0 : 1 << i;
}

export function allWarm(block) {
  return (1 << block.pads.filter(p => p.heat).length) - 1;
}

export function morning(block) {
  return { ...(block.post ? { exposure: 0 } : {}), ...(block.flood ? { pump: 0, used: false } : {}), ...(block.kitten ? { kitten: block.kitten } : {}), at: block.start, turn: 0, energy: block.initialEnergy ?? ENERGY, found: 0, trust: 0, result: null };
}

function move(block, state, action, next) {
  const pad = block.byId.get(action);
  if (!pad) return { error: 'missing' };
  const wet = raining(block, state.turn);
  const crossing = block.edges[Number(wet)].get(state.at).get(action);
  if (crossing.error) {
    if (wet && block.edges[0].get(state.at).get(action).path) return { error: 'slippery' };
    return crossing;
  }
  if (passing(block, action, next.turn)) return { error: 'busy' };
  const { path } = crossing;
  if (path.cost > state.energy) return { error: 'tired' };
  next.at = action;
  next.energy -= path.cost;
  if (action !== block.guest.at) next.trust = 0;
  return { path, event: path.flight ? 'jump' : 'walk' };
}

function pause(block, state, action, next) {
  const pad = block.byId.get(state.at);
  if (action === 'watch') return { event: 'watch' };
  if (action === 'rest') {
    if (!pad.shelter && raining(block, state.turn)) return { error: 'wet' };
    const warm = sunny(pad, state.turn);
    next.energy = Math.min(ENERGY, state.energy + (warm ? 4 : 2));
    if (warm) {
      const mark = heatMark(block, pad);
      next.found |= mark;
      if (!(state.found & mark)) return { event: 'scent', scent: pad.scent };
    }
    return { event: 'nap' };
  }
  if (block.post) return mailAction(block, state, action, next);
  if (block.search) return investigate(block, state, action, next);
  if (block.flood) return rescueAction(block, state, action, next);
  if (block.kitten) {
    if (action !== 'beckon') return { error: 'missing' };
    return beckon(block, state, next, raining(block, state.turn), passing(block, state.at, next.turn));
  }
  if (block.guest.at !== state.at) return { error: 'away' };
  if (!present(block, state.turn)) return { error: 'absent' };
  if (action === 'call') {
    if (state.trust) return { error: 'already' };
    next.trust = 1;
    return { event: 'crouch' };
  }
  if (action === 'blink') {
    if (state.trust === 0) return { error: 'callFirst' };
    if (state.trust > 1) return { error: 'already' };
    next.trust = 2;
    return { event: 'bowl' };
  }
  if (state.trust !== 2) return { error: 'blinkFirst' };
  if (state.found !== allWarm(block)) return { error: 'more' };
  next.result = 'home';
  return { event: 'meal' };
}

export function choice(block, state, action) {
  if (state.result) return { error: 'over' };
  const next = { ...state, turn: state.turn + 1 };
  const special = block.post ? postActions.includes(action) : block.search ? searchActions.includes(action) : block.flood ? rescueActions.includes(action) : block.kitten && action === 'beckon';
  let update = actions.includes(action) || special ? pause(block, state, action, next) : move(block, state, action, next);
  if (update.error) return update;
  if (block.post) update = sweep(block, action, update, next);
  if (block.flood) {
    const result = afterRise(block, state, action, { ...update, next });
    if (result.error || next.result) return result;
  }
  if (!next.result && (next.turn >= block.turns || next.turn > block.guest.end)) next.result = 'night';
  return { ...update, next };
}

export function possible(block, state) {
  const options = [];
  const calls = block.post ? postActions : block.search ? searchActions : block.flood ? rescueActions : block.kitten ? ['beckon'] : ['eat', 'blink', 'call'];
  for (const key of [...calls, 'rest', ...block.byId.keys(), 'watch']) {
    const attempt = choice(block, state, key);
    if (attempt.error) continue;
    if (key === 'rest' && attempt.next.energy === state.energy && attempt.next.found === state.found) continue;
    options.push({ key, ...attempt });
  }
  return options;
}

export function replay(block, history) {
  if (!Array.isArray(history) || history.length > block.turns) return null;
  let state = morning(block);
  const events = [];
  for (const key of history) {
    if (typeof key !== 'string') return null;
    const update = choice(block, state, key);
    if (update.error) return null;
    events.push({ ...update, key });
    state = update.next;
  }
  return { state, events };
}
