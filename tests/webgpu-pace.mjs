// The resolution and rhythm of the WebGPU renderer on simple model devices.
// node tests/webgpu-pace.mjs
import assert from 'node:assert/strict';
import { TIERS, createPacer } from '../src/webgpu/light/tiers.js';

const tier = TIERS.phone;
// gpu: ms for a full picture. work: ms of scripts. The screen shows whole steps of 1/60 s, or of 1/30 s in a power saving mode.
function play({ gpu, work = 6, step = 1000 / 60, seconds = 60, pacer = createPacer(1000 / 60, 1000 / 30), scale = tier.scale }) {
  const seen = [];
  for (let t = 0; t < seconds * 1000;) {
    const cost = Math.max(work, gpu * (scale / tier.scale) ** 2), ms = Math.max(step, step === 1000 / 60 ? cost : Math.ceil(cost / step - .01) * step);
    const next = pacer.step(ms, scale, tier, work);
    seen.push([t, scale, next]); scale = next; t += ms;
  }
  return { scale, target: pacer.target, pacer, changes: seen.filter(([t, a, b]) => t > seconds * 500 && a !== b).length };
}
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} is not ${b}`);
let r = play({ gpu: 10 });
near(r.scale, tier.scale); near(r.target, 1000 / 60);
r = play({ gpu: 24 });
near(r.target, 1000 / 60); assert.ok(r.scale < tier.scale && r.scale > tier.minScale, 'fewer pixels hold 60');
r = play({ gpu: 60 });
near(r.target, 1000 / 30); assert.ok(r.scale >= tier.minScale, 'out of reach of 60, an even 30');
r = play({ gpu: 10, work: 26 });
near(r.scale, tier.scale); near(r.target, 1000 / 30);
// An iPhone saving power shows 30 pictures a second. The picture must not stay blurred.
r = play({ gpu: 8, step: 1000 / 30, seconds: 14 });
near(r.target, 1000 / 30); assert.ok(r.scale > tier.minScale);
r = play({ gpu: 8, step: 1000 / 30, seconds: 600 });
assert.ok(r.changes < 40, r.changes + ' changes in 5 minutes');
// Back in a light place the fast rhythm returns.
r = play({ gpu: 60 }); r = play({ gpu: 9, pacer: r.pacer, scale: r.scale });
near(r.target, 1000 / 60); near(r.scale, tier.scale);
// A PC has one goal.
r = play({ gpu: 60, pacer: createPacer(1000 / 60) });
near(r.scale, tier.minScale); near(r.target, 1000 / 60);
console.log('[PASS] WebGPU pace: 60 where it can be held, else an even 30 with a sharper picture');
