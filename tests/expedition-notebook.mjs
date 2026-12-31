import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadRegion, openExpedition, signature} from '../public/journey/local-quiz/expedition/notebook.js';
import {journal, STORAGE_KEY} from '../public/journey/local-quiz/expedition/journal.js';
import {chapters} from '../public/journey/local-quiz/expedition/chapters.js';
import {restoreStops} from '../public/journey/local-quiz/expedition/itinerary.js';

const pack = (id, extra) => JSON.parse(readFileSync(
  'public/journey/local-quiz/' + (extra ? 'extra' : 'packs') + '/' + id + '.json'));
const base = pack('gw', false);
const supplement = pack('gw', true);
const signal = new AbortController().signal;
const requests = [];
const provider = async (id, options) => {
  requests.push([id, !!options.extra]);
  assert.equal(options.signal, signal);
  return options.extra ? supplement : base;
};
const full = await loadRegion('gw', signal, true, provider);
assert.deepEqual(requests, [['gw', false], ['gw', true]]);
assert.deepEqual(full.rows, [...base, ...supplement]);
assert.equal(full.extra, true);

requests.length = 0;
const primary = await loadRegion('gw', signal, false, provider);
assert.deepEqual(requests, [['gw', false]]);
assert.equal(primary.extra, false);
assert.deepEqual(primary.rows, base);
const fallback = await loadRegion('gw', signal, true, async (_, {extra}) => {
  if (extra) throw Error('Unavailable');
  return base;
});
assert.deepEqual(primary, fallback);
await assert.rejects(loadRegion('gw', signal, true, async (_, {extra}) => {
  if (!extra) throw Error('Primary failed');
  return supplement;
}), /Primary failed/);
const cancel = new AbortController();
await assert.rejects(loadRegion('gw', cancel.signal, true, async (_, {extra}) => {
  if (extra) cancel.abort();
  return extra ? supplement : base;
}), {name: 'AbortError'});

// Use the same button contract as the practice dialog. Keep detached
// handlers callable to simulate taps queued before the view changed.
function ui(en = true) {
  const body = {children: []};
  let page = 0;
  const controller = new AbortController();
  function el(tag, textContent, css, parent = body) {
    const item = {
      tag, textContent, css, children: [], handlers: {},
      setAttribute(name, value) { this[name] = value; },
      focus() { this.focused = true; },
      addEventListener(name, callback) { this.handlers[name] = callback; },
      get childElementCount() { return this.children.length; },
    };
    parent.children.push(item);
    return item;
  }
  function all(parent = body) {
    return parent.children.flatMap(n => [n, ...all(n)]);
  }
  function find(matcher) {
    const buttons = all().filter(n => n.tag === 'button');
    const match = buttons.find(n => typeof matcher === 'string'
      ? n.textContent === matcher : matcher.test(n.textContent));
    assert.ok(match, String(matcher) + ' missing in ' + buttons.map(n => n.textContent));
    return match.click;
  }
  return {
    en, body, el, all, find, signal: controller.signal, current: '강원 영월군',
    reset() { body.children = []; return ++page; },
    valid(token) { return token === page; },
    note(value) { return el('p', value); },
    button(label, callback, parent, primary) {
      const b = el('button', label, '', parent);
      b.click = callback;
      b.primary = primary;
      return b;
    },
    heading() { return all().find(n => n.tag === 'h2')?.textContent; },
    close() { controller.abort(); },
  };
}

