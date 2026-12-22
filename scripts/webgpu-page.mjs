// Adds the WebGPU version to a finished build as dist/webgpu.html, beside the normal game and with the same data.
// Usage, after `npm run build` and `npm run build:webgpu`: node scripts/webgpu-page.mjs [webgpuOut] [dist]
import fs from 'node:fs';
import path from 'node:path';
import { writeBuildId } from './vite-public-modules.mjs';

const [from = 'dist-webgpu', to = 'dist'] = process.argv.slice(2);
const html = fs.readFileSync(path.join(from, 'index.html'), 'utf8');
const robots = '<meta name="robots" content="noai, noimageai" />';
if (!html.includes(robots)) throw Error('webgpu page: robots line not found in index.html');
for (const name of fs.readdirSync(path.join(from, 'assets'))) {
  const file = path.join(to, 'assets', name), body = fs.readFileSync(path.join(from, 'assets', name));
  // Names carry a hash of the content. The normal game's own files are never replaced.
  if (fs.existsSync(file) && !fs.readFileSync(file).equals(body)) throw Error('webgpu page: another file is already called ' + name);
  fs.writeFileSync(file, body);
}
// A trial page. Search engines should keep pointing to the game.
fs.writeFileSync(path.join(to, 'webgpu.html'), html.replace(robots, `<meta name="robots" content="noindex, noai, noimageai" />
  <script>
    // Without WebGPU the normal game opens. src/webgpu/guard.js does the same when it fails later.
    window.__koopClassic = './';
    if (!navigator.gpu && !/[?&]gpu=/.test(location.search)) location.replace('./' + location.search + location.hash);
  </script>`));
writeBuildId(path.join(to, 'webgpu.html'));
console.log('webgpu page: ' + path.join(to, 'webgpu.html'));
