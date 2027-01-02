import { standings } from './league.js';
import { decode, match } from './record.js';
import { points } from './rules.js';

export function reviewFixture(row) {
  const { config, moves } = decode(row.code);
  return match(config, moves);
}

// Return the best and worst positions not ruled out by points alone.
// Tied teams are deliberately left undecided until the last result.
export function outlook(table, id) {
  const own = table.find(team => team.team === id);
  const ceiling = row => row.points + 3 * (table.length - 1 - row.scores.length);
  const others = table.filter(team => team !== own);
  const best = 1 + others.filter(row => row.points > ceiling(own)).length;
  const worst = 1 + others.filter(row => ceiling(row) >= own.points).length;
  return { best, worst, max: ceiling(own), safe: worst <= 4, out: best > 4 };
}

// Preview the last two rounds of fixtures with user-entered scores.
// These are private what-ifs. Nothing here can append to the event log.
export function projected(snapshot, entries) {
  const fixtures = snapshot.days.flat().slice(snapshot.played.length);
  if (!fixtures.length || entries.length !== fixtures.length) return null;
  const results = snapshot.played.slice();
  for (const [i, scores] of entries.entries()) {
    if (scores === null) continue;
    if (!Array.isArray(scores) || scores.length !== 2 ||
        !Array.from(scores).every(n => Number.isInteger(n) && n >= 0 && n <= 72)) return null;
    results.push({ stage: 'league', pair: fixtures[i], scores });
  }
  return standings(snapshot.roster.length, results);
}

export function report(snapshot, team) {
  const games = [];
  const awards = { links: 0, sets: 0, stars: 0 };
  const tokens = Array.from({ length: 9 }, (_, i) => ({ token: i + 1, first: 0, gain: 0 }));
  let wins = 0, ties = 0;
  for (const [index, row] of snapshot.played.entries()) {
    const seat = row.pair.indexOf(team);
    if (seat < 0) continue;
    const replay = reviewFixture(row);
    const board = replay.table.boards[seat];
    const score = points(board, replay.table.exhibit);
    for (const key of Object.keys(awards)) awards[key] += score[key];
    let previous = 0;
    for (let i = 1; i <= replay.size; i++) {
      const frame = replay.frame(i);
      if (frame.actor !== seat || frame.move.type !== 'place') continue;
      const state = replay.frame(i - 1).table;
      const token = tokens[state.bids[seat] - 1];
      if (state.order[0] === seat) token.first++;
      const total = points(frame.table.boards[seat], state.exhibit).total;
      token.gain += total - previous;
      previous = total;
    }
    const delta = row.scores[seat] - row.scores[1 - seat];
    wins += Number(delta > 0);
    ties += Number(delta === 0);
    games.push({ index, rival: row.pair[1 - seat], score, delta, stage: row.stage });
  }
  return { games, awards, tokens, wins, ties, losses: games.length - wins - ties };
}
