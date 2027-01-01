import test from 'node:test';
import assert from 'node:assert/strict';
import { deliveries } from '../public/journey/alley/post-streets.js';
import { beam, castsShadow, lightAt, postHere } from '../public/journey/alley/lamplight.js';
import { choice, morning, replay, possible } from '../public/journey/alley/day.js';
import { trail } from '../public/journey/alley/trail.js';
import { readNotebook } from '../public/journey/alley/notebook.js';
import { openPostcard, postcard } from '../public/journey/alley/challenge.js';

const source = { x: 0, z: 0, y: 1, half: 45, angles: [0, 90], range: 4 };
const pad = { x: 4, z: 0, y: 0 };
const wall = { x: 2, z: 0, w: 1, d: 1, y: 1 };

test('Only solid geometry between the lamp and eye height casts a shadow', () => {
  assert.equal(beam(source, 0, pad, [wall]), 'shadow');
  assert.equal(beam(source, 0, pad, [{ ...wall, y: .25 }]), 'lit');
  assert.equal(beam(source, 0, pad, [{ ...wall, base: 1.1, y: 2 }]), 'lit');
  assert.equal(beam(source, 1, pad, [wall]), 'outside');
  assert.equal(beam(source, 2, { ...pad, x: 4.01 }, []), 'outside');
  assert.equal(beam(source, 2, { ...pad, x: 2, z: 2 }, []), 'lit');
  for (const x of [-2, 6]) assert.ok(!castsShadow(source, pad, { ...wall, x }));
  assert.ok(!castsShadow(source, pad, { ...wall, z: 1 }));
});

function fixedLamp(at) {
  const block = deliveries[0];
  const p = block.byId.get(at);
  const light = { ...source, x: p.x, z: p.z, y: p.y + 1.2, range: .1 };
  return { ...block, post: { ...block.post, lamps: [light, light] } };
}

test('Two beams count once per landing and hiding consumes energy even without moving', () => {
  const block = fixedLamp('step');
  const start = morning(block);
  const seen = choice(block, start, 'watch');
  assert.equal(seen.spotted, true);
  assert.equal(seen.next.exposure, 1);
  const hidden = choice(block, seen.next, 'duckLow').next;
  assert.equal(hidden.exposure, 1);
  assert.equal(hidden.energy, start.energy - 1);
  assert.equal(choice(block, { ...hidden, energy: 0 }, 'duckLow').error, 'tired');
  assert.equal(choice(block, hidden, 'rest').event, 'seenTwice');
  assert.equal(choice(block, hidden, 'rest').next.result, 'night');
  assert.equal(choice(block, hidden, 'box').next.exposure, 1);
  assert.equal(start.exposure, 0);
});

test('Posting resolves the last sweep before granting a win', () => {
  const block = fixedLamp('bowl');
  const state = { ...morning(block), turn: block.turns - 1, at: 'bowl' };
  assert.equal(choice(block, state, 'postMail').error, 'mailMissing');
  assert.equal(choice(block, { ...state, found: 3 }, 'postMail').next.result, 'home');
  const caught = { ...state, found: 3, exposure: 1 };
  assert.equal(choice(block, caught, 'postMail').next.result, 'night');
  assert.equal(trail(block, caught), null);
});

test('Letters are unique and an invalid pickup never burns a turn', () => {
  const block = deliveries[0];
  const start = morning(block);
  assert.equal(postHere(block, start), null);
  assert.equal(choice(block, start, 'takeMail').error, 'noLetter');
  assert.equal(choice(block, start, 'postMail').error, 'noSlot');
  const box = choice(block, start, 'box').next;
  assert.equal(postHere(block, box), 'takeMail');
  const picked = choice(block, box, 'takeMail');
  assert.equal(picked.scent, block.post.letters[0].text);
  assert.equal(postHere(block, picked.next), null);
  assert.equal(choice(block, picked.next, 'takeMail').error, 'mailTaken');
  assert.equal(box.found, 0);
});

// Independent breadth-first reference, with no distance or energy pruning.
function shortest(block) {
  let states = [morning(block)];
  for (let n = 1; n <= block.turns; n++) {
    const layer = new Map();
    for (const state of states) {
      for (const { next } of possible(block, state)) {
        if (next.result === 'home') return n;
        if (!next.result) layer.set(JSON.stringify(next), next);
      }
    }
    states = layer.values();
  }
  return null;
}

for (const b of deliveries) {
  test(b.id + ' optimal hints, light forecast, saved book and shared walk agree', () => {
    const moves = trail(b, morning(b));
    assert.equal(moves.length, shortest(b));
    let state = morning(b);
    for (const [i, key] of moves.entries()) {
      assert.equal(trail(b, state).length, moves.length - i);
      const { next } = choice(b, state, key);
      const risk = lightAt(b, next.at, next.turn) === 'lit' && key !== 'duckLow';
      assert.equal(next.exposure - state.exposure, Number(risk));
      state = next;
    }
    assert.equal(state.result, 'home');
    assert.equal(state.found, (1 << b.post.letters.length) - 1);
    assert.deepEqual(replay(b, moves).state, state);
    const record = { [b.id]: { best: moves, trail: moves.slice(0, -1) } };
    assert.deepEqual(readNotebook(record), record);
    assert.equal(readNotebook({ [b.id]: { best: moves.slice(0, -1), trail: [] } }), null);
    const code = postcard(b, moves, 'raceTurns');
    assert.deepEqual(openPostcard(code).keys, moves);
    assert.equal(postcard(b, moves.slice(1), 'raceTurns'), null);
  });
}
