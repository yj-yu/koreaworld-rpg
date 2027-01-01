import {test} from 'node:test';
import assert from 'node:assert/strict';
import {blocks} from '../public/journey/regional-pass/alley/blocks.js';
import {blockOf,spawn,won,step,replay,moves,collected,light} from '../public/journey/regional-pass/alley/steps.js';
import {hint} from '../public/journey/regional-pass/alley/hint.js';

test('no wrapping around, skipping tiles, climbing two levels or moving through a house',()=>{
  const block = blockOf(blocks[0]);
  assert.deepEqual(moves(block,spawn(block)),[5,1]);
  assert.equal(step(block,spawn(block),4),null);
  const left = replay(block,[5]);
  assert.equal(step(block,left,4),null);
  assert.equal(step(block,left,6),null);
  assert.equal(step(block,left,5),null);
  assert.equal(replay(block,[5,6]),null);
  assert.equal(replay(block,[5,'10']),null);
  const high = blockOf(blocks[1]);
  const below = replay(high,[5,10,11,12,13,14]);
  assert.equal(below.at,14);
  assert.equal(step(high,below,13),null);
});

test('a moving sun patch is collected on arrival or by waiting in place',()=>{
  const block = blockOf(blocks[3]);
  const shade = replay(block,[0,1,2]);
  assert.equal(light(block,2,3),false);
  assert.equal(collected(block,shade,2),false);
  const sunny = step(block,shade,2);
  assert.equal(collected(block,sunny,2),true);
  assert.equal(sunny.beats,4);
  assert.equal(shade.found,0);
  assert.equal(step(block,sunny,2).found,sunny.found);
});

test('puddles, boxes and dead ends are included in route decisions',()=>{
  const wet = blockOf(blocks[4]);
  assert.equal(replay(wet,[3,2,1]).beats,4);
  const cardboard = blockOf(blocks[5]);
  const across = replay(cardboard,[3,2,1]);
  assert.equal(step(cardboard,across,2),null);
  const trapped = blockOf({plan:['S+.*#','*####','*####','B####','#####']});
  assert.equal(hint(trapped,spawn(trapped)),null);
});

test('hints yield replayable shortest paths for every lane, including waits',()=>{
  const costs = [16,13,20,16,19,16,18,23,19];
  for (const [index,config] of blocks.entries()) {
    const block = blockOf(config);
    let state = spawn(block);
    const path = [];
    while (!won(block,state)) {
      const {next,cost} = hint(block,state);
      assert.equal(costs[index]-state.beats,cost);
      path.push(next);
      state = step(block,state,next);
      assert.ok(path.length<=costs[index]);
    }
    assert.equal(state.beats,costs[index]);
    assert.equal(state.found,7);
    assert.equal(state.at,block.bowl);
    assert.deepEqual(moves(block,state),[]);
    assert.deepEqual(state,replay(block,path));
    assert.equal(replay(block,[...path,block.bowl]),null);
    assert.deepEqual(hint(block,state),{next:null,cost:0});
  }
});
