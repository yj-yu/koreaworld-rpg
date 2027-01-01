import assert from 'node:assert/strict';
import {mount} from '../public/journey/exhibit/packing.js';
import {crate,suggest} from '../public/journey/exhibit/packing-core.js';
import {artifacts} from '../public/journey/exhibit/collection-artifacts.js';

function workshop(seed,level,en) {
  function el(tag,parent,text='',className='') {
    const node = {tag,className,children:[],style:{},
      setAttribute(k,v) { this[k] = v; },
      set textContent(text) { this.text = text; this.replaceChildren(); },
      get textContent() { return this.text + this.children.map(c => c.textContent).join(''); },
      replaceChildren() { this.children.length = 0; },
    };
    node.textContent = text;
    if (parent) parent.children.push(node);
    return node;
  }
  const ids = ['memory-1','memory-3','memory-4'];
  const box = crate(seed,level,ids);
  const items = artifacts(ids,en);
  const root = el('div');
  const ctl = new AbortController();
  const outcomes = [];
  const t = (ko,other) => en ? other : ko;
  const button = (parent,title,click) => Object.assign(el('button',parent,title),{click});
  mount({root,el,button,t,ids,items,seed,level,en,done:value => outcomes.push(value),signal:ctl.signal});
  const tree = node => [node,...node.children.flatMap(tree)];
  const all = tree(root);
  const board = all.find(n => n.role === 'group').children;
  const rack = all.filter(n => n['aria-pressed']);
  const finish = all.find(n => n.className === 'ex-primary');
  const status = all.find(n => n.role === 'status');
  const click = text => all.find(n => n.tag === 'button' && n.textContent === text).click();
  assert.equal(board.length,box.padding.length);
  assert.equal(rack.length,3);
  rack.forEach((b,i) => assert(b['aria-label'].includes(items[i])));
  board.forEach((b,i) => assert.equal(b.disabled,box.padding[i]));
  if (en) assert.doesNotMatch(root.textContent,/[가-힣]/);
  else assert.match(root.textContent,/[가-힣]/);
  return {root,board,rack,box,finish,status,click,t,outcomes,close:() => ctl.abort()};
}

for (const en of [false,true]) for (const level of [1,2,3]) {
  const seen = new Set();
  for (let seed=0;seed<24 && seen.size<6;seed++) {
    const direct = workshop(seed,level,en);
    const {box,board,rack,t} = direct;
    if (seen.has(box.index)) continue;
    seen.add(box.index);
    direct.finish.click();
    assert.deepEqual(direct.outcomes,[]);
    const placed = [null,null,null];
    for (let i=0;i<3;i++) {
      const {piece,turn,anchor} = suggest(box,placed);
      rack[piece].click();
      for (let j=0;j<turn;j++) direct.click(t('회전','Rotate'));
      board[anchor].click();
      placed[piece] = {turn,anchor};
      assert(rack[piece].textContent.includes('✓'));
    }
    assert.equal(direct.finish.style.display,'block');
    direct.finish.click();
    direct.finish.click();
    assert.deepEqual(direct.outcomes,[{stars:3}]);

    const helped = workshop(seed,level,en);
    function followHint() {
      helped.click(t('포장 힌트','Packing hint'));
      const pads = helped.board.filter(c => c.style.boxShadow);
      assert.equal(pads.length,1);
      pads[0].click();
      return pads[0];
    }
    const first = followHint();
    first.click();
    assert(!helped.rack.some(b => b.textContent.includes('✓')));
    helped.click(t('한 수 취소','Undo'));
    assert(helped.rack.some(b => b.textContent.includes('✓')));
    helped.click(t('처음부터','Reset'));
    assert(!helped.rack.some(b => b.textContent.includes('✓')));
    for (let i=0;i<3;i++) followHint();
    helped.finish.click();
    assert.deepEqual(helped.outcomes,[{stars:1}]);

    const stale = workshop(seed,level,en);
    stale.close();
    const snapshot = stale.root.textContent;
    stale.rack[2].click();
    stale.click(t('포장 힌트','Packing hint'));
    stale.board[placed[0].anchor].click();
    stale.finish.click();
    assert.equal(stale.root.textContent,snapshot);
    assert.deepEqual(stale.outcomes,[]);
  }
  assert.equal(seen.size,6);
}
console.log('Packing workshop UI: 18 cases in two languages, rotation, undo, hints, reset and completion.');
