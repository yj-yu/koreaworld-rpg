import assert from 'node:assert/strict';
import test from 'node:test';
import { count, network } from '../../public/journey/thirty/transfer/networks.js';
import { titles } from '../../public/journey/thirty/transfer/titles.js';
import { geometry, lines } from '../../public/journey/thirty/transfer/diagram.js';
import {
  active, boardChoices, boardTrip, clock, fastest, initial, journeys,
  metrics, rank, reserved, solved
} from '../../public/journey/thirty/transfer/routing.js';
import { lessonSteps } from '../../public/journey/thirty/transfer/tutorial.js';

function follow(state, ...keys) {
  for (const key of keys) {
    const result = boardTrip(state, key);
    assert.ok(result.state, key + ' ' + result.errors);
    state = result.state;
  }
  return state;
}

function expectIssue(state, key, reason) {
  const snapshot = structuredClone(state);
  const result = boardTrip(state, key);
  assert.ok(result.errors.includes(reason), key + ' must fail with ' + reason);
  assert.equal(result.state, undefined);
  assert.deepEqual(state, snapshot);
}

test('the eight maps have distinct acyclic networks and consistent schedules', () => {
  assert.equal(titles.length, 8);
  assert.equal(count, 8);
  assert.throws(() => network(8), RangeError);
  assert.throws(() => network(0.5), RangeError);
  const shapes = new Set();
  for (let level = 0; level < count; level++) {
    const board = network(level);
    assert.ok(board.stops.length >= 7);
    assert.ok(board.links.length > board.stops.length);
    shapes.add(board.links.map(edge => edge.from + '>' + edge.to).join());
    assert.equal(clock(board, 0), board.origin);
    for (const pair of [titles[level], board.story, board.tip, ...board.stops.map(s => s.name)]) {
      assert.equal(pair.length, 2);
      assert.match(pair[0], /[가-힣]/);
      assert.doesNotMatch(pair[1], /[가-힣]/);
    }
    for (const edge of board.links) {
      assert.ok(edge.from < edge.to);
      assert.ok(board.outgoing[edge.from].includes(edge));
      assert.ok(lines[edge.line[0]]);
      const geo = geometry(board.stops[edge.from], board.stops[edge.to], edge.index);
      assert.ok(geo.x > 0 && geo.x < 540 && geo.y > 0 && geo.y < 286);
      assert.ok(Number.isFinite(geo.angle));
      assert.ok(Number.isInteger(edge.duration) && edge.duration > 0);
      if (edge.metres) {
        assert.equal(edge.line, 'W');
        assert.equal(edge.departures.length, 0);
      } else {
        assert.ok(edge.access > 0);
        assert.ok(edge.departures.length > 0);
        assert.ok(edge.departures.every((n, i, row) => Number.isInteger(n) && (!i || n > row[i - 1])));
      }
    }
  }
  assert.equal(shapes.size, 8);
});

test('boarding on the exact second counts, one second later is a missed transfer', () => {
  const first = initial(network(0), false);
  const market = follow(first, '0.0');
  assert.equal(active(market).time, 120);
  const leg = boardTrip(market, '3.0').leg;
  assert.equal(leg.ready, 140);
  assert.equal(leg.depart, 140);
  assert.equal(leg.slack, 0);
  const later = { ...market, plans: [{ ...active(market), time: 121 }] };
  expectIssue(later, '3.0', 'missed');
  assert.equal(boardTrip(later, '3.1').leg.depart, 310);
  assert.equal(active(first).time, 0);
});

test('a 30 second hold changes the rider clock, not the printed departures', () => {
  const day = network(0);
  const now = initial(day, false), held = initial(day, true);
  const a = boardChoices(now)[0].leg, b = boardChoices(held)[0].leg;
  assert.equal(a.depart, b.depart);
  assert.equal(a.slack, 10);
  assert.equal(b.slack, -20);
  assert.equal(b.ready - a.ready, 30);
  assert.equal(boardTrip(now, '1.0').leg.walk, 120);
  assert.equal(boardTrip(held, '1.0').leg.time, 130);
  expectIssue(held, '0.0', 'missed');
  const steps = lessonSteps();
  assert.deepEqual(steps.map(s => s.correct), [15, 10, 20]);
  for (const step of steps) assert.ok(step.answers.includes(step.correct));
});

test('walking, boarding and accessibility constraints stay independent', () => {
  const start = initial(network(1), false);
  const train = follow(start, '0.0', '3.0');
  assert.equal(active(train).walk, 105);
  assert.equal(active(train).rides, 1);
  expectIssue(train, '8.0', 'distance');
  const accessible = initial(network(2), false);
  expectIssue(accessible, '2.0', 'stairs');
  expectIssue(follow(accessible, '0.0'), '3.0', 'stairs');
  const capped = initial({ ...start.board, riders: [{ ...start.board.riders[0], rides: 1 }] }, false);
  expectIssue(follow(capped, '1.0'), '5.0', 'rides');
});

