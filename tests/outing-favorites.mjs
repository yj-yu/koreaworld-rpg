import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {encode,decode,validate} from '../public/journey/save-code.js';
import {connect} from '../public/journey/regional-pass/index.js';
import {bookmarks} from '../public/journey/regional-pass/planner.js';
import {outingKey} from '../public/journey/regional-pass/outings-ui.js';
import {provinces,unpack} from '../public/journey/regional-pass/outings-data.js';

const root = new URL('../public/journey/regional-pass/outings/',import.meta.url);
const ids = [], towns = new Set(), keys = new Set();
let links = 0;
for (const {id} of provinces) {
  const {routes} = unpack(id,JSON.parse(readFileSync(new URL(id+'.json',root))));
  for (const r of routes) {
    const key = outingKey(id,r.id);
    assert.match(key,/^outing-[a-z]{2}-[a-z0-9-]+$/);
    assert(!keys.has(key));
    keys.add(key);
    assert.equal(outingKey(id==='gw'?'gb':'gw',r.id),null);
    assert.equal(outingKey(id,r.id+'/x'),null);
    ids.push(r.id);
    for (const town of r.towns) towns.add(id+'/'+town);
    if (r.towns.length===2) links++;
  }
}
assert.equal(towns.size,153);
assert(ids.length>=461 && links>=113);
assert(!ids.some(id=>keys.has(id)));
for (const id of [null,12,'../gw','gw-/etc','zz-unlisted','gw-'+('a'.repeat(60))]) {
  assert.equal(outingKey('gw',id),null);
}

// Existing SWJ1 clients accept these IDs and retain them when toggling
// ordinary favorites. A full save never evicts an older entry on add.
const legacy = 'legacy-journey';
const all = [...keys];
for (let i=0;i<all.length;i+=99) {
  const saved = {passFavorites:[legacy,...all.slice(i,i+99)]};
  const {data,dropped} = await decode(await encode(saved,{compress:false}));
  assert.deepEqual(dropped,[]);
  assert.deepEqual(data,saved);
  const book = bookmarks({saved:data,save(){}});
  if (book.favorites.size===100) assert.equal(book.toggle('new-legacy'),false);
  assert(book.toggle(legacy));
  assert.deepEqual(data.passFavorites,saved.passFavorites.slice(1));
}
const full = Array.from({length:100},(_,i)=>'legacy-'+i);
const stale = 'outing-jn-retired';
const link = 'outing-jn-boseong-jangheung-link';
assert(keys.has(link) && !keys.has(stale));
for (const value of [null,123,{},[null],['../bad'],['constructor'],['toString'],
                     ['prototype'],[link,link],[...full,link]]) {
  const saved = {passFavorites:value};
  assert.throws(()=>validate(saved));
  const book = bookmarks({saved,save(){ assert.fail('unexpected save'); }});
  assert.equal(book.current(),false);
}

function element(tag) {
  return {
    tag,style:{},children:[],events:{},attrs:{},
    append(...nodes) { this.children.push(...nodes); },
    replaceChildren() { this.children.length = 0; },
    cloneNode() { return element(tag); },
    after(node) { this.next = node; },
    setAttribute(k,v) { this.attrs[k] = v; },
    focus() {}, remove() {},
    addEventListener(k,fn) { this.events[k] = fn; },
    showModal() { this.open = true; },
    close() { this.open = false; this.events.close(); },
  };
}
const before = {document:globalThis.document,window:globalThis.window,fetch:globalThis.fetch};
let calls = 0, writes = 0, d;
const walk = n=>[n,...n.children.flatMap(walk)];
const nodes = ()=>walk(d);
const get = pattern=>nodes().find(n=>n.tag==='button' && pattern.test(n.textContent));
const boxes = ()=>nodes().filter(n=>n.type==='checkbox');
const filter = (input,checked)=>{input.checked=checked;input.onchange();};
const choose = pattern=>{
  const button = get(pattern);
  assert(button && !button.disabled,'Missing button '+pattern);
  return button.onclick();
};
const name = /Boseong.*Jangheung/;
async function open(saved) {
  const n = calls;
  const game = await connect({saved,save:()=>writes++,english:()=>true,map:()=>null,toXZ:(x,z)=>[x,z]});
  game.open();
  d = document.body.children.at(-1);
  await choose(/^District outings/);
  assert.equal(calls,n);
  await choose(/^Jeonnam$/);
  assert.equal(calls,n+1);
  return game;
}

