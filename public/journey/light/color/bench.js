import * as mixer from './mixer.js';
import * as filters from './filters.js';
import * as projector from './projector.js';

const experiments = [mixer, filters, projector];
export { fresh, replay, restoreLog, update, windowSize } from './journal.js';

export function bench(mode, level) {
  if (!Number.isInteger(mode) || !experiments[mode] || !Number.isInteger(level) || level < 0 || level > 7) {
    throw new RangeError('Unknown colour experiment');
  }
  const model = experiments[mode];
  const stage = model.setup(level);
  return {
    mode, level, stage,
    valid: values => model.valid(stage, values),
    won: values => model.won(stage, values),
    output: values => model.output(stage, values),
    move: (values, key) => model.shift(stage, values, key),
    solve: values => model.solve(stage, values)
  };
}
