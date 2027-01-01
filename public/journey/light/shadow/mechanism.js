// Each move changes exactly one independent control by one detent.
// Coupled parts are derived from these readings, never stored separately.
export function dial(name, length, start, type, owner = -1, wraps = false) {
  return { name, length, start, type, owner, wraps };
}

export function initial(controls) {
  return controls.map(control => control.start);
}

export function valid(controls, state) {
  return Array.isArray(state) && state.length === controls.length &&
    controls.every(({ length }, i) => Number.isInteger(state[i]) && state[i] >= 0 && state[i] < length);
}

export function move(controls, state, index, direction) {
  if (!Number.isInteger(index) || !controls[index] || (direction !== 1 && direction !== -1)) return null;
  const { length, wraps } = controls[index];
  let next = state[index] + direction;
  if (wraps) next = (next + length) % length;
  if (next < 0 || next >= length) return null;
  const copy = state.slice();
  copy[index] = next;
  return copy;
}

export function steps(control, from, to) {
  const delta = to - from;
  if (!control.wraps || Math.abs(delta) <= control.length / 2) return delta;
  return delta - Math.sign(delta) * control.length;
}

// A move costs one whether it rotates a ring or shifts a rail. All
// intermediate readings are legal, so summed dial distance is attainable.
export function nearest(controls, state, solutions) {
  let best = null;
  for (const target of solutions) {
    const route = controls.map((control, i) => steps(control, state[i], target[i]));
    const distance = route.reduce((n, k) => n + Math.abs(k), 0);
    if (best && best.distance <= distance) continue;
    const index = route.findIndex(n => n !== 0);
    best = { index, distance, target, direction: index < 0 ? 0 : Math.sign(route[index]) };
  }
  return best;
}

// Store only a bounded suffix of undoable positions. Earlier moves still
// count. Every adjacent position must differ by one legal turn.
const capacity = 100;

function consecutive(controls, before, after) {
  return controls.reduce((sum, dial, i) =>
    sum + Math.abs(steps(dial, before[i], after[i])), 0) === 1;
}

function decode(model, mode, level, raw) {
  if (raw?.v !== 1 || raw.mode !== mode || raw.level !== level ||
      !Number.isSafeInteger(raw.offset) || raw.offset < 0 || raw.offset > 1000000 ||
      !Array.isArray(raw.frames) || raw.frames.length < 1 || raw.frames.length > capacity ||
      !Number.isInteger(raw.cursor) || raw.cursor < 0 || raw.cursor >= raw.frames.length) return null;
  const frames = [];
  for (const frame of raw.frames) {
    if (!valid(model.controls, frame) || model.read(frame).solved) return null;
    if (frames.length && !consecutive(model.controls, frames.at(-1), frame)) return null;
    frames.push(frame.slice());
  }
  const start = initial(model.controls);
  const minimum = model.controls.reduce((total, control, i) =>
    total + Math.abs(steps(control, start[i], frames[0][i])), 0);
  if (minimum > raw.offset) return null;
  return { frames, cursor: raw.cursor, offset: raw.offset };
}

export function experiment(model, mode, level, restore, save, finish) {
  const recovered = decode(model, mode, level, restore);
  const fields = ['v', 'mode', 'level', 'frames', 'cursor', 'offset'];
  const readOnly = restore != null && (!recovered || Object.keys(restore).some(k => !fields.includes(k)));
  const fresh = () => ({ cursor: 0, offset: 0, frames: [initial(model.controls)] });
  let log = recovered ?? fresh();
  let finished = false;
  let disposed = false;
  const state = () => log.frames[log.cursor];
  function persist() {
    if (!readOnly) save({
      v: 1, mode, level, cursor: log.cursor, offset: log.offset, frames: log.frames.map(f => f.slice())
    });
    return true;
  }
  function seek(to) {
    if (finished || disposed || to < 0 || to >= log.frames.length) return false;
    log.cursor = to;
    return persist();
  }
  return {
    model, readOnly,
    get state() { return state(); },
    get view() { return model.read(state()); },
    get moves() { return log.offset + log.cursor; },
    get finished() { return finished; },
    get undoable() { return !finished && log.cursor > 0; },
    get redoable() { return !finished && log.cursor + 1 < log.frames.length; },
    undo() { return seek(log.cursor - 1); },
    redo() { return seek(log.cursor + 1); },
    restart() {
      if (finished || disposed) return false;
      log = fresh();
      if (!readOnly) save(null);
      return true;
    },
    hint() {
      if (finished || disposed) return null;
      return nearest(model.controls, state(), model.solutions);
    },
    turn(index, direction) {
      if (finished || disposed) return false;
      const next = move(model.controls, state(), index, direction);
      if (!next) return false;
      log.frames.splice(log.cursor + 1, Infinity, next);
      if (log.frames.length > capacity) {
        log.frames.shift();
        log.offset++;
      }
      log.cursor = log.frames.length - 1;
      if (!model.read(next).solved) return persist();
      finished = true;
      if (!readOnly) {
        save(null);
        finish({ moves: this.moves });
      }
      return true;
    },
    close() { disposed = true; }
  };
}
