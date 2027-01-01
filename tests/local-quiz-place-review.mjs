import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {openPractice} from '../public/journey/local-quiz/practice.js';
import {makeRound} from '../public/journey/local-quiz/core.js';

// Use real questions, data pages and callbacks with a controlled response time.
function element(tag) {
  return {
    tag,style:{},children:[],events:{},attrs:{},
    append(...nodes) { this.children.push(...nodes); },
    replaceChildren() { this.children.length = 0; },
    setAttribute(k,v) { this.attrs[k] = v; },
    focus() {}, remove() {},
    addEventListener(k,fn) { this.events[k] = fn; },
    showModal() { this.open = true; },
    close() { this.open = false; this.events.close(); },
  };
}
const before = {document:globalThis.document,window:globalThis.window,fetch:globalThis.fetch};
const random = Math.random;
const root = new URL('../public/journey/local-quiz/',import.meta.url);
const cityId = '강원 영월군';
const read = path=>JSON.parse(readFileSync(new URL(path+'/gw.json',root)));
const cards = dir=>makeRound(read(dir),{cityId,en:true,limit:3,random:()=>0.365});
const places = new Map(read('places').rows.map(r=>[JSON.stringify(r.slice(0,3)),r]));
const map = {};
let dialog, delay, offline, calls = 0;
const contents = ()=>dialog.children[1].children;
const pins = ()=>contents().filter(n=>'data-quiz-place' in n.attrs);
const find = title=>dialog.children.flatMap(e=>e.children).find(e=>e.tag==='button' && e.textContent===title);
const click = title=>{
  const b = find(title);
  assert(b,'Missing '+title);
  return b.onclick();
};
const heading = ()=>contents().find(n=>n.tag==='h2').textContent;
const review = 'Places in this round';
const results = '‹ Results';
const tick = ()=>new Promise(resolve=>setImmediate(resolve));
function answer(round,miss=-1) {
  for (const [i,card] of round.entries()) {
    assert.equal(heading(),card.question);
    assert(!find(review));
    assert.equal(pins().length,0);
    click(card.options[(card.answer+Number(miss===i))%3]);
    assert(!find(review));
    click(i===round.length-1?'Results':'Next question');
  }
}
async function pending() {
  let started, finish;
  const waiting = new Promise(resolve=>{ started = resolve; });
  delay = signal=>{
    started(signal);
    return new Promise(resolve=>{ finish = resolve; });
  };
  const done = click(review);
  const signal = await waiting;
  delay = null;
  return async ()=>{
    assert(signal.aborted);
    finish();
    await done;
  };
}
try {
  Math.random = ()=>0.365;
  globalThis.document = {body:element('body'),createElement:element};
  globalThis.window = {__game:{map}};
  globalThis.fetch = async (url,{signal}={})=>{
    if (url.pathname.endsWith('/places/gw.json')) {
      calls++;
      if (offline) return new Response('',{status:503});
      if (delay) await delay(signal);
    }
    return new Response(readFileSync(url));
  };
  openPractice({en:true,current:cityId});
  dialog = document.body.children.at(-1);
  await click('Practise in Yeongwol (3 questions)');
  const first = cards('packs');
  answer(first,1);
  const score = heading();
  assert(score.endsWith('2 / 3'));
  assert.equal(calls,0);
  await tick();
  await click(review);
  assert.equal(calls,1);
  assert.deepEqual(Object.keys(map),[]);
  const buttons = pins();
  assert.equal(buttons.length,3);
  for (const [i,b] of buttons.entries()) {
    const [,,,,label,x,z] = places.get(first[i].key);
    assert(b.textContent.startsWith(label+' / Yeongwol'));
    b.onclick();
    assert.deepEqual(map.dest,{x,z,label});
  }
  click(results);
  assert.equal(heading(),score);
  delete map.dest;
  buttons[0].onclick();
  assert.equal(map.dest,undefined);
  const finish = await pending();
  click(results);
  click('Review missed questions');
  await finish();
  answer([first[1]]);
  await click(review);
  assert.equal(pins().length,1);
  assert(pins()[0].textContent.startsWith(places.get(first[1].key)[4]));
  click(results);
  assert(heading().endsWith('1 / 1'));
  click('Another round');
  answer(cards('extra'));
  offline = true;
  await click(review);
  assert.equal(pins().length,0);
  offline = false;
  await click('Retry');
  assert.equal(pins().length,3);
  assert(pins().every(b=>!buttons.some(a=>a.textContent===b.textContent)));
  delete window.__game.map;
  pins()[0].onclick();
  assert(contents().some(n=>n.textContent==='Map unavailable right now.'));
  click(results);
  const late = await pending();
  click('Close');
  await late();
  assert.equal(pins().length,0);
  assert.equal(dialog.open,false);
  console.log('Quiz map review, marks, missed-only retry, stale actions and offline recovery passed');
} finally {
  Object.assign(globalThis,before);
  Math.random = random;
}
