import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bicycles, attachCycleAccess, preference } from '../scripts/regional-amenities/cycle-access.mjs';

const json = path => JSON.parse(readFileSync(new URL('../' + path, import.meta.url)));
const origin = { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 };

test('public extract retains separate rack and rental samples with dated provenance', () => {
  const sites = bicycles(origin);
  assert.ok(sites.filter(s => s.rental).length >= 1000);
  assert.ok(sites.filter(s => !s.rental).length >= 7000);
  assert.ok(sites.every(s => Number.isFinite(s.x + s.z) && /^\d{4}-\d{2}-\d{2}$/.test(s.date)));
  assert.ok(sites.some(s => s.spaces === null));
  assert.ok(sites.some(s => s.spaces > 10));
  const doc = json('data/amenities/regional-bicycles.json');
  doc.groups[0].rows[0][3] = 3;
  assert.throws(() => bicycles(origin, doc), /Invalid bicycle record/);
  doc.groups[0].license = '';
  assert.throws(() => bicycles(origin, doc), /Unknown bicycle source/);
});

test('estimated preference is bounded and is not increased by duplicate pins', () => {
  const path = [0, 0, 50, 0];
  const site = { x: 25, z: 0, rental: true, spaces: 20 };
  assert.equal(preference(path, [site]), 25);
  assert.equal(preference(path, [site, site]), 25);
  assert.equal(preference(path, [{ ...site, spaces: 10000 }]), 25);
  assert.equal(preference(path, [{ ...site, rental: false }]), 13);
  assert.equal(preference(path, [{ ...site, z: 221 }]), 0);
  assert.equal(preference([0, 0, 0, 0], [site]), 0);
  assert.equal(preference(path, []), 0);
});

test('baked access scores can be reproduced without rebuilding geometry', t => {
  const { rivers } = json('public/traffic-ext/bike-paths.json');
  const original = structuredClone(rivers);
  attachCycleAccess(rivers, origin);
  assert.deepEqual(rivers, original);
  const pct = rivers.flatMap(r => r.accessPct);
  assert.equal(pct.length, rivers.reduce((n, r) => n + r.paths.length, 0));
  assert.ok(pct.some(p => p > 0));
  assert.ok(pct.every(p => Number.isInteger(p) && p >= 0 && p <= 25));
  t.diagnostic(JSON.stringify(rivers.map(r => [r.id, r.accessPct])));
});
