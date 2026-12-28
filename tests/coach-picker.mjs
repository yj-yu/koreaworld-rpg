import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createPicker} from '../public/traffic-ext/coach-picker.js';
import {decode,tagPlaces} from '../public/traffic-ext/bus-terminals-core.js';

const terminals=decode(JSON.parse(readFileSync('public/data/bus-terminals/chungnam.json')),'충남');
const route={name:'태안',kind:'intercity',fare:12000,km:140,x:-59566,z:90821};
const other={name:'천안',kind:'intercity',fare:8000,km:90,x:0,z:0};
const list=[route,other];
const tagged=tagPlaces(list,terminals);
assert.ok(tagged[0].words.includes('태안시외버스터미널'));

class Element {
  value='';
  children=[];
  attrs={};
  hidden=false;
  append(...items) { this.children.push(...items); }
  setAttribute(k,v) { this.attrs[k]=String(v); }
  remove() { this.removed=true; }
}
const events=new Map();
globalThis.document={head:new Element(),body:new Element(),
  createElement:()=>new Element(),getElementById:id=>document.head.children.find(e=>e.id===id)};
globalThis.addEventListener=(key,fn)=>{
  if(!events.has(key)) events.set(key,new Set());
  events.get(key).add(fn);
};
globalThis.removeEventListener=(key,fn)=>events.get(key)?.delete(fn);
const picks=[];
let translations=0;
const picker=createPicker({
  tr:key=>key,
  place:name=>{
    translations++;
    return name.includes('태안시외버스터미널')?'Taean Intercity Bus Terminal':name;
  },
  pick:name=>picks.push(name)
});
picker.toggle(list,other.name);
const dialog=document.body.children.at(-1);
const [,input,none,ul]=dialog.children;
const [taean,cheonan]=ul.children;
const button=taean.children[0];
const fare=button.children[1].textContent;
function query(text) {
  input.value=text;
  input.oninput();
}
query('태안시외버스터미널');
assert.equal(none.hidden,false);
assert.ok(taean.hidden && cheonan.hidden);
picker.refresh([...tagged].reverse());
assert.ok(taean.hidden,'ignore results for a different list');
picker.refresh([{...tagged[0],z:0},other]);
assert.ok(taean.hidden,'same name at a different terminal');
picker.refresh([{...tagged[0],fare:15000},other]);
assert.equal(input.value,'태안시외버스터미널');
assert.ok(none.hidden && !taean.hidden && cheonan.hidden);
assert.equal(taean.children[0],button);
assert.equal(button.children[1].textContent,fare);
assert.equal(cheonan.children[0].attrs['aria-pressed'],'true');
const translated=translations;
picker.refresh(tagged);
assert.equal(translations,translated,'identical updates do not translate the list again');
query(' INTERCITY bus ');
assert.ok(!taean.hidden && cheonan.hidden);
picker.refresh(list);
assert.ok(!none.hidden && taean.hidden);
picker.refresh(tagged);
button.onclick();
assert.deepEqual(picks,['태안']);
assert.ok(!picker.open && dialog.removed);

// A delayed outside-click listener from the old picker must not close a new one.
picker.toggle(list,route.name);
await new Promise(resolve=>setTimeout(resolve,5));
assert.equal(events.get('pointerdown').size,1);
document.body.children.at(-1).children[3].children[0].children[0].onclick();
assert.deepEqual(picks,['태안','']);
picker.refresh(tagged);
assert.ok(!picker.open);
for(const callbacks of events.values()) assert.equal(callbacks.size,0);
console.log('[PASS] Late coach aliases, active query, stale list, fare, selection and repeat opening');
