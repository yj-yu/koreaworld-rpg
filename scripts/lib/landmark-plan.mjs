import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { python } from './python.mjs';

// Plans contain Korean names. Python can use a different code page for
// pipes than for the terminal, including when PYTHONIOENCODING is set.
export function landmarkPlan(script, ...args) {
  const output = execFileSync(python, ['-B', '-X', 'utf8', script, ...args], {
    cwd: path.resolve(import.meta.dirname, '../..'),
    encoding: 'utf8',
    env: { ...process.env, PYTHONIOENCODING: 'utf-8' },
    windowsHide: true,
  });
  return JSON.parse(output);
}
