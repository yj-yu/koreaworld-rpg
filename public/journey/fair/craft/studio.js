import {wheel, borrow, lack, stroke} from './wheel.js';
import {sample, matches, ladle} from './glaze.js';
import {kiln, initial, move, onTrack, schedule} from './kiln.js';

export function order(seed, level, month) {
  const shape = wheel(seed, level, month);
  const request = sample(seed, level, shape.type);
  const oven = kiln(level, shape, request);
  return {shape, request, oven};
}

export function begin(job) {
  return {act:1, clay:job.shape.start, cups:[], fires:[initial()], motif:job.shape.type % 3, undo:[], hints:0, guided:false};
}

export function solved(job, state) {
  if (state.act === 1) return lack(state.clay, job.shape.target) === 0;
  if (state.act === 2) return matches(job.request, state.cups);
  const last = state.fires.at(-1);
  return last.turn === job.oven.turns && onTrack(job.oven, last);
}

export function help(job, state) {
  if (solved(job, state)) return null;
  if (state.act === 1) return stroke(state.clay, job.shape.target);
  if (state.act === 2) return ladle(job.request, state.cups);
  const plan = schedule(job.oven, state.fires.at(-1));
  return plan ? {type:'fire', action:plan[0]} : {type:'undo'};
}

export function craft(job, state, command) {
  const {act, clay, cups, undo, fires, hints} = state;
  const {type} = command;
  const updated = {...state, guided:false};
  const finished = solved(job, state);
  if (type === 'hint') {
    if (finished || state.guided) return state;
    return {...state, guided:true, hints:hints + 1};
  }
  if (type === 'take') {
    return !finished && state.guided ? craft(job, state, help(job, state)) : state;
  }
  if (type === 'next') {
    if (!finished || act === 3) return state;
    return {...updated, act:act + 1, undo:[]};
  }
  if (type === 'reset') {
    if (act === 1) return {...updated, clay:job.shape.start, undo:[]};
    if (act === 2) return {...updated, cups:[]};
    return {...updated, fires:[initial()]};
  }
  if (type === 'undo') {
    if (act === 1 && undo.length) return {...updated, clay:undo.at(-1), undo:undo.slice(0,-1)};
    if (act === 2 && cups.length) return {...updated, cups:cups.slice(0,-1)};
    if (act === 3 && fires.length > 1) return {...updated, fires:fires.slice(0,-1)};
    return state;
  }
  if (act === 2 && type === 'motif' && [0, 1, 2].includes(command.id)) {
    return {...updated, motif:command.id};
  }
  if (finished) return state;
  if (act === 1 && type === 'borrow') {
    const next = borrow(clay, command.from, command.to);
    if (next !== clay) return {...updated, clay:next, undo:[...undo.slice(-63), clay]};
  }
  if (act === 2 && type === 'add' && cups.length < job.request.capacity) {
    const id = command.id;
    if (Number.isInteger(id) && id >= 0 && id < job.request.count) return {...updated, cups:[...cups, id]};
  }
  if (act === 3 && type === 'fire' && onTrack(job.oven, fires.at(-1))) {
    const next = move(job.oven, fires.at(-1), command.action);
    if (next) return {...updated, fires:[...fires, next]};
  }
  return state;
}
