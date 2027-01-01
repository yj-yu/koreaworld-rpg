import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {setTimeout as sleep} from 'node:timers/promises';
import {browse,createPlanner} from '../public/journey/regional-pass/browse.js';
import {extend} from '../public/journey/regional-pass/catalog.js';

const read = url=>new Response(readFileSync(url));
const original = globalThis.fetch;
const documentBefore = globalThis.document;
const requests = [];
let details = read;
globalThis.fetch = async url=>{
  requests.push(url.pathname.split('/').pop());
  return url.pathname.endsWith('/summits.json') ? details(url) : read(url);
};
async function until(test) {
  for (let n=0;n<400;n++) {
    if (test()) return;
    await sleep(5);
  }
  assert.fail('Timed out waiting for listing');
}

function mount(id) {
  const controller = new AbortController();
  const opened = [];
  function el(tag,textContent,style,parent) {
    const node = {tag,textContent,dataset:{},style:{},children:[],
      setAttribute(key,value){this[key]=value;},
      replaceChildren(){this.children=[];},
      contains(item){return this===item || this.children.some(child=>child.contains(item));},
      remove(){parent.children=parent.children.filter(child=>child!==this);},
      focus(){},scrollIntoView(){},querySelector(){return null;}
    };
    parent?.children.push(node);
    return node;
  }
  const body = el('body');
  const button = (name,click,parent)=>Object.assign(el('button',name,'',parent),{click});
  const ui = {body,button,el,t:(ko,en)=>en,en:true,d:{}};
  globalThis.document = {activeElement:null};
  browse({ui,key:'trails',data:{routes:[]},pass:{done:new Set()},book:{favorites:new Set([id])},
    ctx:{},signal:controller.signal,detail:(...args)=>opened.push(args),showHeader:()=>body.replaceChildren()});
  const all = node=>[node,...node.children.flatMap(all)];
  const find = test=>all(body).find(test);
  return {opened,find,controller,
    cards:()=>all(body).filter(n=>n.dataset.route),
    type(value){const input=find(n=>n.tag==='input'); input.value=value; input.oninput();},
    saved(){const filter=find(n=>n['aria-label']==='Filter'); filter.value='saved'; filter.onchange();}
  };
}
try {
  const signal = new AbortController().signal;
  const full = await extend('trails',signal);
  const id = full.at(-1).id;
  const opts = {done:new Set([id]),favorites:new Set([id]),position:{x:0,z:0},
    toXZ:(lat,lon)=>[lon*88000,-lat*111000]};
  const planner = createPlanner(full,opts);
  const localCount = full.findIndex(r=>r.id.startsWith('heritage-trails-summit-'));
  assert.equal(full.length-localCount,51);
  requests.length=0;
  const pages = mount(id);
  await until(()=>pages.cards().length);
  assert.equal(pages.find(n=>n.role==='status').textContent,'Results  '+full.length);
  for (let page=0;page<Math.ceil(full.length/6);page++) {
    if (page) pages.find(n=>n.textContent==='Next').click();
    await until(()=>pages.cards().length);
    assert.equal(requests.includes('summits.json'),(page+1)*6>localCount);
    assert.deepEqual(pages.cards().map(n=>n.dataset.route),full.slice(page*6,page*6+6).map(r=>r.id));
  }
  assert.equal(requests.filter(r=>r==='summits.json').length,1);
  requests.length=0;
  const local=mount(id);
  await until(()=>local.cards().length);
  assert.equal(local.find(n=>n.textContent==='Loading').style.display,'none');
  local.cards()[0].click();
  assert.equal(local.opened[0][4],undefined);
  assert.equal(requests.includes('summits.json'),false);
  local.opened[0][3]();
  details=()=>new Response('',{status:206});
  local.saved();
  const retry=()=>local.find(n=>n.textContent==='Retry');
  await until(retry);
  assert.equal(retry().style.display,'block');
  assert.equal(local.opened.length,1);
  details=read;
  await retry().click();
  assert.equal(local.cards().length,1);
  local.cards()[0].click();
  assert.deepEqual(local.opened[1][1],full.at(-1));
  assert.deepEqual(local.opened[1][4],full);

  requests.length=0;
  let release;
  details=url=>new Promise(resolve=>{release=()=>resolve(read(url));});
  const race=mount(id);
  race.type('대청봉');
  await until(()=>release);
  race.type('백록담');
  race.type('백록담 ');
  release();
  await until(()=>race.cards().length);
  assert.equal(requests.filter(r=>r==='summits.json').length,1);
  assert.deepEqual(race.cards().map(n=>n.dataset.route),
    planner.select({query:'백록담'}).items.map(r=>r.route.id));
  assert.equal(race.cards().length,2);

  // Focus can warm the full list, but must not redraw under an active IME.
  requests.length=0;
  details=read;
  const focused=mount(id);
  await until(()=>focused.cards().length);
  const card=focused.cards()[0];
  focused.find(n=>n.tag==='input').onfocus();
  await until(()=>!focused.find(n=>n.textContent==='Loading'));
  assert.equal(focused.cards()[0],card);
  focused.type('백록담');
  assert.equal(focused.cards().length,2);
  assert.equal(requests.filter(r=>r==='summits.json').length,1);

  const sorted=mount(id);
  await until(()=>sorted.cards().length);
  details=read;
  const sort=sorted.find(n=>n['aria-label']==='Sort');
  sort.value='shortest';
  sort.onchange();
  await until(()=>sorted.cards().length);
  assert.deepEqual(sorted.cards().map(n=>n.dataset.route),
    planner.select({order:'shortest'}).items.map(r=>r.route.id));

  release=null;
  details=url=>new Promise(resolve=>{release=()=>resolve(read(url));});
  const closed=mount(id);
  await until(()=>closed.cards().length);
  closed.saved();
  await until(()=>release);
  closed.controller.abort();
  release();
  await sleep(10);
  assert.equal(closed.opened.length,0);
  assert.equal(closed.find(n=>n.textContent==='Retry'),undefined);
  console.log('Scenic paging, ordering, retry, search race and cancellation passed');
} finally {
  globalThis.fetch=original;
  if (documentBefore===undefined) delete globalThis.document;
  else globalThis.document=documentBefore;
}
