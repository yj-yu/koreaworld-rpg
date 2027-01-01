import { check } from '../journal/archive.js';
import { shifts, roster, dispatcher } from './dispatch.js';

const schedules = new WeakMap();

export function schedule(book, mode) {
  if (!schedules.has(book)) schedules.set(book, { grid: roster(book), planners: [] });
  const { grid, planners } = schedules.get(book);
  return planners[mode] ??= dispatcher(grid, shifts[mode]);
}

export const codec = {
  fresh: () => ({ mode: 0, days: shifts.map(() => ({ plan: [], best: [] })) }),
  encode: data => data,
  fits: () => true,
  decode(book, data) {
    check(Number.isInteger(data?.mode) && !!shifts[data.mode]);
    check(Array.isArray(data.days) && data.days.length === shifts.length);
    const days = data.days.map(({ plan, best }, index) => {
      const engine = schedule(book, index);
      const now = engine.inspect(plan);
      const record = engine.inspect(best);
      check(now && record && (!best.length || record.done));
      check(!now.done || record.done && record.state.ticks <= now.state.ticks);
      return { plan, best };
    });
    return { mode: data.mode, days };
  },
};

export function dispatch(day, engine, id) {
  const next = [...day.plan, id];
  const run = engine.inspect(next);
  if (!run) return false;
  day.plan = next;
  if (run.done && (!day.best.length || run.state.ticks < engine.inspect(day.best).state.ticks)) {
    day.best = next.slice();
  }
  return true;
}
