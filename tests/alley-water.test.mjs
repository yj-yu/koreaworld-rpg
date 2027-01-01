import test from 'node:test';
import assert from 'node:assert/strict';
import { floods } from '../public/journey/alley/flood-streets.js';
import { depthAt, flooded, waterAfter, waiting, forecastFlood } from '../public/journey/alley/high-water.js';
import { choice, morning, replay } from '../public/journey/alley/day.js';
import { combineBooks, readNotebook, outing } from '../public/journey/alley/notebook.js';
import { trail } from '../public/journey/alley/trail.js';
import { actionHere } from '../public/journey/alley/rescue-panel.js';

for (const b of floods) {
  test(b.id + ' has a playable rescue with every passenger and a reversible ending', () => {
    const route = trail(b, morning(b));
    const game = outing(b);
    for (const key of route) {
      if (!b.byId.has(key) && !['rest', 'watch'].includes(key)) {
        assert.equal(actionHere(b, game.state), key);
      }
      assert.ok(game.play(key).next);
    }
    assert.deepEqual(waiting(b, game.state.found), []);
    assert.equal(game.state.result, 'home');
    assert.equal(game.state.at, b.flood.boat);
    game.back();
    assert.equal(game.state.result, null);
    assert.deepEqual(game.record, route);
    game.forward();
    assert.equal(game.state.result, 'home');
    const incoming = { [b.id]: { trail: route, best: route } };
    const partial = route.slice(0, 3);
    const merged = combineBooks({ [b.id]: { trail: partial, best: null } }, incoming);
    assert.deepEqual(merged[b.id], { trail: partial, best: route });
    assert.equal(readNotebook({ [b.id]: { trail: partial, best: partial } }), null);
    assert.equal(replay(b, [...route, 'boardBoat']), null);
  });

  test(b.id + ' predicts the exact cut-off and forbids boarding before rescue', () => {
    const start = morning(b);
    const [turn, level] = b.flood.rises[0];
    assert.equal(forecastFlood(b, start, b.byId.get(start.at)), turn);
    const before = replay(b, Array(turn - 1).fill('watch')).state;
    assert.equal(waterAfter(b, before), level);
    assert.equal(choice(b, before, 'watch').event, 'cutOff');
    assert.equal(choice(b, { ...start, at: b.flood.boat }, 'boardBoat').error, 'stillWaiting');
    assert.equal(choice(b, start, 'boardBoat').error, 'findBoat');
    assert.equal(choice(b, start, 'signal').error, 'emptyPerch');
    assert.equal(choice(b, start, 'drainWater').error, 'findSwitch');
  });

  test(b.id + ' uses one battery and forecasts the return of the water', () => {
    const { switchAt, duration } = b.flood;
    const pump = choice(b, { ...morning(b), at: switchAt }, 'drainWater').next;
    assert.equal(pump.pump, duration);
    assert.equal(choice(b, pump, 'drainWater').error, 'noBattery');
    assert.equal(waterAfter(b, pump, duration), depthAt(b, pump.turn + duration));
    assert.equal(waterAfter(b, pump, duration - 1), depthAt(b, pump.turn + duration - 1, 1));
  });
}

test('last safe signal, a missed rescue and water level equality are distinct', () => {
  const b = floods[0];
  const box = b.byId.get('box');
  assert.ok(flooded(box, 51));
  assert.ok(!flooded(box, 50));
  const late = { ...morning(b), at: 'gate', turn: 13 };
  assert.equal(choice(b, late, 'watch').event, 'perchLost');
  const shy = { ...morning(b), at: 'gate' };
  assert.equal(choice(b, shy, 'signal').error, 'hiding');
  const first = choice(b, { ...shy, turn: 3 }, 'signal');
  assert.equal(first.event, 'soothed');
  assert.equal(first.next.found, 0);
  const second = choice(b, first.next, 'signal');
  assert.equal(second.event, 'rescued');
  assert.equal(choice(b, second.next, 'signal').error, 'onBoard');
});
