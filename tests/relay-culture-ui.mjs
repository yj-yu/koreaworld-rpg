import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { rounds } from '../public/journey/regional-pass/relay/rounds.js';
import { REGIONS } from '../public/journey/regional-pass/relay/directory.js';
import { showAccess } from '../public/journey/regional-pass/access/sheet.js';

const root = new URL('../public/journey/regional-pass/',import.meta.url);
const read = f=>JSON.parse(readFileSync(new URL(f,root)));
const routes = read('relay/packs/jn.json');
const target = routes.find(r=>r.id==='rel-q50212-2bd3cc73cf85');
const sites = read('access/culture/jn.json');
const empty = routes.find(r=>!sites.links[r.id]);
assert.ok(target && empty);

function fixture(route,en=false) {
  const controller = new AbortController();
  const marker = [], d = {open:true,close(){this.open=false;}};
  const body = {children:[],insertBefore(node,next){
    const list = this.children;
    list.splice(list.indexOf(node),1);
    list.splice(list.indexOf(next),0,node);
  }};
  const el = (localName,textContent,style,parentNode=body)=>{
    const node = {localName,textContent,parentNode,children:[],
      setAttribute(key,value){this[key]=value;},
      remove(){
        const list = this.parentNode.children;
        list.splice(list.indexOf(this),1);
        this.parentNode = null;
      }};
    parentNode.children.push(node);
    return node;
  };
  const reset = ()=>body.children.slice().forEach(node=>node.remove());
  const ui = {
    body,d,en,el,t:(ko,english)=>en?english:ko,
    action:(label,click)=>Object.assign(el('button',label),{click}),
    note:text=>el('p',text)
  };
  showAccess({ui,route,index:1,pass:{active:true,detour(...args){marker.push(args);return true;}},
    ctx:{},reset,signal:controller.signal,leave:()=>controller.abort(),rows:[]});
  const item = pattern=>body.children.find(n=>pattern.test(n.textContent));
  const tap = pattern=>{
    const button = item(pattern);
    assert.ok(button,'Missing '+pattern);
    return button.click({currentTarget:button});
  };
  const select = value=>{
    const control = body.children.find(n=>n.localName==='select');
    control.value = String(value);
    control.onchange();
  };
  return {body,d,marker,item,tap,select,controller};
}

const original = globalThis.fetch;
try {
  const requests = [];
  globalThis.fetch = async url=>{
    requests.push(url);
    return new Response(readFileSync(url));
  };
  const panel = fixture(target);
  assert.equal(requests.length,0);
  await panel.tap(/국가유산 찾기/);
  assert.equal(requests.length,1);
  assert.ok(panel.item(/^코스 주변 문화 명소$/));
  assert.equal(panel.body.children.filter(n=>n['data-facility']).length,3);
  panel.select(0);
  assert.ok(panel.item(/문화 명소가 없어요/));
  panel.select(1);
  panel.tap(/^옥과5일시장/);
  assert.ok(panel.item(/옥과터미널/));
  assert.ok(panel.item(/2026-11-09/));
  const previousPin = panel.item(/^명소 위치 표시$/);
  panel.tap(/‹ 문화 명소/);
  previousPin.click({currentTarget:previousPin});
  assert.equal(panel.d.open,true);
  assert.deepEqual(panel.marker,[]);
  panel.tap(/^아산조방원미술관/);
  assert.ok(panel.item(/2026-11-25/));
  panel.tap(/명소 위치 표시/);
  assert.equal(panel.d.open,false);
  const [, , name,lat,lon] = sites.rows[sites.links[target.id][1][1]];
  assert.deepEqual(panel.marker,[[lat,lon,name]]);
  assert.equal(requests.length,1,'selection and details reuse the three stop lists');

  const english = fixture(target,true);
  await english.tap(/Find museums/);
  assert.ok(english.item(/Museums and galleries/) && english.item(/Traditional markets/));
  english.tap(/‹ Facilities/);
  assert.equal(english.body.children.find(n=>n.localName==='select').value,'1');
  const uncovered = fixture(empty,true);
  await uncovered.tap(/Find museums/);
  assert.ok(uncovered.item(/No verified cultural places/));
  uncovered.tap(/‹ Facilities/);
  assert.ok(uncovered.item(/Facilities along route/));

  // Both deliveries and the return use the same provincial response.
  const jn = REGIONS.find(r=>r.id==='jn');
  const loop = rounds(jn,routes).find(r=>r.id==='rel-q42067-321b9e462e40c14a6c0f00ec');
  const trip = fixture(loop);
  const before = requests.length;
  await trip.tap(/국가유산 찾기/);
  for (const i of [0,1,2,3,4,5,6]) {
    trip.select(i);
    assert.ok(trip.item(i>=3 && i<=5 ? /^중마시장/ : /^옥곡5일시장/));
  }
  assert.equal(requests.length,before+1);
  trip.tap(/^옥곡5일시장/);
  trip.tap(/명소 위치 표시/);
  assert.equal(trip.marker[0][2],'옥곡5일시장');

  const retry = fixture(target,true);
  globalThis.fetch = async()=>new Response('',{status:404});
  await retry.tap(/Find museums/);
  assert.ok(retry.item(/Could not load/));
  globalThis.fetch = async url=>new Response(readFileSync(url));
  await retry.tap(/^Retry$/);
  assert.ok(retry.item(/^Culture along route$/));

  for (const back of [false,true]) {
    const pane = fixture(target,true);
    let complete;
    const ready = new Promise(resolve=>{
      globalThis.fetch = (url,{signal})=>new Promise(finish=>{
        complete = ()=>finish(new Response(readFileSync(url)));
        resolve(signal);
      });
    });
    const opened = pane.tap(/Find museums/);
    const signal = await ready;
    if (back) pane.tap(/‹ Facilities/);
    else pane.controller.abort();
    assert.ok(signal.aborted);
    complete();
    await opened;
    assert.ok(!pane.item(/^Culture along route$/) && !pane.item(/Could not load/));
  }
} finally {
  globalThis.fetch = original;
}
console.log('[PASS] Optional relay culture view, details, marker, empty stop, retry and cancellation');
