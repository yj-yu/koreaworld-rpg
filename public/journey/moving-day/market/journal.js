import { fair } from './fairs.js';
import { act, openFair, turnsPerRound } from './exchange.js';
import { plan } from './plans.js';

function counter(value) {
  return Number.isSafeInteger(value) && value >= 0 && value < 990000;
}

export function replay(day, data) {
  if (data?.version !== 1 || data.level !== day.level || !Array.isArray(data.steps)
    || data.steps.length > day.rounds.length * turnsPerRound
    || !counter(data.hints) || !counter(data.undos)) return null;
  const history = [openFair(day)];
  for (const key of data.steps) {
    const result = act(history.at(-1), key);
    if (!result.state) return null;
    history.push(result.state);
  }
  return history;
}

export function visit(level, data, save) {
  const day = fair(level);
  const restored = replay(day, data);
  const practice = data != null && !restored;
  const history = restored || [openFair(day)];
  const steps = restored ? [...data.steps] : [];
  let hints = restored ? data.hints : 0;
  let undos = restored ? data.undos : 0;
  let suggestion = null;
  function record() {
    if (!practice) save({ version: 1, level, steps: [...steps], hints, undos });
  }
  function hint() {
    if (history.at(-1).phase === 'won') return null;
    if (!suggestion) {
      suggestion = plan(history.at(-1))?.[0] || 'undo';
      hints = Math.min(989999, hints + 1);
      record();
    }
    return suggestion;
  }
  function play(key) {
    const result = act(history.at(-1), key);
    if (result.state) {
      history.push(result.state);
      steps.push(key);
      suggestion = null;
      record();
    }
    return result;
  }
  function undo() {
    if (!steps.length) return false;
    history.pop();
    steps.pop();
    suggestion = null;
    undos = Math.min(989999, undos + 1);
    record();
    return true;
  }
  return {
    get state() { return history.at(-1); },
    get depth() { return steps.length; },
    get stats() { return { hints, undos }; },
    get result() {
      if (history.at(-1).phase !== 'won') return null;
      return { moves: steps.length + undos, score: Math.max(10, 100 - hints * 2 - undos) };
    },
    play, hint, undo, practice
  };
}
