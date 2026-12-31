import assert from 'node:assert/strict';
import {mount} from '../public/journey/exhibit/layout.js';
import {chooseHall} from '../public/journey/exhibit/layout-halls.js';
import {hint, inspect} from '../public/journey/exhibit/layout-rules.js';

function open(level, seed, en, saved) {
  const saves = [], outcomes = [];
  const ctl = new AbortController();
  function el(tag, parent, text = '', className = '') {
    const n = {
      tag, children:[], attributes:{}, style:{}, className,
      replaceChildren() { this.children.length = 0; },
      set textContent(v) { this.value = v; this.replaceChildren(); },
      get textContent() { return this.value + this.children.map(c => c.textContent).join(''); },
      setAttribute(k,v) { this.attributes[k] = v; },
    };
    n.textContent = text;
    if (parent) parent.children.push(n);
    return n;
  }
  const root = el('div');
  const t = (ko, english) => en ? english : ko;
  const button = (parent, label, fn) => Object.assign(el('button',parent,label), {click:fn});
  const items = en ? ['Crown','Portrait','Vase'] : ['왕관','초상화','꽃병'];
  mount({root, en, level, seed, items, saved, signal:ctl.signal, el, button, t,
    done:o => outcomes.push(o), save:s => saves.push(JSON.parse(JSON.stringify(s)))});
  const all = n => [n, ...n.children.flatMap(all)];
  const board = all(root).find(n => n.attributes.role === 'group');
  const choices = all(root).filter(n => n.attributes['aria-pressed']);
  const finish = all(root).find(n => n.className === 'ex-primary');
  const tap = label => all(root).find(n => n.tag === 'button' && n.textContent === label).click();
  const status = all(root).find(n => n.attributes.role === 'status');
  assert.equal(choices.length, 3);
  if (en) assert.doesNotMatch(root.textContent, /[가-힣]/);
  return {board, choices, finish, tap, status, saves, outcomes, ctl, t};
}

for (const en of [true,false]) for (const level of [1,2,3]) for (let seed=0;seed<6;seed++) {
  const room = chooseHall(level,seed);
  const page = open(level, seed, en, null);
  page.finish.click();
  assert.equal(page.outcomes.length, 0);
  assert.equal(page.board.children.length, room.tiles.length);
  let state = [-1,-1,-1];
  for (let i=0;i<3;i++) {
    const {piece,p} = hint(room,state);
    page.tap(page.t('힌트','Hint'));
    assert.equal(page.choices[piece].attributes['aria-pressed'], 'true');
    assert(page.board.children[p].style.boxShadow);
    page.board.children[p].click();
    state = page.saves.at(-1).cases;
  }
  assert(inspect(room,state).solved);
  page.tap(page.t('한 수 취소','Undo'));
  assert(page.saves.at(-1).cases.includes(-1));
  assert.equal(page.finish.style.display, 'none');
  const resume = open(level, seed, en, page.saves.at(-2));
  assert.equal(resume.finish.style.display,'block');
  resume.tap(page.t('동선 확인','Walk route'));
  const count = inspect(room,state).moves;
  for (let i=0;i<count;i++) resume.tap(page.t('다음 걸음','Next step'));
  assert.match(resume.status.textContent,/3\/3$/);
  resume.tap(page.t('이전 걸음','Previous step'));
  assert(resume.status.textContent.startsWith((count-1) + '/'));
  resume.finish.click();
  resume.finish.click();
  assert.deepEqual(resume.outcomes,[{stars:2}]);
  const direct = open(level,seed,en);
  state.forEach((p,i) => {
    direct.choices[i].click();
    direct.board.children[p].click();
  });
  direct.finish.click();
  assert.deepEqual(direct.outcomes,[{stars:3}]);
  page.ctl.abort();
  const prior = page.saves.length;
  page.tap(page.t('힌트','Hint'));
  assert.equal(page.saves.length, prior);
}
for (const cases of [[1], [], [2,2,4], [2,4,7,8], ['2',4,7], [0,4,7], null]) {
  const page = open(1,0,true,{v:1,seed:0,cases,help:true});
  page.tap('Hint');
  assert.deepEqual(page.saves[0].cases,[-1,-1,-1]);
}
console.log('Both languages: gallery placement, hints, undo, reload, walking, scoring and exit verified.');
