import assert from 'node:assert/strict';
import {mount} from '../public/journey/fair/reuse/dishes/index.js';
import {shift} from '../public/journey/fair/reuse/dishes/shift.js';

class Node {
  constructor(tag) {
    this.tag=tag;
    this.children=[];
    this.dataset={};
    this.attributes={};
    this.textContent='';
  }
  appendChild(node) { this.children.push(node); }
  append(...nodes) { this.children.push(...nodes); }
  setAttribute(key,value) { this.attributes[key]=value; }
  replaceChildren() { this.children=[]; }
  focus() {}
  contains(child) { return this.all().includes(child); }
  all() {
    return [this,...this.children.flatMap(c=>typeof c==='string'?[]:c.all())];
  }
}

const previous = globalThis.document;
globalThis.document = {
  createElement:tag=>new Node(tag),
  createElementNS:(_,tag)=>new Node(tag)
};

try {
  for (const english of [true,false]) {
    for (const level of [1,2,3]) {
      const root=new Node('div');
      const calls=[];
      const seed=54321, month=9;
      const t=(ko,en)=>english?en:ko;
      const params={root,t,seed,month,level,finish:n=>calls.push(n),back:()=>calls.push('back')};
      mount(params);
      const button=text=>root.all().find(n=>n.tag==='button'&&n.textContent===text);
      const guide=()=>{
        const candidates=root.all().filter(n=>'guide' in n.dataset);
        assert.equal(candidates.length,1);
        return candidates[0];
      };
      const page=()=>root.all().find(n=>n.dataset.dishPage).dataset.dishPage;
      const action=guide();
      const incorrect=shift(seed,level,month).items[0].action==='rack'
        ?t('잔반 비우고 넣기','Scrape first'):t('세척대에 넣기','Put in wash rack');
      button(incorrect).onclick();
      assert.ok(root.all().find(n=>n.attributes.role==='status').textContent);
      const unchanged=guide();
      action.onclick();
      assert.equal(unchanged,guide());
      const visited=new Set();
      function toReceipt() {
        let count=0;
        while (page()!=='receipt') {
          assert.ok(++count<35,'No progress');
          visited.add(page());
          if (english) {
            for (const node of root.all()) {
              assert.doesNotMatch(String(node.textContent),/[가-힣]/);
              assert.doesNotMatch(node.attributes['aria-label']||'',/[가-힣]/);
            }
          }
          const current=guide();
          current.onclick();
          current.onclick();
        }
      }
      toReceipt();
      assert.deepEqual([...visited],['sort','wash','route']);
      assert.ok(root.all().some(n=>String(n.textContent).includes('2 ★')));
      assert.deepEqual(calls,[]);
      button(t('같은 물량으로 다시 하기','Replay this batch')).onclick();
      assert.equal(page(),'sort');
      toReceipt();
      assert.ok(root.all().some(n=>String(n.textContent).includes('3 ★')));
      const submit=guide();
      submit.onclick();
      submit.onclick();
      button(t('공방으로','Workshops')).onclick();
      assert.deepEqual(calls,[3]);

      root.replaceChildren();
      mount(params);
      const stale=guide();
      button(t('공방으로','Workshops')).onclick();
      stale.onclick();
      assert.deepEqual(calls,[3,'back']);
      root.replaceChildren();
      mount(params);
      const detached=button(t('공방으로','Workshops'));
      root.replaceChildren();
      detached.onclick();
      assert.deepEqual(calls,[3,'back']);
      const controller=new AbortController();
      mount({...params,signal:controller.signal});
      toReceipt();
      controller.abort();
      guide().onclick();
      assert.deepEqual(calls,[3,'back']);
      root.replaceChildren();
      mount({...params,signal:controller.signal});
      assert.equal(root.children.length,0);
    }
  }
} finally {
  if (previous===undefined) delete globalThis.document;
  else globalThis.document=previous;
}
console.log('Dish kiosk: replay, stale controls, exit, bilingual tours and one-shot rewards OK');
