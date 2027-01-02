import { canals, regatta, sail, finished } from './canal.js';
import { check } from '../journal/archive.js';

export const maximum = 128;
export function replay(race, line) {
  if (typeof line !== 'string' || line.length > maximum || !/^[0-4]*$/.test(line)) return null;
  const frames = [race.initial];
  for (const digit of line) {
    const step = sail(race.canal, frames.at(-1), Number(digit));
    if (!step) return null;
    frames.push(step);
  }
  const state = frames.at(-1);
  return { frames, state, done: finished(race.canal, state), left: race.cost(state) };
}

function clean() {
  return { line: '', redo: '', best: '' };
}

export function steer(race, run, action) {
  const { line, redo, best } = run;
  if (action === 'reset') return { ...clean(), best };
  if (action === 'undo') {
    if (!line.length) return null;
    return { line: line.slice(0, -1), redo: line.at(-1) + redo, best };
  }
  if (action === 'redo') {
    if (!redo.length) return null;
    return { line: line + redo[0], redo: redo.slice(1), best };
  }
  if (!Number.isInteger(action) || action < 0 || action > 4) return null;
  const next = line + action;
  const result = replay(race, next);
  if (!result) return null;
  const record = result.done && (!best || next.length < best.length);
  return { line: next, redo: '', best: record ? next : best };
}

export const fleet = {
  fresh: () => ({ index: 0, runs: canals.map(clean) }),
  encode: data => data,
  fits: () => true,
  decode(book, data) {
    check(Number.isInteger(data?.index) && !!canals[data.index]);
    check(Array.isArray(data.runs) && data.runs.length === canals.length);
    const runs = data.runs.map(({ line, redo, best }, i) => {
      const race = regatta(book, i);
      check(typeof line === 'string' && typeof redo === 'string' && typeof best === 'string');
      const end = replay(race, line + redo);
      check(end && (!best || replay(race, best)?.done));
      check(!end.done || best && best.length <= line.length + redo.length);
      return { line, redo, best };
    });
    return { index: data.index, runs };
  },
};
