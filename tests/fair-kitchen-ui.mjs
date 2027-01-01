import assert from 'node:assert/strict';
import {mount} from '../public/journey/fair/kitchen/index.js';

// Keep detached button callbacks to test a double tap delivered after the
// source screen has already been replaced.
let focused;
class Element {
  constructor(tag) {
    this.tag=tag;
    this.dataset={};
    this.children=[];
    this.style={setProperty(k,v) { this[k]=v; }};
    this.className='';
    this.classList={contains:name=>this.className.split(' ').includes(name)};
    this.attributes={};
    this.textContent='';
  }
  focus() { focused=this; }
  setAttribute(k,v) { this.attributes[k]=v; }
  addEventListener(k,fn) { this[k]=fn; }
  appendChild(node) {
    node.parent=this;
    this.children.push(node);
  }
  get nextSibling() {
    const list=this.parent.children;
    return list[list.indexOf(this)+1] || null;
  }
  insertBefore(node,next) {
    this.children=this.children.filter(c=>c!==node);
    if (!next) this.children.push(node);
    else this.children.splice(this.children.indexOf(next),0,node);
  }
  replaceChildren() { this.children=[]; }
  contains(node) { return this===node || this.children.some(c=>c.contains(node)); }
  nodes() { return [this,...this.children.flatMap(c=>c.nodes())]; }
  querySelector(cls) { return this.nodes().find(n=>n.classList.contains(cls.slice(1))); }
}
globalThis.document={createElement:tag=>new Element(tag)};

function harness(level,en) {
  const controller=new AbortController();
  const root=new Element('main');
  const t=(ko,english)=>en ? english : ko;
  const results=[];
  const options={root,level,seed:level*3321,month:level*3,region:'전남 강진군',en,t,
    signal:controller.signal,done:value=>results.push(value)};
  mount(options);
  const key=k=>root.nodes().find(n=>n.dataset.fk===k);
  const read=()=>root.nodes().map(n=>n.textContent).join(' ');
  const click=k=>{
    const node=key(k);
    assert(node,'Missing '+k);
    assert(!node.disabled,'Disabled '+k);
    node.click();
    if (en) assert.doesNotMatch(read(),/[가-힣]/);
    return node;
  };
  const hint=()=>{
    click('hint');
    const chosen=root.nodes().find(n=>n.dataset.fkSuggest);
    assert(chosen);
    assert.equal(chosen,focused);
    const button=click(chosen.dataset.fk);
    const before=read();
    button.click();
    assert.equal(read(),before);
    return chosen.dataset.fk;
  };
  return {root,options,results,key,read,click,hint,abort:()=>controller.abort()};
}

for (const level of [1,2,3]) for (const en of [false,true]) {
  const {root,results,key,click,read,hint}=harness(level,en);
  const menu=read();
  assert(key('undo').disabled);
  hint();
  click('restart');
  assert(key('restart').disabled);
  click('cancel');
  assert(!key('restart').disabled);
  click('undo');
  assert.equal(read(),menu);
  for (const [stage,steps] of [['menu',level+2],['stove',level+4],['rush',level+4],['crates',level*2+3]]) {
    assert(root.querySelector('.fk-'+stage));
    const before=read();
    hint();
    click('undo');
    assert.equal(read(),before);
    for (let i=0;i<steps;i++) hint();
    assert(!key('hint'));
    click('next');
    assert(!results.length);
    click('back');
    assert(root.querySelector('.fk-'+stage));
    click('next');
  }
  assert(root.querySelector('.fk-report'));
  const finish=click('finish');
  finish.click();
  assert.equal(results.length,1);
  assert.equal(results[0].stars,3);
  if (en) assert.doesNotMatch(results[0].summary,/[가-힣]/);
}

const late=harness(2,true);
const start=late.read();
late.hint();
late.click('restart');
late.click('confirm');
assert.equal(late.read(),start);
const stale=late.key('hint');
late.abort();
stale.click();
assert.equal(late.read(),start);
late.root.replaceChildren();
mount(late.options);
assert.equal(late.root.children.length,0);
assert.equal(late.results.length,0);
console.log('Food court playthroughs passed at all levels in KO and EN');
