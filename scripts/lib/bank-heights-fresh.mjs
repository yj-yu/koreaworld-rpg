// The road bank table (public/structs/bank-heights.js) follows from the terrain and road tiles. Two pull requests that
// each change a tile are right alone and leave the table stale together, so no single one of them can keep it fresh.
// The build and the test runner therefore make it again from the tiles they have. The copy in git serves the dev server
// and may lag behind by a merge.
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export function freshBankHeights() {
  const script = fileURLToPath(new URL('../build-bank-heights.mjs', import.meta.url));
  execFileSync(process.execPath, [script, '--write'], { stdio: 'inherit' });
}

// Before Vite copies public/.
export function bankHeightsPlugin() {
  return { name: 'koop-bank-heights', config: (_, { command }) => { if (command === 'build') freshBankHeights(); } };
}
