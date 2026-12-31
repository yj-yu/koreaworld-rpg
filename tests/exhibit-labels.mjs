import assert from 'node:assert/strict';
import {catalogue, marks, materials} from '../public/journey/exhibit/collection-artifacts.js';
import {themeIds} from '../public/journey/exhibit/programme.js';
import {labelsFor, makeRound, practice} from '../public/journey/exhibit/labels-core.js';
import {mount} from '../public/journey/exhibit/labels.js';

for (const ids of [null, [], 'art-1', [null,null,null], ['art-1','art-1','art-2'],
  ['art-1','art-3','science-2'], ['art-3','art-2','art-10']]) assert.equal(labelsFor(ids, true), null);

// A future repeated material or mark may not make the pair ambiguous.
// Enumerate every legal three-piece selection, including difficult sets
// with a shared material, a shared mark or both types of overlap.
let sets = 0;
for (const theme of themeIds) {
  const shelf = catalogue(theme);
  for (let a = 0; a < shelf.length; a++) for (let b = 0; b < a; b++) for (let c = 0; c < b; c++) {
    const pieces = [shelf[a], shelf[b], shelf[c]];
    const ids = Object.freeze(pieces.map(p => p.code));
    const orders = [];
    for (const en of [true, false]) {
      const labels = labelsFor(ids, en);
      const lang = en ? 1 : 0;
      assert.deepEqual(labels.map(l => l.code), ids);
      for (const [i, item] of labels.entries()) {
        const original = pieces[i];
        assert.equal(item.story, original.story[lang]);
        assert.equal(item.title, original.title[lang]);
        assert.equal(item.material, materials[original.material][lang]);
        assert.equal(item.mark, marks[original.mark][lang]);
      }
      for (const field of ['title','story','tag']) assert.equal(new Set(labels.map(l => l[field])).size, 3);
      const tasks = makeRound(labels, sets);
      assert.deepEqual(tasks, makeRound(labels, sets));
      assert.equal(tasks.length, 6);
      for (const offset of [0, 3]) {
        const group = tasks.slice(offset, offset + 3);
        assert.deepEqual(new Set(group.map(q => q.target.code)), new Set(ids));
        assert.ok(group.every(q => q.kind === (offset ? 'tag' : 'title')));
      }
      assert.notDeepEqual(tasks.slice(0,3).map(q => q.target.code), ids);
      assert.notEqual(tasks[2].target.code, tasks[3].target.code);
      for (const {target, options, answer, clue} of tasks) {
        assert.deepEqual(new Set(options.map(o => o.code)), new Set(ids));
        assert.equal(options[answer].code, target.code);
        assert.ok(options.some(o => o[clue] !== target[clue]));
      }
      orders.push(tasks.map(q => [q.target.code, q.answer, q.clue]));
      const game = practice(labels, sets);
      assert.equal(game.advance(), false);
      assert.equal(game.choose(0), false);
      assert.equal(game.hint(), false);
      assert.ok(game.recall());
      assert.equal(game.recall(), false);
      for (const task of tasks) {
        assert.deepEqual(game.current(), task);
        assert.equal(game.summary().stars, 0);
        for (const i of [-1, 3, null, false, 0.5, '0']) assert.equal(game.choose(i), false);
        assert.ok(game.choose(task.answer));
        assert.equal(game.choose(task.answer), false);
        assert.equal(game.reference(), false);
        assert.ok(game.advance());
      }
      assert.equal(game.summary().stars, 3);
      assert.equal(game.advance(), false);
      assert.equal(game.current(), undefined);
    }
    assert.deepEqual(orders[0], orders[1]);
    sets++;
  }
}

