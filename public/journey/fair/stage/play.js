import { audition, fits, castingHint, companySeed } from './company.js';
import { rainPlan, inspectRain, shelterHint } from './rain.js';
import { cueSheet, inspectCues, cueHint } from './cues.js';
import { lightPlan, trace, lightHint } from './lights.js';

const scenes = ['cast', 'rain', 'cues', 'lights'];
const switchAt = (values,i,value) => values.map((v,j) => i === j ? value : v);

// Four continuous calls managed independently from rendering. Only close
// the curtain after confirming a solved lighting scene. No score can leak
// through abort, duplicate confirmations or restarting one of the calls.
export function produce(seed, level) {
  if (![1,2,3].includes(level)) throw new RangeError('Expected a stage level from 1 to 3');
  let step = 0, cast, order;
  let state = [], plan = audition(seed,level), history = [];
  const helped = new Set();
  function check() {
    if (step === 0) return {clear:fits(plan,state)};
    if (step === 1) return inspectRain(plan,state);
    if (step === 2) return inspectCues(plan,state);
    if (step === 3) return trace(plan,state);
    return {clear:false};
  }
  function view() {
    return {
      scene:scenes[step], step, plan, data:state.slice(), status:check(),
      assisted:helped.has(step), undoable:history.length > 0,
      stars:helped.size === 0 ? 3 : helped.size <= 2 ? 2 : 1,
    };
  }
  function hint() {
    if (step === 0) return castingHint(plan,state);
    if (step === 1) return shelterHint(plan,state);
    if (step === 2) return cueHint(plan,state);
    if (step === 3) return lightHint(plan,state);
    return null;
  }
  function move(id, offset) {
    if (step >= scenes.length || !Number.isInteger(id) || id < 0) return false;
    let next;
    if (step === 0) {
      if (!plan.pool.includes(id)) return false;
      if (state.includes(id)) next = state.filter(v => v !== id);
      else if (state.length < plan.count) next = [...state,id];
    }
    if (step === 1 && id < state.length && offset !== state[id]) {
      next = switchAt(state,id,offset);
      if (!inspectRain(plan,next)) return false;
    }
    if (step === 2 && plan.order.includes(id)) {
      if (state.includes(id)) next = state.filter(v => v !== id);
      else next = [...state,id];
    }
    if (step === 3 && id < state.length) next = switchAt(state,id,!state[id]);
    if (!next) return false;
    if (history.length >= 64) history.shift();
    history.push(state);
    state = next;
    return true;
  }
  function apply() {
    const tip = hint();
    if (!tip) return false;
    const ok = step === 1 ? move(tip.lane, tip.offset) :
      step === 3 ? move(tip.index) : move(tip.id);
    if (ok) helped.add(step);
    return ok;
  }
  function reset() {
    if (step >= scenes.length) return false;
    history = [];
    state = plan.initial?.slice() || [];
    return true;
  }
  function undo() {
    if (step >= scenes.length || !history.length) return false;
    state = history.pop();
    return true;
  }
  function advance() {
    if (!check().clear) return false;
    if (step === 0) {
      cast = state.slice().sort((a,b) => a-b);
      plan = rainPlan(cast, seed, level);
    }
    if (step === 1) plan = cueSheet(cast,seed,level);
    if (step === 2) {
      order = state.slice();
      const routeSeed = order.reduce((s,id) => (Math.imul(s,31) + id) >>> 0, companySeed(seed,cast));
      plan = lightPlan(order,routeSeed,level);
    }
    step++;
    if (step < scenes.length) reset();
    return true;
  }
  return {view,move,apply,undo,reset,hint,advance};
}
