// Exercise the real shop action through the age boundary, with the shop open.
import { xz as toXZ } from '../../public/visit/places.js';
import assert from 'node:assert/strict';
import { createCityInteract } from '../../public/interact/city-interact.js';

export async function checkShopAge(J, sk, name, message) {
  const old = new Map(['window','document','fetch','__game'].map(k => [k, Object.getOwnPropertyDescriptor(globalThis,k)]));
  const now = Date.now;
  try {
    Date.now = () => Date.UTC(2026, 11, 16, 5);
    globalThis.window = globalThis;
    globalThis.__game = {hour:14, weekday:3};
    globalThis.fetch = async () => ({json:async () => J});
    for (const age of [12,18,19]) {
      const nodes = [];
      function element() {
        const el = {
          style: {}, children: [], classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, setAttribute(key, value) { this[key] = value; },
          appendChild(e) {
            if (e.parentNode) e.parentNode.children = e.parentNode.children.filter(c => c !== e);
            e.parentNode = this;
            this.children.push(e);
          },
          append(...items) { for (const item of items) this.appendChild(item); },
        };
        nodes.push(el);
        return el;
      }
      globalThis.document = {baseURI:new URL('../../public/', import.meta.url).href,
        createElement:element, head:element(), body:element()};
      const game = globalThis.__game;
      game.sites = null;
      const ci = await createCityInteract({
        toXZ, st:{mode:'walk',pos:{x:0,z:0}}, npc:()=>({life:{n:{age}}}), toLL:()=>[37.5,127],
        quests:async()=>({stats:()=>({won:100000})})
      });
      // Let the lazy site registry attach before the test restores window.
      await import('../../public/sites/index.js');
      assert.ok(game.sites?.list.length, 'nearby sites registered with map coordinates');
      await ci.run({kind:'shop',sk,name,icon:'+',x:0,z:0,cat:1});
      const rows = nodes.filter(el=>el.className==='ci-row').map(el=>el.children[0].textContent);
      assert.ok(nodes.some(el=>el.className==='ci-hd' && el.children[0].textContent==='+ '+name));
      assert.ok(nodes.some(el=>el.className==='ci-info' && el.textContent===J.t.naver), 'shop info remains available');
      assert.equal(nodes.some(el=>el.className==='ci-sub' && el.textContent===message), age<19, sk+' notice');
      const expected = age < 19 ? [] : J.menu[sk].map(([item]) => item);
      if (age >= 19 && sk === 'stay') expected.push('객실 예약과 입퇴실');
      assert.deepEqual(rows, expected, sk+' age '+age);
    }
  } finally {
    Date.now = now;
    for (const [k,desc] of old) if (desc) Object.defineProperty(globalThis,k,desc); else delete globalThis[k];
  }
}
