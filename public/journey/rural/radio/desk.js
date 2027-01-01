import { validShow, connect, result } from './network.js';

// A bulletin is not a freight delivery. Keep its scores and state separate.
export const desks = [
  ['cheongsong', 'uiseong', 'yeongwol', 'jeongseon', 'hongcheon', 'yanggu'],
  ['danyang', 'boeun', 'okcheon', 'cheongyang', 'seocheon', 'jincheon'],
  ['jangsu', 'muju', 'gochang', 'damyang', 'gokseong', 'jangheung'],
  ['bonghwa', 'yeongyang', 'seongju', 'cheongdo', 'sancheong', 'hamyang'],
];
export const ids = desks.flat();
const number = n => Number.isSafeInteger(n) && n >= 0;
export const empty = () => ({ version: 1, rev: 0, stories: {}, editions: [] });
export const initial = () => ({ clues: 0, mistakes: 0, answer: null, date: null });
const validId = id => typeof id === 'string' && ids.includes(id);
const keys = (v, fields) => v && typeof v === 'object' && !Array.isArray(v) &&
  Object.keys(v).length === fields.length && fields.every(k => Object.hasOwn(v, k));

export function points(row) {
  if (row?.date == null) return 0;
  return row.mistakes ? 2 : 3;
}

export function progress(state) {
  const published = Object.values(state.stories).filter(row => row.date != null);
  const awards = state.editions.length;
  const trust = published.reduce((n, row) => n + points(row), 0) + awards * 5 + (state.show?.round || 0) * 2;
  return { published: published.length, awards, trust, complete: result(state) !== null };
}

// One rundown per desk. A producer chooses the order. A complete issue
// needs one story from each pair of beats, and is saved in the producer's chosen order.
export function pairOf(id) {
  const i = ids.indexOf(id);
  return i < 0 ? -1 : Math.floor((i % 6) / 2);
}

export function validLineup(state, desk, order) {
  return number(desk) && desk < desks.length && Array.isArray(order) && order.length === 3 &&
    new Set(order.map(pairOf)).size === 3 &&
    order.every(id => desks[desk].includes(id) && state.stories[id]?.date != null);
}

export function valid(state, catalogue) {
  const fields = ['version', 'rev', 'stories', 'editions'];
  if (state && Object.hasOwn(state, 'show')) fields.push('show');
  if (!keys(state, fields) || state.version !== 1 ||
      !number(state.rev) || state.rev >= Number.MAX_SAFE_INTEGER ||
      !state.stories || typeof state.stories !== 'object' || Array.isArray(state.stories) ||
      !Array.isArray(state.editions) || state.editions.length > desks.length ||
      !validShow(state.show, state.editions.length)) return false;
  for (const [id, row] of Object.entries(state.stories)) {
    if (!validId(id) || !keys(row, ['clues', 'mistakes', 'answer', 'date']) ||
        !number(row.clues) || row.clues === 0 || row.clues > 3 || !number(row.mistakes) || row.mistakes > 2 ||
        (row.clues !== 3 && (row.mistakes || row.answer != null)) ||
        (row.date === null) !== (row.answer === null)) return false;
    if (row.answer !== null && (row.answer !== catalogue[id].correct ||
        !number(row.date) || row.date > 100000000)) return false;
  }
  const seen = new Set();
  for (const issue of state.editions) {
    if (!keys(issue, ['desk', 'order', 'date']) || !validLineup(state, issue.desk, issue.order) ||
        seen.has(issue.desk) || !number(issue.date) || issue.date > 100000000 ||
        !desks[issue.desk].every(id => state.stories[id]?.date <= issue.date && state.stories[id].date !== null)) return false;
    seen.add(issue.desk);
  }
  return true;
}

export function report(state, cmd, env, catalogue) {
  if (!valid(state, catalogue)) return { error: 'storage' };
  if (!env || !cmd || cmd.actor !== env.actor || cmd.rev !== state.rev ||
      !number(env.day) || cmd.day !== env.day || env.day > 100000000) return { error: 'stale' };
  if (cmd.type === 'call') return connect(state, cmd);
  const next = { ...state, rev: state.rev + 1 };
  if (cmd.type === 'edition') {
    const { desk, order } = cmd;
    if (!validLineup(state, desk, order) || state.editions.some(issue => issue.desk === desk) ||
        !desks[desk].every(id => state.stories[id]?.date != null && state.stories[id].date <= env.day)) return { error: 'lineup' };
    next.editions = [...state.editions, { desk, order: order.slice(), date: env.day }];
    return { state: next, event: 'edition' };
  }
  if (!validId(cmd.id)) return { error: 'unknown' };
  const id = cmd.id;
  const row = { ...(state.stories[id] || initial()) };
  if (row.date !== null) return { error: 'finished' };
  let event;
  if (cmd.type === 'interview' || cmd.type === 'record') {
    const bit = cmd.type === 'interview' ? 1 : 2;
    if (row.clues & bit) return { error: 'duplicate' };
    if (!env.near(id, cmd.type)) return { error: 'away' };
    row.clues |= bit;
    event = cmd.type;
  } else if (cmd.type === 'file') {
    if (row.clues !== 3 || !number(cmd.answer) || cmd.answer > 2) return { error: 'incomplete' };
    if (catalogue[id].correct === cmd.answer) {
      row.answer = cmd.answer;
      row.date = env.day;
      event = 'published';
    } else {
      row.mistakes = Math.min(2, row.mistakes + 1);
      event = 'revise';
    }
  } else return { error: 'unknown' };
  next.stories = { ...state.stories, [id]: row };
  return { state: next, event };
}
