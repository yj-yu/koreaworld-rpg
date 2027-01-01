import assert from 'node:assert/strict';
import {mount} from '../public/journey/exhibit/transit.js';
import {manifest} from '../public/journey/exhibit/transit-core.js';

// Keep stale buttons callable so a queued touch after rerender, departure
// or handover cannot add the same venue twice or finish another stage.
function view(en, level) {
  const doc = {createElementNS(ns, tag) {
    assert.equal(ns, 'http://www.w3.org/2000/svg');
    return element(tag);
  }};
  function element(tag, textContent = '') {
    return {
      tag, textContent, ownerDocument: doc, style: {}, children: [],
      classList: new Set(),
      setAttribute(k,v) { this[k] = v; },
      append(child) { this.children.push(child); },
      replaceChildren() { this.children = []; },
      focus() { this.focused = true; },
    };
  }
  const root = element('main');
  function el(tag,parent,text) {
    const node = element(tag,text);
    parent.append(node);
    return node;
  }
  function button(parent,text,click) {
    const node = el('button',parent,text);
    node.click = click;
    return node;
  }
  function all(node = root) {
    return node.children.flatMap(c => [c, ...all(c)]);
  }
  function find(text) {
    const result = all().find(n => n.tag === 'button' && n.textContent.startsWith(text));
    assert.ok(result, text);
    return result.click;
  }
  const controller = new AbortController();
  const sites = Array.from({length:6}, (_,i) => ({
    id:i, en:'Site ' + i, name:'박물관 ' + i, x:i*1250, z:4200*(i%3),
  }));
  const results = [], saves = [];
  const t = (k,e) => en ? e : k;
  const ui = {
    root, en, el, button, t, level, sites, host:sites[0], seed:12, signal:controller.signal,
    items:en ? ['Vase','Portrait','Medal'] : ['도자기','초상화','메달'],
    save(state) { saves.push(JSON.parse(JSON.stringify(state))); },
    done(score) { results.push(score); },
  };
  return {ui, find, all, results, saves, controller};
}

for (const en of [false,true]) for (const level of [1,2,3]) {
  const {ui, find, all, results, saves, controller} = view(en,level);
  const job = manifest(ui), {t} = ui;
  const pick = id => find('HABCDE'[id] + ' / ');
  mount(ui);
  assert.equal(all().filter(n => n.tag === 'text').length, job.stops.length);
  assert.ok(all().some(n => n.tag === 'summary'));
  assert.ok(all().every(n => !/NaN|undefined/.test(n.textContent)));
  if (en) assert.ok(all().every(n => !/[가-힣]/.test(n.textContent)));
  if (job.art) {
    pick(job.art)();
    assert.ok(all().some(n => n.textContent.includes(t('상자보다','before the case'))));
    find(t('한 곳 취소','Undo'))();
  }
  const stale = pick(job.best.order[0]);
  stale();
  stale();
  assert.deepEqual(saves.at(-1).order,[job.best.order[0]]);
  assert.ok(all().some(n => n.focused));
  pick(job.best.order[1])();
  find(t('처음부터','Clear'))();
  assert.deepEqual(saves.at(-1).order, []);
  if (level === 3) find(t('힌트 사용','Hint'))();
  pick(job.best.order[0])();
  assert.equal(saves.at(-1).hints, level === 3 ? 1 : 0);
  mount({...ui, saved:saves.at(-1)});
  for (const id of job.best.order.slice(1)) pick(id)();
  assert.equal(results.length,0);
  const finish = find(t('전시품 인계','Hand over'));
  finish();
  finish();
  assert.deepEqual(results,[{stars:level === 3 ? 2 : 3}]);
  mount(ui);
  const afterExit = pick(1);
  const length = saves.length;
  controller.abort();
  afterExit();
  assert.equal(saves.length, length);
}
console.log('Exhibit delivery UI, resume, keyboard focus and departure verified');
