// Run after npm run build. A visitor who returns right after a deploy must not mix cached and new files, and a page
// that did end up on an old build reloads once.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { runInNewContext } from 'node:vm';
import { parseSync } from 'vite';
import { publicScriptsIn } from './helpers/public-scripts.mjs';
import { publicVersions, versionHtml } from '../scripts/vite-public-modules.mjs';

const html = fs.readFileSync('dist/index.html', 'utf8');
const map = JSON.parse(/<script type="importmap" data-build="[\w-]{6}">(.*?)<\/script>/.exec(html)[1]).imports;
assert.ok(html.indexOf('importmap') < html.search(/rel="modulepreload"|type="module"|import\(/), 'the map comes before any module');

// Every module outside the bundle has a content key.
const keyed = new Map(Object.entries(map).map(([from, to]) => [from.slice(2), to.slice(2)]));
for (const [file, to] of keyed) assert.match(to.slice(file.length), /^\?[\w-]{6}$/, file);
let modules = 0;
for (const file of publicScriptsIn('dist').map(f => f.replaceAll('\\', '/'))) {
  if (/(?:^|\/)vendor\/|^(?:contribute|project)\//.test(file)) continue;
  assert.ok(keyed.has(file), file + ' is loaded without a content key');
  modules++;
  // Workers do not read the map. Each address they get in their code must equal the one in the map.
  const text = fs.readFileSync('dist/' + file, 'utf8');
  const keep = [...text.matchAll(/new URL\(\s*(["'`])([\w./-]+\.js(?:\?[\w-]+)?)\1\s*,\s*import\.meta\.url/g)]
    .filter(m => !/import\s*\(\s*$/.test(text.slice(0, m.index))).map(m => m[2]);
  const refs = parseSync(file, text).module.staticImports.map(i => i.moduleRequest.value).filter(v => v.includes('?'));
  for (const ref of [...keep, ...refs]) {
    const { pathname, search } = new URL(ref, 'http://x/' + file);
    assert.equal(pathname.slice(1) + search, keyed.get(pathname.slice(1)), file + ' -> ' + ref);
  }
}
assert.ok(modules > 600);
for (const f of fs.readdirSync('dist/assets').filter(f => f.endsWith('.js')))
  for (const [ref] of fs.readFileSync('dist/assets/' + f, 'utf8').matchAll(/structs\/road-structs\.js[?\w-]*/g)) assert.equal(ref, keyed.get('structs/road-structs.js'));

// fetch() asks for the same address as the preload link.
const wrap = /<script>(\(\(\)=>\{const V=[^]*?)<\/script>/.exec(html)[1];
const asked = [], page = 'https://example.com/koreaworld-rpg/?lang=ko';
const window = { fetch: u => asked.push(u) };
runInNewContext(wrap, { window, fetch: u => asked.push(String(u)), document: { baseURI: page }, URL });
const get = u => (window.fetch(u), asked.at(-1));
const links = [...html.matchAll(/rel="preload"[^>]*href="(\.\/data\/[^"]+)"/g)].map(m => new URL(m[1].replaceAll('&amp;', '&'), page).href);
assert.ok(links.length >= 6);
for (const link of links) assert.equal(get(link.replace(/[?&][\w-]{6}$/, '')), link);
assert.match(get('data/traffic-meta.json'), /\/data\/traffic-meta\.json\?[\w-]{6}$/);
assert.equal(get('chunks/manifest.json'), 'chunks/manifest.json');
assert.equal(get('https://other.example/data/traffic-meta.json'), 'https://other.example/data/traffic-meta.json');

// A changed leaf changes the files that name it and nothing else.
fs.mkdirSync('.cache', { recursive: true });
const dir = fs.mkdtempSync('.cache/versions-');
try {
  const put = (f, t) => fs.writeFileSync(dir + '/' + f, t);
  put('page.js', "import './leaf.js'; export const w = new Worker(new URL('./worker.js', import.meta.url));");
  put('worker.js', "import { a } from './leaf.js'; a();");
  put('leaf.js', 'export const a = 1;'); put('other.js', 'export {};'); put('classic.js', 'var x;');
  const one = publicVersions(dir); put('leaf.js', 'export const a = 2;'); const two = publicVersions(dir);
  const changed = [...one.modules.keys()].filter(f => one.modules.get(f) !== two.modules.get(f)).sort();
  assert.deepEqual(changed, ['leaf.js', 'page.js', 'worker.js']);
  assert.match(versionHtml("<!doctype html><script>s.src = new URL('classic.js', b)</script>", one), /new URL\('classic\.js\?[\w-]{6}'/);
} finally { fs.rmSync(dir, { recursive: true, force: true }); }

// The reload: only for a newer build, once per build, and never for a bug in the same build.
const guard = html.split('<script>').map(s => s.split('</script>')[0]).find(s => s.includes('koop.skew'));
const main = /<script[^>]*type="module"[^>]*src="([^"]+)"/.exec(html)[1], build = /data-build="([^"]+)"/.exec(html)[1];
async function visit(server, storage, act) {
  const on = {}; let reloads = 0;
  runInNewContext(guard, { window: {}, console, Date, JSON, isFinite, setTimeout: (f, ms) => { if (ms < 5000) f(); },
    sessionStorage: { getItem: k => storage[k] ?? null, setItem: (k, v) => { storage[k] = v; } },
    location: { pathname: '/', search: '', reload: () => reloads++ }, fetch: async () => ({ ok: true, text: async () => server }),
    addEventListener: (k, f) => { on[k] = f; },
    document: { documentElement: { lang: 'en' }, getElementById: () => null, addEventListener() {},
      querySelector: s => s.includes('data-build') ? { dataset: { build } } : { getAttribute: () => main } } });
  act(on);
  await new Promise(r => setImmediate(r));
  return reloads;
}
const freeze = on => { for (let i = 0; i < 100; i++) on.error({ message: 'r is not a function' }); };
const newer = html.replace(build, 'newone'), session = {};
assert.equal(await visit(html, {}, freeze), 0, 'a bug in the current build does not reload');
assert.equal(await visit(newer, session, freeze), 1, 'a mixed page moves to the new build');
assert.equal(await visit(newer, session, freeze), 0, 'no second reload for the same build');
assert.equal(await visit(newer, {}, on => { for (let i = 0; i < 29; i++) on.error({ message: 'once ' + i }); }), 0, 'separate errors do not reload');
assert.equal(await visit(newer, {}, on => on.unhandledrejection({ reason: { message: 'Failed to fetch dynamically imported module: x' } })), 1);
console.log('[PASS] Content keys on', modules, 'modules, workers and data, and one reload per new build');
