import { studio, evaluate, suggestion, solve } from './planner.js';

const limit = 96;
const blank = () => [null, null, null];

function valid(station, i, id) {
  return Number.isInteger(i) && Number.isInteger(id) && !!station.riders[i]?.slots[id];
}

function defaultSlot(station, who, mode = 0) {
  const list = station.riders[who].slots.filter(slot => slot.mode === mode);
  return (list.find(slot => !slot.issue) ?? list[0]).id;
}

function restore(station, data) {
  if (data?.v !== 1 || data.level !== station.level || data.hold !== station.hold ||
      !Array.isArray(data.log) || data.log.length > limit || !Number.isInteger(data.cursor) ||
      data.cursor < 0 || data.cursor > data.log.length ||
      !valid(station, data.who, data.id)) return null;
  const frames = [blank()];
  const log = [];
  for (const pair of data.log) {
    if (!Array.isArray(pair) || pair.length !== 2) return null;
    const [who, id] = pair;
    const next = frames.at(-1).slice();
    if (!valid(station, who, id) || station.riders[who].slots[id].issue || next[who] === id) return null;
    next[who] = id;
    frames.push(next);
    log.push([who, id]);
  }
  return { who: data.who, id: data.id, cursor: data.cursor, frames, log };
}

export function production(level, hold, data, save) {
  const station = studio(level, hold);
  const restored = restore(station, data);
  const schema = ['v', 'level', 'hold', 'who', 'id', 'cursor', 'log'];
  const readOnly = data != null && (!restored || Object.keys(data).some(k => !schema.includes(k)));
  const state = restored ?? {
    who: 0, id: defaultSlot(station, 0), cursor: 0, frames: [blank()], log: []
  };
  const schedule = () => state.frames[state.cursor];
  function persist() {
    const { who, id, cursor, log } = state;
    if (!readOnly) save({ v: 1, level, hold, who, id, cursor, log: log.slice() });
    return true;
  }
  function select(who, id) {
    if (!valid(station, who, id)) return false;
    if (state.id === id && state.who === who) return false;
    state.who = who;
    state.id = id;
    return persist();
  }
  function review(to) {
    if (to === state.cursor || to < 0 || to > state.log.length) return false;
    const index = Math.min(to, state.cursor);
    state.cursor = to;
    state.who = state.log[index][0];
    state.id = schedule()[state.who] ?? defaultSlot(station, state.who);
    return persist();
  }
  return {
    station, readOnly, optimal: solve(station, blank()).seconds,
    get who() { return state.who; },
    get item() { return station.riders[state.who].slots[state.id]; },
    get rider() { return station.riders[state.who]; },
    get schedule() { return schedule(); },
    get current() { return evaluate(station, schedule()); },
    get preview() {
      const draft = schedule().slice();
      draft[state.who] = state.id;
      return evaluate(station, draft);
    },
    get choices() {
      const mode = this.item.mode;
      return this.rider.slots.filter(slot => slot.mode === mode);
    },
    get remaining() {
      return solve(station, schedule(), this.item);
    },
    get canBook() {
      return !this.item.issue && state.cursor < limit && schedule()[state.who] !== state.id;
    },
    get result() {
      const current = this.current;
      if (!current.complete || readOnly) return null;
      return { moves: state.cursor, seconds: current.seconds };
    },
    get canRedo() { return state.cursor < state.log.length; },
    get moves() { return state.cursor; },
    get full() { return state.cursor === limit; },
    focus(who) {
      if (!Number.isInteger(who) || !station.riders[who]) return false;
      return select(who, schedule()[who] ?? defaultSlot(station, who));
    },
    mode(mode) {
      if (![0, 1, 2].includes(mode)) return false;
      const held = schedule()[state.who];
      const id = this.rider.slots[held]?.mode === mode ? held : defaultSlot(station, state.who, mode);
      return select(state.who, id);
    },
    time(index) {
      if (!Number.isInteger(index) || !this.choices[index]) return false;
      return select(state.who, this.choices[index].id);
    },
    hint() {
      if (this.full) return null;
      const tip = suggestion(station, schedule(), state.who);
      if (tip) select(tip.who, tip.id);
      return tip;
    },
    book() {
      if (!this.canBook) return false;
      const next = schedule().slice();
      next[state.who] = state.id;
      state.log.splice(state.cursor, Infinity, [state.who, state.id]);
      state.cursor++;
      state.frames.splice(state.cursor, Infinity, next);
      const remaining = next.indexOf(null);
      if (remaining >= 0) {
        state.who = remaining;
        state.id = defaultSlot(station, remaining);
      }
      return persist();
    },
    undo() { return review(state.cursor - 1); },
    redo() { return review(state.cursor + 1); },
    reset() { return review(0); }
  };
}
