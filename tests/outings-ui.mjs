import assert from 'node:assert/strict';
import { requests as createRequests } from '../public/journey/regional-pass/catalog.js';
import { districtStamps } from '../public/journey/regional-pass/outings-stamps.js';
import { showOutings } from '../public/journey/regional-pass/outings-ui.js';
import { provinces } from '../public/journey/regional-pass/outings-data.js';

const routes = Array.from({length:32},(_,i)=>({
  id:'test-'+i, name:'산책 '+i, en:'Goseong County walk '+i,
  towns:['고성군'], townsEn:['Goseong'], theme:i<30?'green':'history',
  stops:[['송림','Pine Grove',38,128],['바닷가','Coast',38.2,128]],
}));

function dialog(en,load) {
  const loads = createRequests();
  let revision = 0, open = true, selected;
  const pass = {done:new Set(['test-0']),active:{route:routes[1],index:1}};
  const el = (tag,textContent,css,parent)=>{
    const n = {tag,textContent,children:[],style:{},setAttribute(k,v){this[k]=v;},
      replaceChildren(){this.children=[];},focus(){this.focused=true;}};
    parent?.children.push(n);
    return n;
  };
  const body = el('div','');
  const reset = ()=>{body.replaceChildren();return ++revision;};
  const action = (title,fn)=>{const b=el('button',title,'',body);b.onclick=fn;return b;};
  const note = title=>el('p',title,'',body);
  const valid = token=>open && revision===token;
  const home = ()=>{reset();note('home');};
  const detail = (key,r,data,back)=>{reset();selected={key,r,data,back};};
  const walk = n=>[n,...n.children.flatMap(walk)];
  const nodes = ()=>walk(body);
  const find = type=>nodes().find(n=>n.type===type || n.tag===type);
  const text = ()=>nodes().map(n=>n.textContent).join(' ');
  const click = name=>{
    const b = nodes().find(n=>n.tag==='button' && n.textContent===name);
    assert.ok(b && !b.disabled,'Missing button '+name);
    return b.onclick();
  };
  showOutings({en,body,el,action,note,reset,home,pass,detail,valid,loads,scrollTop(){}},load);
  return {click,nodes,find,text,close(){open=false;loads.cancel();},pass,get selected(){return selected;}};
}

const requests = [];
const d = dialog(false,async id=>{requests.push(id);return {routes};});
assert.deepEqual(requests,[],'region picker must not fetch any packs');
await d.click(provinces[0].ko);
assert.deepEqual(requests,[provinces[0].id]);
assert.match(d.text(),/완주 도장 1\/32/);
assert.match(d.text(),/진행 중 1\/2/);
assert.match(d.text(),/고성군/);
assert.equal(d.nodes().filter(n=>n.tag==='small').length,5);
const input = d.find('search'), theme = d.find('select'), box = d.find('checkbox');
input.value = '송 림';
input.oninput();
theme.value = 'green';
theme.onchange();
box.checked = true;
box.onchange();
assert.equal(d.find('search'),input,'typing preserves focus and composition');
assert.match(d.text(),/코스 29개/);
assert.doesNotMatch(d.text(),/산책 0/);
d.click('다음 ›');
assert.equal(d.find('search'),input,'page navigation keeps the filter controls');
d.click('산책 6');
assert.equal(d.selected.key,'outings');
assert.equal(d.selected.r,routes[6]);
assert.equal(d.selected.data.routes,routes);
d.pass.done.add('test-6');
d.selected.back();
assert.equal(requests.length,1,'returning to list does not reload');
assert.match(d.text(),/코스 28개\s+2\/6/);
assert.equal(d.find('checkbox').checked,true);
assert.equal(d.find('select').value,'green');
assert.equal(d.find('search').value,'송 림');
assert.doesNotMatch(d.text(),/산책 6/);
d.find('search').value = 'not a place';
d.find('search').oninput();
d.click('필터 초기화');
assert.match(d.text(),/코스 32개\s+1\/7/);
assert.ok(d.find('search').focused);

const pending = [];
const e = dialog(true,(id,signal)=>new Promise((resolve,reject)=>pending.push({resolve,reject,signal})));
const old = e.click(provinces[0].en);
e.click('‹ Regions');
assert.equal(pending[0].signal.aborted,true);
const current = e.click(provinces[1].en);
pending[1].reject(Error('offline'));
await current;
assert.match(e.text(),/Could not load routes/);
const retry = e.click('Retry');
pending[2].resolve({routes});
await retry;
const visible = e.text();
assert.match(visible,/Stamps 1\/32/);
assert.doesNotMatch(visible,/[가-힣]/);
pending[0].resolve({routes:[]});
await old;
assert.equal(e.text(),visible,'late response cannot replace a newer region');
e.find('search').value='pINE-grove';
e.find('search').oninput();
assert.match(e.text(),/32 routes/);
e.click('‹ Regions');
const closing = e.click(provinces[0].en);
e.close();
assert.equal(pending[3].signal.aborted,true);
pending[3].reject(Error('closed'));
await closing;
assert.doesNotMatch(e.text(),/Retry/);
console.log('[PASS] Regional outings: filters, paging, stamps, detail return, retry and stale requests');
// A route shared by two towns contributes to both books. Repeated stops
// in one town and unrelated stamps cannot inflate its percentage.
const towns = ['강릉시','평창군','정선군','태백시','화천군','인제군','원주시','횡성군'];
const translated = ['Gangneung','Pyeongchang','Jeongseon','Taebaek','Hwacheon','Inje','Wonju','Hoengseong'];
const local = towns.map((town,i)=>({
  ...routes[i],towns:[town],townsEn:[translated[i]],en:translated[i]+' walk',
}));
const link = {...routes[8],theme:'link',towns:[towns[0],towns[1],towns[0]],
  townsEn:[translated[0],translated[1],translated[0]],en:'Shared mountain route'};
