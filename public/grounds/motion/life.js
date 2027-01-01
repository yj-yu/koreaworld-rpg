// What a machine does now and what it does next. A round that has begun is brought to its end: a wheel lets its riders out, a crane puts its load down. Then comes what
// lies between two ways of going, if there is something, such as a jib that is turned into the wind, and then the next one.
import { EVER, phaseAt } from './plan.js';
import { shape } from './shapes.js';

/** m: the machine, place: where its frame stands */
export function createLife(m, place) {
  return { m, place, made: new Map(), mode: null, plan: null, begin: -EVER, until: EVER, queue: [], coming: null, near: false, over: false };
}

/** The plan of a mode with its shapes, in steps */
export function* planned(life, mode) {
  const made = life.m.plan(mode, life.place);
  const plan = typeof made.next === 'function' ? yield* made : made; // long ones are made in steps too
  yield;
  yield* shape(plan, life.made);
  return plan;
}

export function start(life, mode, plan, begin = -EVER) {
  Object.assign(life, { mode, plan, begin, until: EVER, coming: null, over: false });
}

/** The second at which the last of the rounds that have begun by `until` is over */
export function restAt({ plan, begin }, until) {
  if (plan.once) return begin + plan.cycle;
  let end = until;
  const seen = new Set();
  for (const part of plan.parts) {
    if (seen.has(part.shift)) continue;
    seen.add(part.shift);
    const f = phaseAt(plan, part, until, begin);
    if (f > 0) end = Math.max(end, until + (1 - f) * plan.cycle);
  }
  return end;
}

/**
 * Brings a life up to what is wanted. now: second of the world. make(life, mode): asks for a plan, which is put into life.coming when it is ready.
 * jump: the clock was set or nobody looks, so that nothing has to be brought to an end. Answers whether the times or the plan are others than before
 */
export function live(life, want, now, make, jump) {
  const goal = life.queue.length ? life.queue.at(-1) : life.mode;
  if (want !== goal) {
    life.queue = want === null ? [null] : [...(jump ? [] : life.m.between?.(life.mode, want) || []), want];
    if (want === life.mode && !life.plan.once) { // it goes on as before
      life.queue = [];
      const was = life.until;
      life.until = EVER;
      return was !== EVER;
    }
    life.coming = null;
  }
  if (!life.queue.length) return false;
  let changed = false;
  if (want !== null && life.m.alike?.(life.mode, want)) { // the same rounds, only seen otherwise
    if (life.coming?.mode !== want) make(life, want);
    if (!life.coming.plan) return false;
    life.queue = [];
    Object.assign(life, { mode: want, plan: life.coming.plan, coming: null });
    return true;
  }
  if (life.until === EVER) {
    life.until = now;
    life.rest = restAt(life, now);
    changed = true;
  }
  const next = life.queue[0];
  if (next !== null && life.coming?.mode !== next) make(life, next);
  if (!jump && now < life.rest) return changed;
  if (next === null) {
    life.over = true;
    return changed;
  }
  if (life.coming?.mode !== next || !life.coming.plan) return changed;
  life.queue.shift();
  const { plan } = life.coming;
  start(life, next, plan, jump ? -EVER : now);
  return true;
}
