import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cityRules, cityRulesPath, shopPatterns, signPatterns } from '../public/lib/city-rules.js';
import { ageFareOf } from '../public/lib/age-fare.js';
import { mealBoard } from '../public/lib/meal-options.js';

const read = path => readFileSync(new URL('../public/' + path, import.meta.url), 'utf8');
const input = read(cityRulesPath);
const freeze = value => {
  if (value && typeof value === 'object') {
    for (const part of Object.values(value)) freeze(part);
    Object.freeze(value);
  }
  return value;
};

// Importing the helper needs neither a document nor a request. Resolve the
// URL at use time so a subdirectory deployment reads its own game's data.
const previousFetch = globalThis.fetch, previousDocument = globalThis.document;
const base = 'https://example.invalid/game/index.html?lang=en';
const calls = [];
let parses = 0;
try {
  globalThis.document = { baseURI: base };
  const success = () => ({ json() { parses++; return freeze(JSON.parse(input)); } });
  let response = success;
  globalThis.fetch = async url => {
    assert.ok(url instanceof URL, 'local files and the browser use the same resolved URL');
    calls.push(String(url));
    return response();
  };
  const leisure = await import('../public/npc/leisure-places.js');
  assert.equal(calls.length, 0);

  // Seven clients request the raw table. Leisure derives its own patterns.
  const batch = Array.from({ length: 7 }, () => cityRules());
  const rules = leisure.loadShopRules();
  assert.ok(batch.every(p => p === batch[0]));
  const [table] = await Promise.all([...batch, rules]);
  assert.deepEqual(calls, ['https://example.invalid/game/data/city-interact.json']);
  assert.equal(parses, 1);
  assert.equal(leisure.shopRules().menu, table.menu);
  assert.ok(leisure.shopRules().re.some(([, re]) => re instanceof RegExp));
  assert.equal(leisure.shopRules().re, shopPatterns(table));
  assert.equal(signPatterns(table).catRe.length, table.byCat.length);
  assert.equal(signPatterns(table).catRe, signPatterns(table).catRe);
  assert.equal(table.re, undefined);
  assert.ok(mealBoard(table, 'food', '한식당').length);
  assert.equal(ageFareOf(table.fare.age, 'subway', 5, '서울').n, 0);
  document.baseURI = 'https://example.invalid/game/?lang=ko';
  assert.equal(await cityRules(), table);
  assert.equal(parses, 1);

  // Failures are shared too, but the next approach can retry. A different
  // root must not borrow data from a previously successful deployment.
  document.baseURI = 'https://example.invalid/second/';
  for (const fail of [
    () => { throw new Error('offline'); },
    () => ({ ok: false, json: success().json }),
    () => ({ json: () => JSON.parse('{') }),
    () => ({ json: () => ({ version: 1 }) }),
    () => ({ json: () => ({ ...table, version: 2 }) }),
    () => ({ json: () => ({ ...table, shop: [null] }) }),
    () => ({ json: () => ({ ...table, shop: [['food', 'diner']] }) }),
    () => ({ json: () => ({ ...table, shop: [['food', '['], ['other', '']] }) }),
    // A bad fallback sign must not outlive the failed door opening.
    () => ({ json: () => ({ ...table, byCat: [['[', 4, 'photo']] }) }),
    () => ({ json: () => ({ ...table, byCat: [['studio', 4, 'missing-kind']] }) }),
  ]) {
    response = fail;
    const prior = calls.length, pending = cityRules();
    assert.equal(cityRules(), pending);
    await assert.rejects(pending);
    assert.equal(calls.length, prior + 1);
  }
  response = success;
  assert.notEqual(await cityRules(), table);
  assert.equal(calls.at(-1), 'https://example.invalid/second/data/city-interact.json');
  assert.equal(parses, 2);
  document.baseURI = base;
  assert.equal(await cityRules(), table);
} finally {
  globalThis.fetch = previousFetch;
  if (previousDocument === undefined) delete globalThis.document;
  else globalThis.document = previousDocument;
}

// Keep the phone lazy and local/offline getJ fixtures in control of places.
for (const file of ['god/day', 'god/wish', 'phone/phone', 'interact/city-interact',
  'npc/npc-life', 'npc/npc-ui', 'npc/leisure-places', 'npc/npc']) {
  const source = read(file + '.js');
  assert.match(source, /\bcityRules\(\)/, file);
  assert.ok(!source.includes("fetch(new URL('" + cityRulesPath) && !source.includes("fetch(U('" + cityRulesPath), file);
}
assert.match(read('phone/phone.js'), /import\(.*U\('lib\/city-rules\.js'\)\)/);
assert.ok(read('npc/npc-places.js').includes("getJ('" + cityRulesPath + "')"));
console.log('city-rules ok, 8 concurrent reads shared 1 fetch and 1 JSON parse,', Buffer.byteLength(input), 'bytes');
