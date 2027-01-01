import assert from 'node:assert/strict';
import test from 'node:test';
import { needsBuild, siteReadiness } from '../public/nature/index.js';

function fixture() {
  const built = new Map(), jobs = [], wait = siteReadiness();
  function check(site, ready = true) {
    wait.begin();
    return needsBuild(site.k, site, built, jobs, () => ready, wait);
  }
  return { built, jobs, check };
}

test('ordinary sites still need three scans and do not rebuild after settling', () => {
  const { built, check } = fixture();
  const site = { k: 'field:0,0' };
  assert.deepEqual([check(site), check(site), check(site)], [false, false, true]);
  built.set(site.k, {});
  assert.equal(check(site), false);
  assert.ok(built.has(site.k));
});

test('queued changes leave the old site visible and cancel if its season returns', () => {
  const { built, jobs, check } = fixture();
  const site = { k: 'yard:1,2', version: 'apples' };
  const original = { version: site.version };
  built.set(site.k, original);
  assert.equal(check(site), false);
  site.version = 'peppers';
  assert.equal(check(site, false), false);
  assert.equal(check(site), true);
  jobs.push({ k: site.k, version: site.version });
  assert.equal(check(site), false);
  assert.equal(built.get(site.k), original);
  site.version = 'apples';
  assert.equal(check(site), false);
  assert.equal(jobs.length, 0);
  assert.equal(original.pending, false);
  assert.equal(built.get(site.k), original);
});

test('mutating the cached village site invalidates only its stale generator', () => {
  const { jobs, check } = fixture();
  const s = { k: 'village:gate' };
  const other = { k: 'village:tree' };
  jobs.push(other, { k: s.k, version: s.version, s });
  assert.equal(check(s), false);
  s.version = 1;
  assert.equal(check(s), true);
  assert.deepEqual(jobs, [other]);
  jobs.push({ k: s.k, version: s.version, s });
  s.version = 2;
  assert.equal(check(s, false), false);
  assert.deepEqual(jobs, [other]);
  assert.deepEqual([check(s), check(s), check(s)], [false, false, true]);
});
