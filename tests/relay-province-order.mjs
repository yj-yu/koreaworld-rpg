import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { REGIONS } from '../public/journey/regional-pass/relay/directory.js';
import { orderPack, packProgress, recommend, serviceRecord } from '../public/journey/regional-pass/relay/dispatch.js';
import { validate } from '../public/journey/regional-pass/relay/packs.js';
import { deliveryCount, rounds } from '../public/journey/regional-pass/relay/rounds.js';
import { openDesk } from '../public/journey/regional-pass/relay/sheet.js';

// Compare complete, paginated province listings against the bounded selector.
// Exercise mixed completion, a missing player position and repeated pickup cells.
const listings = new Map();
for (const region of REGIONS) {
  const url = new URL('../public/journey/regional-pass/relay/packs/'+region.id+'.json', import.meta.url);
  const direct = Object.freeze(JSON.parse(readFileSync(url, 'utf8')));
  assert.ok(validate(region,direct));
  // The province desk also lists the rounds made from these deliveries.
  const routes = Object.freeze([...direct,...rounds(region,direct)]);
  assert.equal(routes.length,deliveryCount(region));
  listings.set(region,routes);
  const partial = routes.filter((_,i)=>i%3===0).map(r=>r.id);
  for (const done of [new Set(), new Set(partial), new Set(routes.map(r=>r.id))]) {
    const { completed, total, km } = serviceRecord(routes,done);
    assert.deepEqual(packProgress(routes,done),{ completed, total, km });
    const unfinished = routes.filter(r=>!done.has(r.id));
    for (const mode of ['near','short','daily']) {
      for (const origin of [null,[35.17,128.1]]) {
        const options = {done, mode, origin, day:'2026-12-28', limit:routes.length};
        const list = orderPack(routes,options);
        assert.deepEqual(list,recommend(routes,options),region.id+' '+mode);
        assert.equal(list.length,routes.length);
        assert.deepEqual(list.slice(0,total-completed),orderPack(unfinished,options),
          region.id+' unfinished prefix in '+mode);
      }
    }
  }
}

// Exercise the actual page controls at the boundary between fresh and
// completed routes. Seven fresh deliveries leave one on the second page.
const province = REGIONS.find(r=>r.count>12);
const pack = listings.get(province);
const controls = [];
function el(tag,text) {
  const item = { tag, text, value:'', replaceChildren(){}, setAttribute(k,v){ this[k]=v; } };
  controls.push(item);
  return item;
}
function button(text,click) {
  return Object.assign(el('button',text),{click});
}
const ui = {
  t:(ko,en)=>en, en:true, d:{open:true}, el, button, action:button, note:text=>el('p',text),
};
const click = prefix=>controls.find(c=>c.tag==='button' && c.text.startsWith(prefix)).click();
const visible = ()=>controls.filter(c=>c['data-mail']).map(c=>c['data-mail']);
for (const left of [7,0]) {
  const passMail = pack.slice(left).map(r=>r.id);
  openDesk({
    ui, ctx:{saved:{passMail}}, reset(){ controls.length=0; },
    loads:{cancel(){}, begin:()=>new AbortController().signal},
  });
  await click(province.en+'  -');
  const firstPage = visible();
  click('Next');
  click('Unfinished only');
  assert.equal(visible().length,Math.min(left,6));
  if (left) {
    assert.deepEqual(visible(),firstPage);
    click('Next');
    assert.equal(visible().length,1);
    assert.ok(!passMail.includes(visible()[0]));
    assert.ok(!controls.some(c=>c.text.startsWith('Next')));
    click('‹ Previous');
    assert.deepEqual(visible(),firstPage);
  } else {
    assert.ok(controls.some(c=>c.text==='All deliveries here are complete'));
  }
  click('Unfinished only');
  assert.deepEqual(visible(),firstPage);
}
// A delivery can finish while a player chooses a province or inspects a
// route. Progress replaces passMail with a new array after each first stamp.
const all = REGIONS.flatMap(region=>listings.get(region));
assert.equal(all.filter(route=>!route.round).length,726);
// 264 rounds within one county and 94 that link two counties (relay-rounds.mjs).
assert.equal(all.filter(route=>route.round).length,264+94);
const national = all.map(route=>route.id);
assert.equal(new Set(national).size,national.length);
const saved = {};
let reads = 0, mail = national.filter(id=>!pack.some(row=>row.id===id));
Object.defineProperty(saved,'passMail',{get(){reads++;return mail;}});
openDesk({
  ui, ctx:{saved}, pass:{active:null}, reset(){ controls.length=0; },
  loads:{cancel(){}, begin:()=>new AbortController().signal},
});
assert.equal(reads,0,'the province picker needs no stamp index');
mail = [...mail,pack[0].id];
await click(province.en+'  -');
assert.ok(controls.some(c=>c.text.startsWith('Delivered 1 / '+pack.length)));
const first = visible()[0];
controls.find(c=>c['data-mail']===first).click();
mail = [...mail,first];
click('‹ Delivery routes');
assert.ok(controls.some(c=>c.text.startsWith('Delivered 2 / '+pack.length)));
click('Unfinished only');
assert.ok(!visible().includes(first));
mail = national;
click('Unfinished only');
assert.ok(controls.some(c=>c.text.startsWith('Delivered '+pack.length+' / '+pack.length)));
assert.equal(visible().length,6);
assert.ok(controls.filter(c=>c['data-mail']).every(c=>c.text.startsWith('✓')));
console.log('Verified delivery listings and filtering for',REGIONS.length,'provinces');
