import { catalogue, halls, rounds, seats } from './catalogue.js';
import { opening, settle, valid } from './sale.js';
import { plan } from './curators.js';
import { optimum } from './exhibit.js';
import { ready, judge } from './session.js';

export const opponents = ['collector', 'saver', 'match', 'anchor'];
export const rulesets = ['guided', 'manual'];

export function setup(hall, seed, people = 3, length = 1, rule = 'manual', role = 'match') {
  if (!catalogue(hall, seed) || ![2, 3].includes(people) || ![1, 3].includes(length) ||
      !rulesets.includes(rule) || !opponents.includes(role)) return null;
  return Object.freeze({ hall, seed, people, length, rule, role });
}

export function program(config, game) {
  if (!Number.isInteger(game) || game < 0 || game >= config.length) return null;
  const hall = (config.hall + game) % halls.length;
  const seed = (config.seed + game * 181) % 10000;
  const book = catalogue(hall, seed);
  // A person occupies each seat once per three-hall series.
  const players = Array.from({ length: seats }, (_, i) => (i + game) % seats);
  const bot = config.people === 2 ? players.indexOf(2) : -1;
  return { book, players, bot, game };
}

export function seatOrder(match, round) {
  return Array.from({ length: seats }, (_, i) => (i + round) % seats)
    .filter(seat => seat !== match.bot);
}

export function completeBids(config, match, state, submitted) {
  if (state.round >= rounds || !Array.isArray(submitted) || submitted.length !== seats) return null;
  const all = submitted.slice();
  if (match.bot !== -1) all[match.bot] = plan(state, match.bot, config.role);
  return settle(state, all);
}

export function completeLayout(match, state, layouts) {
  if (state.round !== rounds || !Array.isArray(layouts) || layouts.length !== seats) return null;
  const all = layouts.slice();
  if (match.bot !== -1) all[match.bot] = optimum(state.book, state.accounts[match.bot].stock).ids;
  const rows = judge(state, all);
  return rows?.map(row => ({ ...row, person: match.players[row.seat] })) ?? null;
}

export function overall(games) {
  const scores = Array.from({ length: seats }, (_, person) => ({
    person, points: 0, total: 0, balance: 0, ranks: [],
  }));
  for (const game of games) {
    for (const row of game.results) {
      const player = scores[row.person];
      player.points += seats - row.rank;
      player.total += row.total;
      player.balance += row.balance;
      player.ranks.push(row.rank);
    }
  }
  const compare = (a, b) => b.points - a.points || b.total - a.total || b.balance - a.balance;
  scores.sort(compare);
  scores.forEach((row, i) => {
    row.rank = i && !compare(row, scores[i - 1]) ? scores[i - 1].rank : i + 1;
  });
  return scores;
}

// Unopened bids and private layouts live only inside the closure. A saved
// match can always restart from its most recently revealed round.
export function table(config, completed = [], initial = null) {
  if (!config || completed.length > config.length) return null;
  const games = completed.slice();
  let match = program(config, Math.min(games.length, config.length - 1));
  let state = initial ?? opening(match.book);
  let phase = games.length === config.length ? 'finished' : 'cover';
  let pending = Array(seats).fill(null);
  let actor = 0;
  function seat() {
    return seatOrder(match, state.round)[actor];
  }
  function reset() {
    actor = 0;
    pending = Array(seats).fill(null);
  }
  function unlock() {
    if (phase !== 'cover') return false;
    phase = state.round === rounds ? 'arrange' : 'bid';
    return true;
  }
  function hide() {
    if (!['arrange', 'bid'].includes(phase)) return false;
    phase = 'cover';
    return true;
  }
  function seal(who, values) {
    if (who !== seat() || !['arrange', 'bid'].includes(phase)) return false;
    const legal = phase === 'bid' ? valid(state, who, values) : ready(state.accounts[who].stock, values);
    if (!legal) return false;
    pending[who] = values.slice();
    actor++;
    phase = actor === config.people ? 'sealed' : 'cover';
    return true;
  }
  function reveal() {
    if (phase !== 'sealed') return false;
    if (state.round < rounds) {
      const next = completeBids(config, match, state, pending);
      if (!next) return false;
      state = next;
      phase = 'receipt';
    } else {
      const results = completeLayout(match, state, pending);
      if (!results) return false;
      games.push({ match, state, results });
      phase = games.length === config.length ? 'finished' : 'intermission';
    }
    reset();
    return true;
  }
  function advance() {
    if (phase === 'intermission') {
      match = program(config, games.length);
      state = opening(match.book);
    } else if (phase !== 'receipt') return false;
    phase = 'cover';
    return true;
  }
  return {
    config,
    get match() { return match; },
    get state() { return state; },
    get phase() { return phase; },
    get count() { return actor; },
    get seat() { return ['cover', 'bid', 'arrange'].includes(phase) ? seat() : null; },
    get games() { return games.slice(); },
    get standings() { return overall(games); },
    unlock, hide, seal, reveal, advance,
  };
}
