import assert from 'node:assert/strict';
import { showSites } from '../public/journey/district-sites.js';
import { showDistrictSites } from '../public/journey/district-tour-core.js';
import { siteFile } from '../public/journey/district-sites-data.js';

// No browser, geolocation, marker or save callbacks in the facility dialog.
class Node {
  constructor(tag) { this.tag = tag; this.children = []; this.textContent = ''; this.value = ''; }
  appendChild(el) { this.children.push(el); el.parent = this; }
  setAttribute(k,v) { this[k]=v; }
  get lastElementChild() { return this.children.at(-1); }
  showModal() { this.open=true; }
  close() { this.open=false; this.onclose(); }
  replaceChildren() { this.children=[]; }
  remove() { this.parent.children=this.parent.children.filter(x=>x!==this); }
  all(tag) { return [...(this.tag===tag?[this]:[]), ...this.children.flatMap(n=>n.all(tag))]; }
  text() { return this.textContent + this.children.map(n=>n.text()).join(' '); }
}

const body = new Node('body');
const turn = () => new Promise(resolve=>setImmediate(resolve));
const route = {
  id:'district:walk:강원 고성군',
  stops:[{name:'One',x:38,z:128},{name:'Two',x:38.1,z:128}]
};
const data = {
  v:1, host:'강원 고성군',
  walks:[['One',38,128,[[0,'Parking A',87,1]]],['Two',38.1,128,[]]]
};
const snapshot = JSON.stringify(route);
const project = (lat,lon)=>[lat,lon];
const original = {window:globalThis.window,document:globalThis.document,fetch:globalThis.fetch};
try {
  globalThis.document={body,createElement:tag=>new Node(tag),getElementById:id=>body.children.find(c=>c.id===id)};
  globalThis.window={};
  const parent={open:true,contains:()=>false},stale={closest:()=>parent};
  await showDistrictSites(stale,route,project,{});
  assert.equal(body.children.length,0);
  for (const en of [false,true]) {
    window.__i18n={on:en,tr:text=>text};
    let reads=0,signal;
    globalThis.fetch=async (url,options)=>{
      reads++;
      assert(url.pathname.endsWith('/'+siteFile(data.host)));
      signal=options.signal;
      return {ok:reads>1,status:reads===1?503:200,json:async()=>data};
    };
    showSites(route,project);
    await turn();
    const dialog=body.lastElementChild;
    assert.match(dialog.text(),en?/Could not load/:/불러오지 못했습니다/);
    dialog.all('button').at(-1).onclick();
    await turn();
    assert.match(dialog.text(),/Parking A/);
    assert.match(dialog.text(),en?/Northeast/:/북동쪽/);
    const [select]=dialog.all('select');
    select.value='1';
    select.onchange();
    assert.doesNotMatch(dialog.text(),/Parking A/);
    assert.match(dialog.text(),en?/No listed facilities/:/등록된 시설이 없습니다/);
    assert.equal(reads,2);
    dialog.close();
    assert(signal.aborted);
    assert.equal(body.children.length,0);
  }
  let release;
  globalThis.fetch=()=>new Promise(resolve=>{release=resolve;});
  showSites(route,project);
  const late=body.lastElementChild;
  late.close();
  release({ok:true,status:200,json:async()=>data});
  await turn();
  assert.equal(late.all('select').length,0);
  assert.equal(body.children.length,0);
  assert.equal(JSON.stringify(route),snapshot);
} finally {
  Object.assign(globalThis,original);
}
console.log('[PASS] district facilities, language, retry, switching stops, stale controls and close');
