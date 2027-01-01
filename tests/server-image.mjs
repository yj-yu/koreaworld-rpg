// The simulation server's image (docker/Dockerfile.rtx5080) copies single files. A program in it that imports a file nobody copied
// stops the server at its start (public/lib/car-tax.js, 2026-12-25). Follow every import from the three programs it starts.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { posix } from 'node:path';

const copied = [...readFileSync('docker/Dockerfile.rtx5080', 'utf8').matchAll(/^COPY\s+(\S+)\s+(\S+)\s*$/gm)].map(m => m[1]);
assert.ok(copied.length > 40, 'the COPY lines were not found');
const inside = f => copied.some(c => c === f || (c.endsWith('/') && f.startsWith(c)));
for (const c of copied) assert.ok(existsSync(c), c + ' is copied but does not exist');

const queue = [
  'research/seoulsim/macro-service.mjs',
  'research/seoulsim/society/mind-service.mjs',
  'scripts/refresh-kr-stats-anchors.mjs',
  'scripts/import-kr-personas.mjs',
  'scripts/bench-social-world-model.mjs',
  'scripts/export-paper-artifacts.mjs',
];
const seen = new Set(queue), missing = []; let imports = 0;
for (const f of queue) {
  // import x from './a.js', export * from './a.js', import './a.js', import('./a.js')
  for (const m of readFileSync(f, 'utf8').matchAll(/^\s*(?:import|export)\b[^'"`;]*?['"](\.[^'"]+\.m?js)[^'"]*['"]|\bimport\(\s*['"](\.[^'"]+\.m?js)[^'"]*['"]\s*\)/gm)) {
    const to = posix.join(posix.dirname(f), m[1] || m[2]);
    imports++;
    if (!inside(to)) missing.push(`${f} imports ${to}`);
    else if (!seen.has(to)) { seen.add(to); queue.push(to); }
  }
}
assert.ok(imports > 20, 'the imports were not found');
assert.deepEqual(missing, [], 'add a COPY line to docker/Dockerfile.rtx5080');
console.log(`server-image ok: ${queue.length} programs, ${imports} imports, all copied`);
