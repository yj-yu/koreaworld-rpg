import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { REGIONS } from '../public/journey/regional-pass/relay/directory.js';
import { orderPack, packProgress, recommend, serviceRecord } from '../public/journey/regional-pass/relay/dispatch.js';
import { validate } from '../public/journey/regional-pass/relay/packs.js';
import { openDesk } from '../public/journey/regional-pass/relay/sheet.js';

// Compare complete, paginated province listings against the bounded selector.
// Exercise mixed completion, a missing player position and repeated pickup cells.
for (const region of REGIONS) {
  const url = new URL('../public/journey/regional-pass/relay/packs/'+region.id+'.json', import.meta.url);
  const routes = Object.freeze(JSON.parse(readFileSync(url, 'utf8')));
  assert.ok(validate(region,routes));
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
const file = new URL('../public/journey/regional-pass/relay/packs/'+province.id+'.json',import.meta.url);
const pack = JSON.parse(readFileSync(file,'utf8'));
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
console.log('Verified delivery listings and filtering for',REGIONS.length,'provinces');
