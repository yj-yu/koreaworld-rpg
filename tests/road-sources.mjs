// Keep data/ngii/road-apis.json and data/ngii/hd-codes.json usable offline.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { buildWfsUrl } from '../scripts/lib/vworld-hdmap.js';

const { sources } = JSON.parse(readFileSync('data/ngii/road-apis.json'));
const { layers } = JSON.parse(readFileSync('data/ngii/hd-codes.json'));
const ids = new Set();
for (const s of sources) {
  assert.ok(!ids.has(s.id), s.id);
  ids.add(s.id);
  for (const k of ['name', 'provider', 'access', 'limitations']) assert.ok(s[k].ko && s[k].en, s.id);
  assert.ok(s.layers.every(l => Object.hasOwn(layers, l)));
  assert.ok(s.docs.length && s.docs.every(u => new URL(u).protocol === 'https:'));
  assert.ok([null, 'VWORLD_API_KEY', 'DATA_GO_KR_API_KEY', 'SEOUL_OPEN_API_KEY'].includes(s.authEnv));
  for (const op of s.operations) {
    const u = new URL(op.endpoint);
    assert.equal(u.protocol, 'https:');
    assert.equal(u.username + u.password + u.search, '');
    const keys = op.required.filter(k => /^(service)?key$/i.test(k));
    if (s.authEnv) assert.equal(keys.length, 1);
    for (const field of Object.keys(op.example)) {
      assert.ok(op.required.includes(field) || op.optional.includes(field), op.id + ' ' + field);
      assert.doesNotMatch(field, /^(service)?key$/i);
    }
    for (const k of op.required) assert.ok(keys.includes(k) || Object.hasOwn(op.example, k), k);
  }
}

const query = (...args) => spawnSync(process.execPath, ['scripts/road-sources.mjs', '--json', ...args], { encoding: 'utf8' });
const get = (...args) => {
  const p = query(...args);
  assert.equal(p.status, 0, p.stderr);
  return JSON.parse(p.stdout);
};
const crossing = get('--layer', 'a2', '--field', 'roadtype', '--code', '5');
assert.equal(crossing.definition.ko, '고가도로');
assert.ok(crossing.sources.some(s => s.id === 'molit-structures'));
assert.equal(query('--layer', 'B2', '--field', 'Type', '--code', 'x').status, 1);
const [wfs] = get('--source', 'vworld-hdmap').sources[0].operations;
const actual = new URL(buildWfsUrl({ typename: 'links', bbox: wfs.example.bbox.split(',').map(Number), key: 'test' }));
assert.equal(actual.origin + actual.pathname, wfs.endpoint);
for (const [k, v] of Object.entries(wfs.example)) assert.equal(actual.searchParams.get(k), String(v));
console.log('road-sources OK: ' + ids.size + ' sources, WFS query and offline lookup');
