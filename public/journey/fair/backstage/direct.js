import { floorPlan, propHint, setStatus, swap } from './set.js';
import { attempt, crossing, nextMove } from './blocking.js';
import { evidence, testimonyHint, verdict } from './testimony.js';

const scenes = ['story','props','blocking','deduction','ending'];

export function direct(seed,level) {
  if (![1,2,3].includes(level)) throw new RangeError('Unknown theatre level');
  let side, plan, marks, route, notes, decision;
  let sets=[], path=[], pending=null, role=null, witness=null, checked=null;
  let step=0;
  const help = new Set();
  const stars = () => help.size === 0 ? 3 : help.size < 3 ? 2 : 1;
  function ready() {
    switch (step) {
      case 0:return side != null;
      case 1:return setStatus(plan,sets.at(-1)).complete;
      case 2:return marks.index === route.marks.length;
      case 3:return !!checked?.correct;
      case 4:return decision != null;
      default:return false;
    }
  }
  function advance() {
    if (!ready()) return false;
    if (step === 0) {
      plan = floorPlan(seed,level,side);
      sets = [plan.start];
    }
    if (step === 1) {
      pending = null;
      route = crossing(seed,level,side,sets.at(-1));
      marks = route.start;
    }
    if (step === 2) {
      notes = evidence(seed,level,side,route.choices);
    }
    step++;
    return true;
  }
  function trade(a,b) {
    const next = swap(sets.at(-1),a,b);
    if (!next) return false;
    if (sets.length > 64) sets.shift();
    sets.push(next);
    pending = null;
    return true;
  }
  function undo() {
    if (step === 1 && pending != null) {
      pending = null;
      return true;
    }
    if (step === 1 && sets.length > 1) {
      sets.pop();
      return true;
    }
    if (step === 2 && path.length) {
      marks = path.pop();
      return true;
    }
    return false;
  }
  function walk(move) {
    if (marks.beat >= route.limit) return false;
    const next = attempt(route,marks,move);
    if (next.error) return false;
    path.push(marks);
    marks = next;
    return true;
  }
  function reset() {
    if (step === 1) {
      sets = [plan.start];
      pending = null;
    } else if (step === 2) {
      path = [];
      marks = route.start;
    } else if (step === 3) {
      role = witness = checked = null;
    } else return false;
    return true;
  }
  function choose(kind,value) {
    if (!Number.isInteger(value) || value < 0) return false;
    if (step === 0 && kind === 'perspective' && value < 2) side = value;
    else if (step === 1 && kind === 'place' && value < plan.pieces.length) {
      if (pending == null) pending = value;
      else if (pending === value) pending = null;
      else return trade(pending,value);
    } else if (step === 3 && kind === 'role' && notes.people.some(p => p.role === value)) {
      role = value;
      checked = null;
    } else if (step === 3 && kind === 'witness' && value < notes.said.length) {
      witness = value;
      checked = null;
    } else if (step === 4 && kind === 'ending' && value < 2) decision = value;
    else return false;
    return true;
  }
  function hint() {
    if (ready()) return null;
    if (step === 1) return {kind:'place',pair:propHint(plan,sets.at(-1))};
    if (step === 2) return {kind:'walk',move:nextMove(route,marks)};
    if (step === 3) return testimonyHint(notes,role,witness) || {kind:'check'};
    return null;
  }
  function apply() {
    const tip = hint();
    if (!tip) return false;
    let ok;
    if (tip.kind === 'place') ok = trade(...tip.pair);
    else if (tip.kind === 'walk') ok = tip.move === 'undo' ? undo() : walk(tip.move);
    else if (tip.kind === 'check') return command('check');
    else ok = choose(tip.kind,tip.value);
    if (ok) help.add(step);
    return ok;
  }
  function command(kind,value) {
    if (kind === 'next') return advance();
    if (kind === 'apply') return apply();
    if (kind === 'undo') return undo();
    if (kind === 'reset') return reset();
    if (kind === 'walk' && step === 2) return walk(value);
    if (kind === 'check' && step === 3) {
      checked = verdict(notes,role,witness);
      return checked !== null;
    }
    return choose(kind,value);
  }
  function view() {
    return {
      step,scene:scenes[step],side,plan,set:sets.at(-1),pending,
      canUndo:step === 1 ? pending != null || sets.length>1 : step === 2 && path.length>0,
      route,marks,notes,role,witness,checked,decision,
      helped:help.has(step),ready:ready(),stars:stars(),
    };
  }
  return {command,hint,view};
}
