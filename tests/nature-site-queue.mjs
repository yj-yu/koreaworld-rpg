import assert from 'node:assert/strict';
import test from 'node:test';
import { beginSite, siteJob, trimJobs } from '../public/nature/index.js';

test('only the active yard has mesh builders, retained across frame slices', () => {
  let calls = 0;
  const module = {
    R: 120,
    *build(site, env, out) {
      calls++;
      out.far.box(0, 0, 0, 1, 1, 1, [1, 1, 1]);
      out.solid(site.x, site.z, 1, env.height);
      yield;
      out.near.box(0, 0, 0, .4, .4, .4, [.5, .5, .5]);
    },
  };
  const jobs = Array.from({ length: 64 }, (_, i) =>
    siteJob(module, { x: 125393 + i, z: -107940, version: 2 }, 'yard:' + i));
  const active = jobs[0];
  assert.ok(jobs.every(j => !j.out && !j.gen));
  beginSite(active, { height: 14 });
  assert.equal(active.gen.next().done, false);
  const out = active.out;
  assert.ok(out.far.tris > 0);
  assert.equal(out.near.tris, 0);
  beginSite(active, { height: 22 });
  assert.equal(active.gen.next().done, true);
  assert.ok(out.near.tris > 0);
  assert.equal(active.out, out);
  assert.equal(calls, 1);
  assert.deepEqual(out.coll.map(c => c.top), [14]);
  assert.ok(jobs.slice(1).every(j => !j.out && !j.gen));
  trimJobs(jobs, 0, 0);
  assert.equal(jobs.length, 0);
});

test('moving across a county discards only distant work, including in-progress sites', () => {
  const m = { R: 120, *build() { yield; } };
  const jobs = [281, 280, 300, 301, -50].map((dx, i) =>
    siteJob(m, { x: -10000 + dx, z: 53000, r: i >= 2 ? 20 : 0 }, 'village:' + i));
  beginSite(jobs[0], {});
  jobs[0].gen.next();
  trimJobs(jobs, -10000, 53000);
  assert.deepEqual(jobs.map(j => j.k), ['village:1', 'village:2', 'village:4']);
  trimJobs(jobs, -10000, 53000);
  assert.equal(jobs.length, 3);
});