const pack = {routes:[...local,link]};
const tally = districtStamps(pack.routes,new Set(['test-0',link.id,'other']));
assert.deepEqual(tally.slice(0,2),[
  {key:'강릉시',en:'Gangneung',done:2,count:2},
  {key:'평창군',en:'Pyeongchang',done:1,count:2},
]);
const book = dialog(false,async()=>pack);
book.pass.done.add(link.id);
await book.click(provinces[0].ko);
assert.match(book.text(),/완주 도장 2\/9/);
book.click('시군별 도장  1/8  ›');
assert.match(book.text(),/✓ 강릉시  2\/2  100%/);
assert.equal(book.nodes().filter(n=>n.tag==='button' && n.textContent.endsWith('%')).length,6);
book.click('다음 ›');
assert.match(book.text(),/횡성군  0\/1  0%/);
book.click('횡성군  0/1  0%');
assert.match(book.text(),/코스 1개/);
book.click('횡성군  0/1  ›');
assert.match(book.text(),/2\/2/);
book.click('‹ 코스로 돌아가기');
book.click('×');
assert.match(book.text(),/코스 9개/);

const english = dialog(true,async()=>pack);
english.pass.done.add(link.id);
await english.click(provinces[0].en);
english.click('District stamps  1/8  ›');
assert.doesNotMatch(english.text(),/[가-힣]/);
english.click('Pyeongchang  1/2  50%');
assert.match(english.text(),/2 routes/);
assert.match(english.text(),/Shared mountain route/);
english.find('checkbox').checked = true;
english.find('checkbox').onchange();
english.click('Pyeongchang walk');
english.selected.back();
assert.match(english.text(),/Pyeongchang  1\/2/);
assert.match(english.text(),/1 route/);
assert.doesNotMatch(english.text(),/Shared mountain route/);
english.find('search').value = 'none';
english.find('search').oninput();
english.click('Clear filters');
assert.match(english.text(),/9 routes/);
console.log('[PASS] District stamps, shared routes, completion, pagination and bilingual filtering');

// Counting actual label reads distinguishes deferred indexing from a warm cache.
{
  let reads = 0;
  const stop = ['솔숲','Pine Forest'];
  Object.defineProperty(stop,0,{get(){ reads++; return '솔숲'; }});
  const item = { ...routes[0], stops: [stop] };
  const page = dialog(true,async()=>({routes:[item]}));
  await page.click(provinces[0].en);
  assert.equal(reads,0);
  const field = page.find('search');
  for (const value of ['pine','Pine-Forest','솔 숲']) {
    field.value = value;
    field.oninput();
    assert.match(page.text(),/1 route/);
  }
  assert.equal(reads,1);
}

// A slow device can run out of idle time after a single result. The next
// keystroke must complete only the missing work, even on a filtered page.
{
  const jobs = new Map();
  let handle = 0;
  globalThis.requestIdleCallback = fn => { jobs.set(handle,fn); return handle++; };
  globalThis.cancelIdleCallback = id => jobs.delete(id);
  try {
    const reads = [];
    const items = routes.slice(0,4).map((r,i)=>{
      const stop = ['소나무','Pine'];
      Object.defineProperty(stop,0,{ get(){ reads.push(i); return '소나무'; } });
      return {...r,stops:[stop]};
    });
    const page = dialog(true,async()=>({routes:items}));
    await page.click(provinces[0].en);
    const field = page.find('search');
    const toggle = page.find('checkbox');
    toggle.checked = true;
    toggle.onchange();
    field.onfocus();
    field.onfocus();
    assert.equal(jobs.size,1);
    field.onblur();
    assert.equal(jobs.size,0);
    field.onfocus();
    const fn = jobs.get(1);
    jobs.delete(1);
    let time = 2;
    fn({ timeRemaining:()=>time-- });
    assert.deepEqual(reads,[1]);
    field.onfocus();
    field.value = 'pine';
    field.oninput();
    assert.equal(jobs.size,0);
    assert.deepEqual(reads,[1,2,3]);
    assert.match(page.text(),/3 routes/);
    field.onfocus();
    page.close();
    assert.equal(jobs.size,0);
  } finally {
    delete globalThis.requestIdleCallback;
    delete globalThis.cancelIdleCallback;
  }
}
