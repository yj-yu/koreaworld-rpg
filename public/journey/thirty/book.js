import {parseCode} from './itinerary.js';

// The two clocks have independent saves. In particular, trying the other
// departure must never apply a solution from a different timetable.
export const bookKey = 'koop.thirty-seconds.v1';
export const puzzles = ['transfer', 'dispatch', 'platform', 'letters', 'repair', 'depot', 'studio', 'signs', 'cabin', 'timing'];
export const activities = ['people', ...puzzles];
export const levels = Array.from({ length: 8 }, (_, i) => i);

const format = 1;
const limit = 16384;
const safe = n => Number.isSafeInteger(n) && n >= 0 && n < 10000000;
const valid = (level, game, hold) =>
  levels.includes(level) && activities.includes(game) && typeof hold === 'boolean';

export function slot(level, game, hold = false) {
  if (!valid(level, game, hold)) throw new RangeError('Unknown departure');
  return level + '/' + game + (game === 'people' ? '' : hold ? '/30' : '/0');
}

const keys = levels.flatMap(i => [
  slot(i,'people'), ...puzzles.flatMap(k => [slot(i,k,false),slot(i,k,true)])
]);

function empty() {
  return {version:format, itinerary:'', stories:{}, records:{}, drafts:{}, recent:[]};
}

function journalResult(value) {
  if (value && typeof value.hold === 'boolean' && [0,1,2].includes(value.focus)) {
    return {hold:value.hold,focus:value.focus};
  }
  return null;
}

function result(value) {
  if (value && safe(value.moves) && safe(value.seconds)) {
    return {moves:value.moves,seconds:value.seconds};
  }
  return null;
}

function draftCopy(value) {
  if (value == null) return null;
  if (typeof value !== 'object') throw new TypeError('Expected a draft object');
  const text = JSON.stringify(value);
  if (text.length > limit) throw new RangeError('Draft too long');
  return JSON.parse(text);
}

function parse(text) {
  if (text == null) return empty();
  if (typeof text !== 'string' || text.length > 3000000) return null;
  const value = JSON.parse(text);
  if (value?.version !== format || !Array.isArray(value.recent)) return null;
  for (const name of ['stories','drafts','records']) {
    const group = value[name];
    if (!group || typeof group !== 'object' || Array.isArray(group)) return null;
  }
  if (Object.keys(value).some(key=>!Object.hasOwn(empty(),key)) ||
      Object.keys(value.stories).some(k=>!levels.some(i=>String(i)===k)) ||
      Object.keys(value.drafts).some(k=>!keys.includes(k)) ||
      Object.keys(value.records).some(k=>!keys.includes(k) || k.endsWith('/people'))) return null;
  const clean = empty();
  if (value.itinerary !== undefined && value.itinerary!=='') {
    if (!parseCode(value.itinerary)) return null;
    clean.itinerary = value.itinerary;
  }
  for (const i of levels) {
    const story = value.stories[i];
    if (!story) continue;
    const last = journalResult(story);
    if (!last || !safe(story.seen) || story.seen > 63) return null;
    clean.stories[i] = {...last,seen:story.seen | bit(last)};
  }
  for (const key of keys) {
    const draft = value.drafts[key];
    if (draft != null) {
      if (draft.v != null && draft.v!==1) return null;
      clean.drafts[key] = draftCopy(draft);
    }
    if (!key.endsWith('/people') && value.records[key] != null) {
      const best = result(value.records[key]);
      if (!best) return null;
      clean.records[key] = best;
    }
  }
  clean.recent = [...new Set(value.recent.filter(k => clean.drafts[k] && keys.includes(k)))];
  for (const key of Object.keys(clean.drafts)) {
    if (!clean.recent.includes(key)) clean.recent.push(key);
  }
  return clean;
}

const bit = ({hold, focus}) => 1 << (focus + (hold ? 3 : 0));

export function heard(story,hold,focus) {
  return Boolean(story && (story.seen & bit({hold,focus})));
}