try {
  globalThis.document = {body:element('body'),createElement:element};
  globalThis.window = {};
  globalThis.fetch = async url=>{
    calls++;
    assert.equal(url.href,new URL('jn.json',root).href);
    return new Response(readFileSync(url));
  };
  const saved = {passFavorites:[legacy,stale,'outing-gw-retired'],passStamps:['old-stamp']};
  const game = await open(saved);
  assert.equal(boxes().length,1);
  const detached = get(name);
  choose(name);
  assert(!get(/Plan onward/));
  const start = get(/^Start on map$/);
  const favorite = get(/Add favorite/);
  favorite.onclick();
  assert.equal(favorite.attrs['aria-pressed'],'true');
  assert.equal(writes,1);
  assert.deepEqual(saved.passFavorites,[legacy,stale,'outing-gw-retired',link]);
  choose(/^‹ District outings/);
  favorite.onclick();
  detached.onclick();
  start.onclick();
  assert.equal(saved.passTrip,undefined);
  assert(d.open);
  assert.equal(writes,1);
  assert(get(/^★ Boseong.*Jangheung/));
  assert(nodes().some(n=>n.textContent==='Favorites only 1'));
  filter(boxes()[1],true);
  assert(!get(/^Next/));
  const search = nodes().find(n=>n.type==='search');
  search.value = 'Boseong Library';
  search.oninput();
  assert(get(name));
  const theme = nodes().find(n=>n.tag==='select');
  theme.value = 'market';
  theme.onchange();
  assert(!get(name));
  choose(/^Clear filters$/);
  assert(!boxes()[1].checked);
  assert(get(name));
  assert.equal(calls,1);
  game.dispose();
  favorite.onclick();
  assert.equal(writes,1);

  const restored = (await decode(await encode(saved))).data;
  restored.passOutings = [link.slice('outing-'.length)];
  const reopened = await open(restored);
  filter(boxes()[1],true);
  filter(boxes()[0],true);
  assert(!get(name));
  filter(boxes()[0],false);
  choose(/^District stamps/);
  choose(/^Boseong /);
  assert(boxes()[1].checked && get(name));
  choose(name);
  choose(/Remove favorite/);
  choose(/^‹ District outings/);
  assert(!get(name));
  assert.deepEqual(restored.passFavorites,[legacy,stale,'outing-gw-retired']);
  assert.deepEqual(restored.passStamps,['old-stamp']);
  assert.deepEqual(restored.passOutings,['jn-boseong-jangheung-link']);
  assert.equal(restored.passTrip,undefined);
  choose(/^Clear filters$/);
  assert(get(name));
  reopened.dispose();

  for (const previous of [full,[legacy,null],['constructor'],[...full,'extra'],[legacy]]) {
    const record = {passFavorites:[...previous]};
    const prior = writes;
    const view = await open(record);
    choose(name);
    if (previous.length===1 && previous[0]===legacy) record.passFavorites.push('external-change');
    const snapshot = [...record.passFavorites];
    const control = get(/Add favorite/);
    control.onclick();
    assert(control.disabled);
    assert.equal(control.next.attrs.role,'status');
    assert.equal(control.next.textContent,previous===full?'Save up to 100 favorites':
      'Could not verify your saved favorites. No changes made.');
    assert.equal(writes,prior);
    assert.deepEqual(record.passFavorites,snapshot);
    view.dispose();
  }
  // Other categories write to the same list. A stale detail must not
  // erase a district favorite added after opening the route.
  const record = {passFavorites:[legacy]};
  const view = await connect({saved:record,save:()=>writes++,english:()=>true,map:()=>null});
  view.open();
  d = document.body.children.at(-1);
  await choose(/^Market deliveries/);
  nodes().find(n=>n.attrs['data-route']).onclick();
  record.passFavorites.push(link);
  choose(/Add favorite/);
  assert.deepEqual(record.passFavorites,[legacy,link]);
  view.dispose();
  assert.equal(writes,2);
  console.log({outings:keys.size,towns:towns.size,links,writes,calls});
} finally {
  Object.assign(globalThis,before);
}
