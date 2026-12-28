import assert from 'node:assert/strict';
import {openPractice} from '../public/journey/local-quiz/practice.js';

// Use the actual dialog callbacks with a controlled network. A delayed
// supplement must not overwrite a review, a new province or a closed game.
function element(tag) {
  return {
    tag,style:{},children:[],events:{},
    append(...nodes) { this.children.push(...nodes); },
    replaceChildren() { this.children.length = 0; },
    setAttribute() {}, focus() {}, remove() {},
    addEventListener(k,fn) { this.events[k] = fn; },
    showModal() { this.open = true; },
    close() { this.open = false; this.events.close(); },
  };
}
const before = {document:globalThis.document,fetch:globalThis.fetch};
const pack = prefix=>[1,2,3].map(i=>['강원 영월군','library',prefix+i,prefix+i,'설명','Fact','15013109',prefix+i]);
const response = prefix=>({ok:true,json:()=>pack(prefix)});
const waiting = [];
const flush = ()=>new Promise(resolve=>setImmediate(resolve));
let dialog;
function button(title) {
  const buttons = dialog.children.flatMap(el=>el.children).filter(n=>n.tag==='button');
  const match = buttons.find(n=>n.textContent===title);
  assert(match,title+' missing in '+buttons.map(b=>b.textContent));
  return match.onclick;
}
async function begin() {
  openPractice({en:true,current:'강원 영월군'});
  dialog = document.body.children.at(-1);
  await button('Practise in Yeongwol (3 questions)')();
}
function question() {
  return dialog.children[1].children.find(n=>n.tag==='h2').textContent;
}
function answer(prefix) {
  for (let i=1;i<=3;i++) {
    assert(question().includes(prefix),question());
    button('Libraries')();
    button(i===3?'Results':'Next question')();
  }
}
try {
  globalThis.document = {body:element('body'),createElement:element};
  globalThis.fetch = (url,{signal}={})=>{
    if (url.pathname.endsWith('/packs/gw.json')) return response('First');
    assert(url.pathname.endsWith('/extra/gw.json'));
    return new Promise(resolve=>waiting.push({resolve,signal}));
  };
  await begin();
  assert.equal(waiting.length,0);
  answer('First');
  assert.equal(waiting.length,1);
  waiting[0].resolve(response('Second'));
  await flush();
  const replay = button('Another round');
  replay();
  const current = question();
  replay();
  assert.equal(question(),current);
  answer('Second');
  assert.equal(waiting.length,1);
  button('Another round')();
  answer('First');
  // The next request is still outstanding. The tap must not block.
  button('Another round')();
  assert(question().includes('First'));
  assert.equal(waiting.length,2);
  button('‹ Choose region')();
  assert(waiting[1].signal.aborted);
  waiting[1].resolve(response('Late'));
  await flush();
  button('Close')();
  await begin();
  answer('First');
  waiting[2].resolve({ok:false});
  await flush();
  button('Another round')();
  assert(question().includes('First'));
  button('Close')();
  assert(waiting.at(-1).signal.aborted);
  console.log('Alternate decks, delayed fetch, double tap, offline replay and cancellation passed');
} finally {
  Object.assign(globalThis,before);
}
