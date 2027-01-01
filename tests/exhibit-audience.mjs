import assert from 'node:assert/strict';
import {mount} from '../public/journey/exhibit/audience.js';
import {advice,analyse,clock,evaluate,planOpening,visitor} from '../public/journey/exhibit/attendance.js';

// Keep detached nodes callable to exercise queued taps during a redraw.
function open(seed, level, en, saved = null) {
  const controller = new AbortController();
  const done = [], saves = [];
  const t = (ko,english) => en ? english : ko;
  function el(tag,parent,text='',className='') {
    const node = {
      tag,className,style:{},children:[],
      setAttribute(k,v) { this[k] = v; },
      replaceChildren() { this.children = []; },
      set textContent(value) { this.text = value; this.replaceChildren(); },
      get textContent() { return this.text + this.children.map(c => c.textContent).join(' '); },
    };
    node.textContent = text;
    if (parent) parent.children.push(node);
    return node;
  }
  const button = (parent,label,click) => Object.assign(el('button',parent,label),{click});
  const root = el('section');
  const items = en ? ['Crown','Jar','Bowl'] : ['왕관','항아리','그릇'];
  mount({seed,level,en,saved,root,t,el,button,items,signal:controller.signal,
    done:outcome => { done.push(outcome); controller.abort(); },
    save:value => saves.push(value)});
  const job = planOpening(seed,level);
  function tree(n) { return [n,...n.children.flatMap(tree)]; }
  const nodes = () => tree(root);
  const buttons = () => nodes().filter(n => n.tag === 'button');
  function get(text) {
    const found = buttons().find(b => b.textContent === text);
    assert(found, 'Missing '+text);
    return found.click;
  }
  const name = i => visitor(job[i].id,en).name;
  const guide = i => get(t('다음 팀으로','Guide next') + ' / ' + name(i));
  const finish = () => buttons().find(b => b.className === 'ex-primary');
  const statuses = () => nodes().filter(n => n.role === 'status').map(n => n.textContent);
  const cards = () => nodes().filter(n => n.tag === 'article');
  const check = order => {
    const run = evaluate(job,order);
    assert(statuses()[0].includes(order.length + '/' + job.length));
    assert(statuses()[0].includes(clock(run.time)));
    assert(statuses()[0].includes(clock(analyse(job).best)));
    assert.equal(cards().length,job.length-order.length);
    for (const {index,start,end} of run.trace) {
      assert(root.textContent.includes(clock(start) + ' ~ ' + clock(end) + '  ' + name(index)));
    }
    assert.equal(!!finish(), run.complete && !run.missed);
    if (en) assert.doesNotMatch(root.textContent,/[가-힣]/);
  };
  for (const [i,group] of job.entries()) {
    if (!cards().some(card => card.textContent.includes(name(i)))) continue;
    const card = cards().find(c => c.textContent.includes(name(i))).textContent;
    assert(card.includes(visitor(group.id,en).purpose));
    assert(card.includes(group.works.map(w => items[w]).join(' → ')));
    assert(card.includes(clock(group.arrival)) && card.includes(clock(group.deadline)));
  }
  return {root,job,name,t,check,get,finish,statuses,guide,saves,done,close:() => controller.abort()};
}

for (const en of [false,true]) for (const level of [1,2,3]) {
  const seed = 664;
  const page = open(seed,level,en,{order:[0,0],help:true});
  const {job,t} = page;
  const {order} = analyse(job);
  page.check([]);
  const first = page.guide(order[0]);
  first();
  first();
  page.check(order.slice(0,1));
  assert.deepEqual(page.saves,[{order:order.slice(0,1),help:false}]);
  const stale = page.guide(order[1]);
  page.close();
  stale();
  assert.equal(page.saves.length,1);
  const resumed = open(seed,level,!en,page.saves[0]);
  resumed.check(order.slice(0,1));
  for (const [i,index] of order.entries()) {
    if (i) resumed.guide(index)();
    resumed.check(order.slice(0,i+1));
  }
  assert.deepEqual(page.saves[0].order,order.slice(0,1));
  assert.deepEqual(resumed.done,[]);
  assert.match(resumed.finish().textContent,/★★★$/);
  resumed.finish().click();
  assert.deepEqual(resumed.done,[{stars:3}]);

  const bad = order.slice().reverse();
  assert(evaluate(job,bad).missed);
  const retry = open(seed,level,en);
  for (const i of bad) retry.guide(i)();
  retry.check(bad);
  assert(retry.root.textContent.includes(t('지각','Late by')));
  const hint = t('힌트 보기','Show hint');
  retry.get(hint)();
  const tip = advice(job,bad);
  assert(tip.undo);
  assert(retry.statuses()[1].endsWith('/ ' + tip.undo));
  for (let i=0;i<tip.undo;i++) retry.get(t('한 팀 취소','Undo last'))();
  retry.get(hint)();
  assert(retry.statuses()[1].includes(retry.name(tip.next)));
  retry.guide(tip.next)();
  retry.get(t('다시 배치','Clear order'))();
  retry.check([]);
  assert.deepEqual(retry.saves.at(-1),{order:[],help:true});
  assert.deepEqual(retry.saves[0].order,bad.slice(0,1));
  const helped = open(seed,level,en,retry.saves.at(-1));
  for (const i of order) helped.guide(i)();
  const old = helped.finish().click;
  helped.get(t('한 팀 취소','Undo last'))();
  old();
  assert.deepEqual(helped.done,[]);
  helped.guide(order.at(-1))();
  helped.finish().click();
  assert.deepEqual(helped.done,[{stars:2}]);
}

// Find a valid slower order independently of the shuffled profile indices.
let slower;
for (let seed=0;seed<512 && !slower;seed++) {
  const job = planOpening(seed,1);
  for (const i of job.keys()) {
    const option = analyse(job,[i]);
    if (option.count && option.best > analyse(job).best) slower = {seed,order:option.order};
  }
}
assert(slower);
for (const help of [false,true]) {
  const page = open(slower.seed,1,true,{order:slower.order,help});
  page.check(slower.order);
  page.finish().click();
  assert.deepEqual(page.done,[{stars:help ? 1 : 2}]);
}
console.log('Opening UI: bilingual cards, timed tours, hints, undo, resume, stars and detached controls verified.');
