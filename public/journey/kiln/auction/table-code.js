import { rounds, seats } from './catalogue.js';
import { opening } from './sale.js';
import { setup, program, table, rulesets, opponents, completeLayout, completeBids } from './table.js';

const key = 'moonware.auction.shared.v1';
const maxLength = 700;

function packRows(rows) {
  return rows.map(row => row.join('.')).join(',');
}

function packMatch(state, results = null) {
  const bids = state.history.map(frame => packRows(frame.bids)).join('-');
  if (!results) return bids;
  const layouts = Array.from({ length: seats }, (_, seat) => results.find(row => row.seat === seat).ids);
  return bids + ':' + packRows(layouts);
}

export function encodeTable(room) {
  const { hall, seed, people, length, rule, role } = room.config;
  const config = [hall, seed, people, length, rulesets.indexOf(rule), opponents.indexOf(role)];
  const games = room.games.map(game => packMatch(game.state, game.results));
  if (games.length < length) {
    games.push(room.phase === 'intermission' ? '' : packMatch(room.state));
  }
  return ['KAT1', config.join('.'), ...games].join('/');
}

function unpackRows(data) {
  const rows = data.split(',');
  if (rows.length !== seats) return null;
  return rows.map(row => row === '' ? [] : row.split('.').map(Number));
}

function unpackMatch(config, i, segment) {
  const parts = segment.split(':');
  if (parts.length > 2) return null;
  const match = program(config, i);
  let state = opening(match.book);
  const frames = parts[0] ? parts[0].split('-') : [];
  if (frames.length > rounds) return null;
  for (const frame of frames) {
    state = completeBids(config, match, state, unpackRows(frame));
    if (!state) return null;
  }
  if (parts.length === 1) return { match, state };
  const results = completeLayout(match, state, unpackRows(parts[1]));
  if (!results) return null;
  return { match, state, results };
}

// Recompute computer moves, payments, exhibit totals and standings.
// Re-encoding catches non-canonical numbers, stale rival bids and layouts.
export function decodeTable(code) {
  if (typeof code !== 'string' || code.length > maxLength || !/^KAT1\/[\d.,:/-]+$/.test(code)) return null;
  const [, header, ...segments] = code.split('/');
  const fields = header.split('.').map(Number);
  if (fields.length !== 6 || !fields.every(Number.isInteger)) return null;
  const [hall, seed, people, length, rule, role] = fields;
  if (!rulesets[rule] || !opponents[role]) return null;
  const config = setup(hall, seed, people, length, rulesets[rule], opponents[role]);
  if (!config || !segments.length || segments.length > length) return null;
  const completed = [];
  let current = null;
  for (const [i, segment] of segments.entries()) {
    const entry = unpackMatch(config, i, segment);
    if (!entry) return null;
    if (entry.results) completed.push(entry);
    else if (i === segments.length - 1) current = entry.state;
    else return null;
  }
  if (!current && completed.length < length) return null;
  const game = table(config, completed, current ?? completed.at(-1).state);
  return encodeTable(game) === code ? game : null;
}

export function checkpoint(storage) {
  let game = null;
  let saved = false;
  try {
    const code = storage?.getItem(key);
    game = decodeTable(code);
    saved = !!game;
  } catch { /* Code sharing works without local storage. */ }
  function persist() {
    if (!game || !storage) return false;
    try {
      storage.setItem(key, encodeTable(game));
      saved = true;
    } catch { saved = false; }
    return saved;
  }
  function replace(next) {
    if (!next) return false;
    game = next;
    persist();
    return true;
  }
  return {
    get game() { return game; },
    get saved() { return saved; },
    get code() { return game ? encodeTable(game) : ''; },
    start(config) { return replace(table(config)); },
    load(code) { return replace(decodeTable(code)); },
    reveal() {
      if (!game?.reveal()) return false;
      persist();
      return true;
    },
  };
}
