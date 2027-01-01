import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalog, survey } from '../public/journey/trails/fetch.js';
import { readJournal, saveLeg, saveSchedule } from '../public/journey/trails/journal.js';
import { chapters } from '../public/journey/trails/expedition/chapters.js';
import { openExpedition } from '../public/journey/trails/expedition/view.js';

function element(tag) {
  return {
    tag, children: [], style: {}, textContent: '',
    append(...nodes) { this.children.push(...nodes); },
    replaceChildren(...nodes) { this.children = nodes; },
    setAttribute(key, value) { this[key] = value; }
  };
}
const root = element('div');
const flatten = node => [node, ...node.children.flatMap(flatten)];
const visible = text => flatten(root).some(n => n.textContent === text);
function button(text) {
  const found = flatten(root).find(n => n.tag === 'button' && n.textContent === text);
  assert.ok(found, 'Expected action ' + text);
  return found.onclick;
}
const storage = new Map();
const original = new Map();
function replace(key, value) {
  original.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
  Object.defineProperty(globalThis, key, { configurable: true, value });
}
const requests = [];
let actor = 'walker', mode = 'foot', pos, target, opened;
const ctx = {
  t: text => text, active: () => actor, current: () => true,
  mode: () => mode, position: () => pos, game: { st: { onGround: true } },
  navigate(lat, lon) { target = { lat, lon }; return true; }
};
let close;
try {
  replace('document', { createElement: element });
  replace('localStorage', {
    getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value)
  });
  replace('fetch', async (url, { signal }) => {
    requests.push({ url, signal });
    return { ok: true, json: async () => JSON.parse(readFileSync(url, 'utf8')) };
  });
  const rows = await catalog();
  const rowFor = leg => rows.find(r => r.key === leg.key);
  const [first] = chapters;
  const mount = region => openExpedition(root, ctx, () => {}, rows, (row, id) => {
    opened = [row.key, id];
  }, region);
  close = mount();
  button(first.title)();
  const start = button('출발 준비');
  start();
  assert.deepEqual(opened, [first.legs[0].key, first.id]);
  assert.equal(requests.length, 1, 'Browsing does not request any survey pack');
  close();
  opened = null;
  start();
  assert.equal(opened, null);

  // Recreate a walker who completed every stage, in reverse order, before
  // opening the expedition. The original survey marks must still be usable.
  const legs = chapters.flatMap(c => c.legs);
  assert.equal(legs.length, 9);
  for (const [i, leg] of legs.entries()) {
    const row = rowFor(leg);
    const line = await survey(row);
    const ids = line.stops.filter(s => s.kind === 'viewpoint').map(s => s.id);
    assert.deepEqual(new Set(leg.viewIds), new Set(ids), leg.key);
    assert.ok(saveLeg(actor, row.key, {
      revision: row.revision, at: Math.floor(line.length), day: 100 - i, seen: []
    }));
  }
  assert.ok(saveSchedule(actor, { version: 1, key: legs[0].key }, null));
  const expected = readJournal(actor);
  close = mount(first.id);
  const loading = button('놓친 전망대 찾기')();
  const { signal } = requests.at(-1);
  close();
  assert.equal(signal.aborted, true);
  await loading;
  assert.equal(visible('발견 기록하기'), false);

  close = mount();
  for (const chapter of chapters) {
    assert.equal(visible('완성한 답사기 읽기'), false);
    button(chapter.title)();
    assert.equal(visible(chapter.story), false);
    const leg = chapter.legs.find(l => l.viewIds.length);
    const line = await survey(rowFor(leg));
    const spot = line.stops.find(s => s.kind === 'viewpoint');
    await button('놓친 전망대 찾기')();
    target = null;
    button('길 안내 켜기')();
    assert.deepEqual(target, { lat: spot.lat, lon: spot.lon });
    const collect = button('발견 기록하기');
    pos = { ...target, lat: target.lat + .001 };
    collect();
    assert.ok(visible('걸어서 전망대 25 m 안에 도착해야 해요.'));
    pos = target;
    mode = 'cycle';
    collect();
    mode = 'foot';
    ctx.game.st.onGround = false;
    collect();
    ctx.game.st.onGround = true;
    actor = 'visitor';
    collect();
    assert.deepEqual(readJournal(actor).legs, {});
    actor = 'walker';
    assert.deepEqual(readJournal(actor), expected);
    collect();
    expected.legs[leg.key].seen.push(spot.id);
    assert.deepEqual(readJournal(actor), expected, 'Keep dates, distances, schedule and recent stage');
    assert.ok(visible(chapter.story));
    button('세 길 답사기')();
  }
  close();
  close = mount();
  const album = button('완성한 답사기 읽기');
  actor = 'visitor';
  album();
  assert.equal(visible(first.story), false);
  actor = 'walker';
  album();
  for (const chapter of chapters) assert.ok(visible(chapter.story));
  const notes = flatten(root).map(n => n.textContent).filter(text => legs.some(l => l.note === text));
  assert.deepEqual(notes, legs.map(leg => leg.note).reverse());
  assert.deepEqual(readJournal(actor), expected);
} finally {
  close?.();
  for (const [key, descriptor] of original) {
    if (descriptor) Object.defineProperty(globalThis, key, descriptor);
    else delete globalThis[key];
  }
}
