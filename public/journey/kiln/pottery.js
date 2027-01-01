import { cylinder, distance, stroke, throwClay } from './wheel.js';
import { rings, offsets, steps, turn } from './ornament.js';
import { controls, hearth, run, schedule } from './firing.js';

export function blank() {
  return { clay: [], paint: null, turns: [], stokes: [] };
}
export const empty = () => ({ draft: blank(), best: null });
const exact = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const paints = n => Number.isInteger(n) && n >= 0 && n < 5;

export function inspect(order, draft) {
  if (!draft || !(draft.paint === null || paints(draft.paint))) return null;
  const shape = throwClay(draft.clay);
  if (!shape) return null;
  const bands = rings(order, draft.turns);
  if (!bands) return null;
  const size = distance(shape, order.form.shape);
  const clean = bands.every(n => n === 0) && draft.paint === order.glaze;
  if (size && (draft.paint !== null || draft.turns.length)) return null;
  if (draft.paint === null && draft.turns.length) return null;
  const kiln = run(schedule(order), draft.stokes);
  if (!kiln || ((!clean || size) && draft.stokes.length)) return null;
  const done = kiln.state.index === schedule(order).length;
  const phase = size ? 'wheel' : !clean ? 'pattern' : done ? 'finish' : 'heat';
  return { shape, bands, size, phase, kiln, done };
}

export function grade(order, draft, fire = hearth(order)) {
  const view = inspect(order, draft);
  if (!view?.done) return null;
  const extra = draft.clay.length - distance(cylinder(), order.form.shape);
  const spins = draft.turns.length - steps(order, offsets(order)).length;
  const loss = view.kiln.state.penalty - fire.optimum.cost;
  const total = extra + spins + loss;
  const stars = 1 + Number(total <= 6) + Number(total === 0);
  return { extra, spins, loss, total, stars };
}

export function validPage(order, page) {
  const draft = inspect(order, page?.draft);
  if (!draft) return false;
  if (page.best === null) return !draft.done;
  const best = grade(order, page.best);
  return !!best && (!draft.done || best.total <= grade(order, page.draft).total);
}

export function change(order, page, action) {
  const draft = page.draft;
  const view = inspect(order, draft);
  if (!view) return null;
  const { type, id, from, to } = action;
  const { phase, bands, shape } = view;
  let next;
  if (type === 'fresh') next = blank();
  else if (type === 'recall' && page.best) next = page.best;
  else if (type === 'undo') {
    if (draft.stokes.length) next = { ...draft, stokes: draft.stokes.slice(0, -1) };
    else if (draft.turns.length) next = { ...draft, turns: draft.turns.slice(0, -1) };
    else if (draft.paint !== null) next = { ...draft, paint: null };
    else if (draft.clay.length) next = { ...draft, clay: draft.clay.slice(0, -1) };
  } else if (type === 'stroke' && phase === 'wheel' && stroke(shape, from, to)) {
    next = { ...draft, clay: [...draft.clay, [from, to]] };
  } else if (type === 'glaze' && phase === 'pattern' && paints(id)) {
    next = { ...draft, paint: id };
  } else if (type === 'turn' && phase === 'pattern' && draft.paint !== null && turn(order, bands, id)) {
    next = { ...draft, turns: [...draft.turns, id] };
  } else if (type === 'fire' && phase === 'heat' && Number.isInteger(id) && controls[id] &&
      action.index === draft.stokes.length) {
    next = { ...draft, stokes: [...draft.stokes, id] };
  } else if (type === 'revisit' && Number.isInteger(id) && id >= 0 && id < draft.stokes.length) {
    next = { ...draft, stokes: draft.stokes.slice(0, id) };
  }
  if (!next || exact(draft, next)) return null;
  const result = inspect(order, next);
  if (!result) return null;
  if (result.done && (!page.best || grade(order, next).total < grade(order, page.best).total)) {
    return { draft: next, best: next };
  }
  return { draft: next, best: page.best };
}
