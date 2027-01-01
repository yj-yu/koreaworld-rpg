import assert from 'node:assert/strict';
import {mount} from '../public/journey/fair/craft/index.js';
import {order} from '../public/journey/fair/craft/studio.js';
import {borrow, stroke} from '../public/journey/fair/craft/wheel.js';
import {schedule, initial} from '../public/journey/fair/craft/kiln.js';

class Element {
  constructor(tag) {
    this.tag = tag;
    this.attrs = {};
    this.style = {};
    this.dataset = {};
    this.children = [];
    this.classList = {add:cls => {this.className = (this.className || '') + ' ' + cls;}};
  }
  appendChild(child) { this.children.push(child); }
  setAttribute(name, value) { this.attrs[name] = String(value); }
  replaceChildren() { this.children = []; }
  set textContent(value) { this.value = value; this.replaceChildren(); }
  get textContent() { return (this.value || '') + this.children.map(c => c.textContent).join(''); }
  all() { return [this, ...this.children.flatMap(c => c.all())]; }
  contains(node) { return this.all().includes(node); }
  querySelector(selector) {
    const id = selector.match(/data-craft="([^"]+)"/)[1];
    return this.all().find(n => n.dataset.craft === id && !n.disabled);
  }
  focus() { this.used = true; }
  scrollIntoView() {}
  getBoundingClientRect() { return {left:0, right:310, top:0, height:240}; }
  setPointerCapture(id) { this.capture = id; }
}

function studio(en, level, seed) {
  const root = new Element('div');
  const ctl = new AbortController();
  const rewards = [];
  const t = (ko,eng) => en ? eng : ko;
  const opts = {root, seed, level, month:6, signal:ctl.signal, en, t, done:r => rewards.push(r)};
  mount(opts);
  const find = id => root.all().find(n => n.dataset.craft === id);
  const tap = id => {
    const n = find(id);
    assert.ok(n && !n.disabled, 'Expected playable button ' + id);
    n.onclick();
    if (en) assert.doesNotMatch(root.textContent, /[가-힣]/);
  };
  return {root, ctl, rewards, find, tap, opts};
}

function play(en, level, seed) {
  const {root, find, tap, rewards} = studio(en, level, seed);
  const {shape, request, oven} = order(seed, level, 6);
  const old = find('hint');
  assert.ok(find('undo').disabled);
  let clay = shape.start;
  let dragged = false;
  for (let i = 0; i < 10; i++) {
    const action = stroke(clay, shape.target);
    if (!action) break;
    const {from, to} = action;
    if (!dragged) {
      const art = root.all().find(n => n.tag === 'svg');
      const pointer = index => ({
        isPrimary:true, pointerId:11, button:0, clientX:154,
        clientY:214 - shape.height + shape.height * index / (clay.length - 1),
      });
      art.onpointerdown(pointer(from));
      assert.equal(art.capture, 11);
      art.onpointercancel();
      art.onpointerup(pointer(to));
      assert.ok(find('undo').disabled);
      art.onpointerdown(pointer(from));
      art.onpointerup(pointer(to));
      dragged = true;
    } else {
      tap('row-' + from);
      assert.equal(find('row-' + from).attrs['aria-pressed'], 'true');
      tap('row-' + to);
    }
    clay = borrow(clay, from, to);
  }
  assert.deepEqual(clay, shape.target);
  old.onclick();
  assert.equal(find('take'), undefined);
  tap('next');
  tap('spoon-0');
  tap('undo');
  tap('motif-2');
  assert.equal(find('motif-2').attrs['aria-pressed'], 'true');
  for (const id of request.recipes.at(-1)) tap('spoon-' + id);
  tap('next');
  tap('close');
  tap('close');
  assert.equal(find('bank'), undefined);
  tap('reset');
  for (const action of schedule(oven, initial())) tap(action);
  assert.equal(root.all().filter(n => n.tag === 'svg').length, 2);
  assert.match(find('next').textContent, /★★★/);
  tap('next');
  tap('next');
  assert.deepEqual(rewards.map(x => x.stars), [3]);
  assert.ok(rewards[0].summary.endsWith(en ? 'Mountains' : '산봉우리 무늬'));
}

function guided(en, level) {
  const {root, rewards, find, tap} = studio(en, level, 0);
  tap('hint');
  tap('reset');
  assert.equal(find('take'), undefined);
  const phases = new Set();
  for (let j = 0; j < 80 && !rewards.length; j++) {
    phases.add(root.all().find(n => n.dataset.act).dataset.act);
    tap(find('next') ? 'next' : find('take') ? 'take' : 'hint');
  }
  assert.deepEqual([...phases], ['1','2','3']);
  assert.deepEqual(rewards.map(x => x.stars), [1]);
}

const original = globalThis.document;
try {
  globalThis.document = {
    createElement:tag => new Element(tag),
    createElementNS:(ns,tag) => {
      assert.equal(ns, 'http://www.w3.org/2000/svg');
      return new Element(tag);
    },
  };
  for (const level of [1,2,3]) for (const en of [false,true]) {
    play(en, level, 0xffffffff);
    guided(en, level);
    const {root, ctl, opts, tap} = studio(en, level, 93);
    const before = root.textContent;
    ctl.abort();
    tap('hint');
    mount(opts);
    assert.equal(root.textContent, before);
  }
} finally {
  if (original === undefined) delete globalThis.document;
  else globalThis.document = original;
}
console.log('Pottery studio: 12 bilingual playthroughs, pointer cancellation, mixing and delivery verified.');
