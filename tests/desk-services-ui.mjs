import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import { deskFixture } from './lib/desk-fixture.mjs';
import { showDesks } from '../public/journey/regional-pass/desks/view.js';

const read = path => readFileSync(new URL('../public/' + path, import.meta.url));
const dictionary = JSON.parse(read('i18n/en.json'));
const win = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dictionary }) };
vm.runInNewContext(read('i18n/i18n.js').toString(), {
  window: win, URL, fetch: () => win.__i18nDict,
  document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'https://local.test/' },
  MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } },
});
await win.__i18n.enable();

async function open(t, en, fetch) {
  t.mock.method(globalThis, 'fetch', fetch);
  const { body, d, ui } = deskFixture(), ctrl = new AbortController(), pins = [];
  ui.en = en;
  ui.t = (ko, eng) => en ? eng : ko;
  if (en) {
    globalThis.__i18n = win.__i18n;
    t.after(() => { delete globalThis.__i18n; });
  }
  const nodes = (n = body) => [n, ...n.children.flatMap(nodes)];
  const get = text => nodes().find(n => n.textContent === text);
  const route = { stops: [['홍성', 'Hongseong', 36.55, 126.52]] };
  await showDesks({
    ui, route, selected: 0, reset: () => body.replaceChildren(), signal: ctrl.signal, ctx: {}, back() {},
    pass: { detour(...args) { pins.push(args); return true; } },
  });
  return { ui, d, body, ctrl, pins, nodes, get };
}

for (const en of [false, true]) {
  test((en ? 'EN' : 'KO') + ' loads services on request and keeps the original destination', async t => {
    const files = [];
    const { ui, d, pins, nodes, get } = await open(t, en, async url => {
      const file = url.pathname.split('/').pop();
      files.push(file);
      assert(['regional-desks.json', 'desk-services.json'].includes(file));
      return new Response(read('data/' + file));
    });
    assert.deepEqual(files, ['regional-desks.json']);
    await get(ui.t('도로명과 부가서비스 보기', 'Street addresses and services')).click();
    const select = nodes().find(n => n['aria-label'] === ui.t('안내소 부가서비스', 'Centre services'));
    select.value = '1';
    select.onchange();
    const input = nodes().find(n => n.localName === 'input');
    input.value = '남당항로213번길 1-1';
    input.oninput({});
    assert(get(ui.t('검색 결과 1', 'Results 1')));
    const card = nodes().find(n => n.localName === 'button' && n.children.some(c => c.localName === 'span'));
    card.click();
    const detail = nodes().map(n => n.textContent).join(' ');
    assert(detail.includes('2026-06-30'));
    assert(detail.includes(ui.t('휠체어 대여', 'Wheelchair loan')));
    assert(detail.includes(ui.t('등록 도로명 주소', 'Registered street address')));
    if (en) assert.doesNotMatch(detail, /[가-힣]/);
    get(ui.t('안내소 위치 표시', 'Mark information centre')).click();
    assert(!d.open);
    const row = JSON.parse(read('data/regional-desks.json')).rows[97];
    assert.deepEqual(pins[0].slice(0, 2), [row[2] / 1e6, row[3] / 1e6]);
    assert.deepEqual(files, ['regional-desks.json', 'desk-services.json']);
  });
}

test('allow retries, ignore double taps and discard late responses', async t => {
  let count = 0, resume;
  const { d, body, ctrl, get } = await open(t, false, async url => {
    if (url.pathname.endsWith('/regional-desks.json')) return new Response(read('data/regional-desks.json'));
    if (++count === 1) return new Response('Missing', { status: 404 });
    return new Promise(resolve => { resume = resolve; });
  });
  const offer = get('도로명과 부가서비스 보기');
  await offer.click();
  assert.equal(offer.textContent, '부가정보 다시 불러오기');
  const inflight = offer.click();
  await new Promise(done => setImmediate(done));
  assert(offer.disabled);
  await offer.click();
  assert.equal(count, 2);
  d.close();
  ctrl.abort();
  body.replaceChildren();
  resume(new Response(read('data/desk-services.json')));
  await inflight;
  assert.equal(body.children.length, 0);
});
