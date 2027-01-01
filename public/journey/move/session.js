import { advance } from './ladder.js';
import { inspect, begin, levelIds, homeRank } from './record.js';
import { ready, accessible, pack } from './truck.js';
import { rearrange } from './room.js';
import { referenceHome } from './coach.js';

export function moveSession(level, entry, persist = () => true) {
  const id = levelIds[level];
  let home = entry?.home ? inspect(level, entry.home) : null;
  let state = inspect(level, entry?.current ?? entry?.home ?? begin());
  if (!id || !state) throw Error('Unknown move');
  const past = [], future = [];
  let saved = true;

  function publish() {
    const record = {
      home: home?.data ?? null,
      current: state.stage === 'settled' ? null : state.data,
    };
    saved = persist(id, record) !== false;
  }
  function change(next) {
    const result = inspect(level, next);
    if (!result) return { error: 'invalid' };
    past.push(state);
    if (past.length > 48) past.shift();
    future.length = 0;
    state = result;
    if (state.stage === 'settled') {
      if (homeRank(state) >= homeRank(home)) home = state;
      past.length = 0;
    }
    publish();
    return { state };
  }
  function history(from, to) {
    if (!from.length) return false;
    to.push(state);
    state = from.pop();
    publish();
    return true;
  }

  function startShift() {
    if (state.stage !== 'loading' || state.data.load.length || state.shift) return false;
    return change({ ...begin(), lift: [] });
  }

  function lift(action) {
    if (state.stage !== 'lifting') return { error: 'phase' };
    const { site, pos } = state.shift;
    const next = advance(site, pos, action);
    if (next.error) return next;
    return change({ ...state.data, lift: [...state.data.lift, action] });
  }

  function endShift(retry) {
    if (state.stage !== 'lifting') return false;
    return change(retry ? { ...begin(), lift: [] } : begin());
  }

  function drop(box, x, turn = false) {
    if (state.stage !== 'loading') return { error: 'phase' };
    const result = pack(state.plan, state.truck, box, x, turn);
    if (result.error) return result;
    return change({ ...state.data, load: [...state.data.load, [box, x, turn]] });
  }

  function rewind(count) {
    if (state.stage !== 'loading' || !Number.isInteger(count) ||
        count < 0 || count >= state.data.load.length) return false;
    change({ ...state.data, load: state.data.load.slice(0, count) });
    return true;
  }

  function depart() {
    if (state.stage !== 'loading') return { error: 'phase' };
    const error = ready(state.plan, state.truck);
    if (error) return { error };
    return change({ ...state.data, delivery: [] });
  }

  function preview(box, at, turn) {
    if (state.stage !== 'unloading') return { error: 'phase' };
    if (!state.removed.has(box) && !accessible(state.truck, state.removed, box)) {
      return { error: 'covered' };
    }
    return rearrange(state.room, state.data.delivery, [box, at, turn]);
  }

  function place(box, at, turn) {
    const result = preview(box, at, turn);
    if (result.error) return result;
    const delivery = state.data.delivery.slice();
    const i = delivery.findIndex(row => row[0] === box);
    if (i < 0) delivery.push([box, at, turn]);
    else delivery[i] = [box, at, turn];
    return change({ ...state.data, delivery });
  }

  function tidy() {
    if (state.stage !== 'unloading') return false;
    const delivery = referenceHome(state.room, [...state.removed]);
    return change({ ...state.data, delivery });
  }

  function eat(box) {
    if (state.stage !== 'unloading' || state.removed.size < 10) return { error: 'unfinished' };
    if (!state.removed.has(box)) return { error: 'pick' };
    return change({ ...state.data, meal: box });
  }

  return {
    get state() { return state; },
    get saved() { return saved; },
    get home() { return home; },
    get canUndo() { return !!past.length; },
    get canRedo() { return !!future.length; },
    undo: () => history(past, future),
    redo: () => history(future, past),
    startShift, lift, endShift, drop, rewind, depart, preview, place, tidy, eat,
    restart() {
      if (state.stage !== 'settled') return false;
      change(begin());
      past.length = 0;
      return true;
    },
  };
}
