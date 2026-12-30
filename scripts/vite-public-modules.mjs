// Vite copies public/ unchanged. These modules are loaded by URL at runtime,
// so preserve file names, relative imports, exports and observable function names.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { lookupSource } from './regional-page-keys.mjs';
import { minifySync, parseSync } from 'vite';

const thirdParty = new Set(['lib/gltf-loader.js', 'lib/meshopt_decoder.js']);

// Public files keep their names, and Pages lets browsers reuse them for ten minutes. Someone who came back right after a
// deploy ran the new game with old modules, and the first renamed function stopped every frame. The build therefore puts
// a content key behind each address: an import map covers every import on the page, fetch() adds the key for the data
// tables, and workers, which read neither, get it in their import strings here.
const roadEntry = 'structs/road-structs.js';
const skipped = /(?:^|\/)vendor\/|^(?:contribute|project)\/|^sw\.js$/; // sw.js: its address must never change
const dataFiles = /^(?:data|props|props-ext|traffic-ext|app-ext|structs|avatar-assets|i18n|models|models\/(?:citizens|fleet-light))\/[^/]+\.(?:json|bin|fmb)$|^data\/(?!arch-inst\/|lm-coll\/).+\.json$|^data\/(?:citizens|economy)\/[^/]+\.bin$|^models\/tree-[a-z]+\.glb$|^textures\/[^/]+\.webp$|^(?:zones|models\/citizens)\/[^/]+\.(?:json|glb)$|^population-v1\/(?:index|clock)\.bin$|^chunks\/(?:manifest\.json|(?:hlod|terrain_overview)\.bin)$/;
// Trail and menu indexes carry each page's SHA-256 prefix. Duplicating those
// addresses in the inline fetch map would charge every visit for unused catalogs.
const immutablePage = /^data\/(?:trails|local-meals)\/([0-9a-f]{16})\.json$/;
const toolchain = ['pack-chunks-v2', 'meshopt-lite-glbs', 'gzip-lite-glbs'];
// new URL('./x.js', import.meta.url), except inside import(): those addresses reach a worker.
const moduleUrl = /(import\s*\(\s*)?new URL\(\s*(['"])((?!\/|\w+:)[\w./-]+\.js)\2\s*,\s*import\.meta\.url/g;
// Style sheets, tables and pictures a module names the same way.
const fileUrl = /new URL\(\s*(['"])((?!\/|\w+:)[\w./-]+\.(?:css|json|bin|webp))\1\s*,\s*import\.meta\.url/g;
// aside(import.meta.url, ...) of lib/aside.js: the module sends itself to the shared helper worker.
const asides = /\baside\(\s*import\.meta\.url/;
// This module fetches others ahead of their use. It gets the names of everything each of them imports.
const aheadFile = 'app-ext/first-files.js', chainMark = 'const chains = {};';
const digest = (...parts) => parts.reduce((h, p) => h.update(p), createHash('sha256')).digest('base64url').slice(0, 6);

export function publicVersions(dir, salt = '') {
  const modules = new Map(), data = {}, classic = [];
  function visit(folder) {
    for (const entry of fs.readdirSync(path.join(dir, folder), { withFileTypes: true })) {
      const file = path.posix.join(folder, entry.name);
      if (skipped.test(entry.isDirectory() ? file + '/' : file)) continue;
      if (entry.isDirectory()) visit(file);
      else if (dataFiles.test(file)) {
        const page = immutablePage.exec(file), bytes = fs.readFileSync(path.join(dir, file));
        if (!page) data[file] = digest(salt, bytes);
        else if (!createHash('sha256').update(bytes).digest('hex').startsWith(page[1]))
          throw new Error('Incorrect ' + (file.startsWith('data/trails/') ? 'trail' : 'menu') + ' page digest: ' + file);
      }
      else if (file.endsWith('.js')) {
        const text = fs.readFileSync(path.join(dir, file), 'utf8'), mod = parseSync(file, text).module;
        modules.set(file, { text, mod });
        if (!mod.hasModuleSyntax) classic.push(file);
      }
    }
  }
  visit('');
  const resolve = (file, ref) => path.posix.join(path.posix.dirname(file), ref);
  const urls = file => [...modules.get(file).text.matchAll(moduleUrl)].filter(m => !m[1])
    .map(m => [m.index + m[0].indexOf(m[3], m[0].indexOf(m[2])) + m[3].length, resolve(file, m[3])]).filter(([, dep]) => modules.has(dep));
  // The key of such a file is the hash of its bytes, the same one scripts/content-keys.mjs gives the page.
  const kept = new Map(), fileKey = file => {
    if (!kept.has(file)) kept.set(file, fs.existsSync(path.join(dir, file)) ? digest(fs.readFileSync(path.join(dir, file))) : null);
    return kept.get(file);
  };
  const files = file => [...modules.get(file).text.matchAll(fileUrl)]
    .map(m => [m.index + m[0].indexOf(m[2], m[0].indexOf(m[1])) + m[2].length, fileKey(resolve(file, m[2]))]).filter(([, key]) => key);
  const imports = file => {
    const { text, mod } = modules.get(file);
    const refs = [...mod.staticImports, ...mod.staticExports.flatMap(e => e.entries)].map(e => e.moduleRequest).filter(Boolean)
      .map(r => [r.end - 1, r.value]);
    for (const { moduleRequest: r } of mod.dynamicImports) {
      const literal = /^(['"])(.*)\1$/.exec(text.slice(r.start, r.end));
      if (literal) refs.push([r.end - 1, literal[2]]);
    }
    return refs.filter(([, v]) => v.startsWith('.')).map(([at, v]) => [at, resolve(file, v)]).filter(([, dep]) => modules.has(dep));
  };
  // What has to be there before a module can run.
  const statics = file => { const { mod } = modules.get(file); return [...mod.staticImports, ...mod.staticExports.flatMap(e => e.entries)].map(e => e.moduleRequest?.value).filter(v => v?.startsWith('.')).map(v => resolve(file, v)).filter(dep => modules.has(dep)); };
  // Everything a worker can load.
  const inWorker = new Set(), open = [roadEntry, ...[...modules].filter(([, m]) => asides.test(m.text)).map(([f]) => f), ...[...modules.keys()].flatMap(f => urls(f).map(([, dep]) => dep))];
  while (open.length) {
    const file = open.pop();
    if (inWorker.has(file) || !modules.has(file)) continue;
    inWorker.add(file);
    open.push(...imports(file).map(([, dep]) => dep));
  }
  let ahead = '';
  if (modules.has(aheadFile)) {
    const { text } = modules.get(aheadFile), chains = {};
    if (!text.includes(chainMark)) throw new Error('No place for the chains in ' + aheadFile);
    for (const [, root] of text.matchAll(/'([\w/-]+\.js)'/g)) {
      if (!modules.has(root) || chains[root]) continue;
      const reach = new Set([root]);
      for (const f of reach) for (const dep of statics(f)) reach.add(dep);
      chains[root] = [...reach].slice(1);
    }
    ahead = chainMark.replace('{}', JSON.stringify(chains));
  }
  // Positions where the build writes a key, so an edited leaf also changes the files that name it.
  const edits = file => new Map([...urls(file), ...(inWorker.has(file) ? imports(file) : [])]);
  const keys = new Map();
  for (const file of modules.keys()) {
    const reach = new Set([file]);
    for (const f of reach) for (const dep of edits(f).values()) reach.add(dep);
    keys.set(file, digest(...[...reach].sort().flatMap(f => [modules.get(f).text, ...files(f).map(([, key]) => key), f === aheadFile ? ahead : ''])));
  }
  // [position, key] of every address to complete in a file
  const inserts = file => [...[...edits(file)].map(([at, dep]) => [at, keys.get(dep)]), ...files(file)].sort(([a], [b]) => b - a);
  return { modules: keys, data, classic, inserts, ahead };
}

// Runs before anything else on the page. The address must match the preload links below.
// Map chunks, models and other files keep plain addresses, so after a change of build the browser may still hold the old
// ones for ten minutes. During that time they are revalidated, which costs a short answer when they did not change.
// A page that hands an address to a worker gives it __koopKeyed(address), or the worker downloads the same file again.
const versionedFetch = (data, build) => '<script>(()=>{' + lookupSource(data) + `const base=new URL('.',document.baseURI),B=base.href,f=fetch;let T=0;
try{const k='koop.build',[b,t]=(localStorage.getItem(k)||'').split(' ');T=b==='${build}'?+t:b?Date.now()+6e5:0;localStorage.setItem(k,'${build} '+T)}catch{}
const K=window.__koopKey=u=>{const a=new URL(u,B),v=a.href.startsWith(B)&&!/[?&][\\w-]{4,6}$/.test(a.search)&&key(a.pathname.slice(base.pathname.length));return v?a.href+(a.search?'&':'?')+v:u};
window.__koopKeyed=u=>new URL(K(u),B).href;
window.fetch=function(u,o){try{const q=u instanceof Request,s=q?u.url:u,k=K(s),a=new URL(s,B);if(k!==s)u=q?new Request(k,u):k;else if(a.href.startsWith(B)&&Date.now()<T&&!/[?&][\\w-]{4,6}$/.test(a.search)&&!o?.cache&&(!q||u.cache==='default'))o={...o,cache:'no-cache'}}catch{}return f.call(this,u,o)}})()</script>`;

// Before the page asks for anything: with copies on the device (public/sw.js), three starts in a row that never reached play, or
// ?sw=0, delete the copies, and everything comes from the network again. Browsers look for a new sw.js by themselves only now and then, so each visit asks: that
// is how its switch reaches every device. The list of loaded files is longer than the browser's default.
const guardCopies = `<script>(()=>{try{performance.setResourceTimingBufferSize(4000);const L=localStorage,N=navigator.serviceWorker,s=/[?&]sw=([01])/.exec(location.search)?.[1],O='koop.sw.off',T='koop.sw.try';
if(s==='1'){L.removeItem(O);L.removeItem(T)}let n=N?.controller?(+L.getItem(T)||0)+1:0;if(n)L.setItem(T,n);if(s==='0'||n>3){L.setItem(O,s?9e15:Date.now()+864e5);L.removeItem(T);
caches.delete('koop-files-1');N?.getRegistration().then(r=>r?.unregister())}
else if(n)setTimeout(()=>N.getRegistration().then(r=>r?.update()).catch(()=>{}),5e3)}catch{}})()</script>`;

export function versionHtml(html, { modules, data, classic }) {
  const map = JSON.stringify({ imports: Object.fromEntries([...modules].map(([f, k]) => ['./' + f, './' + f + '?' + k])) });
  html = html.replace(/(<link[^>]*rel="preload"[^>]*href="\.\/)([^"?]+)(\?[^"]*)?"/g, (all, head, file, query) =>
    data[file] ? head + file + (query ? query + '&amp;' : '?') + data[file] + '"' : all);
  // An import map does not reach <script src>.
  for (const file of classic) html = html.replaceAll("new URL('" + file + "'", "new URL('" + file + '?' + modules.get(file) + "'");
  // The page itself names the bundle, so any change in code, modules or data tables is another build.
  const build = digest(html, map, JSON.stringify(data));
  const head = '<script type="importmap" data-build="' + build + '">' + map + '</script>\n' + guardCopies + '\n' + versionedFetch(data, build);
  // Before any script or module link. An import map that comes later is ignored.
  const start = /<meta charset[^>]*>/i.exec(html) || /^\s*<!doctype html>/i.exec(html);
  const at = start ? start.index + start[0].length : 0;
  return html.slice(0, at) + '\n' + head + html.slice(at);
}

// The page asks for this small file without the cache, to see at once whether a newer build is out.
export function writeBuildId(page) {
  const build = /data-build="([^"]+)"/.exec(fs.readFileSync(page, 'utf8'))?.[1];
  if (!build) throw new Error('No build id in ' + page);
  fs.writeFileSync(page + '.id', build);
}

export function publicModulesPlugin() {
  let publicDir, versions, copies;
  return {
    name: 'minify-public-modules',
    apply: 'build',
    configResolved({ build, publicDir: dir }) {
      publicDir = build.minify && !build.ssr && dir;
      copies = build.copyPublicDir;
    },
    buildStart() {
      // The steps after Vite repack some data files, so their code belongs to the key.
      if (publicDir && fs.existsSync(publicDir)) versions = publicVersions(publicDir, digest(...toolchain.map(n => fs.readFileSync('scripts/' + n + '.mjs'))));
    },
    // Keep URL-based loading and the PC source intact. Both Pages builds
    // serve these modules locally, including when chunk data lives on R2.
    transform(code, id) {
      if (!versions || !id.endsWith('/src/streamer.js')) return;
      if (!code.includes(roadEntry)) this.error('Missing road worker entry in streamer');
      return { code: code.replace(roadEntry, roadEntry + '?' + versions.modules.get(roadEntry)), map: null };
    },
    // The HUD registers classic scripts in order, before the main module.
    // Keep that order without adding a request or processing arbitrary scripts.
    transformIndexHtml: {
      order: 'post', // after the preload links
      handler(html) {
        if (!versions) return;
        return versionHtml(html, versions).replace(/<script data-minify>([\s\S]*?)<\/script>/g, (_, text) => {
          const { code, errors } = minifySync('hud.js', text, {
            module: false, compress: false, mangle: { keepNames: true },
            codegen: { legalComments: 'inline' },
          });
          if (errors.length) throw new Error(errors[0].message);
          if (/<\/script/i.test(code)) throw new Error('Unsafe inline script delimiter');
          return '<script>' + code + '</script>';
        });
      },
    },
    writeBundle({ dir }) {
      if (!publicDir || !copies || !dir || !fs.existsSync(publicDir)) return;
      const source = fs.realpathSync(publicDir), output = fs.realpathSync(dir);
      if (source === output) throw new Error('Cannot minify in the source directory');
      let count = 0, saved = 0;
      function visit(folder) {
        for (const entry of fs.readdirSync(path.join(source, folder), { withFileTypes: true })) {
          const file = path.posix.join(folder, entry.name);
          if (entry.isDirectory()) {
            if (entry.name !== 'vendor') visit(file);
            continue;
          }
          if (!entry.isFile() || !file.endsWith('.js') || thirdParty.has(file)) continue;
          const dest = path.join(output, file);
          if (!fs.existsSync(dest) || fs.realpathSync(dest) !== dest) continue;
          const text = fs.readFileSync(dest, 'utf8');
          // Leave classic scripts and their global bindings alone.
          const mod = parseSync(file, text).module;
          if (!mod.hasModuleSyntax) continue;
          let input = text;
          // One address for a module, whether a worker or the page asks for it.
          const key = versions.modules.get(file);
          if (key) for (const [at, dep] of versions.inserts(file)) input = input.slice(0, at) + '?' + dep + input.slice(at);
          if (file === aheadFile) input = input.replace(chainMark, () => versions.ahead);
          const { code, errors } = minifySync(file, input, {
            module: true,
            compress: { keepNames: { function: true, class: true } },
            mangle: { keepNames: true },
            codegen: { legalComments: 'inline' },
          });
          if (errors.length) throw new Error(file + ' ' + errors[0].message);
          // The last line repeats the key, so that public/sw.js can tell that a file belongs to its address.
          const result = (Buffer.byteLength(code) < Buffer.byteLength(input) ? code : input).trimEnd() + (key ? '\n//' + key : '');
          fs.writeFileSync(dest, result);
          saved += Buffer.byteLength(text) - Buffer.byteLength(result);
          count++;
        }
      }
      visit('');
      if (fs.existsSync(path.join(output, 'index.html'))) writeBuildId(path.join(output, 'index.html'));
      this.info(`Minified ${count} public modules, saved ${saved} bytes before compression`);
    },
  };
}
