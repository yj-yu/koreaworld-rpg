import { network } from './networks.js';
import { boardTrip, initial, journeys, metrics, rank, solved } from './routing.js';

const priorities = ['early', 'walk', 'buffer'];

// Persist choices rather than user-supplied travel times or seat claims.
// Reject unknown fields so an older tab cannot erase newer save data.
export function replay(board, hold, data) {
  if (data?.v !== 1 || data.level !== board.level || data.hold !== hold ||
      !Array.isArray(data.steps) || data.steps.length > board.stops.length * board.riders.length ||
      !Number.isSafeInteger(data.undos) || data.undos < 0 || data.undos > 90000 ||
      !priorities.includes(data.priority) ||
      Object.keys(data).some(key => !['v', 'level', 'hold', 'steps', 'undos', 'priority'].includes(key))) return null;
  const states = [initial(board, hold)];
  for (const key of data.steps) {
    const result = boardTrip(states.at(-1), key);
    if (!result.state) return null;
    states.push(result.state);
  }
  return states;
}

export function planner(level, hold, data, save) {
  const board = network(level);
  const restored = replay(board, hold, data);
  const practice = data != null && !restored;
  const states = restored || [initial(board, hold)];
  const steps = restored ? [...data.steps] : [];
  let undos = restored ? data.undos : 0;
  let priority = restored ? data.priority : 'early';
  let pending = null;

  function record() {
    if (!practice) save({ v: 1, level, hold, steps: [...steps], undos, priority });
  }
  function alternatives() {
    pending ??= journeys(states.at(-1));
    return rank(pending, priority);
  }
  function sortBy(value) {
    if (!priorities.includes(value)) return false;
    priority = value;
    record();
    return true;
  }
  function choose(key) {
    const result = boardTrip(states.at(-1), key);
    if (result.state) {
      states.push(result.state);
      steps.push(key);
      pending = null;
      record();
    }
    return result;
  }
  function undo() {
    if (!steps.length) return false;
    states.pop();
    steps.pop();
    undos = Math.min(90000, undos + 1);
    pending = null;
    record();
    return true;
  }
  function hint() {
    if (solved(states.at(-1))) return null;
    return alternatives()[0]?.path[0] || 'undo';
  }
  return {
    practice, sortBy, choose, undo, hint, alternatives,
    get depth() { return steps.length; },
    get state() { return states.at(-1); },
    get priority() { return priority; },
    get result() {
      const state = states.at(-1);
      if (!solved(state)) return null;
      // The family travels in parallel. Include the bus delay once,
      // measuring to the last arrival from the undelayed reference clock.
      return { moves: steps.length + undos, seconds: metrics(state).end };
    }
  };
}
