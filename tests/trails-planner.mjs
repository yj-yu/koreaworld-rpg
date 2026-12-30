import assert from 'node:assert/strict';
import fs from 'node:fs';
import { mount } from '../public/journey/trails/index.js';
import { startTrip, activeTrip } from '../public/journey/trails/session.js';
import { planBook } from '../public/journey/trails/day-book.js';
import { defaults, divide } from '../public/journey/trails/day-split.js';
import { approachHints, dayGoal, dayProgress } from '../public/journey/trails/day-progress.js';
import { readRoute } from '../public/journey/trails/day-route.js';
import { readJournal, saveLeg } from '../public/journey/trails/journal.js';
import { itinerary } from '../public/journey/trails/itinerary.js';
import { survey } from '../public/journey/trails/fetch.js';

// Exercise the same lazy modules, inputs, cancellation and actor changes as
// the handset without needing a game renderer or third-party DOM dependency.
class Node {
  constructor(tag) {
    this.tag = tag;
    this.style = {};
    this.attributes = {};
    this.textContent = '';
    this.children = [];
  }
  append(...nodes) { this.children.push(...nodes); }
  setAttribute(k, v) { this.attributes[k] = String(v); }
  replaceChildren(...nodes) { this.children = nodes; }
  *all() {
    yield this;
    for (const child of this.children) if (child instanceof Node) yield* child.all();
  }
}
const root = new Node('main');
const find = (tag, label) => [...root.all()].find(n => n.tag === tag && !n.hidden &&
  (n.attributes['aria-label'] === label || n.textContent.startsWith(label)));
