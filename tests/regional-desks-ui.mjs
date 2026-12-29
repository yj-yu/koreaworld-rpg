import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { showAccess } from '../public/journey/regional-pass/access/sheet.js';
import { source } from '../public/journey/regional-pass/desks/register.js';

const raw = readFileSync(source);
const data = JSON.parse(raw);
const [area, name, lat, lon] = data.rows.find(r => r[5][0] === 'Y' && r[8] &&
  data.hours[r[6]]?.[0] <= 540 && data.hours[r[6]][1] > 540);
const point = [lat / 1e6, lon / 1e6];

function fixture() {
  function node(localName, textContent) {
    return {
      localName, textContent, children: [], style: {},
      setAttribute(key, value) { this[key] = value; },
      contains(child) { return child === this || this.children.some(n => n.contains(child)); },
      remove() {
        const list = this.parentNode.children;
        list.splice(list.indexOf(this), 1);
        this.parentNode = null;
      },
      replaceChildren() { this.children.slice().forEach(child => child.remove()); },
      insertBefore(child, next) {
        child.remove();
        this.children.splice(this.children.indexOf(next), 0, child);
        child.parentNode = this;
      },
    };
  }
  const body = node('div', '');
  const d = { open: true, close() { this.open = false; } };
  const el = (tag, label, css, parent = body) => {
    const child = node(tag, label);
    child.parentNode = parent;
    parent.children.push(child);
    return child;
  };
  const button = (text, click, parent) => Object.assign(el('button', text, '', parent), { click });
  const ui = {
    en: false, t: ko => ko, el, body, button, d,
    note: text => el('p', text), action: (text, click) => button(text, click, body),
  };
  const pins = [], controller = new AbortController();
  const route = { stops: [['기준점', 'Origin', ...point]] };
  showAccess({
    ui, route, index: 0, ctx: {}, reset: () => body.replaceChildren(),
    signal: controller.signal, leave() {}, rows: [['district', 'info', name, ...point]],
    pass: { detour(...args) { pins.push(args); return true; } },
  });
  const flatten = n => [n, ...n.children.flatMap(flatten)];
  const get = label => flatten(body).find(child => child.textContent === label);
  const find = label => flatten(body).find(child => child['aria-label'] === label);
  const click = label => {
    const child = get(label);
    assert.ok(child?.click, 'Missing action ' + label);
    return child.click({ currentTarget: child });
  };
  return { d, body, pins, find, get, click, controller };
}

const open = '관광안내소 언어와 운영 시간 찾기';
const back = '‹ 돌아가기';

test('route, search, filters, detail, back and marker use one register read', async t => {
  let count = 0;
  t.mock.method(globalThis, 'fetch', async () => { count++; return new Response(raw); });
  const f = fixture();
  assert.equal(count, 0);
  await f.click(open);
  await f.click('다음');
  await f.click('이전');
  const language = f.find('안내 언어'), hours = f.find('등록 운영 시간');
  language.value = '0';
  language.onchange();
  hours.value = '1';
  hours.onchange();
  await f.click('연중무휴로 등록된 곳만');
  const input = f.find('지역이나 안내소 이름');
  input.value = '없는 지역 123';
  input.oninput({ isComposing: true });
  assert.ok(f.get(name));
  input.oncompositionend({});
  assert.ok(f.get('검색 결과가 없어요.'));
  input.value = data.districts[area];
  input.oninput({});
  await f.click(name);
  assert.ok(f.get('영어 / 가능'));
  await f.click(back);
  assert.equal(f.find('등록 운영 시간').value, '1');
  assert.equal(f.find('지역이나 안내소 이름').value, data.districts[area]);
  assert.equal(f.get('연중무휴로 등록된 곳만')['aria-pressed'], 'true');
  await f.click(name);
  await f.click('안내소 위치 표시');
  assert.deepEqual(f.pins, [[...point, name]]);
  assert.equal(f.d.open, false);
  assert.equal(count, 1);
});

test('individual facility opens the exact desk and returns to the original marker', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response(raw));
  const f = fixture();
  const place = f.body.children.find(child => child['data-facility'] === 'info');
  assert.ok(place);
  place.click({ currentTarget: place });
  await f.click('등록 언어와 운영 시간');
  assert.ok(f.get(name));
  await f.click(back);
  await f.click('시설 위치 표시');
  assert.deepEqual(f.pins, [[...point, name]]);
});

test('retry after failed download and reject a late response after leaving', async t => {
  const gate = Promise.withResolvers();
  const entered = Promise.withResolvers();
  let first = true;
  t.mock.method(globalThis, 'fetch', async (url, { signal }) => {
    if (first) { first = false; return new Response('', { status: 503 }); }
    entered.resolve(signal);
    await gate.promise;
    return new Response(raw);
  });
  const f = fixture();
  await f.click(open);
  const retry = f.click('다시 시도');
  const signal = await entered.promise;
  await f.click(back);
  assert.equal(signal.aborted, true);
  gate.resolve();
  await retry;
  assert.ok(f.get(open));
  assert.equal(f.find('안내 언어'), undefined);
  assert.deepEqual(f.pins, []);
});
