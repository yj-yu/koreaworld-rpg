import { editor, template } from '../public/god/introductions/relay-design.js';
import { invite, teamShelf, boardKey } from '../public/god/introductions/relay-invite.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { bundle, prepareBundle, restoreDraft, saveDraft } from '../public/god/introductions/bundle.js';
import { encodeBook, decodeBook } from '../public/god/introductions/book-code.js';
import { startPress } from '../public/god/introductions/case-press.js';
import { readFileCode } from '../public/god/introductions/case-code.js';
import { caseShelf } from '../public/god/introductions/case-shelf.js';
import { capacity, mailbox } from '../public/god/introductions/mailbox.js';
import { modes } from '../public/god/introductions/travel-log.js';
import { caseIndex, investigation } from '../public/god/introductions/deduction.js';
import { requests } from '../public/god/introductions/neighbours.js';
import { routes } from '../public/god/introductions/encounter.js';
import { postcard } from '../public/god/introductions/postcards.js';
import { audit } from '../public/god/introductions/evidence.js';

const solo = ['solo', 0, [['1.0.0'], 1, []], []];
const path = state => state.path.map(l => l.key);
const cards = requests.flatMap((r, i) => routes(r).map(s => postcard('solo', i, path(s)).code));
const guestCodes = cards.slice(0, 6).map(code => startPress(code).snapshot().code);

function session() {
  const ports = Object.fromEntries(modes.map(mode => {
    const map = new Map();
    return [mode, { read: i => map.get(i) ?? null, install: (i, value) => map.set(i, value) }];
  }));
  let work = null;
  const extras = { inbox: mailbox(), shelf: caseShelf(), draft: {
    read: () => work, install: value => { work = value; },
  } };
  const collect = () => bundle(ports, [], extras);
  const preview = (data, opts) => prepareBundle(data, ports, extras, opts);
  return { ports, extras, collect, preview };
}

function storedCase(i) {
  const file = readFileCode(guestCodes[i]);
  const index = caseIndex(file);
  const journal = investigation();
  const game = journal.attach(index);
  const suspect = audit(index.rows, file.claims).candidates[0].suspect;
  file.claims.forEach((_, j) => game.mark(j, j === suspect ? -1 : 1));
  assert.equal(game.submit(), 'solved');
  game.clear();
  game.undo();
  return [journal.save(), 0, 0, true];
}

function draftFixture() {
  const editor = startPress(cards[0]);
  const col = editor.columns[0];
  editor.swap(0, 1);
  editor.remove(1);
  editor.undo();
  return { draft: editor.save(), focus: [1, 0, '=', col.distinct.at(-1)] };
}

const noScores = () => assert.fail('a guest record granted a personal best');

test('earlier codes remain readable and expanded payloads cannot use the earlier label', async () => {
  const old = await encodeBook([solo]);
  assert.match(old, /^BOOK1-/);
  const original = session();
  const basicPlan = await original.preview(await decodeBook(old));
  assert.deepEqual(basicPlan.apply(['solo/0'], noScores), [{ mode: 'solo', index: 0 }]);
  const expanded = await encodeBook([solo, ['inbox', 0, [cards[1], false]]]);
  assert.match(expanded, /^BOOK2-/);
  await assert.rejects(decodeBook(expanded.replace('BOOK2-', 'BOOK1-')));
  await assert.rejects(decodeBook(old.replace('BOOK1-', 'BOOK2-')));
});

