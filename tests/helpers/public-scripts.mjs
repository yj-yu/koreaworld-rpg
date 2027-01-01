import { readdirSync, statSync } from 'node:fs';
import path from 'node:path';

// Both gates inspect the runtime modules outside Vite's assets directory.
// A recursive listing by name probes the type of every terrain, mesh and
// map file across the mount. Use directory entries and follow links only
// when needed. Keep paths relative to the build as in the gzip inventory.
export function publicScriptsIn(root) {
  const dirs = [''], files = [];
  for (const dir of dirs) {
    for (const item of readdirSync(path.join(root, dir), { withFileTypes: true })) {
      if (!dir && item.name === 'assets') continue;
      if (item.isDirectory() || item.isSymbolicLink() &&
          statSync(path.join(root, dir, item.name), { throwIfNoEntry: false })?.isDirectory()) {
        dirs.push(path.join(dir, item.name));
      } else if (item.name.endsWith('.js')) files.push(path.join(dir, item.name));
    }
  }
  return files;
}