let data = null;
const storage = {
  getItem(key) { assert.equal(key, STORAGE_KEY); return data; },
  setItem(key, text) { assert.equal(key, STORAGE_KEY); data = text; },
};
const saved = () => journal(storage).active;
function open(en = true) {
  const page = ui(en);
  openExpedition(page, storage);
  return page;
}
const original = globalThis.fetch;
let offline = false;
let block;
const loading = [];
let mapStarted;
try {
  globalThis.fetch = async (url, {signal}) => {
    if (url.pathname.includes('/places/')) mapStarted(signal);
    else loading.push(signal);
    const extra = url.pathname.includes('/extra/');
    const id = url.pathname.split('/').at(-1).replace('.json', '');
    if (block) await block;
    signal.throwIfAborted();
    if (offline && extra) throw Error('Network');
    return {ok: true, json: () => pack(id, extra)};
  };

  const stale = open();
  let unblock;
  block = new Promise(resolve => { unblock = resolve; });
  const wait = stale.find('Gangwon')();
  assert.equal(loading.length, 2);
  assert.ok(loading.every(s => !s.aborted));
  stale.find('‹ Expedition journal')();
  assert.ok(loading.every(s => s.aborted));
  assert.equal(stale.signal.aborted, false);
  const closing = open();
  const inFlight = closing.find('Gangwon')();
  assert.equal(loading.length, 4);
  assert.ok(loading.slice(2).every(s => !s.aborted));
  closing.close();
  assert.ok(loading.every(s => s.aborted));
  block = null;
  unblock();
  await Promise.all([wait, inFlight]);
  assert.equal(stale.heading(), 'Field expeditions');
  const leave = stale.find('Gangwon');
  stale.close();
  await leave();
  assert.equal(stale.heading(), 'Field expeditions');

  const page = open();
  await page.find('Gangwon')();
  page.find('Regional challenges')();
  page.find(/^Lights out at the observatory/)();
  page.find('Play remaining tasks')();
  assert.equal(saved(), null);
  page.find(/^Start trip/)();
  const trip = saved();
  assert.equal(trip.keys.length, 3);
  const stops = restoreStops(trip.keys, full.index, chapters, full.rows, trip.seed, true);
  const cards = stops.flatMap(s => s.cards);
  assert.equal(signature(stops), trip.revision);
  const wrong = (cards[0].answer + 1) % 3;
  const tap = page.find(cards[0].options[wrong]);
  tap();
  tap();
  assert.deepEqual(saved().answers, [wrong]);
  assert.equal(saved().pending, true);
  page.find('Pause and resume later')();
  page.close();

  const translated = open(false);
  await translated.find(/^이어서 탐방/)();
  assert.ok(translated.all().some(n => n.textContent.includes('언어로 바꾸면')));
  assert.equal(saved().en, true);
  translated.close();

  offline = true;
  const resume = open();
  await resume.find(/^Resume trip/)();
  assert.equal(resume.heading(), 'Gangwon');
  assert.equal(saved().pending, true);
  offline = false;
  await resume.find('Retry')();
  assert.ok(resume.all().some(n => n.textContent === cards[0].why));
  for (const [i, card] of cards.entries()) {
    if (i) resume.find(card.options[card.answer])();
    resume.find(i === cards.length - 1 ? 'Results' : 'Next task')();
  }
  assert.equal(saved(), null);
  assert.equal(resume.heading(), 'Trip results');
  const stamps = journal(storage).stamps;
  assert.equal(stamps.length, 3);
  assert.equal(stamps[0].correct, stops[0].cards.length - 1);
  const beforeGame = data;
  resume.find('Scattered field notes')();
  assert.match(resume.heading(), /^Scattered field notes \/ 1 \//);
  const firstGap = resume.find('At the start');
  resume.find('Reveal stop and task numbers')();
  firstGap();
  assert.ok(resume.all().some(n => /^Stop [123], task /.test(n.textContent)));
  resume.find('‹ Trip results')();
  resume.find('Review / 1')();
  resume.find(cards[0].options[cards[0].answer])();
  resume.find('Results')();
  assert.deepEqual(journal(storage).stamps, stamps);
  resume.find('Scattered field notes')();
  assert.ok(resume.all().some(n => /^Stop [123], task /.test(n.textContent)));
  // Use only controls still offered by the game. Every try either files
  // a note or rules out at least one gap.
  for (let i = 0; i < 21 && resume.heading() !== 'Journal restored'; i++) {
    resume.find(/^(At the start|Between |At the end)/)();
  }
  assert.equal(resume.heading(), 'Journal restored');
  assert.ok(resume.all().some(n => n.textContent.startsWith('★ ')));
  assert.ok(!resume.all().some(n => /[가-힣]/.test(n.textContent)));
  resume.find('Shuffle again')();
  assert.match(resume.heading(), /^Scattered field notes \/ 1 \//);
  resume.find('‹ Trip results')();
  assert.equal(data, beforeGame);
  resume.find('Another trip in this region')();
  assert.ok(resume.all().some(n => n.textContent.startsWith('✓ ')));
  resume.find('Regional challenges')();
  resume.find(/^✓ Lights out at the observatory/)();
  resume.find('Replay completed route')();
  resume.find('‹ Change trip')();
  resume.find('‹ Gangwon')();
  resume.find('‹ Expedition journal')();
  resume.find(/^My record/)();
  const details = resume.all().find(n => n.tag === 'details');
  assert.equal(details.childElementCount, 1);
  details.open = true;
  details.handlers.toggle();
  details.handlers.toggle();
  assert.equal(details.childElementCount, 4);

  const next = open();
  await next.find(/^Start here/)();
  next.find('District circuit')();
  next.find(/^Start trip/)();
  const corrupt = JSON.parse(data);
  corrupt.active.revision = 'retired';
  data = JSON.stringify(corrupt);
  const changed = open();
  await changed.find(/^Resume trip/)();
  changed.find('Discard unfinished trip')();
  assert.equal(saved(), null);
  assert.deepEqual(journal(storage).stamps, stamps);

  // Leaving the map cancels its pending fetch without tearing down the
  // results view or requiring the player to close the whole dialog.
  const places = open();
  await places.find(/^Start here/)();
  places.find(/^Radio Star Museum /)();
  places.find(/^Start trip/)();
  const route = saved();
  const [museum] = restoreStops(route.keys, full.index, chapters, full.rows, route.seed, true);
  for (const [i, card] of museum.cards.entries()) {
    places.find(card.options[card.answer])();
    places.find(i === museum.cards.length - 1 ? 'Results' : 'Next task')();
  }
  const started = new Promise(resolve => { mapStarted = resolve; });
  block = new Promise(resolve => { unblock = resolve; });
  const map = places.find('Visited places')();
  const mapSignal = await Promise.race([started, map]);
  assert.equal(mapSignal.aborted, false);
  places.find('‹ Trip results')();
  assert.equal(mapSignal.aborted, true);
  assert.equal(places.signal.aborted, false);
  block = null;
  unblock();
  await map;
  assert.equal(places.heading(), 'Trip results');
  assert.ok(!places.all().some(n => n.textContent.includes('Could not load map locations')));
} finally {
  globalThis.fetch = original;
}
console.log('Expedition journal, offline packs, lazy records, pause, retry and review verified');
