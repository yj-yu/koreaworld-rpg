import assert from 'node:assert/strict';
import { siteShift } from '../public/jobs/construction-site.js';
const plan = { id: 'site:busan:01', capacity: 2, stages: [
  { material: 'soil', units: 2, loader: 'excavator', source: { x: 10, z: 20, radius: 4 }, target: { x: 40, z: 20, radius: 5 } },
  { material: 'gravel', units: 1, loader: 'excavator', source: { x: 50, z: 20, radius: 4 }, target: { x: 80, z: 20, radius: 5 } },
] };
const at = (x, z, radius = 1) => ({ x, z, radius });
const base = { order: plan.id, stopped: true, clear: true, control: 'excavator', tool: at(10, 20), truck: at(10, 20), bedZone: at(10, 20) };
const job = siteShift(plan);
assert.equal(job.nextAction, 'scoop'); assert.equal(job.finish('scoop', 0, base), true);
assert.equal(job.finish('scoop', 1, base), false);
assert.equal(job.finish('load', 1, { ...base, tool: at(10, 20), truck: at(10, 20), bedZone: at(10, 20) }), true);
assert.equal(job.finish('unload', 2, { ...base, control: 'truck', truck: at(40, 20) }), true);
assert.equal(job.finish('scoop', 3, { ...base, tool: at(10, 20) }), true);
assert.equal(job.finish('load', 4, { ...base, tool: at(10, 20), truck: at(10, 20), bedZone: at(10, 20) }), true);
assert.equal(job.finish('unload', 5, { ...base, control: 'truck', truck: at(40, 20) }), true);
assert.equal(job.snapshot().step, 1); assert.equal(job.snapshot().delivered, 0);
assert.equal(job.finish('scoop', 6, { ...base, tool: at(50, 20) }), true);
assert.equal(job.finish('load', 7, { ...base, tool: at(50, 20), truck: at(50, 20), bedZone: at(50, 20) }), true);
assert.equal(job.finish('unload', 8, { ...base, control: 'truck', truck: at(80, 20) }), true);
assert.equal(job.complete, true); assert.equal(job.finish('unload', 9, { ...base, control: 'truck', truck: at(80, 20) }), false);
const saved = job.snapshot(); const restored = siteShift(plan, saved); assert.equal(restored.complete, true); assert.deepEqual(restored.snapshot(), saved);
assert.throws(() => siteShift(plan, { id: plan.id, step: 0, delivered: 0, bed: 2, bucket: 1, revision: 0 }));
assert.throws(() => siteShift({ ...plan, stages: [{ ...plan.stages[0], source: { x: 10, z: 20, radius: 40 } }] }));
console.log('construction site contract tests passed');