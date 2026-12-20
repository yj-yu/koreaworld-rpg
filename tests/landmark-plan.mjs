// The fitters must reproduce the checked-in skyline, names and footprints
// even from a different working directory with legacy Python pipe encoding.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { landmarkPlan } from '../scripts/lib/landmark-plan.mjs';

function check(script, input) {
  const filename = fileURLToPath(new URL(script, import.meta.url));
  const args = [filename, '--check'];
  const env = { ...process.env, PYTHONUTF8: '0', PYTHONIOENCODING: 'cp949' };
  if (input !== undefined) {
    args.push('--stdin');
    env.PYTHON = 'unused-with-stdin';
  }
  return execFileSync(process.execPath, args, {
    cwd: import.meta.dirname, encoding: 'utf8', env, input, windowsHide: true,
  });
}

const gt = '../scripts/fit-gt-tower.mjs';
const plan = landmarkPlan('scripts/blender/gt_tower_plan.py');
assert.equal(check(gt), check(gt, JSON.stringify(plan)));
check('../scripts/fit-yeouido.mjs');
check('../scripts/fit-yeongdeungpo.mjs');
check('../scripts/fit-station-landmarks.mjs');

// The station fit must preserve the open floors added by the river skyline pass.
const station = landmarkPlan('scripts/blender/station_yeouido_geometry.py');
assert.deepEqual(station['lg-twin-towers'].walls, [...Array(12).fill(18), ...Array(5).fill(0)]);
console.log('Four Seoul landmark fitters reproduce the published data');
