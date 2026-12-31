import test from 'node:test';
import assert from 'node:assert/strict';
import { files } from '../public/god/rewind/cases.js';
import { openCase } from '../public/god/rewind/investigation.js';
import { notebook } from '../public/god/rewind/notebook.js';
import { neighbourhood, activity } from '../public/god/rewind/cast.js';
import { labels, print } from '../public/god/rewind/paper.js';
import { consistent, answers, possibilities } from '../public/god/rewind/deduction.js';

const scene = { area: 'A', day: '2026-12-31', cast: [] };

function solve(game) {
  const s = game.state;
  assert.equal(s.timeline, undefined);
  assert.equal(game.report(null, null).status, 'incomplete');
  const arbitrary = game.options()[0];
  assert.equal(game.report(arbitrary.person, arbitrary.place).status, 'unproven');
  const leads = new Set();
  while (game.options().length > 1) {
    const before = game.histories();
    const lead = game.lead();
    assert.ok(lead);
    assert.ok(!leads.has(lead));
    leads.add(lead);
    assert.equal(game.lead(), lead);
    assert.ok(game.unread(lead.slot, lead.person));
    game.seek(lead.slot);
    const ids = game.inspect(lead.person);
    assert.ok(ids.length > 0);
    assert.ok(ids.every(id => s.found.has(id)));
    assert.deepEqual(game.inspect(lead.person), []);
    assert.equal(game.unread(lead.slot, lead.person), false);
    assert.ok(game.histories() < before);
  }
  assert.equal(s.visits, leads.size);
  assert.equal(s.hints.size, leads.size);
  assert.equal(game.lead(), null);
  const [{ person, place }] = game.options();
  assert.equal(game.report(person, (place + 1) % s.n).status, 'contradiction');
  assert.equal(s.errors, 1);
  assert.equal(game.report(person, place).status, 'solved');
  assert.equal(game.report(person, place).status, 'closed');
  assert.equal(game.seek(0), false);
  assert.deepEqual(game.inspect(0), []);
  assert.equal(game.toggleNote(1, 1), false);
  assert.deepEqual(s.timeline[s.slot], { person, place });
  const rows = possibilities(s.n);
  const core = s.reason.map(id => s.clues[id]);
  assert.ok(s.reason.every(id => s.found.has(id)));
  assert.deepEqual(answers(consistent(rows, core), s.slot), [{ person, place }]);
  for (const clue of core) {
    assert.ok(answers(consistent(rows, core.filter(c => c !== clue)), s.slot).length > 1);
  }
}

test('each file is playable at each size without depending on a live game', () => {
  assert.equal(new Set(files.map(f => f.id)).size, files.length);
  for (const file of files) {
    assert.ok(file.start >= 0 && file.start + 5 <= 24);
    assert.equal(new Set(file.leads.map(([name]) => name)).size, 5);
    assert.ok(file.leads.every(([, outcome]) => outcome.length > 10));
    for (const n of [3, 4, 5]) {
      const game = openCase(file, scene, n);
      const s = game.state;
      assert.equal(s.people.length, n);
      assert.equal(s.sites.length, n);
      const words = labels(s, print(false));
      assert.ok(s.clues.every(c => !/undefined|\{\d\}/.test(words.clue(c))));
      solve(game);
    }
  }
});

test('manual interviews alone solve cases, in either time direction', () => {
  for (const order of [[0, 1, 2, 3], [3, 2, 1, 0]]) {
    const game = openCase(files[0], scene, 4);
    for (const slot of order) {
      game.seek(slot);
      for (const person of order) {
        const ids = game.interviewsAt(slot, person);
        assert.deepEqual(game.inspect(person), ids);
      }
    }
    assert.equal(game.state.found.size, game.state.clues.length);
    assert.equal(game.histories(), 1);
    assert.equal(game.state.hints.size, 0);
    const [a] = game.options();
    assert.equal(game.report(a.person, a.place).status, 'solved');
  }
});

test('player marks never act as proof or change the answer', () => {
  const game = openCase(files[0], scene, 3);
  for (let i = 0; i < 3; i++) game.toggleNote(0, i);
  assert.equal(game.audit().remaining, 0);
  assert.equal(game.audit().conflict.length, 3);
  assert.equal(game.report(0, 0).status, 'unproven');
  assert.equal(game.histories(), 36);
  assert.ok(game.undo());
  assert.equal(game.audit().remaining, 12);
  assert.ok(game.toggleNote(0, 1));
  assert.ok(game.undo());
  assert.equal(game.audit().remaining, 12);
  assert.ok(game.undo());
  assert.ok(game.undo());
  assert.ok(!game.undo());
  assert.equal(game.state.notes.size, 0);
  assert.equal(game.audit().remaining, 36);
});

