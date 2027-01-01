import { bestTime, copyLegs, fastest, firstLeg, readCircuits, traceCircuit, transfers } from './circuits.js';
import { outing } from './notebook.js';

export function itinerary(route, saved, write = () => true) {
  const input = saved ?? { legs: firstLeg(), record: null };
  const validated = readCircuits({ [route.id]: input });
  if (!validated) throw Error('Invalid circuit');
  let { legs, record } = validated[route.id];
  let progress, walk, stored = true, options;
  let generation = 0;
  const snapshot = () => ({ legs: copyLegs(legs), record: copyLegs(record) });

  function publish() {
    if (progress.complete) record = fastest(record, copyLegs(legs));
    try {
      stored = write(route.id, snapshot()) !== false;
    } catch {
      stored = false;
    }
    return stored;
  }

  function open() {
    const version = ++generation;
    options = null;
    progress = traceCircuit(route, legs);
    const { block } = progress.current;
    walk = outing(block, { trail: legs.at(-1)[2] }, (_, row) => {
      // Ignore a delayed control belonging to a board we have left.
      if (version !== generation) return false;
      legs.at(-1)[2] = row.trail.slice();
      progress = traceCircuit(route, legs);
      options = null;
      return publish();
    });
  }

  function choices() {
    if (!options) options = transfers(route, progress.current);
    return options;
  }
  function advance(index, rest) {
    const selected = choices().find(r => r.index === index && r.rest === rest);
    if (!selected?.turns) return false;
    legs.push([index, rest, []]);
    open();
    publish();
    return true;
  }
  function rewind(stage) {
    if (!Number.isInteger(stage) || stage < 0 || stage >= legs.length - 1) return false;
    legs = legs.slice(0, stage + 1);
    open();
    publish();
    return true;
  }
  function reset() {
    legs = firstLeg();
    open();
    publish();
  }
  open();
  return {
    route, choices, advance, rewind, reset, snapshot,
    get game() { return walk; },
    get progress() { return progress; },
    get best() { return record ? bestTime(record) : null; },
    get stored() { return stored; },
  };
}
