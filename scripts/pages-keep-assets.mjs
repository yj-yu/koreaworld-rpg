// Keep the hashed JS/CSS of recent Pages deploys next to the new build.
// Why: main deploys every few minutes (asset-sync), and every deploy replaces dist/assets.
// A tab opened before the deploy still asks for its own lazy chunks (hero landmark regions,
// GLTFLoader, traffic, ...). Without the old files those imports fail with 404 and landmarks
// stay as the plain far silhouette until the page is reloaded.
// Usage (pages.yml, after `npm run build`): node scripts/pages-keep-assets.mjs [keepDir] [distAssets]
import fs from 'node:fs';
import path from 'node:path';

const KEEP = process.argv[2] || '.pages-keep';
const DIST = process.argv[3] || 'dist/assets';
const MAX_AGE_MS = 3 * 24 * 3600 * 1000;
const HASHED = /-[A-Za-z0-9_-]{8}\.(js|css)$/;

const keepAssets = path.join(KEEP, 'assets');
const indexFile = path.join(KEEP, 'index.json');
fs.mkdirSync(keepAssets, { recursive: true });
let index = {};
try { index = JSON.parse(fs.readFileSync(indexFile, 'utf8')); } catch { index = {}; }

const now = Date.now();
let restored = 0, added = 0, pruned = 0;
for (const [name, seen] of Object.entries(index)) {
  const src = path.join(keepAssets, name);
  if (now - seen > MAX_AGE_MS || !fs.existsSync(src)) {
    fs.rmSync(src, { force: true });
    delete index[name];
    pruned++;
    continue;
  }
  const dst = path.join(DIST, name);
  if (!fs.existsSync(dst)) { fs.copyFileSync(src, dst); restored++; }
}
for (const name of fs.readdirSync(DIST)) {
  if (!HASHED.test(name) || index[name]) continue;
  fs.copyFileSync(path.join(DIST, name), path.join(keepAssets, name));
  index[name] = now;
  added++;
}
fs.writeFileSync(indexFile, JSON.stringify(index));
console.log(`pages-keep-assets: restored ${restored} old files, kept ${added} new, pruned ${pruned}, tracking ${Object.keys(index).length}`);
