import assert from 'node:assert/strict';
import { alphabet, step, replay, delivered } from '../public/journey/kiln/depot/floor.js';
import { challenge, koreaDay, dayNumber, nearby } from '../public/journey/kiln/depot/calendar.js';
import { sections, fastest } from '../public/journey/kiln/depot/pacing.js';
import { entrant, ticket, readTicket, standings, rally } from '../public/journey/kiln/depot/rally.js';
import { sync } from '../public/journey/kiln/depot/race.js';

const day = '2027-01-01';
assert.equal(koreaDay(Date.parse('2026-12-31T14:59:59Z')), '2026-12-31');
assert.equal(koreaDay(Date.parse('2026-12-31T15:00:00Z')), day);
assert.equal(nearby('2028-02-28', 1), '2028-02-29');
assert.equal(nearby(day, -1), '2026-12-31');
assert.equal(nearby('2000-01-01', -1), null);
assert.equal(nearby('2099-12-31', 1), null);
assert.equal(nearby(day, 0.5), null);
for (const invalid of [null, 0, {}, '2027-02-29', '2027-00-20', '2027-01-35', '2027-1-1', '2027-01-01Z']) {
  assert.equal(dayNumber(invalid), null);
  assert.equal(challenge(invalid, 0), null);
}
for (const invalid of [-1, 0.5, 3, '1', NaN]) assert.equal(challenge(day, invalid), null);

function collect(worker) {
  let step;
  do step = worker.next(); while (!step.done);
  return step.value;
}

// Count individual steps with a full porter coordinate, retaining the least
// pushes for each position at a given depth. No route-planner heuristic.
function shortestWalk(board) {
  const seen = new Set();
  let layer = [board.start];
  while (layer.length) {
    const next = new Map();
    let best = null;
    for (const state of layer) {
      if (delivered(board, state)) {
        if (!best || state.pushes < best.pushes) best = state;
        continue;
      }
      const key = state.porter + '/' + state.boxes.join(',');
      seen.add(key);
      for (let direction = 0; direction < 4; direction++) {
        const after = step(board, state, direction);
        if (!after) continue;
        const id = after.porter + '/' + after.boxes.join(',');
        if (!seen.has(id) && (!next.has(id) || next.get(id).pushes > after.pushes)) next.set(id, after);
      }
    }
    if (best) return best;
    layer = [...next.values()];
  }
  return null;
}

for (const tier of [0, 1, 2]) {
  for (let i = 0; i < 32; i++) {
    const date = nearby(day, i);
    const game = challenge(date, tier);
    const { board, solution, lower, target } = game;
    assert.equal(board.docks.length, tier + 1);
    assert.deepEqual(game, challenge(date, tier));
    assert.notDeepEqual(board.rows, challenge(nearby(date, 1), tier).board.rows);
    const finish = replay(board, solution);
    assert.ok(delivered(board, finish));
    assert.equal(finish.pushes, target);
    assert.ok(lower <= target);
    const plan = sections(board, solution);
    assert.equal(plan.parts.length, target);
    assert.equal(plan.saved, solution.length - plan.compact.length);
    assert.ok(delivered(board, replay(board, plan.compact)));
    const segments = plan.parts.map(row => row.path);
    assert.equal(segments.join(''), solution);
    const code = ticket(game, solution);
    assert.equal(readTicket(code).record.path, solution);
    if (i < 3 && tier < 2) {
      const optimal = collect(fastest(board, board.start, 'steps'));
      const reference = shortestWalk(board);
      assert.equal(optimal.moves, reference.moves);
      assert.equal(optimal.pushes, reference.pushes);
      assert.ok(delivered(board, replay(board, optimal.path)));
    }
  }
}
const game = challenge(day, 1);
const { board } = game;
assert.equal(collect(fastest(board, board.start, 'steps', 0)).exhausted, true);
assert.equal(collect(fastest(board, board.start, 'wrong')).invalid, true);
const quick = collect(fastest(board, board.start, 'steps'));
const careful = collect(fastest(board, board.start, 'pushes'));
assert.equal(quick.path, 'DRURDDRDLLLUUUUULURRR');
assert.deepEqual([quick.moves, quick.pushes], [21, 11]);
assert.deepEqual([careful.moves, careful.pushes], [23, 9]);
assert.equal(sections(board, quick.path).saved, 0);
assert.equal(sections(board, 'XXX'), null);
const detour = sections(board, 'DU' + quick.path);
assert.equal(detour.saved, 2);
assert.ok(delivered(board, replay(board, detour.compact)));
const pair = sync(board, quick, careful, 'steps');
assert.equal(pair.total, 23);
assert.ok(pair.fork >= 0);
assert.equal(pair.frame(21)[0].done, true);
assert.equal(pair.frame(21)[1].done, false);
assert.equal(pair.frame(-1), null);
assert.equal(pair.frame(1.2), null);
assert.equal(pair.frame(24), null);
const byPush = sync(board, quick, careful, 'pushes');
assert.equal(byPush.total, 11);
assert.equal(byPush.frame(9)[0].done, false);
assert.equal(byPush.frame(9)[1].done, true);
assert.equal(sync(board, quick, quick, 'steps').fork, -1);
assert.equal(sync(board, quick, quick, 'other'), null);
assert.equal(entrant(game, ''), null);
assert.equal(ticket(game, 'R'), null);
const pass = ticket(game, quick.path);
for (const bad of [null, {}, 'KDR1/', pass + 'D', pass + '/', pass.slice(0, -1), pass.replace('/1/', '/01/'),
  pass.replace(day, '2027-02-29'), pass.replace('KDR1', 'KDR2'), pass + 'X'.repeat(1600)]) {
  assert.equal(readTicket(bad), null);
}

