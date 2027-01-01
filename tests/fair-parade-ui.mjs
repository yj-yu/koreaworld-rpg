import assert from 'node:assert/strict';
import {mount} from '../public/journey/fair/parade/index.js';
import {commission} from '../public/journey/fair/parade/procession.js';
import {shortest, depart} from '../public/journey/fair/parade/streets.js';
import {repairs} from '../public/journey/fair/parade/bands.js';

class Node {
  constructor(tag) {
    this.tag = tag;
    this.dataset = {};
    this.attributes = {};
    this.style = {setProperty:(k,v) => {this.style[k] = v;}};
    this.children = [];
  }
  appendChild(node) { this.children.push(node); }
  contains(node) { return this === node || this.children.some(c => c.contains(node)); }
  replaceChildren() { this.children = []; }
  addEventListener(name, fn) { this[name] = fn; }
  setAttribute(name, value) { this.attributes[name] = value; }
  set textContent(value) { this.value = value; this.replaceChildren(); }
  get textContent() { return (this.value ?? '') + this.children.map(node => node.textContent).join(''); }
  all() { return [this, ...this.children.flatMap(child => child.all())]; }
  querySelector(sel) {
    const key = sel.match(/data-parade="([^"]+)"/)?.[1];
    const root = key ? this : this.all().find(n => n.className === sel.split(' ')[0].slice(1));
    return root?.all().find(n => n.tag === 'button' && !n.disabled && (!key || n.dataset.parade === key));
  }
  focus() { this.focused = true; }
  scrollIntoView() {}
}

function open(en, level, seed) {
  const root = new Node('div');
  const ctl = new AbortController();
  const rewards = [];
  const t = (ko,english) => en ? english : ko;
  const options = {root, seed, level, en, t, month:7, signal:ctl.signal, done:value => rewards.push(value)};
  mount(options);
  const find = key => root.all().find(n => n.dataset.parade === key);
  function hit(key) {
    const button = find(key);
    assert.ok(button && !button.disabled, 'Missing parade control ' + key);
    button.onclick();
    if (en) assert.doesNotMatch(root.textContent, /[가-힣]/);
  }
  return {root, ctl, rewards, options, hit, find};
}

function perfect(en, level, seed) {
  const {root, hit, find, rewards} = open(en, level, seed);
  const {design, train, map} = commission(seed, level, 7);
  const stale = find('hint');
  assert.ok(find('undo').disabled);
  hit('shift-0-1');
  assert.equal(find('undo').disabled, false);
  hit('undo');
  stale.onclick();
  assert.equal(find('take'), undefined);
  for (const {row, turn} of repairs(design, design.offset)) hit('shift-' + row + '-' + turn);
  hit('next');
  hit('pick-' + train.order[0]);
  hit('slot-0');
  train.order.forEach(id => hit('pick-' + id));
  hit('next');
  let last = map.start;
  const keys = new Map([[1,'ArrowRight'],[-1,'ArrowLeft'],[map.size,'ArrowDown'],[-map.size,'ArrowUp']]);
  const panel = root.children[0];
  for (const step of shortest(map, depart(map))) {
    const key = keys.get(step.tile - last);
    const block = find('block-' + step.tile);
    assert.ok(!block.disabled && block.attributes['aria-label']);
    let caught = false;
    panel.keydown({key, repeat:true, preventDefault() { caught = true; }});
    assert.equal(caught, true);
    assert.equal(block, find('block-' + step.tile));
    if (en) panel.keydown({key, preventDefault() {}});
    else hit('block-' + step.tile);
    if (!find('next')) assert.equal(find('block-' + step.tile).attributes['aria-current'], 'location');
    last = step.tile;
  }
  hit('next');
  find('next').onclick();
  assert.deepEqual(rewards.map(r => r.stars), [3]);
  assert.ok(rewards[0].summary.includes(String(map.target)));
  if (en) assert.doesNotMatch(rewards[0].summary, /[가-힣]/);
}

function assisted(en, level, seed) {
  const {root, hit, find, rewards, ctl, options} = open(en, level, seed);
  hit('hint');
  hit('restart');
  assert.equal(find('take'), undefined);
  const seen = new Set();
  for (let i = 0; i < 160 && !rewards.length; i++) {
    const act = root.all().find(n => n.dataset.act).dataset.act;
    seen.add(act);
    hit(find('next') ? 'next' : find('take') ? 'take' : 'hint');
  }
  assert.deepEqual([...seen], ['1', '2', '3']);
  assert.deepEqual(rewards.map(r => r.stars), [1]);
  ctl.abort();
  const fresh = new Node('div');
  mount({...options, root:fresh});
  assert.equal(fresh.children.length, 0);
}

const prior = globalThis.document;
try {
  globalThis.document = {createElement:tag => new Node(tag)};
  for (const en of [false, true]) for (const level of [1, 2, 3]) {
    perfect(en, level, 0xffffffff);
    assisted(en, level, 0);
    const {root, find, ctl} = open(en, level, 3);
    const before = root.textContent;
    ctl.abort();
    find('hint').onclick();
    assert.equal(root.textContent, before);
  }
} finally {
  if (prior === undefined) delete globalThis.document;
  else globalThis.document = prior;
}
console.log('Lantern parade in both languages and three difficulties: touch, arrows, hints, retry and cancellation.');
