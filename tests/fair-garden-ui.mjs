import assert from 'node:assert/strict';
import {mount} from '../public/journey/fair/garden/index.js';

function branch(tag) {
  return {
    tag,style:{},dataset:{},children:[],attributes:{},textContent:'',
    appendChild(n) { this.children.push(n); },
    replaceChildren() { this.children.length=0; },
    setAttribute(k,v) { this.attributes[k]=v; },
    addEventListener(k,fn) { this[k]=fn; },
    contains(n) { return n===this || this.children.some(c=>c.contains(n)); },
    nodes() { return [this,...this.children.flatMap(c=>c.nodes())]; },
    focus() { document.activeElement=this; }
  };
}

globalThis.document={createElement:branch};

function exercise(level,en,seed) {
  const root=branch('main');
  const controller=new AbortController();
  const done=[];
  const options={root,level,seed,region:'강원 강릉시',month:level*3,en,
    t:(k,e)=>en ? e : k,signal:controller.signal,done:result=>done.push(result)};
  mount(options);

  const all=()=>root.nodes();
  const read=()=>all().map(n=>n.textContent).join(' ');
  const key=k=>all().find(n=>n.dataset.fg===k);
  function click(button) {
    assert(button && !button.disabled,'Action must be available');
    button.focus();
    button.click();
    if (en) assert.doesNotMatch(read(),/[가-힣]/);
    const before=read();
    if (!root.contains(button)) {
      button.click();
      assert.equal(read(),before,'Detached controls keep their original generation');
    }
  }
  function tap(k) {
    assert(key(k),'Missing action '+k);
    click(key(k));
  }
  function guide() {
    tap('hint');
    const choices=all().filter(n=>n.dataset.fgSuggest);
    assert.equal(choices.length,1);
    assert.equal(choices[0],document.activeElement);
    click(choices[0]);
  }

  let moves=0;
  for (const stage of ['beds','water','harvest','baskets']) {
    const screen=root.children[0];
    assert(screen.className.includes('fg-'+stage));
    assert(key('undo').disabled);
    if (stage==='beds') {
      const fixed=all().filter(n=>n.dataset.fg?.startsWith('plot-') && n.disabled);
      assert.equal(fixed.length,4-level);
      const before=read();
      fixed[0].click();
      assert.equal(read(),before);
    }
    const initial=read();
    do guide(); while (!key('reset'));
    tap('reset');
    tap('no');
    tap('undo');
    if (stage!=='beds') assert.equal(read(),initial);
    do guide(); while (!key('reset'));
    tap('reset');
    tap('yes');
    assert.equal(read(),initial);
    assert(key('undo').disabled);
    for (let i=0;i<70 && !key('next');i++) {
      guide();
      moves++;
    }
    assert(key('next'),stage+' should be complete');
    tap('next');
    assert.equal(done.length,0);
    tap('back');
    assert(root.children[0].className.includes('fg-'+stage));
    assert(key('next'),'Previous puzzle should still be complete');
    tap('next');
  }
  assert(root.children[0].className.includes('fg-report'));
  const finish=key('finish');
  click(finish);
  finish.click();
  assert.equal(done.length,1);
  assert.equal(done[0].stars,3);
  assert(en ? !/[가-힣]/.test(done[0].summary) : /[가-힣]/.test(done[0].summary));
  controller.abort();
  root.replaceChildren();
  mount(options);
  assert(!root.children.length);
  return moves;
}

let moves=0;
for (const level of [1,2,3]) {
  const ko=exercise(level,false,level*123);
  const en=exercise(level,true,level*123);
  assert.equal(en,ko);
  moves+=ko+en;
}

const lateRoot=branch('main');
const signal=new AbortController();
mount({root:lateRoot,level:1,en:false,t:k=>k,signal:signal.signal,month:8,region:'세종',
  seed:4294967295,done:()=>assert.fail('Aborted game committed a result')});
const first=lateRoot.children[0];
signal.abort();
for (const node of lateRoot.nodes()) node.click?.();
assert.equal(lateRoot.children[0],first);
console.log('Garden routes on both languages and three levels',moves);
