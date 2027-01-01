import { freshDiary, synchronise, validDiary } from './sync.js';
import { routes } from './routes.js';
import { paths } from './paths.js';
import { voices } from './voices.js';
import { speeds } from './journey.js';

export function situation(level) {
  if (!Number.isInteger(level) || !routes[level]) throw new RangeError('Invalid story');
  return {
    ...routes[level],
    people: voices[level].map((profile, i) => ({ ...profile, ...paths[level][i] }))
  };
}

function index(i) {
  return Number.isInteger(i) && i >= 0 && i < 3;
}

function read(raw, level, scene) {
  if (raw?.v !== 1 || raw.level !== level || !index(raw.focus) ||
      !Array.isArray(raw.heard) || raw.heard.length !== 3 ||
      ![...raw.heard].every(index) ||
      (raw.hold !== null && (typeof raw.hold !== 'boolean' || !raw.heard.some(Boolean))) ||
      !speeds.includes(raw.pace) || !Number.isSafeInteger(raw.time) || raw.time < 0) return null;
  const diaries = raw.diaries ?? speeds.map(freshDiary);
  if (!Array.isArray(diaries) || diaries.length !== speeds.length ||
      ![...diaries].every((value, i) => validDiary(value, synchronise(scene, speeds[i])) &&
        (!value.open || (raw.hold !== null && speeds[i] === raw.pace)))) return null;
  return {
    diaries: diaries.map(item => ({ ...item, pins: item.pins.slice() })),
    v: 1, level, focus: raw.focus, heard: raw.heard.slice(), hold: raw.hold,
    pace: raw.hold === null ? 100 : raw.pace,
    time: raw.hold === null ? 0 : raw.time
  };
}

export function session(level, data, save) {
  const scene = situation(level);
  const fromDraft = read(data, level, scene);
  const state = fromDraft ?? {
    v: 1, level, diaries: speeds.map(freshDiary), focus: 0, heard: [0, 0, 0], hold: null, pace: 100, time: 0
  };
  const readOnly = data != null && (!fromDraft || Object.keys(data).some(key => !(key in state)));
  let result, sync;
  function refresh() {
    if (!sync || sync.pace !== state.pace) sync = synchronise(scene, state.pace);
    result = sync.pairs[state.focus];
    state.time = Math.min(state.time, result.marks.at(-1));
  }
  function persist() {
    if (!readOnly) save({
      ...state, heard: state.heard.slice(),
      diaries: state.diaries.map(item => ({ ...item, pins: item.pins.slice() }))
    });
    return true;
  }
  refresh();
  return {
    scene, state, readOnly,
    get result() { return result; },
    get sync() { return sync; },
    get diary() { return state.diaries[speeds.indexOf(state.pace)]; },
    updateDiary(next) {
      if (state.hold === null || !validDiary(next, sync)) return false;
      state.diaries[speeds.indexOf(state.pace)] = { ...next, pins: next.pins.slice() };
      return persist();
    },
    get canChoose() { return state.hold === null && state.heard.some(Boolean); },
    get completion() {
      return state.hold === null ? null : { hold: state.hold, focus: state.focus };
    },
    focus(i) {
      if (!index(i) || i === state.focus) return false;
      state.focus = i;
      refresh();
      return persist();
    },
    ask() {
      if (state.hold !== null || state.heard[state.focus] === 2) return false;
      state.heard[state.focus]++;
      return persist();
    },
    decide(hold) {
      if (!this.canChoose || typeof hold !== 'boolean') return false;
      state.hold = hold;
      state.time = Math.min(result.now.arrival, result.hold.arrival);
      return persist();
    },
    seek(time) {
      if (state.hold === null || !Number.isInteger(time) || time < 0 ||
          time > result.marks.at(-1) || time === state.time) return false;
      state.time = time;
      return persist();
    },
    speed(value) {
      if (state.hold === null || !speeds.includes(value) || state.pace === value) return false;
      if (this.diary.open) return false;
      state.pace = value;
      refresh();
      return persist();
    },
    replay() {
      if (state.hold === null) return false;
      this.diary.open = false;
      state.hold = null;
      state.time = 0;
      state.pace = 100;
      refresh();
      return persist();
    }
  };
}
