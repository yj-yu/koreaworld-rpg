import assert from 'node:assert/strict';
import { mount } from '../public/journey/fair/stage/index.js';
import { produce } from '../public/journey/fair/stage/play.js';

// Keep detached controls accessible to the test so an old event can be
// delivered twice around every scene transition, including the curtain.
class Part {
  constructor(tag) {
    this.tag=tag;
    this.attributes = new Map();
    this.style = {};
    this.children = [];
    this.disabled = false;
    this.textContent = '';
  }
  appendChild(child) { this.children.push(child); }
  replaceChildren() { this.children=[]; }
  contains(other) { return other === this || this.children.some(c => c.contains(other)); }
  focus() {}
  setAttribute(k,v) { this.attributes.set(k,String(v)); }
  getAttribute(k) { return this.attributes.get(k) ?? null; }
  all() { return [this,...this.children.flatMap(c => c.all())]; }
}
globalThis.document = {createElement:tag => new Part(tag)};

function play(level,en,auto) {
  const seed = Math.imul(level,0x948ab2f)>>>0;
  const game = produce(seed,level);
  const root = new Part('main');
  const results = [];
  const ctl = new AbortController();
  mount({root,seed,level,en,t:(ko,eng)=>en?eng:ko,signal:ctl.signal,done:value=>results.push(value)});
  const find = key => root.all().find(c => c.getAttribute('data-stage-act') === key);
  const scene = () => root.all().find(c=>c.className === 'fair-show');
  const press = key => {
    const button = find(key);
    assert.ok(button,key);
    assert.equal(button.disabled,false,key);
    button.onclick();
    const current = scene();
    button.onclick();
    assert.equal(scene(),current);
    if (en) for (const c of root.all()) {
      assert.doesNotMatch(c.textContent,/[가-힣]/);
      assert.doesNotMatch(c.getAttribute('aria-label') || '',/[가-힣]/);
    }
  };
  const first = game.view().plan.pool[0];
  const original = scene();
  find('undo').onclick();
  assert.equal(scene(),original);
  press('act-'+first);
  press('undo');
  press('act-'+first);
  press('reset');
  assert.equal(find('act-'+first).getAttribute('aria-pressed'),'false');
  const previews = [];
  for (const [step,name] of ['cast','rain','cues','lights'].entries()) {
    const before = game.view();
    assert.equal(scene().getAttribute('data-scene'),name);
    assert.equal(before.scene,name);
    let moves=0;
    while (!game.view().status.clear) {
      assert.ok(++moves<=8);
      assert.equal(find('next'),undefined);
      if (step < auto) {
        press('hint');
        press('hint');
        press('apply');
        assert.ok(game.apply());
      } else {
        const tip = game.hint();
        const key = ['act-'+tip.id,'awning-'+tip.lane+'-'+tip.offset,
          'slot-'+tip.id,'mirror-'+tip.index][step];
        press(key);
        if (step === 1) assert.ok(game.move(tip.lane,tip.offset));
        else assert.ok(game.move(step === 3 ? tip.index : tip.id));
      }
    }
    previews.push(find('next').textContent);
    assert.equal(results.length,0);
    press('next');
    assert.ok(game.advance());
  }
  assert.equal(results.length,1);
  assert.equal(results[0].stars,auto===0?3:auto===2?2:1);
  assert.equal(game.view().stars,results[0].stars);
  assert.equal(/[가-힣]/.test(results[0].summary),!en);
  assert.equal(new Set(previews).size,4);
  ctl.abort();
}

for (const en of [true,false]) {
  for (const level of [1,2,3]) for (const auto of [0,2,4]) play(level,en,auto);
}

const root = new Part('main'), ctl = new AbortController();
const options = {root,seed:7,level:1,en:false,t:a=>a,signal:ctl.signal,done:()=>assert.fail()};
mount(options);
const old = root.children.slice();
ctl.abort();
for (const el of root.all()) el.onclick?.();
mount(options);
assert.deepEqual(root.children,old);
console.log('Stage keyboard and touch control paths, ratings and stale events: 18 runs');
