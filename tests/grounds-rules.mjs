// Calendar and play at the sports grounds: seasons, days and hours, football as a function of time, the score book of a baseball game, laps.
import assert from 'node:assert/strict';
import { MATCH, amateurStarts, inSeason, joggers, leagueStart, momentOf, nextMatch, programme } from '../public/grounds/calendar.js';
import { BASE, BAGS, FIELD, HIT, createGame, writeBook } from '../public/grounds/baseball.js';
import { PITCH, createMatch, goalsOf, minute, scoreAt, stage } from '../public/grounds/football.js';
import { SPEED, closedWay, mower, onTrack, paceline } from '../public/grounds/laps.js';

const day = (y, m, d, hour = 12) => momentOf(Date.UTC(y, m - 1, d, 3), hour);
const LEAGUE = { kind: 'football', use: 'league' };
const PARK = { kind: 'baseball', use: 'league' };
const TOWN = { kind: 'football', use: 'public', track: 1 };

// late December: both leagues rest, a municipal track does not
for (let hour = 0; hour < 24; hour += .5) for (const g of [LEAGUE, PARK]) assert.equal(programme(g, 5, day(2026, 12, 28, hour)).does, 'closed');
assert.equal(nextMatch(LEAGUE, 5, Date.UTC(2026, 11, 28, 3), 12), null);
assert.equal(programme(TOWN, 5, day(2026, 12, 28, 19)).does, 'jogging');
assert.equal(programme(TOWN, 5, day(2026, 12, 28, 3)).does, 'closed');
assert.equal(programme(TOWN, 5, day(2026, 12, 28, 19), true).does, 'closed');
assert.ok(joggers(day(2026, 12, 28, 19), 5) < joggers(day(2026, 6, 24, 19), 5));
assert.ok(!inSeason('football', day(2026, 6, 14)) && inSeason('football', day(2027, 6, 13)), 'the stop for the World Cup is that of 2026');

// a season of every kind: right weekdays and hours, about half of all rounds at home
let [football, baseball] = [0, 0];
for (let i = 0; i < 365; i++) {
  const now = momentOf(Date.UTC(2027, 0, 1 + i, 3), 12);
  for (let seed = 0; seed < 20; seed++) {
    const f = leagueStart('football', seed, now);
    const b = leagueStart('baseball', seed, now);
    if (f !== null) { football++; assert.ok((now.wd === 0 || now.wd === 6) && now.md >= 228 && now.md <= 1206 && [14, 16.5, 19].includes(f)); }
    if (b !== null) { baseball++; assert.ok(now.wd !== 1 && now.md >= 328 && now.md <= 1005); if (now.wd > 1 && now.wd < 6) assert.equal(b, 18.5); }
  }
}
assert.ok(football / 20 > 16 && football / 20 < 24, `${football / 20} home matches`);
assert.ok(baseball / 20 > 65 && baseball / 20 < 95, `${baseball / 20} home games`);
assert.deepEqual(amateurStarts('football', day(2026, 12, 27)), [10, 14]);

// the stands fill before a match and are empty again after it
const home = Array.from({ length: 30 }, (_, i) => day(2027, 4, 1 + i)).find(now => leagueStart('football', 4, now) !== null);
const from = leagueStart('football', 4, home);
const share = min => programme(LEAGUE, 4, { ...home, hour: from + min / 60 }).share;
assert.ok(share(-80) < share(-40) && share(-40) < share(0) && share(0) >= .55 && share(MATCH.end / 60 + 24) < .02);
assert.equal(programme(LEAGUE, 4, { ...home, hour: from + .5 }).lamps, true);

// football: the same moment gives the same picture, nobody leaves the ground, nobody runs faster than people do
let goals = 0;
for (let s = 0; s < 400; s++) goals += goalsOf(s).length;
assert.ok(goals / 400 > 1.8 && goals / 400 < 3.2);
const M = createMatch(5);
const again = createMatch(5);
const [a, b, ball, other] = [{}, {}, {}, {}];
let steps = 0;
let fast = 0;
for (let t = 2; t < MATCH.end; t += .37) {
  if (stage(t) === 'break' || t > MATCH.half - 1 && t < MATCH.second + 1) continue;
  M.ball(t, ball);
  assert.ok(Math.abs(ball.u) <= PITCH.long / 2 + 2 && Math.abs(ball.v) <= PITCH.wide / 2 + 1 && ball.y >= .1 && ball.y < 6);
  for (const side of [0, 1]) {
    for (let i = 0; i < 11; i++) {
      M.player(side, i, t, a);
      M.player(side, i, t + .1, b);
      const v = Math.hypot(a.u - b.u, a.v - b.v) / .1;
      steps++;
      if (v > 9) fast++;
      assert.ok(v < 13 && Math.abs(a.u) <= 53 && Math.abs(a.v) <= 35, `player ${side}.${i} at ${t}: ${v}`);
    }
  }
}
assert.ok(fast / steps < 1e-4);
again.ball(1234.5, other);
M.ball(1234.5, ball);
assert.deepEqual(ball, other);
for (const g of M.goals) {
  M.ball(g.t + .2, ball);
  assert.ok(ball.u * M.heading(g.side, g.t) > PITCH.long / 2 && Math.abs(ball.v) < 3.66, 'over the line and between the posts');
  assert.equal(scoreAt(M.goals, g.t + 1)[g.side], scoreAt(M.goals, g.t - 1)[g.side] + 1);
}
assert.equal(M.heading(0, 100), -M.heading(0, MATCH.second + 100));
assert.deepEqual([minute(0), minute(MATCH.half - 1), minute(MATCH.second), minute(MATCH.end - 1)], [1, 45, 46, 90]);