let data = '';
const storage = { getItem: () => data, setItem: (_, value) => { data = value; } };
const session = rally(storage, day);
assert.equal(session.open(day, 9), false);
assert.equal(session.invite(pass), 'different');
assert.ok(session.open(day, 1));
assert.equal(session.invite('invalid'), 'invalid');
assert.equal(session.invite(pass), 'accepted');
assert.equal(session.invite(pass), 'duplicate');
assert.equal(session.invite(ticket(game, careful.path)), 'accepted');
assert.equal(session.invite(ticket(game, game.solution)), 'accepted');
assert.equal(session.invite(ticket(game, 'DU' + quick.path)), 'full');
assert.equal(session.ranking('steps')[0].place, 1);
assert.equal(session.ranking('pushes')[0].place, 2);
assert.equal(session.play('constructor'), false);
assert.equal(session.play('apply', 'X'), false);
for (const record of [quick, careful]) {
  session.reset();
  for (const letter of record.path) {
    assert.ok(alphabet.includes(letter));
    assert.ok(session.play('apply', letter));
  }
  assert.ok(session.complete);
}
assert.equal(session.best.steps.path, quick.path);
assert.equal(session.best.pushes.path, careful.path);
assert.equal(session.guestCount, 3);
assert.deepEqual(session.ranking('pushes').map(row => row.rank), [1, 1, 3, 4]);
assert.deepEqual(standings([quick, quick, careful], 'steps').map(row => row.rank), [1, 1, 3]);
assert.equal(session.week().at(-1).marks[1].pushes, 9);
assert.ok(session.play('undo'));
assert.ok(!session.complete);
const restored = rally(storage, day);
restored.open(day, 1);
assert.equal(restored.guestCount, 0);
assert.equal(restored.best.steps.path, quick.path);
assert.deepEqual(restored.current.state, session.current.state);
assert.ok(session.play('redo'));
session.clearGuests();
assert.equal(session.guestCount, 0);
for (let i = 1; i < 29; i++) {
  session.open(nearby(day, i), 0);
  session.play('apply', session.game.solution);
}
session.open(day, 1);
assert.equal(session.best.pushes, null);
assert.equal(session.current.path, '');
data = '[{"day":"2027-01-01","tier":0,"path":"UUUUUUU","pushes":"U","steps":"L"}]';
assert.equal(rally(storage, day).best.steps, null);
data = '{}';
assert.equal(rally(storage, day).current.path, '');
const denied = rally({ getItem() { throw Error(); }, setItem() { throw Error(); } }, day);
assert.ok(denied.play('apply', denied.game.solution));
assert.equal(denied.stored, false);
assert.ok(denied.complete);
