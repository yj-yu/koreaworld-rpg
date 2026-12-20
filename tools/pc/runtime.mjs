// Only original modules needed by the offline client. Keep the web module
// paths intact so a developer edits the source once for both clients.
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runtimeFiles } from './runtime-index.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));

export function stageRules(out, metadata) {
  const folder = join(out, 'simulation');
  for (const path of runtimeFiles(root)) {
    const dest = join(folder, path);
    mkdirSync(dirname(dest), { recursive: true });
    copyFileSync(join(root, path), dest);
  }
  writeFileSync(join(folder, 'tools/pc/area.json'), JSON.stringify(metadata));
  writeFileSync(join(folder, 'package.json'), '{"type":"module","private":true}\n');
  writeFileSync(join(folder, '.gdignore'), '');
}
