import assert from 'node:assert/strict';
import {mount, brief, validItems, artifacts} from '../public/journey/exhibit/collection.js';
import {deductions} from '../public/journey/exhibit/collection-puzzle.js';
import {themeIds} from '../public/journey/exhibit/programme.js';

// Exercise only the shared UI contract. No global DOM or storage required.
function render(options, saved) {
  const controller = new AbortController();
  const commits = [], outcomes = [];
  let focused;
  function el(tag, parent, text = '') {
    const node = {
      tag, textContent: text, style: {cssText: ''}, classList: new Set(), attrs: {}, children: [],
      replaceChildren() { this.children = []; },
      setAttribute(k,v) { this.attrs[k] = v; },
      focus() { focused = this; },
    };
    parent?.children.push(node);
    return node;
  }
  function button(parent, label, fn) {
    const b = el('button', parent, label);
    b.click = () => { if (!b.disabled) fn(); };
    return b;
  }
  const t = (ko, en) => options.en ? en : ko;
  const root = el('div');
  const flatten = n => [n, ...n.children.flatMap(flatten)];
  const find = label => flatten(root).find(n => n.tag === 'button' && n.textContent === label);
  mount({...options, root, el, button, saved, t, signal: controller.signal,
    done: data => outcomes.push(data),
    save: data => commits.push(JSON.parse(JSON.stringify(data))),
  });
  const items = flatten(root).filter(n => n.attrs['aria-pressed']);
  const pick = id => items['ABCDEFGH'.indexOf(id)].click();
  return {
    commits, outcomes, items, pick, root, t,
    stop: () => controller.abort(),
    focused: () => focused,
    content: () => flatten(root).map(n => n.textContent).join(' '),
    check: find(t('선정안 검토', 'Check selection')),
    clear: find(t('선택 해제', 'Clear selection')),
    hint: find(t('단서 풀이', 'Show deduction')),
    finish: () => find(t('전시품 확정', 'Confirm exhibits')),
  };
}

let plays = 0;
for (const theme of themeIds) for (const en of [false, true]) for (const level of [1,2,3]) {
  const options = {theme, en, level, seed: 197501 + plays};
  const puzzle = brief(theme, level, options.seed);
  const path = deductions(puzzle);
  const correct = path.at(-1).common;
  const app = render(options, null);
  assert.equal(app.items.length, puzzle.cards.length);
  assert.ok(app.check.disabled && app.clear.disabled);
  assert.equal(app.finish(), undefined);
  for (const c of puzzle.cards) {
    assert.ok(app.content().includes(app.t(...c.title)));
    assert.ok(app.content().includes(app.t(...c.story)));
  }
  app.pick('A');
  assert.equal(app.items[0].attrs['aria-pressed'], 'true');
  app.pick('A');
  assert.equal(app.items[0].attrs['aria-pressed'], 'false');
  if (level === 2) {
    path[0].rejected.map(c => c.id).forEach(app.pick);
    assert.ok(!app.check.disabled);
    app.check.click();
    assert.ok(app.focused());
    assert.ok(app.content().includes('✕'));
    assert.equal(app.finish(), undefined);
    assert.equal(app.commits.at(-1).misses, 1);
    app.check.click();
    assert.equal(app.commits.at(-1).misses, 1);
    app.clear.click();
  }
  if (level === 3) {
    for (let i = 0; i < path.length; i++) app.hint.click();
    assert.ok(app.hint.disabled);
    assert.ok(app.content().includes(correct.join(', ')));
    assert.equal(app.commits.at(-1).hints, path.length);
  }
  app.pick(correct[0]);
  const checkpoint = app.commits.at(-1);
  app.stop();
  app.clear.click();
  assert.equal(app.commits.at(-1), checkpoint);
  const resumed = render(options, checkpoint);
  assert.equal(resumed.items.filter(c => c.attrs['aria-pressed'] === 'true').length, 1);
  correct.slice(1).forEach(resumed.pick);
  assert.equal(resumed.items.filter(c => c.disabled).length, puzzle.cards.length - 3);
  resumed.check.click();
  assert.equal(resumed.outcomes.length, 0);
  assert.ok(resumed.items.every(c => c.disabled));
  assert.ok(resumed.check.disabled && resumed.clear.disabled && resumed.hint.disabled);
  const approved = render(options, resumed.commits.at(-1));
  if (en) assert.doesNotMatch(approved.content(), /[가-힣]/);
  assert.doesNotMatch(approved.content(), /NaN|undefined/);
  approved.finish().click();
  approved.finish().click();
  assert.equal(approved.outcomes.length, 1);
  const [{stars, items}] = approved.outcomes;
  assert.equal(stars, 4 - level);
  assert.ok(validItems(items, theme));
  for (const title of artifacts(items, en)) assert.ok(approved.content().includes(title));
  plays++;
}
console.log('Selection and recovery playthroughs', plays);
