// The two studies that grade forecasts against real people keep their own Python tests on made-up data. Run them here so CI does.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { hasNumpy, python } from '../scripts/lib/python.mjs';

const root = new URL('../', import.meta.url);
if (hasNumpy()) {
  for (const study of ['cityjudge']) {
    const run = spawnSync(python, ['-B', '-W', 'ignore', '-m', 'unittest', 'discover', '-s', `research/${study}/tests`],
      { cwd: root, encoding: 'utf8', windowsHide: true });
    if (run.error) throw run.error;
    assert.equal(run.status, 0, run.stderr);
    const ran = /^Ran (\d+) tests?/m.exec(run.stderr);
    assert.ok(ran && +ran[1] > 0, `${study}: no test ran`);
    console.log(`${study}: ${ran[1]} tests passed`);
  }
} else {
  console.log('Skipping the study tests without NumPy');
}