// baseball: the book keeps the rules
let runs = 0;
for (let seed = 1; seed <= 60; seed++) {
  const { pitches, end } = writeBook(seed);
  assert.ok(end > 1.6 * 3600 && end < 4 * 3600);
  runs += pitches.at(-1).score[0] + pitches.at(-1).score[1];
  let last = null;
  for (const p of pitches) {
    assert.ok(p.balls < 4 && p.strikes < 3 && p.outs < 3 && p.side === p.half % 2);
    if (last) {
      assert.ok(p.t >= last.t + last.long - 1e-6);
      assert.ok(p.score[0] >= last.score[0] && p.score[1] >= last.score[1]);
      if (p.half !== last.half) assert.deepEqual([p.outs, p.balls, p.strikes, ...p.on], [0, 0, 0, false, false, false]);
      else assert.deepEqual(p.on, last.then);
    }
    last = p;
  }
  if (last.half === 16) assert.ok(last.score[1] > last.score[0], 'no bottom of the ninth for a side that leads');
}
assert.ok(runs / 60 > 6 && runs / 60 < 12, `${runs / 60} runs in a game`);
assert.ok(Math.abs(Math.hypot(BAGS[1][0] - BAGS[2][0], BAGS[1][1] - BAGS[2][1]) - BASE) < 1e-9);
const game = createGame(9);
for (const p of game.book.pitches) {
  const { p: now, idle } = game.pitch(p.t + .1);
  assert.ok(now === p && !idle);
  assert.equal([1, 2, 3].filter(r => game.runner(r, p, 1)).length, p.on.filter(Boolean).length);
  // when the pitch is over the runners stand on the bases of the book
  const held = new Set();
  for (let r = 0; r < 4; r++) { const q = game.runner(r, p, p.long); if (q) BAGS.forEach(([x, y], k) => { if (k && Math.hypot(q.x - x, q.y - y) < .2) held.add(k); }); }
  if (p.what !== 'ball' && p.outs + (p.what === 'out' ? 1 : 0) < 3) assert.deepEqual([1, 2, 3].map(k => held.has(k)), p.then, `${p.what} ${p.on}`);
  for (let i = 0; i < FIELD.length; i++) { const q = game.fielder(i, p, HIT + 2, {}); assert.ok(Math.hypot(q.x, q.y) < 140); }
}

// laps: 400 m round, closed and without a jump; the pace line keeps its distance; the mower stays on the grass
const [p, q] = [{}, {}];
let round = 0;
for (let s = 0; s < 400; s++) { onTrack(s, 0, p); onTrack(s + 1, 0, q); const d = Math.hypot(p.u - q.u, p.v - q.v); round += d; assert.ok(Math.abs(d - 1) < .01); assert.ok(Math.cos(p.dir) * (q.u - p.u) + Math.sin(p.dir) * (q.v - p.v) > .98); }
assert.ok(Math.abs(round - 400) < 1);
const ring = closedWay(Array.from({ length: 48 }, (_, i) => [50 * Math.cos(i / 24 * Math.PI), 0, 40 * Math.sin(i / 24 * Math.PI)]));
for (let s = -300; s < 600; s += .7) { ring.at(s, p); const x = p.x; const z = p.z; ring.at(s + .1, p); assert.ok(Math.hypot(p.x - x, p.z - z) < .11); }
for (let t = 0; t < 400; t += .5) { const all = Array.from({ length: 6 }, (_, i) => paceline(i, 6, t)); assert.ok(all.every(o => o.behind >= 0 && o.behind < 14)); for (let i = 0; i < 6; i++) assert.ok(Math.abs(paceline(i, 6, t + .1).behind - all[i].behind) < .5, `rider ${i} at ${t}`); }
assert.ok(SPEED > 8 && SPEED < 14);
for (let t = 0; t < 9000; t += 1.3) { mower(t, 104, 66, p); assert.ok(Math.abs(p.u) <= 52.1 && Math.abs(p.v) <= 34); }
console.log('[PASS] grounds-rules:', (football / 20).toFixed(1), 'matches,', (baseball / 20).toFixed(1), 'games a year,', (runs / 60).toFixed(1), 'runs a game');
