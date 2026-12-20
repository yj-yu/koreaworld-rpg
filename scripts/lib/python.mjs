import { spawnSync } from 'node:child_process';

// Pass one executable path to spawn/execFile, including paths with spaces.
export const python = process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3');

// Some client comparisons have an optional NumPy reference. Only a missing
// dependency can skip it. Fail on a broken interpreter or a failed fixture.
export function hasNumpy(command = python) {
  const check = spawnSync(command, ['-c', 'import numpy'], { encoding: 'utf8', windowsHide: true });
  if (check.error?.code === 'ENOENT') return false;
  if (check.error) throw check.error;
  if (check.status === 0) return true;
  if (/ModuleNotFoundError: No module named ['"]numpy['"]/.test(check.stderr)) return false;
  throw Error(`NumPy check failed (${check.signal ?? check.status}): ${check.stderr.trim()}`);
}
