import { advance, drives, travel } from './road.js';

// Compare choices at a checkpoint using complete safe finishes. A quick
// first segment is not a gain if it spends the last pad before a crosswind.
export function choices(road, engine, state) {
  const plan = engine.solve(state);
  return drives.map((_, id) => {
    const after = advance(road, state, id);
    if (!after) return { id, reason: 'empty' };
    const future = engine.solve(after);
    if (!future) return { id, after, reason: after.stress > road.setting.limit ? 'break' : 'trap' };
    const finish = after.ticks + future.ticks;
    return { id, after, finish, cost: finish - state.ticks - plan.ticks,
      route: [id, ...future.moves], energy: future.energy, pads: future.pads, stress: future.stress };
  });
}

export function review(road, engine, run, useRecord = true) {
  const live = travel(road, run.moves);
  const ghost = useRecord && run.record.length ? travel(road, run.record) : null;
  const reference = ghost ?? travel(road, engine.best.moves);
  const analysis = live.frames.map((frame, i) => {
    const optimum = engine.solve(frame);
    const finish = optimum ? frame.ticks + optimum.ticks : null;
    const gap = frame.ticks - reference.frames[i].ticks;
    return { frame, gap, finish, loss: optimum ? finish - engine.best.ticks : null };
  });
  let largest = null;
  for (let i = 1; i < analysis.length; i++) {
    const a = analysis[i - 1], b = analysis[i];
    if (a.finish === null) continue;
    const lost = b.finish === null ? Infinity : b.finish - a.finish;
    if (lost > (largest?.lost ?? 0)) largest = { index: i - 1, lost };
  }
  return { analysis, largest, personal: !!ghost, reference };
}

export function legAt(road, engine, run, analysis, index) {
  const row = analysis[index];
  if (!row) return null;
  const options = choices(road, engine, row.frame);
  const best = options.find(choice => choice.cost === 0);
  const change = run.moves[index];
  return { options, best, selected: change, row };
}
