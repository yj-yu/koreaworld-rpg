import { tank, tankPath } from './tank.js';
import { guide, fibre } from './fibre.js';
import { prism, spectrum } from './prism.js';

export function challenge(mode,level) {
  if (![0,1,2].includes(mode) || !Number.isInteger(level) || level < 0 || level > 7) {
    throw new RangeError('Invalid experiment');
  }
  return [tank,fibre,prism][mode](level);
}

export function measure(board,values) {
  return [tankPath,guide,spectrum][board.mode](board,values);
}

export function valid(board,values) {
  return Array.isArray(values) && values.length === board.ranges.length && board.ranges.every(([lo,hi],i) =>
    Number.isInteger(values[i]) && lo <= values[i] && values[i] <= hi);
}

export function revise(board, values, index, value) {
  if (!Number.isInteger(index) || index < 0 || index >= board.ranges.length || values[index] === value) return null;
  const next = values.slice();
  next[index] = value;
  return valid(board,next) ? next : null;
}

// The settings are detented. Enumerating them includes non-monotone
// routes such as multiple bounces and alternate prism faces.
export function solutions(board) {
  const answers = [];
  const settings = [];
  function visit(i) {
    if (i === board.ranges.length) {
      if (measure(board,settings).complete) answers.push(settings.slice());
      return;
    }
    const [lo,hi] = board.ranges[i];
    for (let v=lo;v<=hi;v++) {
      settings[i] = v;
      visit(i+1);
    }
  }
  visit(0);
  return answers;
}

export function bestRoute(values,answers) {
  let best = null;
  for (const answer of answers) {
    const cost = answer.reduce((sum,v,i) => sum+Math.abs(v-values[i]),0);
    if (!best || cost < best.cost) best = {cost,answer};
  }
  if (!best || !best.cost) return null;
  // Prefer changing material first so that the user sees its effect
  // before making fine adjustments to launch geometry.
  const index = [2,0,1].find(i => values[i] !== best.answer[i]);
  const value = values[index]+Math.sign(best.answer[index]-values[index]);
  return {...best,index,value};
}

export function recover(board,data) {
  if (data?.v !== 1 || data.mode !== board.mode || data.level !== board.level ||
      !Array.isArray(data.history) || !data.history.length || data.history.length > 81 ||
      !Number.isSafeInteger(data.moves) || data.moves >= 10000000 ||
      data.moves < data.history.length-1 || Object.keys(data).some(k => !['v','mode','level','history','moves'].includes(k))) return null;
  let previous = null;
  for (const row of data.history) {
    if (!valid(board,row) || measure(board,row).complete) return null;
    if (!previous && data.moves < 81 && row.some((v,i) => board.start[i] !== v)) return null;
    if (previous && row.filter((v,i) => previous[i] !== v).length !== 1) return null;
    previous = row;
  }
  return data.history.map(s => [...s]);
}

export function attempt(board,draft,save) {
  const loaded = recover(board,draft);
  const protectedDraft = draft != null && !loaded;
  let history = loaded || [[...board.start]];
  let moves = loaded ? draft.moves : 0;
  let reading = measure(board,history.at(-1));
  let choices = null;
  function commit(reset = false) {
    moves = reset ? 0 : Math.min(9999999,moves+1);
    reading = measure(board,history.at(-1));
    if (!protectedDraft) save(reset || reading.complete ? null : {
      v:1, mode:board.mode, level:board.level, moves, history:history.map(row => row.slice())
    });
    return true;
  }
  return {
    board, protectedDraft,
    get values() { return history.at(-1); },
    get moves() { return moves; },
    get canUndo() { return history.length > 1 && !reading.complete; },
    get reading() { return reading; },
    set(index,value) {
      if (reading.complete) return false;
      const next = revise(board,history.at(-1),index,value);
      if (!next) return false;
      history.push(next);
      if (history.length > 81) history.shift();
      return commit();
    },
    undo() {
      if (history.length < 2 || reading.complete) return false;
      history.pop();
      return commit();
    },
    reset() {
      if (reading.complete) return false;
      history = [[...board.start]];
      return commit(true);
    },
    hint() {
      if (reading.complete) return null;
      choices ??= solutions(board);
      return bestRoute(history.at(-1),choices);
    }
  };
}
