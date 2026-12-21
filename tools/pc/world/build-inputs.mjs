// The atlas worker records the actual files requested by the game loader,
// including missing neighbours. A changed chunk invalidates every view
// that uses it, even across a region boundary. No tracking in web play.
import { readFileSync as read, existsSync as exists } from 'node:fs';
import { relative,sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { workerData } from 'node:worker_threads';
const root=fileURLToPath(new URL('../../../',import.meta.url));
const inputs=workerData?.capture ? new Set([
  'package-lock.json','package.json','world.json','public/data/world-static.json',
  'public/data/han-river.json','tools/pc/world/compile-region.mjs','tools/pc/world/build-inputs.mjs'
]) : null;

export function observe(file) {
  if (!inputs) return;
  const key=relative(root,typeof file==='string' && !file.startsWith('file:')?file:fileURLToPath(file)).split(sep).join('/');
  if (key.startsWith('../') || key.includes('node_modules/')) return;
  inputs.add(key);
}
export function readFileSync(file) {
  observe(file);
  return read(file);
}
export function existsSync(file) {
  observe(file);
  return exists(file);
}
export function recipe() {
  return inputs ? Array.from(inputs).sort() : undefined;
}
