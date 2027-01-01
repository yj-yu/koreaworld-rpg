import assert from 'node:assert/strict';
import test from 'node:test';
import { files } from '../public/god/rewind/cases.js';
import { openCase } from '../public/god/rewind/investigation.js';
import { labels, print } from '../public/god/rewind/paper.js';
import { trace } from '../public/god/rewind/route.js';
import { streets } from '../public/god/rewind/streets.js';
import { collectEvidence } from '../public/god/rewind/sweep-view.js';
import { exportCard, importCard } from '../public/god/rewind/transfer.js';

// Exercise the chapter through its actual controls, including a new sheet
// each time the player closes and reopens the case notebook.
function element() {
  return {
    children: [], dataset: {}, classList: { add() {}, toggle() {} },
    append(node) { this.children.push(node); },
    replaceChildren() { this.children = []; },
    setAttribute() {}, focus() {}, contains() { return false; },
    addEventListener(type, run) { this[type] = run; },
    find(match) {
      if (match(this)) return this;
      for (const child of this.children) {
        const hit = child.find(match);
        if (hit) return hit;
      }
    },
  };
}

function enter(game) {
  const sheet = element();
  const lang = print(false);
  collectEvidence(sheet, {
    game, s: game.state, ...lang, label: labels(game.state, lang),
    go(page) {
      assert.equal(page, 'report');
      sheet.replaceChildren();
    },
  });
  const read = () => sheet.find(node => node.className?.split(' ').includes('rw-sweep'))?.dataset;
  function press(key) {
    const button = sheet.find(node => node.dataset.key === key);
    assert.ok(button && !button.disabled, key);
    button.click();
  }
  function advance() {
    press('sweep-hint');
    press('sweep-dir-' + read().hint);
  }
  return { read, press, advance };
}

function solved() {
  const file = files.find(f => f.id === 'ticket');
  const game = openCase(file, { day: 'Friday', area: 'Market', cast: [] }, 3);
  for (const { slot, person } of game.state.sources) {
    game.seek(slot);
    game.inspect(person);
  }
  const [{ person, place }] = game.options();
  game.board.assign(0, game.state.slot, person);
  game.board.save();
  game.toggleNote(3 + place, (game.state.slot + 1) % 3);
  assert.equal(game.report(person, place).status, 'solved');
  const path = game.state.trace = trace(streets.ticket, (file.start + game.state.slot) % 4, true);
  path.step(path.hint().dir);
  return game;
}

test('sweeps stay with their investigation and never replace the walk on a shared RW1 card', t => {
  const previous = globalThis.document;
  t.after(() => {
    if (previous === undefined) delete globalThis.document;
    else globalThis.document = previous;
  });
  globalThis.document = { createElement: element };
  const game = solved();
  const saved = exportCard(game);
  const guest = importCard(saved);
  const trial = enter(game);
  trial.advance();
  const elapsed = trial.read().elapsed;
  assert.ok(Number(elapsed) > 0);
  trial.press('leave-sweep');
  assert.equal(trial.read(), undefined);
  assert.equal(Number(enter(guest).read().elapsed), 0);

  const next = enter(game);
  assert.equal(next.read().elapsed, elapsed);
  next.press('sweep-phase-2');
  assert.equal(Number(next.read().elapsed), 0);
  next.advance();
  next.press('sweep-step-free');
  assert.equal(Number(next.read().elapsed), 0);
  next.press('sweep-step-free');
  assert.ok(Number(next.read().elapsed) > 0);
  next.press('sweep-phase-0');
  assert.equal(next.read().elapsed, elapsed);
  for (let i = 0; i < 147 && next.read().complete !== 'true'; i++) next.advance();
  assert.equal(next.read().complete, 'true');
  assert.equal(next.read().points, next.read().best);
  assert.equal(enter(game).read().complete, 'true');
  assert.equal(Number(enter(guest).read().elapsed), 0);
  assert.equal(exportCard(game), saved);
  assert.equal(exportCard(guest), saved);
  assert.equal(guest.state.trace.assists(), 1);
});

test('a fresh challenge cannot expose the solved evidence map', () => {
  const fresh = importCard(exportCard(solved(), true));
  const before = exportCard(fresh);
  assert.equal(enter(fresh).read(), undefined);
  assert.equal(exportCard(fresh), before);
});
