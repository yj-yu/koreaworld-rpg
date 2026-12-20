// Fast, network-free end-to-end test for scripts/build-hd-survey.py,
// scripts/hd-survey.py and data/ngii/hd-codes.json. No data branch in CI.
import { execFileSync } from 'node:child_process';

import { python } from '../scripts/lib/python.mjs';

execFileSync(python, ['-B', 'tests/helpers/hd-survey.py'], {
  stdio: 'inherit', env: { ...process.env, PYTHONUTF8: '1' },
});