test('all received cards, their order, a pinned challenge, four solved cases and a draft round trip', async () => {
  const source = session();
  for (const code of cards.slice(0, capacity)) source.extras.inbox.receive(code);
  source.extras.inbox.pin(cards[3]);
  for (const [i, code] of guestCodes.slice(0, 4).entries()) {
    assert.ok(source.extras.shelf.preview(code).insert(i));
    source.ports.cases.install(code, storedCase(i));
  }
  source.extras.draft.install(draftFixture());
  const data = source.collect();
  assert.equal(data.length, 17);
  const target = session();
  const plan = await target.preview(await decodeBook(await encodeBook(data)));
  assert.deepEqual(target.collect(), []);
  assert.equal(plan.preview.filter(p => p.done).length, 4);
  const selected = plan.preview.map(p => p.key);
  const installed = plan.apply(selected, noScores);
  assert.equal(installed.length, 17);
  assert.equal(plan.apply(selected, noScores), null);
  assert.deepEqual(target.extras.inbox.list(), source.extras.inbox.list());
  assert.deepEqual(target.extras.inbox.sent(), []);
  assert.deepEqual(target.extras.shelf.list(), source.extras.shelf.list());
  for (const code of guestCodes.slice(0, 4)) {
    const restored = target.ports.cases.read(code);
    assert.equal(restored.done, true);
    const game = restored.journal.attach(caseIndex(readFileCode(code)));
    assert.equal(game.submit(), 'solved');
    assert.ok(game.redo());
    assert.equal(game.submit(), 'ambiguous');
  }
  assert.deepEqual(target.extras.draft.read(), draftFixture());
  const again = await target.preview(data);
  assert.ok(again.preview.every(p => p.occupied && !p.available));
  assert.equal(again.apply(selected, noScores), null);
});

test('reserve original guest slots before relocating and recompute when selection changes', async () => {
  const target = session();
  target.extras.shelf.preview(guestCodes[4]).insert(0);
  const rows = guestCodes.slice(0, 4).map((code, i) => ['guest', i, [code, null]]);
  const plan = await target.preview(rows);
  assert.equal(plan.preview.filter(r => r.available).length, 3);
  assert.equal(plan.preview.filter(r => r.occupied).length, 0);
  assert.equal(plan.placement(plan.preview.map(p => p.key)), null);
  assert.deepEqual(plan.placement(['guest/0', 'guest/1']), new Map([['guest/1', 1], ['guest/0', 2]]));
  assert.deepEqual(plan.placement(['guest/0', 'guest/2']), new Map([['guest/2', 2], ['guest/0', 1]]));
  const installed = plan.apply(['guest/0', 'guest/2', 'guest/3'], noScores);
  assert.deepEqual(installed.map(p => p.index), [1, 2, 3]);
  assert.equal(target.extras.shelf.read(0).code, guestCodes[4]);
  assert.equal(target.extras.shelf.read(1).code, guestCodes[0]);
});

test('a full inbox allows selecting a different subset without dropping the local pin', async () => {
  const { extras, preview } = session();
  for (const code of cards.slice(0, capacity - 1)) extras.inbox.receive(code);
  extras.inbox.pin(cards[1]);
  const plan = await preview([
    ['inbox', 0, [cards[capacity], false]],
    ['inbox', 1, [cards[capacity + 1], true]],
    ['inbox', 2, [cards[0], false]],
  ]);
  assert.deepEqual(plan.preview.map(p => p.available), [true, false, false]);
  assert.deepEqual(plan.preview.map(p => p.occupied), [false, false, true]);
  assert.ok(plan.preview[1].keepPin);
  assert.equal(plan.apply(['inbox/0', 'inbox/1'], noScores), null);
  assert.equal(plan.apply(['inbox/2'], noScores), null);
  assert.equal(plan.apply(['inbox/1'], noScores).length, 1);
  assert.ok(extras.inbox.match(cards[1]).pinned);
  assert.equal(extras.inbox.match(cards[capacity + 1]).pinned, false);
});

