import { exhibits } from './rules.js';
import { rankings, seats } from './match.js';
import { decode, match } from './record.js';

export const teams = [
  ['솔바람', 'Pine Wind'], ['달여울', 'Moon Rapids'],
  ['갈대섬', 'Reed Isle'], ['돌담길', 'Stone Lane'],
  ['버들강', 'Willow River'], ['메밀밭', 'Buckwheat Field'],
  ['해오름', 'Sunrise'], ['눈고개', 'Snow Pass'],
];

export function schedule(size) {
  if (![4, 6, 8].includes(size)) return null;
  const wheel = Array.from({ length: size }, (_, i) => i);
  const days = [];
  // One fixed team. Rotate everyone else, alternating seats so even the
  // fixed team shares first priority as evenly as an odd season allows.
  for (let day = 0; day < size - 1; day++) {
    const pairs = [];
    for (let i = 0; i < size / 2; i++) {
      const pair = [wheel[i], wheel[size - 1 - i]];
      pairs.push((i === 0 ? day : i) % 2 ? pair.reverse() : pair);
    }
    days.push(pairs);
    wheel.splice(1, 0, wheel.pop());
  }
  return days;
}

export function standings(size, results) {
  const rows = Array.from({ length: size }, (_, team) => ({
    team, points: 0, wins: 0, losses: 0, draws: 0, margin: 0, total: 0,
    scores: [], opponents: [],
  }));
  for (const { pair, scores, stage } of results) {
    if (stage !== 'league') continue;
    pair.forEach((team, i) => {
      const row = rows[team];
      const score = scores[i], delta = score - scores[1 - i];
      row.scores.push(score);
      row.opponents.push(pair[1 - i]);
      row.total += score;
      row.margin += delta;
      if (delta > 0) {
        row.wins++;
        row.points += 3;
      } else if (delta < 0) row.losses++;
      else {
        row.draws++;
        row.points++;
      }
    });
  }
  return rows.sort((a, b) => b.points - a.points || b.margin - a.margin ||
    b.total - a.total || a.team - b.team);
}

export function bracket(rows, results) {
  const matches = results.filter(entry => entry.stage !== 'league');
  const four = rows.slice(0, 4).map(row => row.team);
  function series(a, b, stage, index) {
    const pair = [a, b];
    const totals = [0, 0];
    const played = matches.filter(row => row.stage === stage && row.series === index);
    for (const leg of played) {
      leg.pair.forEach((team, i) => { totals[pair.indexOf(team)] += leg.scores[i]; });
    }
    const winner = played.length === 2 ? pair[Number(totals[1] > totals[0])] : null;
    return { pair, stage, index, totals, winner, legs: played.length };
  }
  const semi = [series(four[0], four[3], 'semi', 0), series(four[1], four[2], 'semi', 1)];
  if (semi.some(s => s.winner === null)) return semi;
  const finalists = semi.map(s => s.winner).sort((a, b) => four.indexOf(a) - four.indexOf(b));
  return [...semi, series(...finalists, 'final', 0)];
}

function fixture(config, days, results) {
  const size = config.roster.length;
  const day = Math.floor(results.length / (size / 2));
  const index = results.length % (size / 2);
  let pair, serial, stage, series, leg;
  if (day < days.length) {
    pair = days[day][index];
    stage = 'league';
    serial = results.length;
  } else {
    const next = bracket(standings(size, results), results).find(s => s.legs < 2);
    if (!next) return null;
    stage = next.stage;
    series = next.index;
    leg = next.legs;
    pair = leg ? next.pair.slice().reverse() : next.pair;
    // Both legs deliberately draw the same pieces with seats exchanged.
    serial = days.length * size / 2 + (stage === 'semi' ? series : 2);
  }
  const theme = (config.seed + serial) % exhibits.length;
  const seed = (config.seed + 7919 * serial) % 10000;
  const players = pair.map(id => config.roster[id]);
  return { stage, series, leg, day, pair, config: { players, seed, theme } };
}

function valid(config) {
  return config && Number.isInteger(config.seed) && config.seed >= 0 && config.seed <= 9999 &&
    Array.isArray(config.roster) && [4, 6, 8].includes(config.roster.length) &&
    Array.from(config.roster).every(role => seats.includes(role));
}

function accepts(expected, data) {
  return data && data.config.theme === expected.theme && data.config.seed === expected.seed &&
    data.config.players.length === 2 && data.config.players.every((p, i) => expected.players[i] === p);
}

export function league(config) {
  if (!valid(config)) return null;
  const roster = config.roster.slice();
  const days = schedule(roster.length);
  const options = { seed: config.seed, roster };
  const results = [];
  let next = fixture(options, days, results);
  let current;
  function start() {
    if (!next) return null;
    current ??= match(next.config);
    return current;
  }
  function register(code) {
    if (!next) return false;
    const data = decode(code);
    if (!accepts(next.config, data)) return false;
    const completed = match(data.config, data.moves);
    const scores = rankings(completed.table).sort((a, b) => a.id - b.id).map(r => r.total);
    results.push({ ...next, code, scores });
    current = null;
    next = fixture(options, days, results);
    return true;
  }
  function finish(session) {
    return !!current && session === current && session.table.phase === 'done' && register(session.code);
  }
  function auto() {
    if (!next || next.config.players.includes('local')) return false;
    return finish(start());
  }
  function summary() {
    const table = standings(roster.length, results);
    const series = results.length < days.length * roster.length / 2 ? [] : bracket(table, results);
    return {
      roster: roster.slice(), seed: options.seed, table, series, days,
      next, played: results.slice(), champion: next ? null : series.at(-1).winner,
    };
  }
  // The checkpoint ends at a completed fixture. An unsealed choice or
  // incomplete match must never be visible to a recipient of the code.
  function checkpoint() {
    return ['KCL1', options.seed, roster.map(p => seats.indexOf(p)).join(''),
      ...results.map(row => row.code)].join('/');
  }
  return { start, finish, auto, summary, checkpoint, register };
}

export function restore(code) {
  if (typeof code !== 'string' || code.length > 2500) return null;
  const [tag, seed, ids, ...logs] = code.split('/');
  if (tag !== 'KCL1' || !/^(0|[1-9]\d{0,3})$/.test(seed) ||
      !ids || !/^[0-3]{4,8}$/.test(ids) || logs.length > 34) return null;
  const cup = league({ seed: Number(seed), roster: Array.from(ids, id => seats[id]) });
  if (!cup) return null;
  for (const log of logs) if (!cup.register(log)) return null;
  return cup.checkpoint() === code ? cup : null;
}
