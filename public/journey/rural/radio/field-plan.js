// County Radio campaign planning is deliberately pure.
// It turns the saved campaign into a resumable field plan without writing storage.
// The phone can use this module to show the next real visit, a safe return path,
// and the exact reason a story is not ready to publish.

const object = value => value && typeof value === 'object' && !Array.isArray(value);
const integer = value => Number.isInteger(value);
const nonNegative = value => integer(value) && value >= 0;

export const DESKS = Object.freeze(['mountain', 'central', 'honam', 'yeongnam']);
export const CLUE_BITS = Object.freeze({ interview: 1, record: 2 });
export const CAMPAIGN_SIZE = 24;

function storyIds(catalogue) {
  return Object.keys(catalogue || {}).sort();
}

function storyState(state, id) {
  const row = state?.stories?.[id];
  return object(row) ? row : { clues: 0, date: null, mistakes: 0, answer: null };
}

function hasClue(row, type) {
  return (row.clues & CLUE_BITS[type]) !== 0;
}

function published(row) {
  return row.date !== null && row.date !== undefined;
}

function deskOf(desks, id) {
  return desks.findIndex(group => group.includes(id));
}

function safeDesk(desks, id) {
  const index = deskOf(desks, id);
  return index < 0 ? null : index;
}

function validatePlace(place) {
  return object(place) && typeof place.name === 'string' &&
    Number.isFinite(place.lat) && Number.isFinite(place.lon);
}

function normalizeStory(row) {
  return {
    clues: integer(row?.clues) ? row.clues & 3 : 0,
    published: published(row),
    mistakes: nonNegative(row?.mistakes) ? row.mistakes : 0,
    answer: integer(row?.answer) ? row.answer : null,
  };
}

export function normalizeCampaign(state, catalogue, desks = []) {
  const ids = storyIds(catalogue);
  const stories = {};
  for (const id of ids) stories[id] = normalizeStory(storyState(state, id));
  const editions = Array.isArray(state?.editions) ? state.editions.length : 0;
  const show = object(state?.show) ? {
    round: nonNegative(state.show.round) ? state.show.round : 0,
    retries: nonNegative(state.show.retries) ? state.show.retries : 0,
  } : { round: 0, retries: 0 };
  return {
    ids,
    stories,
    desks: ids.reduce((out, id) => {
      const desk = safeDesk(desks, id);
      if (desk !== null) (out[desk] ||= []).push(id);
      return out;
    }, {}),
    editions,
    show,
  };
}

export function storyStatus(state, id) {
  const row = storyState(state, id);
  if (published(row)) return row.mistakes ? 'published-corrected' : 'published';
  if (row.clues === 3) return 'ready-to-edit';
  if (row.clues === 0) return 'unvisited';
  return 'fieldwork';
}

export function nextClue(state, id) {
  const row = storyState(state, id);
  if (published(row)) return null;
  if (!hasClue(row, 'interview')) return 'interview';
  if (!hasClue(row, 'record')) return 'record';
  return 'edit';
}

export function storyTasks(state, id, locations = {}) {
  const row = storyState(state, id);
  const location = locations[id] || {};
  const tasks = [];
  if (!hasClue(row, 'interview')) tasks.push({
    type: 'interview', label: '주민 증언', place: location.interview || null,
  });
  if (!hasClue(row, 'record')) tasks.push({
    type: 'record', label: '시장 기록', place: location.record || null,
  });
  if (row.clues === 3 && !published(row)) tasks.push({
    type: 'edit', label: '기사 편집', place: null,
  });
  return tasks;
}

export function validateLocations(catalogue, locations, desks = []) {
  const errors = [];
  for (const id of storyIds(catalogue)) {
    const place = locations?.[id];
    if (!object(place) || !validatePlace(place.interview) || !validatePlace(place.record)) {
      errors.push({ id, error: 'location' });
      continue;
    }
    if (place.interview.name === place.record.name) errors.push({ id, error: 'duplicate-place' });
    const desk = safeDesk(desks, id);
    if (desk === null) errors.push({ id, error: 'desk' });
  }
  return errors;
}

export function campaignStats(state, catalogue, desks = []) {
  const ids = storyIds(catalogue);
  const rows = ids.map(id => storyState(state, id));
  const publishedCount = rows.filter(published).length;
  const correctedCount = rows.filter(row => row.mistakes > 0).length;
  const readyCount = rows.filter(row => row.clues === 3 && !published(row)).length;
  const visitedCount = rows.filter(row => row.clues !== 0).length;
  const deskStats = desks.map((group, index) => {
    const own = group.filter(id => ids.includes(id)).map(id => storyState(state, id));
    return {
      desk: index, total: own.length,
      visited: own.filter(row => row.clues !== 0).length,
      published: own.filter(published).length,
      ready: own.filter(row => row.clues === 3 && !published(row)).length,
    };
  });
  return {
    total: ids.length,
    published: publishedCount,
    corrected: correctedCount,
    ready: readyCount,
    visited: visitedCount,
    incomplete: ids.length - publishedCount,
    editions: Array.isArray(state?.editions) ? state.editions.length : 0,
    calls: nonNegative(state?.show?.round) ? state.show.round : 0,
    retries: nonNegative(state?.show?.retries) ? state.show.retries : 0,
    deskStats,
  };
}

function distance(a, b) {
  if (!validatePlace(a) || !validatePlace(b)) return Infinity;
  const lat = (a.lat - b.lat) * 111000;
  const lon = (a.lon - b.lon) * 111000 * Math.cos((a.lat + b.lat) * Math.PI / 360);
  return Math.hypot(lat, lon);
}

