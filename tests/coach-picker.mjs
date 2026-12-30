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

// Use the real decoder's fractional waits. A stop may receive its TAGO
// page while the player is filtering an initially estimated list.
const { summary } = await import('../public/traffic-ext/coach-real-core.js');
const service = { deps: [600, 660], grade: [0, 1], fares: new Map([[0, 12000], [1, 15000]]) };
const schedule = minute => {
  const real = summary(service, minute, ['일반', '우등']);
  return { ...route, real, fare: real.fare };
};
let selected, reads = 0;
const board = createPicker({ tr: k => k, place: k => k, pick: (_, point) => { selected = point; } });
const quotes = minute => () => { reads++; return [schedule(minute), other]; };
board.toggle(list, '', null, 599.5, 25);
const [, search, , destinations] = document.body.children.at(-1).children;
const row = destinations.children[0].children[0];
search.value = '태안';
search.oninput();
board.refresh([schedule(599.5), other], 599.5, 25);
assert.match(row.children[1].textContent, /일반.*10:00/);
for (const time of [599.51, 599.9, 600]) board.tick(time, 25, quotes(time));
assert.equal(reads, 0, 'the departure minute itself is inclusive');
board.tick(600.01, 25, quotes(600.01));
assert.match(row.children[1].textContent, /우등.*15,000.*11:00/);
assert.equal(destinations.children[0].children[0], row);
assert.equal(search.value, '태안');
assert.ok(destinations.children[1].hidden);
board.tick(650, 25, quotes(650));
assert.equal(reads, 1, 'ordinary HUD redraws do not reprice every destination');
board.tick(661, 25, quotes(661));
assert.match(row.children[1].textContent, /일반.*10:00/);
row.onclick();
assert.ok(selected.real.tomorrow);
assert.equal(selected.fare, 12000);
assert.equal(list[0], route, 'late updates leave the original list untouched');
board.tick(800, 25, quotes(800));
assert.equal(reads, 2, 'no timetable reads after closing');

const { coachQuote } = await import('../public/traffic-ext/bus-net.js');
const estimate = (min, age) => [{ ...route, fare: coachQuote(route.kind, route.km, { age, min }).n }];
board.toggle(estimate(1319, 25), '', null, 1319, 25);
const label = document.body.children.at(-1).children[3].children[0].children[0].children[1];
const daytime = label.textContent;
const refresh = (minute, age) => board.tick(minute, age, () => estimate(minute, age));
refresh(1320, 25);
assert.notEqual(label.textContent, daytime);
refresh(10, 25);
const overnight = label.textContent;
refresh(10, 12);
assert.notEqual(label.textContent, overnight);
refresh(240, 25);
assert.equal(label.textContent, daytime);
board.close();
for (const callbacks of events.values()) assert.equal(callbacks.size, 0);
console.log('[PASS] Live coach departures, overnight fares, age changes and teardown');
