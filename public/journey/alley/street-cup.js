import { deliveries } from './post-streets.js';
import { blocks } from './blocks.js';
import { floods } from './flood-streets.js';
import { searches } from './search-streets.js';
import { facts, objectives, openPostcard, postcard } from './challenge.js';

export const teams = ['cupTowel', 'cupPine', 'cupButtons', 'cupPaper', 'cupCloud', 'cupPebble'];
export const venues = [...blocks, ...floods, ...searches, ...deliveries];
export const maxRounds = 6;
export const fixtures = [
  { title: 'cupDoors', ids: ['laundry', 'florist', 'bakery'] },
  { title: 'cupRain', ids: ['greenhouse', 'quay', 'tailor', 'tide'] },
  { title: 'cupClimb', ids: ['rooftop', 'depot', 'bindery', 'embankment', 'lantern'] },
  { title: 'cupMail', ids: deliveries.map(b => b.id) },
];

export function sampleSchedule(i) {
  return fixtures[i].ids.map((id, j) => ({ id, goal: objectives[j % objectives.length] }));
}

const index = (i, length) => Number.isInteger(i) && i >= 0 && i < length;

// Teams are local numbered seats. No account, personal details or scores
// cross the boundary, and even an imported result must finish the course.
export function createCup(count, schedule) {
  if (!Number.isInteger(count) || count < 2 || count > teams.length ||
      !Array.isArray(schedule) || !schedule.length || schedule.length > maxRounds) return null;
  const rounds = [], used = new Set();
  for (const row of schedule) {
    const block = venues.find(b => b.id === row?.id);
    if (!block || used.has(block.id) || !objectives.includes(row.goal)) return null;
    rounds.push({ block, goal: row.goal, entries: Array(count).fill(null) });
    used.add(block.id);
  }
  return { count, rounds };
}

export function record(cup, round, team, value) {
  if (!index(round, cup.rounds.length) || !index(team, cup.count)) return 'cupWrongSeat';
  const row = cup.rounds[round];
  const offer = openPostcard(value);
  if (!offer) return 'raceBad';
  if (offer.block !== row.block) return 'cupWrongStreet';
  if (offer.goal !== row.goal) return 'cupWrongGoal';
  const stats = facts(offer.steps.at(-1));
  const previous = row.entries[team];
  if (previous && stats[row.goal] >= previous.stats[row.goal]) return 'cupKept';
  row.entries[team] = { code: offer.code, stats, keys: offer.keys };
  return 'cupRecorded';
}

export function finish(cup, round, team, game) {
  if (game.state.result !== 'home') return 'cupIncomplete';
  if (!index(round, cup.rounds.length)) return 'cupWrongSeat';
  const row = cup.rounds[round];
  if (game.block !== row.block) return 'cupWrongStreet';
  return record(cup, round, team, postcard(game.block, game.history, row.goal));
}

export function standings(cup) {
  const results = Array.from({ length: cup.count }, (_, team) => ({
    team, points: 0, played: 0, wins: 0, draws: 0, losses: 0, rounds: [],
  }));
  let completed = 0, submitted = 0;
  for (const { entries, goal } of cup.rounds) {
    const ready = entries.every(Boolean);
    if (ready) completed++;
    for (const player of results) {
      const entry = entries[player.team];
      if (entry) {
        player.played++;
        submitted++;
      }
      // Until the final seat finishes, this round contributes nothing.
      // A missing record can never create a win by default.
      if (!ready) {
        player.rounds.push(null);
        continue;
      }
      let earned = 0;
      for (const [other, opponent] of entries.entries()) {
        if (other === player.team) continue;
        const diff = opponent.stats[goal] - entry.stats[goal];
        if (diff > 0) {
          player.wins++;
          earned += 2;
        } else if (diff === 0) {
          player.draws++;
          earned++;
        } else player.losses++;
      }
      player.points += earned;
      player.rounds.push(earned);
    }
  }
  results.sort((a, b) => b.points - a.points || a.team - b.team);
  for (const [i, row] of results.entries()) {
    row.rank = i && row.points === results[i - 1].points ? results[i - 1].rank : i + 1;
  }
  return { results, completed, submitted, final: completed === cup.rounds.length };
}

export function nextSeat(cup, start = 0) {
  if (!index(start, cup.rounds.length)) return null;
  for (let i = 0; i < cup.rounds.length; i++) {
    const round = (start + i) % cup.rounds.length;
    const team = cup.rounds[round].entries.indexOf(null);
    if (team !== -1) return { round, team };
  }
  return null;
}

export function scheduleOf(cup) {
  return cup.rounds.map(row => ({ id: row.block.id, goal: row.goal }));
}

export function sameSchedule(a, b) {
  return a.count === b.count && a.rounds.length === b.rounds.length &&
    a.rounds.every((r, i) => r.block === b.rounds[i].block && r.goal === b.rounds[i].goal);
}

// The order of the rounds and seats is part of the invitation. Keep all
// empty fields explicit so an incomplete line cannot shift results.
export function packCup(cup, empty = false) {
  const lines = ['CUP1:' + cup.count + ':' + cup.rounds.length];
  for (const row of cup.rounds) {
    const values = row.entries.map(e => empty || !e ? '-' : e.code);
    lines.push([row.block.id.toUpperCase(), objectives.indexOf(row.goal), ...values].join(':'));
  }
  return lines.join('\n');
}

export function unpackCup(value) {
  if (typeof value !== 'string' || value.length > 4096) return null;
  const lines = value.trim().split(/\r?\n/);
  const header = /^CUP1:([2-6]):([1-6])$/i.exec(lines.shift());
  if (!header || lines.length !== Number(header[2])) return null;
  const count = Number(header[1]);
  const records = [], schedule = [];
  for (const line of lines) {
    const [id, n, ...values] = line.trim().split(':');
    if (!/^[a-z]+$/i.test(id) || !/^[012]$/.test(n) || values.length !== count) return null;
    schedule.push({ id: id.toLowerCase(), goal: objectives[Number(n)] });
    records.push(values);
  }
  const cup = createCup(count, schedule);
  if (!cup) return null;
  for (const [round, values] of records.entries()) {
    for (const [seat, code] of values.entries()) {
      if (code === '-') continue;
      // A cup only accepts authored streets, not nested custom plans.
      if (!/^PAW1\.[012]\.[A-Z]+\./i.test(code) || record(cup, round, seat, code) !== 'cupRecorded') return null;
    }
  }
  return cup;
}

// Build a detached preview. A rejected import or a cancelled comparison
// cannot change a live fixture or replace a better result.
export function combineCup(cup, incoming) {
  if (!sameSchedule(cup, incoming)) return null;
  const next = unpackCup(packCup(cup));
  if (!next) return null;
  const changes = [];
  for (const [round, row] of incoming.rounds.entries()) {
    for (const [team, entry] of row.entries.entries()) {
      if (!entry) continue;
      const prior = next.rounds[round].entries[team];
      const status = record(next, round, team, entry.code);
      if (status === 'cupKept') continue;
      if (status !== 'cupRecorded') return null;
      const after = next.rounds[round].entries[team].stats[row.goal];
      changes.push({ round, team, before: prior?.stats[row.goal] ?? null, after });
    }
  }
  return { cup: next, changes };
}
