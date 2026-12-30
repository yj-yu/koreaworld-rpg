import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { decodeDemPatches, patchHeight } from '../src/dem-patches.js';
import { PEAKS } from '../public/mountains/peaks.js';
import { sites } from '../public/mountains/tops.js';
import { build } from '../public/mountains/plants.js';
import { sculpt } from '../public/nature/kit.js';

// Run the plant builder against the old section-expanded path and the
// shared one. Count the predicate visits, not browser-dependent timings.
function vegetation(site, points, low, env) {
  let probes = 0;
  const path = {
    some(predicate) {
      return points.some(point => {
        probes++;
        return predicate(point);
      });
    },
  };
  const far = sculpt(), near = sculpt(), solids = [];
  const out = { far, near, solid: (...args) => solids.push(args) };
  for (const _ of build({ ...site, month: 5, path }, { ...env, low }, out)) {}
  return { probes, result: [far.done(site.x, site.z), near.done(site.x, site.z), solids] };
}

const raw = readFileSync('public/data/dem-patches.bin');
const patches = decodeDemPatches(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length));
function survey(blocked) {
  const env = {
    cover: () => 0,
    road: () => blocked,
    free: () => true,
  };
  let approaches = 0, green = 0, oldSlots = 0, slots = 0;
  const counts = [[0, 0], [0, 0]];
  for (const peak of PEAKS) {
    const dem = patches.filter(p => patchHeight([p], peak.x, peak.z));
    const H = (x, z) => patchHeight(dem, x, z)?.[0] ??
      peak.ele - .2 * Math.hypot(x - peak.x, z - peak.z);
    env.H = blocked ? (x, z) => H(x, z) + 20 : H;
    const tops = sites('tops', peak.x, peak.z, 310, env).filter(s => s.p === peak);
    const soil = sites('trail', peak.x, peak.z, 310, env)
      .filter(s => s.t === 'soil' && s.k.startsWith('p' + peak.id + 't:'));
    const expanded = soil.flatMap(s => s.way.pts);
    if (soil.length) {
      approaches++;
      assert(tops.length);
      const points = soil[0].way.pts;
      assert(soil.every(s => s.way.pts === points), 'verify the single way assumption');
      assert(tops.every(s => s.path === points), peak.id);
      oldSlots += expanded.length;
      slots += points.length;
    } else {
      assert(tops.every(s => !s.path.length), 'no stale path after a terrain change');
    }
    const plants = tops.find(s => s.part === 'green');
    if (!plants || !soil.length) continue;
    green++;
    for (const low of [false, true]) {
      const before = vegetation(plants, expanded, low, env);
      const after = vegetation(plants, plants.path, low, env);
      assert.deepEqual(after.result, before.result, peak.id);
      counts[+low][0] += before.probes;
      counts[+low][1] += after.probes;
    }
  }
  if (blocked) return assert.equal(approaches, 0);
  assert(approaches && green && slots < oldSlots);
  for (const [before, after] of counts) assert(after > 0 && after < before);
  console.log({ approaches, green, oldSlots, slots, counts });
}

// Keep slopes and visibility deterministic. Changing the ground version
// forces a replacement whose road clearance no longer allows a trail.
survey(false);
survey(true);