function candidateTasks(state, catalogue, locations, desks) {
  const rows = [];
  for (const id of storyIds(catalogue)) {
    const task = nextClue(state, id);
    if (!task) continue;
    const places = locations?.[id] || {};
    if (task === 'edit') rows.push({ id, type: task, place: null, metres: 0 });
    else rows.push({ id, type: task, place: places[task] || null, metres: Infinity });
  }
  return rows.map(row => ({ ...row, desk: safeDesk(desks, row.id) }));
}

export function planNext(state, catalogue, locations, position, desks = []) {
  const candidates = candidateTasks(state, catalogue, locations, desks);
  if (!candidates.length) return { kind: 'complete', tasks: [], reason: 'all-stories-published' };
  const ready = candidates.filter(row => row.type === 'edit');
  if (ready.length) return {
    kind: 'edit', tasks: ready.sort((a, b) => a.id.localeCompare(b.id)),
    reason: 'fieldwork-complete',
  };
  const measured = candidates.map(row => ({
    ...row, metres: distance(position, row.place),
  })).sort((a, b) => a.metres - b.metres || a.id.localeCompare(b.id));
  return {
    kind: 'fieldwork',
    tasks: measured,
    next: measured[0] || null,
    reason: measured[0]?.place ? 'nearest-unvisited-place' : 'missing-location',
  };
}

export function routeForStory(state, id, locations, position) {
  const row = storyState(state, id);
  const pending = [];
  for (const type of ['interview', 'record']) {
    if (!hasClue(row, type)) {
      const place = locations?.[id]?.[type] || null;
      pending.push({
        type, place,
        metres: distance(position, place),
        valid: validatePlace(place),
      });
    }
  }
  return {
    id,
    status: storyStatus(state, id),
    next: nextClue(state, id),
    pending,
    canEdit: row.clues === 3 && !published(row),
  };
}

export function visitGuard(state, id, type, locations, position, radius = 170) {
  if (!Object.prototype.hasOwnProperty.call(state?.stories || {}, id)) return { ok: false, error: 'unknown-story' };
  if (!Object.prototype.hasOwnProperty.call(CLUE_BITS, type)) return { ok: false, error: 'unknown-clue' };
  const row = storyState(state, id);
  if (published(row)) return { ok: false, error: 'finished' };
  if (hasClue(row, type)) return { ok: false, error: 'duplicate' };
  const place = locations?.[id]?.[type];
  if (!validatePlace(place)) return { ok: false, error: 'missing-location' };
  const metres = distance(position, place);
  if (metres > radius) return { ok: false, error: 'away', metres, radius, place };
  return { ok: true, id, type, metres, place };
}

export function returnPlan(state, catalogue, locations, origin, desks = []) {
  const start = planNext(state, catalogue, locations, origin, desks);
  if (start.kind === 'complete') return { ...start, return: origin };
  if (!start.next?.place) return { ...start, return: origin };
  const after = { ...state, stories: { ...state?.stories } };
  if (start.next.type === 'interview') {
    after.stories[start.next.id] = { ...storyState(state, start.next.id), clues: 1 };
  } else if (start.next.type === 'record') {
    after.stories[start.next.id] = { ...storyState(state, start.next.id), clues: 2 };
  }
  const next = planNext(after, catalogue, locations, start.next.place, desks);
  return {
    ...start,
    return: next.next?.place || origin,
    projected: next,
  };
}

export function replayEvents(state, catalogue, desks = []) {
  const events = [];
  for (const id of storyIds(catalogue)) {
    const row = storyState(state, id);
    if (row.clues & CLUE_BITS.interview) events.push({ type: 'interview', id });
    if (row.clues & CLUE_BITS.record) events.push({ type: 'record', id });
    if (published(row)) events.push({ type: row.mistakes ? 'corrected-publish' : 'publish', id });
  }
  const editions = Array.isArray(state?.editions) ? state.editions : [];
  for (const edition of editions) events.push({
    type: 'edition', desk: safeDesk(desks, edition?.order?.[0] || ''), date: edition?.date ?? null,
  });
  const show = state?.show;
  if (object(show)) {
    for (let i = 0; i < (show.round || 0); i++) events.push({ type: 'call', round: i });
    for (let i = 0; i < (show.retries || 0); i++) events.push({ type: 'retry', round: null });
  }
  return events;
}

export function completion(state, catalogue, desks = []) {
  const stats = campaignStats(state, catalogue, desks);
  const valid = stats.total === CAMPAIGN_SIZE && stats.published === CAMPAIGN_SIZE &&
    stats.editions === DESKS.length && stats.calls === DESKS.length;
  return { ...stats, complete: valid, missing: {
    stories: Math.max(0, CAMPAIGN_SIZE - stats.published),
    editions: Math.max(0, DESKS.length - stats.editions),
    calls: Math.max(0, DESKS.length - stats.calls),
  }};
}

export function assertCampaign(state, catalogue, locations, desks = []) {
  const errors = validateLocations(catalogue, locations, desks);
  const stats = campaignStats(state, catalogue, desks);
  if (stats.total !== CAMPAIGN_SIZE) errors.push({ error: 'story-count', expected: CAMPAIGN_SIZE, actual: stats.total });
  if (stats.editions > DESKS.length) errors.push({ error: 'edition-count' });
  if (stats.calls > DESKS.length) errors.push({ error: 'call-count' });
  for (const id of stats.incomplete ? storyIds(catalogue) : []) {
    const row = storyState(state, id);
    if (published(row) && row.clues !== 3) errors.push({ id, error: 'published-without-clues' });
  }
  return { ok: errors.length === 0, errors, stats };
}