const click = label => {
  const node = find('button', label);
  assert.ok(node && !node.disabled, label);
  node.onclick();
};
const wait = async test => {
  for (let i = 0; i < 200; i++) {
    if (test()) return;
    await new Promise(resolve => setTimeout(resolve, 2));
  }
  assert.fail('Handset did not settle');
};
const files = [];
const data = url => JSON.parse(fs.readFileSync(url));
const rows = data(new URL('../public/data/trails/catalog.json', import.meta.url)).rows;
const first = rows.find(r => r.parts === 1 && r.group !== 'cycle' && r.length > 3000);
const storage = new Map();
let time = 1, actor = 'A', pos = first, tick, blocked = false;
const stamps = [], visits = [], notices = [], listeners = new Set();
const ctx = {
  game: {}, active: () => actor, current: () => true, position: () => pos,
  now: () => new Date(2026, 6, 9), t: x => x, mode: () => 'foot',
  track(fn) { tick = fn; return () => { tick = null; }; },
  stamp(...args) { stamps.push(args); }, arrived(...args) { visits.push(args); },
  notify(message) { notices.push(message); },
};
const prior = new Map();
function override(name, value) {
  prior.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
  Object.defineProperty(globalThis, name, { value, configurable: true });
}
override('performance', { now: () => time });
override('document', {
  hidden: false, createElement: tag => new Node(tag), createElementNS: (_, tag) => new Node(tag),
  addEventListener: (_, fn) => listeners.add(fn), removeEventListener: (_, fn) => listeners.delete(fn),
});
override('localStorage', {
  getItem: key => storage.get(key) ?? null,
  setItem(key, value) {
    if (blocked) throw Error('No space');
    storage.set(key, value);
  },
});
override('fetch', async url => {
  files.push(url.pathname);
  return { ok: true, json: async () => data(url) };
});
function move(line, at) {
  time += 1000;
  pos = line.point(Math.min(line.length, at));
  tick?.();
}
try {
  let close = mount(root, ctx);
  await wait(() => find('button', '하루씩 나눠 보기'));
  assert.equal(files.length, 1);
  click('하루씩 나눠 보기');
  click(first.name);
  await wait(() => find('select', '하루 시간'));
  assert.equal(files.length, 2);
  assert.equal(find('option', '자전거'), undefined);
  const budget = find('select', '하루 시간');
  budget.value = '45';
  budget.onchange();
  assert.ok(find('select', '여행일').children.length > 1);
  assert.equal(files.length, 2, 'changes do not refetch geometry');
  click('걷기 일정 저장');
  const pin = readJournal(actor).schedule;
  assert.equal(pin.key, first.key);
  assert.equal(pin.budget, 45);
  assert.equal(readJournal(actor).recent, undefined);
  click('오늘 목표로 열기');
  await wait(() => find('button', '기록 시작'));
  click('기록 시작');
  const trip = activeTrip(ctx);
  assert.ok(trip.goal.target > 80 && trip.goal.target < trip.line.length);
  assert.equal(stamps.length, 0);
  close();
  assert.equal(trip.render, null);
  for (let m = 3; m <= 63; m += 3) move(trip.line, m);
  const progress = trip.state.at;
  move(trip.line, trip.goal.target);
  assert.equal(trip.state.at, progress, 'jump cannot satisfy a daily goal');
  move(trip.line, progress);
  for (let m = progress + 3; tick && m < trip.line.length; m += 3) move(trip.line, m);
  assert.equal(tick, null);
  assert.equal(listeners.size, 0);
  assert.equal(stamps.length + visits.length, 0);
  assert.ok(notices.some(n => n.includes('목표에 도착')));
  const kept = readJournal(actor).legs[first.key];
  assert.ok(kept.at >= trip.goal.target && kept.at <= trip.goal.target + 4);
  assert.equal(kept.day, null);
  assert.deepEqual(readJournal(actor).schedule, pin);

  close = mount(root,ctx);
  await wait(() => find('button','저장한 걷기 일정'));
  click('저장한 걷기 일정');
  await wait(() => find('select','여행일'));
  assert.equal(find('select','여행일').value,'1');
  click('오늘 목표로 열기');
  await wait(() => find('button','이어 걷기'));
  click('이어 걷기');
  const resumed = activeTrip(ctx);
  assert.equal(resumed.goal.ordinal,2);
  assert.equal(resumed.state.at,kept.at);
  click('일정으로 돌아가기');
  await wait(() => find('button','일정만 지우기'));
  assert.equal(activeTrip(ctx),resumed);
  click('일정만 지우기');
  assert.equal(activeTrip(ctx),null);
  assert.equal(tick,null);
  assert.equal(listeners.size,0);
  assert.equal(readJournal(actor).schedule, undefined);
  assert.deepEqual(readJournal(actor).legs[first.key], kept);
  close();

  // Refuse to replace concurrent changes and preserve an existing record
  // when an unrelated journal update lands during a planning visit.
  const a = planBook(ctx), b = planBook(ctx);
  assert.ok(a.keep([first], defaults(false)));
  assert.equal(b.keep([first], { ...defaults(false), pause: 0 }), false);
  assert.ok(saveLeg(actor,first.key,{ ...kept, at:kept.at+1 },first.revision));
  assert.ok(a.forget());
  assert.equal(readJournal(actor).legs[first.key].at, kept.at+1);
  blocked = true;
  assert.equal(a.keep([first], defaults(false)), false);
  blocked = false;
  actor = 'B';
  assert.equal(a.keep([first], defaults(false)), false);
  assert.deepEqual(readJournal(actor).legs,{});

  // Replacing the plan cancels its old target, including with the handset
  // closed, but preserves metres since the last 60 m checkpoint.
  const book = planBook(ctx);
  const settings = { ...defaults(false), budget:45 };
  assert.ok(book.keep([first],settings));
  const single = divide(await readRoute([first]),settings);
  const planned = dayGoal(single,1,first.key);
  pos = trip.line.point(0);
  const live = startTrip(ctx,trip.line,[first],planned);
  for (let m=3;m<=24;m+=3) move(trip.line,m);
  assert.ok(live.state.at>0);
  assert.equal(readJournal(actor).legs[first.key].at,0);
  blocked = true;
  assert.equal(book.forget(),false);
  blocked = false;
  assert.equal(activeTrip(ctx),live);
  assert.ok(book.keep([first],settings));
  assert.equal(activeTrip(ctx),live);
  assert.ok(book.keep([first],{ ...settings, budget:120 }));
  assert.equal(activeTrip(ctx),null);
  assert.equal(listeners.size,0);
  assert.equal(readJournal(actor).legs[first.key].at,Math.floor(live.state.at));
  assert.equal(readJournal(actor).schedule.budget,120);
  const manual = startTrip(ctx,trip.line);
  assert.ok(manual);
  assert.ok(book.forget());
  assert.equal(activeTrip(ctx),manual);
  assert.ok(book.keep([first],settings));
  assert.equal(activeTrip(ctx),manual);
  manual.stop();

  // A second tab can finish a revised survey between opening the detail
  // screen and pressing Start. Never replace a certificate not shown here.
  actor = 'revised';
  pos = first;
  const revision = first.revision === 'abcabcabcabc' ? 'abcabcabcabd' : 'abcabcabcabc';
  const revised = { revision, at: first.length, day: 21000, seen: [] };
  const openStage = () => mount(root, { ...ctx, intent: { key: first.key } });
  close = openStage();
  await wait(() => find('button', '기록 시작'));
  const partial = { ...revised, at: 150, day: null };
  assert.ok(saveLeg(actor, first.key, partial));
  click('기록 시작');
  assert.deepEqual(readJournal(actor).legs[first.key], partial);
  assert.equal(activeTrip(ctx), null);
  close();

  // Even after a warning, it may have changed from partial to complete.
  close = openStage();
  await wait(() => find('button', '기록 시작'));
  assert.ok(saveLeg(actor, first.key, revised));
  click('기록 시작');
  assert.deepEqual(readJournal(actor).legs[first.key], revised);
  assert.equal(activeTrip(ctx), null);
  close();

  // Reopening shows the revision warning. Only the explicit restart may
  // replace the old entry, not later checkpoints after another restore.
  close = openStage();
  await wait(() => find('button', '기록 시작'));
  assert.ok([...root.all()].some(n => n.textContent.startsWith('경로가 바뀌었어요.')));
  click('기록 시작');
  const restarted = activeTrip(ctx);
  assert.ok(restarted);
  assert.equal(readJournal(actor).legs[first.key].revision, first.revision);
  move(restarted.line, 5);
  assert.ok(restarted.state.at > 0);
  assert.ok(saveLeg(actor, first.key, revised, first.revision));
  restarted.stop();
  assert.deepEqual(readJournal(actor).legs[first.key], revised);
  close();

  actor = 'C';

  // A goal that spans a link must carry through the verified handoff.
  const chain = itinerary(rows, rows.find(r => r.parts >= 3 && r.group !== 'cycle'));
  const route = await readRoute(chain);
  const days = divide(route, { ...defaults(false), budget:360, pause:0, pace:'quick' });
  assert.ok(days[0].legs.length > 1);
  const goal = dayGoal(days,1,chain[0].key);
  const line = await survey(chain[0]);
  pos = line.point(0);
  assert.equal(startTrip(ctx,line,chain,{...goal,revision:'obsolete'}),null);
  startTrip(ctx,line,chain,goal);
  for (const {row} of days[0].legs) {
    const active = activeTrip(ctx);
    assert.equal(active.goal,goal);
    assert.equal(active.line.row.key,row.key);
    for (let m=3;active.current() && m<active.line.length+3;m+=3) {
      move(active.line,m);
      if (m>active.line.length-130) await new Promise(resolve=>setImmediate(resolve));
    }
  }
  assert.equal(activeTrip(ctx),null);
  const count = days[0].legs.filter(l=>l.target == null).length;
  assert.equal(stamps.length,count);
  assert.equal(visits.length,count);
  assert.ok(dayProgress(days[0],readJournal(actor).legs).complete);
  assert.equal(listeners.size,0);

  // Hints are a one-shot approach cue, not a discovery or an award.
  const spot = {id:5,kind:'viewpoint',at:150};
  const state = {at:0,seen:[]};
  const hint = approachHints({suggestions:[{...spot,key:first.key,local:150}]},
    {row:first,stops:[spot]},state);
  assert.equal(hint(state),null);
  state.at=105;
  assert.ok(hint(state).includes('전망대'));
  assert.equal(hint(state),null);
  assert.deepEqual(state.seen,[]);
  console.log('Planner lifecycle passed', { pinned:first.key, stopped:kept.at, certified:count });
} finally {
  activeTrip(ctx)?.stop();
  for (const [name,descriptor] of prior) {
    if (descriptor) Object.defineProperty(globalThis,name,descriptor);
    else delete globalThis[name];
  }
}
