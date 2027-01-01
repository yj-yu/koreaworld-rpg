import {sites} from './sites.js';
import {layout,blank,inspect,solution} from './path.js';

const limit = 72;

export function workshop(level,hold,draft) {
  const site = layout(sites[level]);
  let history = [blank(site)];
  let cursor = 0;
  let moves = 0;
  let focus = 0;
  let tick = 0;
  let restored = true;
  let hint;
  const plan = ()=>history[cursor];
  let report = inspect(site,plan(),hold);

  function valid(p) {
    return Array.isArray(p) && p.length===site.plots.length &&
      p.every(n=>[0,1,2].includes(n)) &&
      p.reduce((s,n)=>s+n,0)<=site.budget;
  }

  function restore() {
    const {stack,position,turns,person} = draft;
    if (draft.v!==1 || draft.level!==level || draft.hold!==hold ||
        !Array.isArray(stack) || !stack.length || stack.length>limit ||
        !Number.isInteger(position) || !stack[position] ||
        !Number.isInteger(turns) || turns<stack.length-1 || turns>999999 ||
        !Number.isInteger(person) || !site.riders[person]) return false;
    for (const [i,p] of stack.entries()) {
      if (!valid(p)) return false;
      if (i && p.filter((n,j)=>n!==stack[i-1][j]).length!==1) return false;
    }
    if (turns<limit-1 && stack[0].some(Boolean)) return false;
    history = stack.map(p=>p.slice());
    cursor = position;
    moves = turns;
    focus = person;
    return true;
  }
  function update() {
    report = inspect(site,plan(),hold);
    hint = null;
    tick = 0;
  }
  if (draft!=null) {
    restored = restore();
    update();
  }

  function edit(i,value) {
    if (!Number.isInteger(i) || !site.plots[i] ||
        ![0,1,2].includes(value) || plan()[i]===value) return false;
    const next = plan().slice();
    next[i] = value;
    if (!valid(next)) return false;
    history.splice(cursor+1);
    history.push(next);
    if (history.length>limit) history.shift();
    cursor = history.length-1;
    moves = Math.min(999999,moves+1);
    update();
    return true;
  }
  function rewind(delta) {
    if (![-1,1].includes(delta) || !history[cursor+delta]) return false;
    cursor += delta;
    update();
    return true;
  }
  function reset() {
    history = [blank(site)];
    cursor = 0;
    moves = 0;
    update();
  }
  function travel(turn) {
    if (!Number.isInteger(turn)) return;
    tick = Math.min(Math.max(0,turn),report.trips[focus].steps.length);
  }
  function select(index) {
    if (!Number.isInteger(index) || !site.riders[index]) return;
    focus = index;
    tick = 0;
  }
  function recommend() {
    if (report.solved) return null;
    hint = solution(site,plan(),hold)?.changes[0] ?? null;
    return hint;
  }
  return {
    site,hold,restored,edit,rewind,reset,select,travel,recommend,
    get focus() { return focus; },
    get tick() { return tick; },
    get hint() { return hint; },
    get undo() { return cursor>0; },
    get redo() { return cursor+1<history.length; },
    get plan() { return plan().slice(); },
    get report() { return report; },
    get result() { return report.solved ? {moves,seconds:report.seconds} : null; },
    get alternate() { return inspect(site,plan(),!hold); },
    get draft() {
      return {v:1,level,hold,stack:history.map(p=>p.slice()),position:cursor,turns:moves,person:focus};
    }
  };
}