test('invalid interactions cannot spoil the notebook', () => {
  const game = openCase(files[1], scene, 3);
  for (const bad of [NaN, Infinity, null, -1, 1.1, '1', 6]) {
    assert.ok(!game.seek(bad));
    assert.deepEqual(game.inspect(bad), []);
    assert.ok(!game.toggleNote(bad, 0));
    assert.ok(!game.toggleNote(0, bad));
    assert.equal(game.report(bad, 0).status, 'incomplete');
  }
  assert.equal(game.state.time, 2);
  assert.equal(game.state.found.size, 0);
  for (let i = 0; i < 500; i++) game.toggleNote(4, 1);
  assert.equal(game.state.edits.length, 100);
});

test('difficulty switches and moving to a new district keep an unsolved file stable', () => {
  const book = notebook();
  const file = files[0];
  const first = book.play(file, scene);
  first.seek(0);
  book.size = 5;
  assert.notEqual(book.play(file, scene), first);
  book.size = 3;
  const moved = { ...scene, area: 'B' };
  assert.equal(book.play(file, moved, true), first);
  assert.equal(first.state.time, 0);
  solve(first);
  assert.equal(book.play(file, moved), first);
  const second = book.play(file, moved, true);
  assert.equal(second.state.scene.area, 'B');
  assert.equal(second.state.round, 1);
  assert.equal(second.state.found.size, 0);
  assert.deepEqual(second.state.clues, openCase(file, moved, 3, 1).state.clues);
});

test('the cast is nearby, deduplicated and independent of subsequent live mutations', () => {
  const actor = (uuid, name, x) => ({ x, z: 0, npc: { uuid, displayName: name, plan: [[8, 10, 'work_focus']] } });
  const active = [
    actor('a', 'Mina', 90), actor('b', 'Jin', 5), actor('a', 'Mina', 4),
    actor('c', 'Jin', 6), actor('far', 'Far', 121), actor('self', 'Me', 0),
    actor('x', 'Away', NaN), actor('edge', 'Edge', 120),
  ];
  const npc = { active, life: { n: { uuid: 'self' } } };
  const game = { st: { pos: { x: 0, z: 0 } }, npc: () => npc, place: () => ['A', 'B'] };
  const snapshot = neighbourhood(game, Date.UTC(2026, 11, 31, 16));
  assert.equal(snapshot.day, '2027-01-01');
  assert.equal(snapshot.area, 'A B');
  assert.deepEqual(snapshot.cast.map(c => c.name), ['Mina', 'Jin', 'Edge']);
  active[2].npc.displayName = 'Other';
  active[2].npc.plan[0][2] = 'home_rest';
  assert.equal(snapshot.cast[0].name, 'Mina');
  assert.equal(snapshot.cast[0].day[9], 'work');
  assert.equal(snapshot.cast[0].day[10], 'unknown');
  assert.equal(activity([[8, 10, 'home_rest']], 8), 'rest');
  assert.deepEqual(neighbourhood({}).cast, []);
});

test('schedule testimony respects nonconsecutive hours and real interview sources', () => {
  const day = Array(24).fill('unknown');
  const file = files[0];
  day[file.start] = 'walk';
  day[file.start + 1] = 'shop';
  day[file.start + 2] = 'walk';
  const cast = [{ name: 'Min', day }];
  let count = 0;
  for (let round = 0; round < 24; round++) {
    const game = openCase(file, { ...scene, cast }, 3, round);
    const s = game.state;
    const i = s.clues.findIndex(c => c.op === 'during');
    if (i < 0) continue;
    count++;
    const c = s.clues[i];
    assert.equal(c.activity, 'walk');
    assert.deepEqual(c.times, [0, 2]);
    assert.equal(s.sources[i].person, 0);
    assert.ok(c.times.includes(s.sources[i].slot));
    const line = labels(s, print(false)).clue(c);
    assert.match(line, /Min/);
    assert.match(line, /09:00 \/ 11:00/);
    solve(game);
    assert.ok(s.timeline[0].person === c.a || s.timeline[2].person === c.a);
  }
  assert.ok(count > 0);
});

test('the full timeline challenge and the post-case walk have distinct actions in either language', async () => {
  const { words } = await import('../public/god/rewind/words.js');
  const { readFile } = await import('node:fs/promises');
  const dictionary = JSON.parse(await readFile(new URL('../public/i18n/en.json', import.meta.url)));
  assert.notEqual(words.route, words.reconstruct);
  assert.notEqual(dictionary[words.route], dictionary[words.reconstruct]);
  for (const key of Object.values(words)) {
    assert.ok(dictionary[key], 'missing English label for ' + key);
  }
});
