import assert from 'node:assert/strict';
import {advanceThreePaths, choiceSet, decodeThreePaths, endingFor, regionStorageKey, STAGE_COUNT} from '../public/journey/local-quiz/expedition/three-paths.js';

assert.notEqual(regionStorageKey('gw'), regionStorageKey('cb'));
const blank = decodeThreePaths(null, 'gw');
assert.equal(blank.stage, 0);
assert.equal(blank.path, null);
assert.equal(blank.history.length, 0);

let state = {...blank, path: 'water'};
for (let stage = 0; stage < STAGE_COUNT; stage++) {
  const choices = choiceSet(state.path, stage, state.observations);
  assert.equal(choices.length, 3);
  const next = advanceThreePaths(state, state.path, stage, choices[stage % 3]);
  assert.equal(next.stage, stage + 1);
  state = next;
}
assert.equal(state.history.length, 9);
assert.ok(state.endings.includes(endingFor('water', state.observations)));
assert.equal(state.rewards.length, 1);

const restored = decodeThreePaths(JSON.stringify(state), 'gw');
assert.deepEqual(restored, state);
assert.equal(decodeThreePaths(JSON.stringify({...state, region: 'cb'}), 'gw').stage, 0);
assert.equal(decodeThreePaths(JSON.stringify({...state, history: state.history.slice(0, 8)}), 'gw').stage, 0);

const second = advanceThreePaths({...state, stage: 0, history: [], path: 'water'}, 'water', 0, choiceSet('water', 0)[1]);
assert.equal(second.stage, 1);
assert.equal(advanceThreePaths(state, 'water', 0, choiceSet('water', 0)[0]), null);
console.log('KW20 three-path nine-leg branching, replay state, ending and reward dedupe verified');
