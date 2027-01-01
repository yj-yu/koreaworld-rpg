import assert from 'node:assert/strict';
import { mount } from '../public/journey/fair/backstage/index.js';
import { direct } from '../public/journey/fair/backstage/direct.js';
import { playbill } from '../public/journey/fair/backstage/scripts.js';

function createElement(tag) {
  const attrs = new Map();
  return {
    tag, textContent:'', style:{}, children:[], disabled:false,
    setAttribute(k,v) { attrs.set(k,String(v)); },
    getAttribute(k) { return attrs.get(k) ?? null; },
    appendChild(node) { this.children.push(node); },
    replaceChildren() { this.children=[]; },
    focus() {},
    contains(node) { return node===this || this.children.some(n => n.contains(node)); },
    nodes() { return [this,...this.children.flatMap(n => n.nodes())]; },
  };
}
globalThis.document={createElement};

function perform(seed,level,en,side,ending,auto) {
  const root=createElement('main'), controller=new AbortController();
  const results=[];
  const game=direct(seed,level);
  const script=playbill(seed,en);
  const t=(ko,eng)=>en?eng:ko;
  mount({root,seed,level,en,t,signal:controller.signal,done:x=>results.push(x)});
  const button=key=>root.nodes().find(n=>n.getAttribute('data-theatre-act') === key);
  const page=()=>root.children[0];
  function press(key) {
    const b=button(key);
    assert.ok(b,key);
    assert.equal(b.disabled,false,key);
    b.onclick();
    const now=page();
    b.onclick();
    assert.equal(page(),now);
    if (en) for (const node of root.nodes()) {
      assert.doesNotMatch(node.textContent || '',/[가-힣]/);
      assert.doesNotMatch(node.getAttribute('aria-label') || '',/[가-힣]/);
    }
  }
  function move(kind,value) {
    press(value==null ? kind : kind+'-'+value);
    assert.ok(game.command(kind,value));
  }
  assert.equal(button('next'),undefined);
  move('perspective',side);
  move('next');
  move('place',0);
  assert.equal(button('place-0').getAttribute('aria-pressed'),'true');
  move('undo');
  move('place',0);
  move('place',1);
  move('reset');
  const pages=new Set();
  let n=0;
  while (game.view().step<4 && ++n<48) {
    const {scene,ready}=game.view();
    pages.add(scene);
    assert.equal(page().getAttribute('data-scene'),scene);
    if (ready) {
      move('next');
      continue;
    }
    assert.equal(button('next'),undefined);
    if (auto) {
      press('hint');
      move('apply');
    } else {
      const tip=game.hint();
      if (tip.kind==='place') for (const pos of tip.pair) move('place',pos);
      else if (tip.kind==='walk') move('walk',tip.move);
      else move(tip.kind,tip.value);
    }
  }
  assert.deepEqual([...pages],['props','blocking','deduction']);
  assert.equal(page().getAttribute('data-scene'),'ending');
  assert.equal(button('next'),undefined);
  move('ending',1-ending);
  move('ending',ending);
  assert.ok(root.nodes().some(n=>n.textContent===script.ends[ending]));
  assert.equal(results.length,0);
  move('next');
  controller.abort();
  assert.equal(results.length,1);
  assert.equal(results[0].stars,auto ? 1 : 3);
  assert.ok(results[0].summary.endsWith(script.ends[ending]));
}

let n=0;
for (let seed=0;seed<8;seed++) for (const en of [true,false]) {
  perform(seed,(seed%3)+1,en,seed%2,Number(en),seed%2===1);
  n++;
}
const root=createElement('main'), controller=new AbortController();
const options = {root,seed:5,level:1,en:false,t:k=>k,signal:controller.signal,done:()=>assert.fail()};
mount(options);
const active=root.children[0];
controller.abort();
for(const b of root.nodes()) b.onclick?.();
mount(options);
assert.equal(root.children[0],active);
console.log('Theatre controls with both endings, unassisted and guided performances',n);
