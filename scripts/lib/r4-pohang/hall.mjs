// This theatre moved to Blender. Keep the regional CLI, including its
// single-ID mode, and let build-bespoke pack and mark the file once.
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export function hall() {
  const build = fileURLToPath(new URL('../../regional-landmarks/build-bespoke.mjs', import.meta.url));
  execFileSync(process.execPath, [build, 'culture-pohang-hall'], { stdio: 'inherit' });
}