test('occupancy changes after preview block the entire selection, including unrelated missions', async () => {
  for (const mode of ['inbox', 'draft', 'guest', 'solo']) {
    const target = session();
    const incoming = [solo, ['inbox', 0, [cards[2], true]], ['guest', 0, [guestCodes[0], null]],
      ['draft', 0, saveDraft(draftFixture())]];
    const plan = await target.preview(incoming);
    if (mode === 'inbox') target.extras.inbox.receive(cards[2]);
    if (mode === 'draft') target.extras.draft.install(draftFixture());
    if (mode === 'guest') target.extras.shelf.preview(guestCodes[0]).insert(2);
    if (mode === 'solo') target.ports.solo.install(0, solo[2]);
    const before = target.collect();
    assert.equal(plan.apply(plan.preview.map(p => p.key), noScores), null);
    assert.deepEqual(target.collect(), before);
  }
});

test('draft transfers keep uncommitted field choices, incomplete work and redo branches', () => {
  const work = draftFixture();
  const data = saveDraft(work);
  const recovered = restoreDraft(data);
  assert.deepEqual(recovered, work);
  const editor = startPress(recovered.draft.code, recovered.draft, true);
  assert.ok(editor.redo());
  while (editor.snapshot().claims.length) editor.remove(0);
  const empty = restoreDraft(saveDraft({ draft: editor.save(), focus: null }));
  const back = startPress(empty.draft.code, empty.draft, true);
  assert.equal(back.snapshot().code, null);
  assert.ok(back.undo());
  assert.equal(back.snapshot().claims.length, 1);
  data[1][0][0][0] = 'unknown';
  assert.deepEqual(recovered, work);
  assert.throws(() => restoreDraft(data));
});

test('bad drafts, duplicate identities and incompatible corrections fail before any installation', async () => {
  const target = session();
  const valid = saveDraft(draftFixture());
  const malformed = [
    ['guest', -1, [guestCodes[0], null]],
    ['guest', 0, [guestCodes[0], storedCase(5)]],
    ['guest', 0, [cards[0], null]],
    ['inbox', 0, [cards[0], 1]],
    ['inbox', 0, ['bad', false]],
    ['draft', 1, valid],
    ['draft', 0, valid.with(2, 999)],
    ['draft', 0, valid.with(3, -1)],
    ['draft', 0, valid.with(4, [1, 99, '=', 1])],
    ['draft', 0, valid.with(4, [1, 0, 'x', 1])],
    ['draft', 0, valid.with(1, [[['bad', 1, '=', 1]]]).with(2, 0)],
  ];
  for (const entry of malformed) await assert.rejects(target.preview([solo, entry]));
  for (const [a, b] of [[0, 0], [0, 1]]) {
    await assert.rejects(target.preview([['inbox', a, [cards[0], false]], ['inbox', b, [cards[0], false]]]));
    await assert.rejects(target.preview([['guest', a, [guestCodes[0], null]], ['guest', b, [guestCodes[0], null]]]));
  }
  await assert.rejects(target.preview([['inbox', 0, [cards[0], true]], ['inbox', 1, [cards[1], true]]]));
  assert.deepEqual(target.collect(), []);
});

test('cancel during the final item or after validation with no partial installation', async () => {
  const target = session();
  const entries = [solo, ['guest', 0, [guestCodes[0], null]]];
  const controller = new AbortController();
  await assert.rejects(target.preview(entries, {
    signal: controller.signal, progress: (n, total) => { if (n === total) controller.abort(); },
  }), { name: 'AbortError' });
  const later = new AbortController();
  const plan = await target.preview(entries, { signal: later.signal });
  later.abort();
  assert.throws(() => plan.apply(['guest/0'], noScores), { name: 'AbortError' });
  assert.deepEqual(target.collect(), []);
});

function workshopSession() {
  const target = session();
  let design = null;
  const shelf = teamShelf();
  target.extras.workshop = {
    shelf,
    read: () => design,
    install(value) {
      const { draft, test } = value;
      design = [draft.save(), test && [test.data, test.board.save()]];
    },
  };
  return { ...target, shelf, setDraft(value) { design = value; } };
}

