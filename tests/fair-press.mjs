import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fill } from '../public/lib/josa-fill.js';
import { pressPrompt } from '../public/places/fair-press.js';
import {
  assignment, contacts, edit, evidence, editionKey, questionOrder, titleOrder, verified,
} from '../public/places/fair-desk.js';
import { card, sections } from '../public/places/fair-editor.js';

const dict = JSON.parse(readFileSync(new URL('../public/i18n/en.json', import.meta.url)));
const tr = s => dict[s] ?? s;
const K = { tr, fill: (s, args) => fill(tr(s), args) };
const strings = lines => {
  for (const line of lines) {
    assert.equal(typeof line, 'string');
    assert(line.trim());
    assert.doesNotMatch(tr(line), /[가-힣]|undefined|\{\w+\}/);
  }
};
const stories = sections.flatMap(section => section.stories);
assert.equal(new Set(stories.map(editionKey)).size, 9);

function act(state, i) {
  const [head, text, buttons] = card(K, state);
  strings([head, text, ...buttons]);
  assert.equal(buttons.length, new Set(buttons.map(tr)).size);
  assert(buttons.length <= 3 && i >= 0 && i < buttons.length, state.screen);
  return edit(state, i);
}

function call(state, person, question, wrong = false) {
  assert.equal(state.screen, 'contacts');
  const minutes = state.minutes;
  act(state, contacts(state).indexOf(person));
  act(state, questionOrder(state).indexOf(question));
  const quote = state.story.contacts[person].interview[question][1];
  assert.equal(card(K, state)[1], quote);
  const answer = question === 1 ? 2 : person === 2 ? 1 : 0;
  if (wrong) {
    act(state, (answer + 1) % 3);
    assert.equal(state.screen, 'retry');
    act(state, 0);
    assert.equal(card(K, state)[1], quote);
  }
  act(state, answer);
  assert.equal(state.minutes, minutes - 5);
  assert.equal(state.screen, 'filed');
  act(state, 1);
  assert.equal(state.screen, 'notes');
  if (evidence(state).length === 2) act(state, 1);
  act(state, 0);
}

let paths = 0;
for (const story of stories) {
  assert.equal(new Set(story.contacts.map(c => c.origin)).size, 3);
  assert.equal(story.contacts[2].origin, 'tip');
  assert.equal(new Set(story.headlines.map(tr)).size, 3);
  for (const c of story.contacts) strings([c.name, ...c.interview.flat()]);
  for (let run = 0; run < 6; run++) {
    for (const first of [0, 1]) {
      for (const headline of [0, 1, 2]) {
        const state = assignment(story, new Set(), run);
        act(state, 0);
        act(state, 0);
        act(state, 0);
        act(state, 2); // back out of an interview, no time charge
        assert.equal(state.minutes, 15);
        call(state, first, 0);
        call(state, 2, 0);
        assert.equal(evidence(state).length, 1);
        assert(!verified(state));
        assert.deepEqual(contacts(state), [1 - first]);
        call(state, 1 - first, 0);
        assert.equal(state.minutes, 0);
        assert(verified(state));
        act(state, 1); // revisit notes
        act(state, 0);
        act(state, 0);
        const event = act(state, titleOrder(state).indexOf(headline));
        if (headline === 0) assert.equal(event, 'publish');
        else {
          assert.equal(event, undefined);
          assert.equal(state.screen, 'challenge');
          act(state, 0);
          act(state, titleOrder(state).indexOf(0));
          assert.equal(state.screen, 'reason');
          assert.equal(act(state, 0), 'publish');
        }
        assert.equal(act(state, 0), undefined);
        act(state, 1);
        act(state, 1);
        act(state, 0);
        assert.equal(act(state, 0), 'browse');
        paths++;
      }
    }
  }

  for (const rush of [true, false]) {
    const stamps = new Set([story.booth]);
    const state = assignment(story, stamps, 0);
    act(state, 0);
    act(state, 0);
    assert.equal(state.minutes, 20);
    call(state, 0, 1, true);
    call(state, 1, 1);
    call(state, 2, 1);
    call(state, 2, 0);
    assert.equal(state.retries, 1);
    assert.equal(state.minutes, 0);
    assert(!verified(state));
    if (rush) {
      act(state, 1);
      // A lucky headline without supporting evidence still has to be pulled.
      assert.equal(act(state, titleOrder(state).indexOf(0)), undefined);
      assert.equal(state.screen, 'withdraw');
    }
    act(state, 0);
    assert.equal(state.minutes, 10);
    assert.equal(state.extensions, 1);
    call(state, 0, 0);
    call(state, 1, 0);
    act(state, 0);
    const result = act(state, titleOrder(state).indexOf(0));
    if (rush) assert.equal(act(state, 0), 'publish');
    else assert.equal(result, 'publish');
    assert.deepEqual([...stamps], [story.booth]);
    paths++;
  }
}

// Drive the actual reception prompt through a late import, a timeout, a
// character switch, completion and reinspection of the already printed issue.
const game = globalThis.window = { __game: { st: {}, npc: { life: { n: { uuid: 'a' } } } } };
const hall = { at: { x: -6, z: 4.05 } };
const A = { hall, closed: false };
const log = [], prizes = [];
let choices = [];
const q = pressPrompt({
  ...K,
  times: () => prizes.length,
  async ask(head, text, list, close) {
    strings([head, text, ...list, close]);
    log.push(head);
    const i = choices.shift();
    return typeof i === 'function' ? i() : i ?? -1;
  },
  async reward(id, xp, effect) { prizes.push([id, xp, effect?.fx]); },
}, A, fn => fn);
const pending = q.run();
hall.at.x = 0;
await pending;
assert.equal(log.length, 0);
hall.at.x = -6;
choices = [0, 0, 0, 0];
await q.run();
await q.run();
assert.equal(log.at(-1), '박람회 소식지');
game.__game.npc.life.n.uuid = 'b';
choices = [0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, () => { A.closed = true; return 0; }];
await q.run();
assert.equal(choices.length, 0);
assert.equal(prizes.length, 0);
A.closed = false;
choices = [0, 0];
await q.run();
assert.deepEqual(prizes, [[editionKey(stories[0]), 35, 'fun']]);
choices = [0, 0, 1, 0];
await q.run();
assert.equal(prizes.length, 1);
delete globalThis.window;
console.log('Fair bulletin:', paths, 'editorial paths plus reception lifecycle');