// UI harness tests the same button and key paths without a live ledger.
// Simulate detached button callbacks and held keys around a rerender.
function play(en, mode) {
  const ids = ['history-1', 'history-5', 'history-6'];
  const labels = labelsFor(ids, en);
  const by = (field, value) => labels.find(item => item[field] === value);
  const t = (ko, english) => en ? english : ko;
  const controller = new AbortController();
  const outcomes = [];
  let handleKey, focused;
  function el(tag, parent, textContent = '', className = '') {
    const child = {tag, textContent, className, children: [], setAttribute() {},
      focus() { focused = child; }, replaceChildren() { this.children = []; }};
    parent?.children.push(child);
    return child;
  }
  function button(parent, text, fn) {
    const b = el('button', parent, text);
    b.click = () => { if (!b.disabled) fn(); };
    return b;
  }
  const root = el('div');
  root.addEventListener = (event, fn, opts) => {
    assert.equal(event, 'keydown');
    assert.equal(opts.signal, controller.signal);
    handleKey = fn;
  };
  function keypress(value, attrs = {}) {
    let stopped = false;
    handleKey({key: String(value), preventDefault() {}, stopPropagation() { stopped = true; }, ...attrs});
    return stopped;
  }
  const nodes = node => [node, ...node.children.flatMap(nodes)];
  const all = () => nodes(root);
  const buttonFor = text => all().find(n => n.tag === 'button' && n.textContent === text);
  const answerButtons = () => all().filter(n => n.tag === 'button' && /^[123]\. /.test(n.textContent));
  const primary = () => all().find(n => n.className === 'ex-primary');
  const texts = () => all().map(n => n.textContent).join(' ');
  mount({root, ids, seed: 399, button, el, t, en, signal: controller.signal,
    done: result => outcomes.push(result), save: () => assert.fail('Practice cannot save')});
  for (const item of labels) assert.ok(texts().includes(item.story));
  assert.equal(keypress(2), false);
  primary().click();
  for (let i = 0; i < 6; i++) {
    assert.ok(all().includes(focused));
    if (en) assert.doesNotMatch(texts(), /[가-힣]/);
    const slip = all().find(n => n.className === 'ex-cover');
    const target = by(i < 3 ? 'story' : 'title', slip.children[0].textContent);
    const buttons = answerButtons();
    assert.equal(buttons.length, 3);
    const index = buttons.findIndex(b => i < 3 ? b.textContent.endsWith(target.title) :
      b.textContent.includes(target.material) && b.textContent.includes(target.mark));
    assert.ok(index >= 0);
    const wrong = (index + 1) % 3;
    assert.equal(keypress(index + 1, {repeat: true}), false);
    assert.equal(keypress(index + 1, {ctrlKey: true}), false);
    if (mode === 2 && i === 0) {
      buttons[wrong].click();
      assert.ok(answerButtons()[wrong].disabled);
      const afterWrong = texts();
      buttons[index].click();
      assert.equal(texts(), afterWrong);
    }
    if (mode === 1 && (i === 0 || i === 3)) {
      const help = t('단서 보기', 'Reveal clue');
      buttonFor(help).click();
      assert.ok(buttonFor(help).disabled);
      assert.ok(texts().includes(target.mark) || texts().includes(target.material));
      buttonFor(t('도록 다시 보기', 'Reopen catalogue')).click();
      assert.equal(keypress(index + 1), false);
      primary().click();
      assert.ok(buttonFor(help).disabled);
    }
    if (i % 2) answerButtons()[index].click();
    else assert.ok(keypress(index + 1));
    assert.ok(texts().includes(target.title) && texts().includes(target.story));
    assert.equal(keypress(index + 1), false);
    primary().click();
  }
  assert.equal(outcomes.length, 0);
  const finish = primary();
  assert.ok(texts().includes('★'.repeat(mode)));
  if (mode === 1) {
    buttonFor(t('섞어서 다시 도전', 'Shuffle and replay')).click();
    finish.click();
    assert.equal(outcomes.length, 0);
    primary().click();
    const stale = texts();
    controller.abort();
    assert.equal(keypress(1), false);
    answerButtons()[1].click();
    assert.equal(texts(), stale);
  } else {
    finish.click();
    finish.click();
    assert.deepEqual(outcomes, [{stars: mode}]);
  }
}
for (const en of [true, false]) for (const stars of [1,2,3]) play(en, stars);
console.log('Label matching checked in both languages across', sets, 'collections.');