const firstRun = [[4, 0], [0, 4]];
function teamCode(contact) {
  const plan = template();
  plan[0][0] = contact;
  return invite(plan, firstRun);
}

test('relay editor and guest shifts retain independent histories across a selective import', async () => {
  const source = workshopSession();
  const work = editor();
  work.resize();
  work.edit(([, , bikes]) => bikes.push(3));
  work.undo();
  source.setDraft([work.save(), [template(), [firstRun, 1, [0, 4], firstRun]]]);
  for (const id of [0, 1, 2, 3]) source.shelf.receive(teamCode(id));
  const run = source.shelf.list()[1].board;
  run.pick(0, 4);
  run.advance();
  run.pick(1, 4);
  const code = await encodeBook(source.collect());
  assert.match(code, /^BOOK3-/);
  const target = workshopSession();
  target.shelf.receive(teamCode(5));
  const plan = await target.preview(await decodeBook(code));
  assert.equal(plan.preview.filter(p => p.available).length, 4);
  assert.equal(plan.preview.filter(p => p.done).length, 1);
  assert.equal(plan.placement(['team/0', 'team/1', 'team/2', 'team/3']), null);
  const installed = plan.apply(['design/0', 'team/1', 'team/2', 'team/3']);
  assert.equal(installed.length, 4);
  assert.deepEqual(target.extras.workshop.read(), source.extras.workshop.read());
  assert.deepEqual(target.shelf.list()[1].board.save(), run.save());
  assert.equal(target.shelf.list()[1].board.snapshot().best, null);
  assert.ok(target.shelf.list()[1].board.advance());
  assert.equal(target.shelf.list()[1].board.snapshot().status, 'done');
  assert.equal(run.snapshot().status, 'open');
});

test('a second proof for the same relay never overwrites a local attempt', async () => {
  const target = workshopSession();
  const plan = template(3);
  const first = invite(plan, [[4, 0], [0, 3], [0, 0], [2, 1], [6, 0], [0, 6]]);
  const alternate = invite(plan, [[4, 0], [1, 3], [0, 0], [5, 1], [0, 0], [0, 6]]);
  const entry = ['team', 2, [alternate, null]];
  await assert.rejects(target.preview([entry, ['team', 3, [first, null]]]));
  const incoming = await target.preview([solo, entry]);
  target.shelf.receive(first);
  assert.equal(incoming.apply(['solo/0', 'team/2']), null);
  assert.equal(target.ports.solo.read(0), null);
  assert.equal((await target.preview([entry])).preview[0].duplicate, true);
  assert.equal(target.shelf.list()[0].key, boardKey(plan));
  assert.equal(target.shelf.list()[0].code, first);
});

test('impossible saved trials, malformed edits and fake local wins fail before writing a slot', async () => {
  const target = workshopSession();
  const work = editor();
  work.resize();
  const frames = work.save();
  const trial = [template(), [firstRun, 2, [0, 0], firstRun]];
  const code = teamCode(0);
  for (const entry of [
    ['design', 0, [[[template(), template()], 0], null]],
    ['design', 0, [[frames[0], 4], null]],
    ['design', 0, [[Array(42).fill(template()), 0], null]],
    ['design', 0, [frames, [template(), [firstRun, 2, [0, 0], null]]]],
    ['design', 1, [frames, trial]],
    ['team', 0, [code, [[], 0, [0, 0], [[4, 0]]]]],
    ['team', 0, [code, [[], 0, [0, 0], null]]],
    ['team', 0, [code + 'A', null]],
    ['team', 4, [code, null]],
  ]) {
    await assert.rejects(target.preview([solo, entry]));
    assert.deepEqual(target.collect(), []);
  }
  const preview = await target.preview([solo, ['design', 0, [frames, trial]]]);
  target.setDraft([frames, null]);
  assert.equal(preview.apply(['solo/0', 'design/0']), null);
  assert.equal(target.ports.solo.read(0), null);
});