export function book(read = () => localStorage.getItem(bookKey),
  write = s => localStorage.setItem(bookKey,s)) {
  let previous;
  let issue = '';
  let state;
  try {
    previous = read();
    try {
      state = parse(previous);
    } catch {
      state = null;
    }
    if (!state) issue = 'unknown';
  } catch {
    issue = 'storage';
  }
  state ??= empty();

  // Never silently switch clocks or combine partial solutions across tabs.
  function check() {
    if (issue) return false;
    try {
      if (read() !== previous) issue = 'changed';
    } catch {
      issue = 'storage';
    }
    return !issue;
  }

  function persist() {
    if (!check()) return;
    try {
      const text = JSON.stringify(state);
      if (previous === text) return;
      write(text);
      previous = text;
    } catch {
      issue = 'storage';
    }
  }
  function forget(key) {
    delete state.drafts[key];
    state.recent = state.recent.filter(k=>k!==key);
  }
  function open(level,game,hold=false) {
    const key = slot(level,game,hold);
    return {
      get data() { return draftCopy(state.drafts[key]); },
      save(value) {
        if (value == null) forget(key);
        else {
          let copy;
          try {
            copy = draftCopy(value);
          } catch {
            return false;
          }
          if (!copy) return false;
          forget(key);
          state.drafts[key] = copy;
          state.recent.unshift(key);
        }
        persist();
        return true;
      },
      finish(value) {
        if (game === 'people') {
          const last = journalResult(value);
          if (!last) return false;
          const seen = state.stories[level]?.seen || 0;
          state.stories[level] = {...last, seen:seen | bit(last)};
        } else {
          const solved = result(value);
          if (!solved) return false;
          const old = state.records[key];
          if (!old || solved.seconds < old.seconds ||
              (solved.seconds === old.seconds && solved.moves < old.moves)) {
            state.records[key] = solved;
          }
        }
        forget(key);
        persist();
        return true;
      }
    };
  }
  return {
    open,check,
    itinerary() { return state.itinerary; },
    setItinerary(code) {
      if (code!=='' && !parseCode(code)) return false;
      state.itinerary = code;
      persist();
      return true;
    },
    get issue() { return issue; },
    story(level) {
      if (!levels.includes(level)) return null;
      return journalResult(state.stories[level])
        ? {...state.stories[level]} : null;
    },
    record(level,game,hold) {
      return result(state.records[slot(level,game,hold)]);
    },
    inProgress(level,game,hold) {
      return Boolean(state.drafts[slot(level,game,hold)]);
    },
    recent() {
      return state.recent.map(key=>{
        const [level,game,start] = key.split('/');
        return {level:Number(level),game,hold:start==='30'};
      });
    }
  };
}

// A day includes one story and one solution in each practice room.
// Replaying a scenario reveals additional perspectives, never moral points.
export function summary(journal,level) {
  const story = journal.story(level);
  let voices = 0;
  const clocks = [false,true].map(hold=>{
    const solved = puzzles.filter(k=>journal.record(level,k,hold));
    const drafting = puzzles.filter(k=>journal.inProgress(level,k,hold));
    const seen = [0,1,2].filter(f=>heard(story,hold,f));
    voices += seen.length;
    return {hold,solved,drafting,seen};
  });
  const covered = puzzles.filter(k=>clocks.some(c=>c.solved.includes(k)));
  const complete = Boolean(story) && covered.length===puzzles.length;
  return {story,clocks,covered,complete,voices};
}

export function nextTrip(journal) {
  const active = journal.recent()[0];
  if (active) return active;
  for (const level of levels) {
    const {story,covered} = summary(journal,level);
    if (!story) return {level,game:'people',hold:false};
    const game = puzzles.find(k=>!covered.includes(k));
    if (game) return {level,game,hold:story.hold};
  }
  for (const level of levels) {
    const {clocks} = summary(journal,level);
    for (const {hold,solved} of clocks) {
      const game = puzzles.find(k=>!solved.includes(k));
      if (game) return {level,game,hold};
    }
  }
  return null;
}
