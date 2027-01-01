// Headless document for the real city prompt and F/touch controls.
import { readFileSync } from 'node:fs';

export function nearbyDom() {
  const el = () => ({ getContext: () => null, style:{ setProperty() {} }, dataset:{}, append() {}, appendChild() {}, setAttribute() {},
    classList:{ add() {}, remove() {}, toggle() {}, contains:() => false }, matches:() => false, querySelector:() => ({style:{}}), remove() {},
    get firstChild() { return this.childNodes[0]; },
    set innerHTML(html) { this.childNodes = [{textContent: html.replace(/<[^>]*>/g,'')}]; }, click() { this.onclick(); } });
  const nodes = [], ids = { 'use-action':el(), 'use-more':el(), 'use-list':el() };
  globalThis.document = { baseURI:new URL('../../public/', import.meta.url).href, body:el(), head:el(), addEventListener() {},
    createElement() { const e = el(); nodes.push(e); return e; }, getElementById:k=>ids[k],
    querySelector:q=>nodes.find(e=>e.className === q.slice(1)) };
  Object.assign(globalThis, { window:globalThis, __god:{s:{},sv(){}}, addEventListener(){}, requestAnimationFrame(){},
    fetch:async url=>new Response(readFileSync(url)) });
  return ids;
}
