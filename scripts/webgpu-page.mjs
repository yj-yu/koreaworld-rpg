// Adds the WebGPU version to a finished build as dist/webgpu.html, beside the normal game and with the same data.
// Usage, after `npm run build` and `npm run build:webgpu`: node scripts/webgpu-page.mjs [webgpuOut] [dist]
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { writeBuildId } from './vite-public-modules.mjs';

// The switch. true: every device with WebGPU gets the new renderer at the normal address, all others the current one.
// false is the way back. For one tab, ?gl=1 opens the current renderer at any time.
export const DEFAULT = false;

const TAG = /^[ \t]*<(?:script type="module"|link rel="(?:modulepreload|preload)")[^\n]*$/gm;
const ID = /data-build="([^"]+)"/;
// Runs in the page before any module is asked for. True opens the new renderer.
export function choose(W = window) {
  const q = new URLSearchParams(W.location.search), named = q.has('gpu') || q.has('tier'), KEY = 'seoulworld-rpg.gl';
  let off = false;
  try {
    if (named) W.sessionStorage.removeItem(KEY);
    // The wish stays with the tab and leaves the address, so that a shared link does not carry it.
    off = JSON.parse(W.localStorage.getItem('seoulworld-rpg.graphics.v1')) === 'old'; // public/lib/graphics-choice.js
    if (q.has('gl')) { q.delete('gl'); W.sessionStorage.setItem(KEY, 1); W.history.replaceState(W.history.state, '', W.location.pathname + (q.size ? '?' + q : '') + W.location.hash); off = true; }
    off ||= !!W.sessionStorage.getItem(KEY) || JSON.parse(W.localStorage.getItem('seoulworld-rpg.renderer.v1'))?.until > Date.now();
  } catch {}
  return named || !!W.navigator.gpu && !off;
}
// Runs first in the normal page while the switch is off: who chose the new renderer in the settings goes to its page.
export function follow(W = window, page = 'webgpu.html') {
  try {
    const L = W.localStorage, q = new URLSearchParams(W.location.search);
    if (!W.navigator.gpu || q.has('gl') || JSON.parse(L.getItem('seoulworld-rpg.graphics.v1')) !== 'new' || JSON.parse(L.getItem('seoulworld-rpg.renderer.v1'))?.until > Date.now()) return;
    // The rest of this page may still run. What it takes from the tab goes along.
    W.addEventListener('pagehide', () => { if (W.__koopResume) W.sessionStorage.setItem('koop.resume', JSON.stringify(W.__koopResume)); });
    W.location.replace(page + W.location.search + W.location.hash);
  } catch {}
}
// One page that starts either build. Everything both have in common stays as it is.
export function onePage(now, next) {
  const a = now.match(TAG) || [], b = next.match(TAG) || [], onlyA = a.filter(l => !b.includes(l)), onlyB = b.filter(l => !a.includes(l));
  const main = list => list.filter(l => l.includes('type="module"'));
  if (main(onlyA).length !== 1 || main(onlyB).length !== 1) throw Error('webgpu page: expected one start script in each build');
  // The scripts of the page are written once, so both builds have to carry the same ones.
  const plain = html => html.replace(TAG, '').replaceAll(ID.exec(html)[1], '').replace(/\s+/g, ' ');
  if (plain(now) !== plain(next)) throw Error('webgpu page: the two builds have different pages');
  const text = list => JSON.stringify(list.map(l => l.trim()).join('')).replaceAll('</script', '<\\/script');
  // The normal game comes first, so that the check for a new version finds both start scripts. See index.html.
  const start = `  <script>(${choose})(window) ? (window.__koopClassic = './', document.write(${text(onlyB)})) : document.write(${text(onlyA)})</script>`;
  const id = ID.exec(now)[1] + ID.exec(next)[1];
  return now.replace(main(onlyA)[0], () => start).replace(TAG, l => onlyA.includes(l) ? '' : l).replaceAll(ID.exec(now)[1], id);
}

function build() {
  const switched = process.env.WEBGPU_DEFAULT ? process.env.WEBGPU_DEFAULT === '1' : DEFAULT;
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
  const page = path.join(to, 'index.html'), offer = `${robots}\n  <meta name="koop-next" content="${switched ? './' : 'webgpu.html'}">`;
  let normal = fs.readFileSync(page, 'utf8');
  if (switched) normal = onePage(normal, html);
  fs.writeFileSync(page, normal.replace(robots, () => switched ? offer : `${offer}\n  <script>(${follow})()</script>`));
  if (switched) {
    writeBuildId(page);
    console.log('webgpu page: the normal address starts it where the device can');
  }
  console.log('webgpu page: ' + path.join(to, 'webgpu.html'));
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) build();
