// Fictional mission rules. A flood level is sampled after each action,
// including the turn that starts the pump. Levels are in centimetres.
export const rescueActions = ['signal', 'drainWater', 'boardBoat'];

export function depthAt(block, turn, pump = 0) {
  const { rises, relief } = block.flood;
  let depth = -16;
  for (const [from, level] of rises) {
    if (from > turn) break;
    depth = level;
  }
  return Math.max(-16, depth - (pump > 0 ? relief : 0));
}

export function waterAfter(block, state, steps = 1) {
  return depthAt(block, state.turn + steps, Math.max(0, state.pump - steps));
}

export function flooded(pad, depth) {
  return Math.round(pad.y * 100) <= depth;
}

export function waiting(block, mask) {
  return block.flood.animals.filter((_, i) => !(mask & (1 << i)));
}

export function rescueAction(block, state, key, next) {
  const { animals, switchAt, boat, duration } = block.flood;
  if (key === 'drainWater') {
    if (state.at !== switchAt) return { error: 'findSwitch' };
    if (state.used) return { error: 'noBattery' };
    next.pump = duration;
    next.used = true;
    return { event: 'startedPump' };
  }
  if (key === 'signal') {
    const index = animals.findIndex(a => a.at === state.at);
    if (index === -1) return { error: 'emptyPerch' };
    const target = animals[index];
    if (state.found & (1 << index)) return { error: 'onBoard' };
    if (state.turn < target.from) return { error: 'hiding' };
    if (!state.trust && target.shy) {
      next.trust = 1;
      return { event: 'soothed' };
    }
    next.trust = 0;
    next.found |= 1 << index;
    return { event: 'rescued', scent: target.message };
  }
  if (key === 'boardBoat') {
    if (state.at !== boat) return { error: 'findBoat' };
    if (waiting(block, state.found).length) return { error: 'stillWaiting' };
    next.result = 'home';
    return { event: 'evacuated' };
  }
  return { error: 'missing' };
}

export function afterRise(block, state, key, update) {
  if (update.error) return update;
  const { next } = update;
  if (key !== 'drainWater') next.pump = Math.max(0, state.pump - 1);
  if (update.path) next.trust = 0;
  const depth = depthAt(block, next.turn, next.pump);
  // Refuse a known bad landing before advancing the clock. Waiting in
  // place may let rising water cut off a perch, which ends the attempt.
  if (update.path && flooded(block.byId.get(next.at), depth)) return { error: 'underWater' };
  if (next.result === 'home') return update;
  if (flooded(block.byId.get(next.at), depth)) {
    next.result = 'night';
    update.event = 'cutOff';
  } else if (waiting(block, next.found).some(a => flooded(block.byId.get(a.at), depth))) {
    next.result = 'night';
    update.event = 'perchLost';
  }
  return update;
}

export function forecastFlood(block, state, pad) {
  for (let i = 1; i <= block.turns - state.turn; i++) {
    if (flooded(pad, waterAfter(block, state, i))) return i;
  }
  return null;
}