test('a stopover is mandatory and its service time affects the next connection', () => {
  const start = initial(network(3), false);
  const bypass = follow(start, '0.0', '3.0');
  expectIssue(bypass, '11.0', 'task');
  const post = follow(start, '1.0', '5.0');
  const rider = active(post);
  assert.ok(rider.task);
  assert.equal(rider.legs.at(-1).arrive, 309);
  assert.equal(rider.time, 354);
  expectIssue(post, '10.0', 'missed');
  assert.equal(boardTrip(post, '8.0').leg.slack, 0);
});

test('the last train can reach the next date without wrapping elapsed seconds', () => {
  const board = network(4);
  assert.equal(clock(board, 369), '23:59:59');
  assert.equal(clock(board, 370), '00:00:00 +1');
  const held = initial(board, true);
  expectIssue(held, '0.0', 'missed');
  assert.ok(board.links.every(link => link.departures.length <= 1));
  const answer = fastest(held);
  assert.equal(answer.end, 613);
  assert.equal(clock(board, answer.end), '00:04:03 +1');
  assert.ok(solved(answer.state));
});

test('the second traveller starts independently and has a separate access profile', () => {
  const held = initial(network(5), true);
  assert.equal(active(held).time, 30);
  const handover = follow(held, '1.0', '5.0', '10.1');
  assert.equal(handover.traveler, 1);
  assert.equal(active(handover).time, 53);
  assert.equal(active(handover).walk, 0);
  expectIssue(handover, '3.0', 'stairs');
  const together = follow(handover, '2.0', '5.0', '10.1');
  assert.ok(solved(together));
  assert.equal(metrics(together).end, 482);
  assert.equal(metrics(together).total, 964);
});

test('choosing a later bridge shuttle protects the early seat for B', () => {
  const board = network(6);
  const west = follow(initial(board, false), '0.0');
  const greedy = follow(west, '4.0', '9.0', '2.0');
  assert.ok(reserved(greedy, '4.0'));
  assert.ok(!reserved(greedy, '4.1'));
  expectIssue(greedy, '4.0', 'full');
  assert.equal(fastest(greedy), null);
  const cooperative = follow(west, '4.1', '9.1', '2.0', '4.0', '9.0');
  assert.ok(solved(cooperative));
  assert.equal(cooperative.plans[1].time, 489);
  assert.equal(cooperative.plans[0].time, 583);
});

test('changing priority reveals alternatives without mutating the route list', () => {
  const routes = journeys(initial(network(7), false));
  const snapshot = routes.map(r => r.path.join());
  const early = rank(routes)[0], short = rank(routes, 'walk')[0], slack = rank(routes, 'buffer')[0];
  assert.equal(early.end, Math.min(...routes.map(r => r.end)));
  assert.equal(short.walk, Math.min(...routes.map(r => r.walk)));
  assert.equal(slack.margin, Math.max(...routes.map(r => r.margin)));
  assert.deepEqual(routes.map(r => r.path.join()), snapshot);
  const alternative = journeys(initial(network(5), false));
  assert.notDeepEqual(rank(alternative)[0].path, rank(alternative, 'walk')[0].path);
});

test('the 16 level and clock combinations have verified hand-calculated arrival targets', () => {
  const expected = [[348, 419], [365, 463], [475, 532], [570, 570], [520, 613], [482, 482], [583, 583], [668, 716]];
  for (let i = 0; i < count; i++) {
    const board = network(i);
    const a = initial(board, false), b = initial(board, true);
    assert.notDeepEqual(fastest(a).path, fastest(b).path);
    for (const state of [a, b]) {
      const answers = rank(journeys(state));
      assert.equal(answers[0].end, expected[i][Number(state.hold)]);
      assert.equal(answers.length, new Set(answers.map(row => row.path.join())).size);
      for (const { path, state: end } of answers) {
        assert.deepEqual(follow(state, ...path), end);
        assert.ok(solved(end));
        assert.deepEqual(boardChoices(end), []);
        const seats = new Set();
        end.plans.forEach((p, index) => {
          const profile = board.riders[index];
          assert.equal(p.stop, profile.goal);
          assert.ok(p.walk <= profile.metres && p.rides <= profile.rides);
          assert.ok(p.time <= profile.deadline);
          if (profile.via != null) assert.ok(p.task);
          for (const leg of p.legs) {
            if (profile.stepFree) assert.ok(!leg.edge.stairs);
            if (leg.edge.seat) {
              assert.ok(!seats.has(leg.key));
              seats.add(leg.key);
            }
          }
        });
      }
    }
  }
});
