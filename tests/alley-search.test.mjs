import test from 'node:test';
import assert from 'node:assert/strict';
import { searches } from '../public/journey/alley/search-streets.js';
import { observations, suspects } from '../public/journey/alley/tracking.js';
import { choice, morning, replay } from '../public/journey/alley/day.js';
import { outing, readNotebook } from '../public/journey/alley/notebook.js';
import { trail } from '../public/journey/alley/trail.js';
import { searchHere } from '../public/journey/alley/search-panel.js';

for (const block of searches) {
  const { places, stations, hidden } = block.search;
  test(block.id + ' starts ambiguous, every clue is consistent and the full case has one answer', () => {
    const all = (1 << stations.length) - 1;
    assert.deepEqual(suspects(block, all), [hidden]);
    for (let i = 0; i < stations.length; i++) {
      assert.ok(suspects(block, 1 << i).length > 1);
      assert.ok(stations[i].note);
    }
    for (let mask = 0; mask <= all; mask++) {
      const possible = suspects(block, mask);
      assert.ok(possible.includes(hidden));
      for (const [i, obs] of observations(block, mask).entries()) {
        const subset = suspects(block, mask | (1 << i));
        assert.ok(subset.every(id => possible.includes(id)));
        if (mask & (1 << i)) {
          assert.ok(Object.hasOwn(obs, 'value'));
        } else {
          assert.ok(!Object.hasOwn(obs, 'value'));
          assert.ok(obs.worst >= subset.length && obs.worst <= possible.length);
        }
      }
    }
  });

  test(block.id + ' does not reveal the answer through estimates or board controls', () => {
    const visible = observations(block, 0);
    for (const id of places) {
      const alternative = { ...block, search: { ...block.search, hidden: id } };
      assert.deepEqual(observations(alternative, 0), visible);
      const state = { ...morning(alternative), at: id };
      assert.notEqual(searchHere(alternative, state), 'reunite');
      assert.equal(choice(alternative, state, 'reunite').error, 'stillSearching');
    }
  });

  test(block.id + ' survives a rewind across identification and restores from inputs alone', () => {
    const game = outing(block);
    const route = trail(block, game.state);
    assert.ok(route?.length <= block.turns);
    for (const key of route) {
      const prior = game.state;
      if (['investigate', 'reunite'].includes(key)) assert.equal(searchHere(block, prior), key);
      const { next } = game.play(key);
      assert.ok(next);
      if (key === 'investigate') {
        assert.equal(game.play(key).error, 'readAlready');
        assert.ok(game.back());
        assert.deepEqual(game.state, prior);
        game.forward();
        assert.deepEqual(game.state, next);
      }
    }
    assert.equal(game.state.result, 'home');
    assert.equal(game.state.at, hidden);
    const data = { [block.id]: { trail: route, best: route } };
    assert.deepEqual(readNotebook(data), data);
    assert.deepEqual(outing(block, data[block.id]).state, game.state);
    assert.equal(replay(block, route.filter(key => key !== 'investigate')), null);
    data[block.id].found = 31;
    assert.equal(readNotebook(data), null);
  });

  test(block.id + ' respects both edges of observation windows without spending a turn on failure', () => {
    assert.equal(choice(block, morning(block), 'investigate').error, 'notLookout');
    for (const { at, window } of stations) {
      if (!window) continue;
      const [a, b] = window;
      for (const turn of [a, b]) {
        const state = Object.freeze({ ...morning(block), at, turn });
        assert.equal(choice(block, state, 'investigate').next.turn, turn + 1);
      }
      for (const turn of [a - 1, b + 1].filter(t => t >= 0)) {
        assert.deepEqual(choice(block, { ...morning(block), at, turn }, 'investigate'), { error: 'wrongLight' });
      }
    }
  });
}
