import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { start } from '../public/journey/regional-pass/desks/volunteer/phrases/index.js';
import { meeting } from '../public/journey/regional-pass/desks/volunteer/phrases/meeting.js';
import { access } from '../public/journey/regional-pass/desks/volunteer/phrases/access.js';
import { records, clock, languageCase } from '../public/journey/regional-pass/desks/volunteer/phrases/register.js';
import {
  advance, begin, breakdown, heard, order, written,
} from '../public/journey/regional-pass/desks/volunteer/phrases/conversation.js';

const en = (_, text) => text;
const ko = text => text;
const desk = Object.freeze({
  name: 'Visitor Centre', day: '2026-05-01', languages: 'YN?',
  daily: false, winter: [480, 960], summer: [540, 1080],
});
const route = Object.freeze(['Station', 'Museum', 'Bridge']);
const tracks = t => [meeting(t, route), records(t, desk), access(t)];
const directory = JSON.parse(readFileSync(new URL('../public/data/regional-desks.json', import.meta.url)));

function checkScript(script) {
  assert.equal(script.questions.length, 3);
  assert.equal(new Set(script.questions.map(q => q[0])).size, 3);
  assert.equal(script.fields.length, 2);
  for (const field of script.fields) {
    assert.equal(new Set(field.options).size, 2);
    assert.equal(new Set(field.readback).size, 2);
    assert(field.label && field.reason);
  }
}

// Real register combinations, including missing information. Language
// and opening fields must never turn an unknown into an explicit "no".
for (const row of directory.rows) {
  const [, , , , day, languages, summer, winter, daily] = row;
  const source = { ...desk, day, languages, summer: directory.hours[summer], winter: directory.hours[winter], daily: !!daily };
  const cases = records(en, source);
  cases.forEach(checkScript);
  assert.equal(cases[1].fields[0].options[0], winter ? clock(source.winter[0]) : 'No time given');
  assert.equal(cases[2].fields[0].options[0], daily ? 'Marked open every day' : 'No daily flag');
  assert.equal(cases[3].fields[0].options[0], summer ? clock(source.summer[1]) : 'No time given');
  for (const i of [0, 1, 2]) {
    const language = languageCase(en, source, i);
    const answer = { Y: 'Listed as supported', N: 'Listed as unsupported', '?': 'Support not recorded' };
    assert.equal(language.fields[0].options[0], answer[languages[i]]);
    assert.equal(language.fields[1].options[0], 'Check with staff');
  }
}
assert.equal(clock(0), '00:00');
assert.equal(clock(1439), '23:59');
for (const stops of [[], ['Only'], ['Only', 'Only']]) checkScript(meeting(en, stops)[0]);
assert.deepEqual(meeting(en, route)[0].fields[0].options, ['Station', 'Bridge']);

let paths = 0;
for (const t of [ko, en]) {
  const scripts = tracks(t).flat();
  assert.equal(new Set(scripts.map(s => s.id)).size, 12);
  for (const script of scripts) {
    checkScript(script);
    if (t === en) assert.doesNotMatch(JSON.stringify(script), /[가-힣]|undefined|NaN/);
    for (const variation of [0, 1, 2]) {
      for (const questions of [[0], [1, 0], [2, 1, 0]]) {
        for (const draft of [[0, 0], [0, 1], [1, 0], [1, 1]]) {
          const state = begin(script, variation);
          const go = i => advance(state, i);
          for (const invalid of [-1, null, '1', 3, NaN]) go(invalid);
          assert.equal(state.asked.length, 0);
          assert.deepEqual(order(state, 3, 0).sort(), [0, 1, 2]);
          questions.forEach(go);
          assert.equal(state.stage, 'write');
          draft.forEach(go);
          if (draft.includes(1) && draft.includes(0)) {
            go(draft.indexOf(0));
            assert.equal(state.stage, 'explain');
            go(0);
          }
          for (const i of [1, 0]) if (draft[i]) {
            assert.equal(state.stage, 'repair');
            go(i);
            assert.equal(state.stage, 'rewrite');
            go(0);
          }
          assert.equal(state.stage, 'check');
          assert.deepEqual(state.draft, draft);
          if (draft.includes(1)) assert.equal(draft[state.mismatch], 1);
          for (const i of [0, 1]) {
            assert.equal(written(state, i), script.fields[i].options[0]);
            assert.equal(heard(state, i), script.fields[i].readback[Number(state.mismatch === i)]);
          }
          const base = [0, 5, 2, 0][questions.length] + draft.filter(x => x === 0).length * 6;
          const wrong = structuredClone(state);
          advance(wrong, (state.mismatch + 2) % 3);
          assert.equal(wrong.stage, 'rehearse');
          advance(wrong, 0);
          advance(wrong, state.mismatch + 1);
          assert.equal(breakdown(wrong).total, base);
          state.reviewed = variation === 2;
          go(state.mismatch + 1);
          go(0);
          assert.equal(state.stage, 'done');
          assert.equal(breakdown(state).total, base + (state.reviewed ? 6 : 8));
          paths++;
        }
      }
    }
  }
}

// Play through the actual activity API rather than calling the state machine.
// Choose by visible labels, inspect readbacks, and verify a fresh set of
// controls and the Leave action on every screen.
function exercise(t, topic, mode) {
  let controls, lines, result, left = false;
  const leave = t('그만두기', 'Leave');
  function title(text) {
    controls = new Map();
    lines = [text];
  }
  function action(label, callback) {
    assert(!controls.has(label));
    controls.set(label, callback);
  }
  function tap(label) {
    assert(controls.has(leave));
    assert(controls.has(label), label);
    if (t === en) assert.doesNotMatch([...controls.keys(), ...lines].join(' '), /[가-힣]|undefined|NaN/);
    const previous = controls;
    controls.get(label)();
    if (!left && result === undefined) assert.notEqual(controls, previous);
  }
  const at = i => tap([...controls.keys()][i]);
  start({
    title, note: s => lines.push(s), action, t, desk, route,
    finish(score) { assert.equal(result, undefined); result = score; },
    exit() { left = true; },
  });
  at(topic);
  if (mode === 'exit') {
    tap(leave);
    assert(left);
    assert.equal(result, undefined);
    return;
  }
  for (const script of tracks(t)[topic]) {
    if (mode === 'repair') {
      tap(script.questions[1][0]);
      tap(script.questions[2][0]);
    }
    tap(script.questions[0][0]);
    for (const field of script.fields) tap(field.options[Number(mode === 'repair')]);
    if (mode === 'repair') {
      for (const field of script.fields) {
        tap(field.label + ' / ' + field.options[1]);
        at(0);
      }
    }
    const mismatch = script.fields.findIndex(f => lines.includes(f.label + ' / ' + f.readback[1]));
    if (mode === 'hint') at(0);
    if (mode === 'repair') {
      assert(mismatch >= 0);
      tap(t('이대로 맞아요', 'Both parts match'));
      at(0);
    }
    tap(mismatch === -1
      ? t('이대로 맞아요', 'Both parts match')
      : t('정정 / ', 'Correct / ') + script.fields[mismatch].label);
    assert(lines.includes(script.ending));
    at(0);
  }
  at(0);
  assert.equal(result, { clean: 100, hint: 92, repair: 0 }[mode]);
}
for (const t of [ko, en]) for (const topic of [0, 1, 2]) {
  for (const mode of ['clean', 'hint', 'repair', 'exit']) exercise(t, topic, mode);
}
console.log('Volunteer conversations:', paths, 'paths, 24 UI runs,', directory.rows.length, 'directory entries');
