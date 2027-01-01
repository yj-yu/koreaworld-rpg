import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { openMarketDirectory } from '../public/journey/market-directory.js';

const read = file => readFileSync(new URL('../public/' + file, import.meta.url), 'utf8');
const data = JSON.parse(read('data/market-directory.json'));
const dict = JSON.parse(read('i18n/en.json'));
const win = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const ctx = vm.createContext({ window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' },
  MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => win.__i18nDict });
vm.runInContext(read('i18n/i18n.js'), ctx);
await win.__i18n.enable();
for (const [name, district, locality] of data.rows) {
  for (const word of [name, ...district.split(' '), locality]) {
    if (word) assert.doesNotMatch(win.__i18n.en(word), /[가-힣]/, word);
  }
}
for (const [, key] of read('journey/market-directory.js').matchAll(/'([가-힣][^']+)'/g)) assert.ok(dict[key], key);

class Element {
  constructor(tag) { this.tag = tag; this.children = []; this.textContent = ''; }
  appendChild(child) { this.children.push(child); child.parent = this; }
  setAttribute(key, value) { this[key] = value; }
  replaceChildren() { this.children = []; }
  showModal() { this.open = true; }
  close() { this.open = false; this.onclose(); }
  remove() { this.parent.children = this.parent.children.filter(c => c !== this); }
  get value() { return this._value ?? (this.tag === 'select' ? this.children[0].value : ''); }
  set value(v) { this._value = String(v); }
  contains(node) { return this.all().includes(node); }
  all() { return [this, ...this.children.flatMap(c => c.all())]; }
}
const body = new Element('body');
globalThis.document = { body, createElement: tag => new Element(tag), getElementById: id => body.all().find(e => e.id === id) };
globalThis.window = win;
const calls = [];
const options = {
  position: { x: 126.830383, z: 33.322717 }, toXZ: (lat, lon) => [lon, lat],
  mark: (...args) => calls.push(['mark', ...args]), travel: (...args) => calls.push(['travel', ...args]),
};
let signal;
globalThis.fetch = async (url, init) => {
  signal = init.signal;
  assert.ok(url.pathname.endsWith('/data/market-directory.json'));
  return { ok: true, json: async () => data };
};
const tag = name => body.all().filter(el => el.tag === name);
const button = label => tag('button').find(b => b.textContent === label);
for (const [action, label] of [['mark', '지도에 표시'], ['travel', '바로 이동']]) {
  await openMarketDirectory(options);
  await openMarketDirectory(options);
  assert.equal(tag('dialog').length, 1);
  assert.equal(tag('article').length, 6);
  assert.ok(body.all().every(e => !/[가-힣]/.test(e.textContent)));
  button(dict['다음']).onclick();
  assert.equal(tag('output')[0].textContent, '7 - 12 / ' + data.rows.length);
  tag('input')[0].value = '표선면';
  tag('form')[0].oninput();
  assert.equal(tag('article').length, 1);
  button(dict[label]).onclick();
  assert.deepEqual(calls.pop(), [action, 126.830383, 33.322717, '표선오일시장']);
  assert.equal(body.children.length, 0);
  assert.ok(signal.aborted);
}
// Opening the list does no background work. Focusing once prepares labels
// in interruptible batches; closing the dialog cancels the pending batch.
{
  const set = globalThis.setTimeout, clear = globalThis.clearTimeout, en = win.__i18n.en;
  const pending = new Set();
  try {
    let calls = 0;
    win.__i18n.en = s => { calls++; return en(s); };
    globalThis.setTimeout = fn => { pending.add(fn); return fn; };
    globalThis.clearTimeout = fn => pending.delete(fn);
    await openMarketDirectory(options);
    assert.equal(pending.size, 1, 'only midnight rollover');
    const query = tag('input')[0], before = calls;
    query.onfocus();
    assert.equal(calls, before, 'focus does not block the keyboard');
    assert.equal(query.onfocus, null);
    assert.equal(pending.size, 2);
    const batch = [...pending].at(-1);
    pending.delete(batch);
    batch();
    assert.ok(calls > before);
    query.value = 'Pyoseon';
    tag('form')[0].oninput();
    assert.ok(tag('article').length, 'input can arrive during preparation');
    button(dict['닫기']).onclick();
    assert.equal(pending.size, 0);
  } finally {
    globalThis.setTimeout = set;
    globalThis.clearTimeout = clear;
    win.__i18n.en = en;
  }
}
// Leave a filtered directory open over midnight in Korea. The selected date and search
// must survive rollover. A subsequent close cancels the next wakeup.
{
  const now = Date.now, set = globalThis.setTimeout, clear = globalThis.clearTimeout;
  let time = Date.parse('2028-02-28T14:59:59.000Z'), pending;
  try {
    Date.now = () => time;
    globalThis.setTimeout = (callback, delay) => pending = { callback, delay };
    globalThis.clearTimeout = target => { if (target === pending) pending = null; };
    await openMarketDirectory(options);
    assert.equal(pending.delay, 1000);
    const dates = tag('select')[1], query = tag('input')[0];
    dates.value = '3'; // March 2, including leap day.
    query.value = '표선５일장';
    tag('form')[0].oninput();
    assert.equal(tag('article').length, 1);
    time += 1000;
    pending.callback();
    assert.equal(dates.value, '2');
    assert.ok(dates.children[1].textContent.endsWith('02-29'));
    assert.ok(dates.children[2].textContent.endsWith('03-01'));
    assert.equal(tag('article').length, 1);
    assert.equal(pending.delay, 864e5);
    time += 3 * 864e5; // Phone suspended through March 3.
    pending.callback();
    assert.equal(dates.value, '0');
    assert.equal(tag('article').length, 0);
    dates.value = '-1';
    query.value = '덕산시장';
    tag('form')[0].oninput();
    const labels = tag('button').filter(el => el.textContent === dict['지도에 표시']).map(el => el['aria-label']);
    assert.ok(labels.length >= 2);
    assert.equal(new Set(labels).size, labels.length);
    button(dict['닫기']).onclick();
    assert.equal(pending, null);
  } finally {
    Date.now = now;
    globalThis.setTimeout = set;
    globalThis.clearTimeout = clear;
  }
}
globalThis.fetch = async () => ({ ok: false, status: 404 });
await openMarketDirectory(options);
assert.equal(tag('p')[0].textContent, dict['장날 자료를 불러오지 못했습니다.']);
button(dict['닫기']).onclick();
let resolve;
globalThis.fetch = () => new Promise(r => { resolve = r; });
const pending = openMarketDirectory(options);
button(dict['닫기']).onclick();
let readsAfterClose = 0;
resolve({ ok: true, json: async () => { readsAfterClose++; return data; } });
await pending;
assert.equal(readsAfterClose, 0, 'closing the directory should skip parsing a late response');
assert.equal(body.children.length, 0);
console.log('[PASS] market directory UI, translation, navigation, failed load and teardown');

