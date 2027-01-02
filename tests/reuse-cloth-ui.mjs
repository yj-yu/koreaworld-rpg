import assert from 'node:assert/strict';
import {mount} from '../public/journey/fair/reuse/cloth/index.js';
import {request,plan,place} from '../public/journey/fair/reuse/cloth/pattern.js';
import {seams,tailor,threaded,stitch} from '../public/journey/fair/reuse/cloth/thread.js';

class Element {
  constructor(tag) {
    this.tag=tag;
    this.dataset={};
    this.children=[];
    this.attrs={};
    this.style={setProperty:(name,value)=>{this.style[name]=value;}};
    this.classList={add:()=>{},toggle:()=>{}};
    this.textContent='';
  }
  appendChild(child) {this.children.push(child);}
  append(...nodes) {this.children.push(...nodes);}
  setAttribute(name,value) {this.attrs[name]=String(value);}
  replaceChildren() {this.children=[];}
  contains(child) {return this===child || this.children.some(node=>node.contains(child));}
  all(items=[]) {
    items.push(this);
    for (const child of this.children) child.all(items);
    return items;
  }
  querySelector(tag) {return this.all().find(el=>el.tag===tag);}
  focus() {}
}

function open(level,en) {
  const root=new Element('div');
  const controller=new AbortController();
  const calls=[];
  const t=(ko,english)=>en?english:ko;
  const opts={root,level,t,month:6,seed:4721,signal:controller.signal,
    finish:stars=>calls.push(stars),back:()=>calls.push('back')};
  mount(opts);
  const phase=()=>root.all().find(node=>node.dataset.cloth).dataset.cloth;
  function guide() {
    const buttons=root.all().filter(node=>'guide' in node.dataset);
    assert.equal(buttons.length,1);
    return buttons[0];
  }
  const find=key=>root.all().find(node=>node.dataset.loom===key);
  function tap(key) {
    const btn=key?find(key):guide();
    assert.ok(btn && !btn.disabled,phase()+' expected '+key);
    btn.onclick();
    if (en) {
      const content=root.all().map(el=>el.textContent+' '+(el.attrs['aria-label']??'')).join(' ');
      assert.doesNotMatch(content,/[가-힣]|undefined|NaN/);
    }
  }
  return {opts,root,controller,phase,calls,find,guide,tap};
}

function automatic(level,en) {
  const {calls,tap,guide,phase,find}=open(level,en);
  const old=guide();
  tap();
  old.onclick();
  assert.equal(phase(),'cut');
  assert.ok(find('undo').disabled);
  tap();
  tap('undo');
  assert.ok(find('undo').disabled);
  tap();
  tap('reset');
  const visited=new Set();
  for (let i=0;i<32 && !calls.length;i++) {
    visited.add(phase());
    if (phase()==='stitch' && find('pull0')) {
      tap('side');
      tap('side');
    }
    const saved=guide();
    tap();
    saved.onclick();
  }
  assert.deepEqual([...visited],['cut','arrange','stitch','deliver']);
  assert.deepEqual(calls,[2]);
}

function manual(level,kind) {
  const {opts,calls,tap,phase,find}=open(level,true);
  const {pieces,sheet,blank,start}=request(opts.seed,opts.month,level,kind);
  tap('order'+kind);
  let panel;
  for (const initial of [sheet,blank]) {
    panel=initial;
    for (const {id,rotated,cell} of plan(initial,pieces)) {
      tap('part'+id);
      if (rotated) tap('turn');
      find('cell'+cell).onfocus();
      tap('cell'+cell);
      assert.ok(find('part'+id).disabled);
      panel=place(panel,pieces,id,rotated,cell);
    }
    tap('next');
  }
  assert.equal(phase(),'stitch');
  tap('pull1');
  tap('undo');
  const strips=seams(panel),best=tailor(strips);
  let state=threaded(start);
  while (state.path.length<strips.length) {
    const {id,side}=best(state);
    tap('seam'+id);
    tap('pull'+side);
    state=stitch(strips,state,id,side);
  }
  tap('next');
  assert.equal(phase(),'deliver');
  tap('next');
  assert.deepEqual(calls,[3]);
}

const saved=globalThis.document;
try {
  globalThis.document={
    createElement:tag=>new Element(tag),
    createElementNS:(_,tag)=>new Element(tag),
    createTextNode:value=>Object.assign(new Element('#text'),{textContent:value})
  };
  for (const level of [1,2,3]) {
    automatic(level,true);
    automatic(level,false);
    for(const kind of [0,1,2]) manual(level,kind);
  }
  for (const abort of ['exit','signal','detached']) {
    const {calls,tap,guide,root,controller,phase}=open(2,true);
    for(let i=0;i<32 && phase()!=='deliver';i++) tap();
    assert.equal(phase(),'deliver');
    const final=guide();
    if (abort==='exit') tap('exit');
    if (abort==='signal') controller.abort();
    if (abort==='detached') root.replaceChildren();
    final.onclick();
    assert.deepEqual(calls,abort==='exit'?['back']:[]);
  }
  console.log('Cloth controls, rewards and stale inputs passed');
} finally {
  if (saved===undefined) delete globalThis.document;
  else globalThis.document=saved;
}
