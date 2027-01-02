import { arrangement, observe, solutions } from './script.js';

const capacity = 64;
const maxMoves = 9999999;

function validState(level,state) {
  if (!Array.isArray(state) || state.length!==4 || ![0,1].includes(state[0])) return false;
  const board = arrangement(level,state[0]);
  return board.ranges.every(([low,high],i)=>
    Number.isInteger(state[i+1]) && state[i+1]>=low && state[i+1]<=high);
}

function apply(level,state,key) {
  if (!Number.isInteger(key) || key<0 || key>6) return null;
  const next = state.slice();
  if (!key) next[0] = 1-next[0];
  else next[Math.ceil(key/2)] += key%2 ? -1 : 1;
  return validState(level,next) ? next : null;
}

function initial(level) {
  return [0,...arrangement(level,0).start];
}

export function restoreWatch(level,data) {
  if (data?.v!==1 || data.level!==level || !validState(level,data.base) ||
      !Array.isArray(data.steps) || data.steps.length>capacity ||
      !Number.isSafeInteger(data.moves) || data.moves<data.steps.length || data.moves>maxMoves ||
      Object.keys(data).some(key=>!['v','level','base','steps','moves'].includes(key))) return null;
  if (data.moves<=capacity && initial(level).some((v,i)=>data.base[i]!==v)) return null;
  const states = [data.base.slice()];
  for (const command of data.steps) {
    const next = apply(level,states.at(-1),command);
    if (!next) return null;
    states.push(next);
  }
  return states;
}

export function watch(level,draft,save) {
  const loaded = restoreWatch(level,draft);
  const protect = draft!=null && !loaded;
  const choices = new Map();
  let states = loaded || [initial(level)];
  let steps = loaded ? draft.steps.slice() : [];
  let moves = loaded ? draft.moves : 0;
  let sent = false;
  const current = () => states.at(-1);
  const board = () => arrangement(level,current()[0]);
  const values = () => current().slice(1);
  let result = observe(board(),values());

  function commit(reset=false) {
    result = observe(board(),values());
    moves = reset ? 0 : Math.min(maxMoves,moves+1);
    if (!protect) save(reset || sent ? null : {
      v:1, level, moves, base:states[0].slice(), steps:steps.slice()
    });
    return true;
  }
  function hint() {
    if (sent) return null;
    if (result.complete) return 7;
    const mode = current()[0];
    if (!choices.has(mode)) choices.set(mode,solutions(board()));
    const candidates = choices.get(mode);
    const where = values();
    const distance = a => a.reduce((sum,v,i)=>sum+Math.abs(v-where[i]),0);
    const target = candidates.reduce((a,b)=>distance(a)<=distance(b) ? a : b);
    const index = target.findIndex((v,i)=>v!==where[i]);
    return 1+2*index+Number(target[index]>where[index]);
  }

  return {
    protect,
    get moves() { return moves; },
    get board() { return board(); },
    get values() { return values(); },
    get sent() { return sent; },
    get report() { return result; },
    get canUndo() { return !sent && steps.length>0; },
    hint,
    act(command) {
      if (sent) return false;
      if (command===7) {
        if (!result.complete) return false;
        sent = true;
        return commit();
      }
      const next = apply(level,current(),command);
      if (!next) return false;
      states.push(next);
      steps.push(command);
      if (steps.length>capacity) {
        states.shift();
        steps.shift();
      }
      return commit();
    },
    undo() {
      if (sent || !steps.length) return false;
      steps.pop();
      states.pop();
      return commit();
    },
    restart() {
      if (sent) return false;
      states = [initial(level)];
      steps = [];
      return commit(true);
    }
  };
}
