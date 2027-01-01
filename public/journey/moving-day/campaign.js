import { households } from './households.js';

export const chapters = ['lift', 'truck', 'route', 'repair', 'home', 'meal'];
export const extras = ['crane','recycle','garden','mural','market','lights','stamps'];
export const storageKey = 'koop.moving-day.v1';
const version = 1;

function validInt(n, max) {
  return Number.isInteger(n) && n >= 0 && n <= max;
}

function copy(value) {
  if (!value || typeof value !== 'object') return null;
  try {
    const json = JSON.stringify(value);
    return json.length <= 32768 ? JSON.parse(json) : null;
  } catch {
    return null;
  }
}

function empty() {
  return { results: {}, drafts: {}, visited: false };
}

// Workshop visitors can start district correspondence without replaying
// the move from the separate City Stamps activity.
export function canSend(row) {
  return Boolean(row?.results.meal || extras.some(key => row?.results[key]));
}

export function available(progress) {
  const next = chapters.findIndex(key => !progress.results[key]);
  return next < 0 ? chapters.length : next;
}

export function stats(progress) {
  const played = available(progress);
  const scores = chapters.slice(0, played).map(key => progress.results[key].score);
  return {
    played,
    complete: played === chapters.length,
    total: scores.reduce((a, b) => a + b, 0),
    perfect: scores.filter(n => n === 100).length,
    visited: progress.visited
  };
}

function restore(row) {
  const progress = empty();
  for (const key of chapters) {
    const draft = copy(row?.drafts?.[key]);
    if (draft) progress.drafts[key] = draft;
    const result = row?.results?.[key];
    if (!validInt(result?.score, 100) || !validInt(result?.moves, 999999)) break;
    progress.results[key] = { score: result.score, moves: result.moves };
  }
  for (const key of extras) {
    const draft = copy(row?.drafts?.[key]);
    if (draft) progress.drafts[key] = draft;
    const result = improve(null,row?.results?.[key]);
    if (result) progress.results[key] = result;
  }
  progress.visited = Boolean(progress.results.meal && row?.visited === true);
  return progress;
}

export function improve(previous, result) {
  if (!validInt(result?.score, 100) || !validInt(result?.moves, 999999)) return previous;
  if (previous && (previous.score > result.score ||
    (previous.score === result.score && previous.moves <= result.moves))) return previous;
  return { score: result.score, moves: result.moves };
}

// Never overwrite a future format, a damaged journal, or another tab's edits.
// Continue playing in memory even if the browser refuses persistent storage.
export function campaign(read, write) {
  let last;
  let problem = '';
  let source = {};
  try {
    last = read(storageKey);
    if (last != null) {
      const parsed = JSON.parse(last);
      if (parsed?.version === version && parsed.byId && typeof parsed.byId === 'object' &&
          !Array.isArray(parsed.byId)) source = parsed.byId;
      else problem = 'format';
    }
  } catch {
    problem = 'unavailable';
  }
  const byId = Object.fromEntries(households.map(({id}) => [id, restore(source[id])]));
  // Mail uses its own key, but must never persist progress unlocked
  // only in this tab. Recheck even when the latest action was in the bag.
  function isCurrent() {
    if (!problem) {
      try {
        if (last !== read(storageKey)) problem = 'changed';
      } catch {
        problem = 'unavailable';
      }
    }
    return !problem;
  }
  function persist() {
    if (!isCurrent()) return;
    try {
      const raw = JSON.stringify({version, byId});
      write(storageKey, raw);
      last = raw;
    } catch {
      problem = 'unavailable';
    }
  }
  function stage(level, key) {
    const row = byId[households[level]?.id];
    if (!row) return null;
    if (!extras.includes(key) && (!chapters.includes(key) || chapters.indexOf(key) > available(row))) return null;
    return {
      get data() { return copy(row.drafts[key]); },
      save(value) {
        const draft = copy(value);
        if (draft) row.drafts[key] = draft;
        else if (value == null) delete row.drafts[key];
        else return false;
        persist();
        return true;
      },
      finish(result) {
        if (!improve(null, result)) return false;
        row.results[key] = improve(row.results[key], result);
        // Postage puzzles retain the other two difficulties and the stamp album.
        if (key !== 'stamps') delete row.drafts[key];
        persist();
        return true;
      }
    };
  }
  return {
    stage,isCurrent,
    get problem() { return problem; },
    all: () => households.map(({id}) => stats(byId[id])),
    progress: level => copy(byId[households[level]?.id]),
    visit(level, code) {
      const house = households[level];
      const row = byId[house?.id];
      if (!row?.results.meal || house.district !== code || row.visited) return false;
      row.visited = true;
      persist();
      return true;
    }
  };
}