// Both directories share the modal controls. A province switch must release the previous
// controls, filters and navigation closures. Test against the real register and dictionary.
const { openHeritageDirectory } = await import('../public/journey/heritage-directory.js');
const fetched = [];
let offline = true;
globalThis.fetch = async (url, init) => {
  signal = init.signal;
  const file = url.pathname.split('/').pop();
  fetched.push(file);
  if (offline) return { ok: false, status: 503 };
  return { ok: true, json: async () => JSON.parse(read('data/heritage-local/' + file)) };
};
const explore = {
  ...options,
  cities: [{ id: '제주 서귀포시', regions: [options.position] }],
};
await openHeritageDirectory(explore);
assert.deepEqual(fetched, ['jeju.json']);
assert.equal(tag('article').length, 0);
assert.equal(tag('p')[0].textContent, dict['등록 자료를 불러오지 못했습니다.']);
offline = false;
await button(dict['다시 시도']).onclick();
assert.equal(tag('article').length, 6);
const province = tag('select')[0];
province.value = '경북';
await province.onchange();
assert.deepEqual(fetched, ['jeju.json', 'jeju.json', 'gb.json']);
const [id, district, name, type, lat, lon] = JSON.parse(read('data/heritage-local/gb.json')).rows.find(row => row[6]);
tag('input')[0].value = id;
tag('input')[1].checked = true;
tag('select')[1].value = district;
tag('select')[2].value = type;
tag('form')[0].oninput();
assert.equal(tag('article').length, 1);
assert.ok(tag('article')[0].all().some(el => el.textContent.includes(id)));
assert.ok(body.all().every(el => !/[가-힣]/.test(el.textContent)));
button(dict['지도에 표시']).onclick();
assert.deepEqual(calls.pop(), ['mark', lon, lat, name]);
assert.equal(body.children.length, 0);
assert.ok(signal.aborted);
console.log('[PASS] heritage directory retry, region switch, registry search, filters and map action');
