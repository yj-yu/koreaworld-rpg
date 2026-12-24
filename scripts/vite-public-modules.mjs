// Vite copies public/ unchanged. These modules are loaded by URL at runtime,
// so preserve file names, relative imports, exports and observable function names.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { minifySync, parseSync } from 'vite';

const thirdParty = new Set(['lib/gltf-loader.js', 'lib/meshopt_decoder.js']);

// Public files keep their names, and Pages lets browsers reuse them for ten minutes. Someone who came back right after a
// deploy ran the new game with old modules, and the first renamed function stopped every frame. The build therefore puts
// a content key behind each address: an import map covers every import on the page, fetch() adds the key for the data
// tables, and workers, which read neither, get it in their import strings here.
const roadEntry = 'structs/road-structs.js';
const skipped = /(?:^|\/)vendor\/|^(?:contribute|project)\//;
const dataFiles = /^(?:data|props|props-ext|traffic-ext|app-ext|structs|avatar-assets|i18n|models|models\/(?:citizens|fleet-light))\/[^/]+\.(?:json|bin|fmb)$|^data\/(?!arch-inst\/|lm-coll\/).+\.json$/;
const toolchain = ['pack-chunks-v2', 'meshopt-lite-glbs', 'gzip-lite-glbs'];
// Pages use the fetch wrapper for JSON. Workers need literal data URLs keyed here as well as their imports.
const workerUrl = /(import\s*\(\s*)?new URL\(\s*(['"])((?!\/|\w+:)[\w./-]+\.(?:js|json))\2\s*,\s*import\.meta\.url/g;
// aside(import.meta.url, ...) of lib/aside.js: the module sends itself to the shared helper worker.
const asides = /\baside\(\s*import\.meta\.url/;
const digest = (...parts) => parts.reduce((h, p) => h.update(p), createHash('sha256')).digest('base64url').slice(0, 6);

export function publicVersions(dir, salt = '') {
  const modules = new Map(), data = {}, classic = [];
  function visit(folder) {
    for (const entry of fs.readdirSync(path.join(dir, folder), { withFileTypes: true })) {
      const file = path.posix.join(folder, entry.name);
      if (skipped.test(entry.isDirectory() ? file + '/' : file)) continue;
      if (entry.isDirectory()) visit(file);
      else if (dataFiles.test(file)) data[file] = digest(salt, fs.readFileSync(path.join(dir, file)));
      else if (file.endsWith('.js')) {
        const text = fs.readFileSync(path.join(dir, file), 'utf8'), mod = parseSync(file, text).module;
        modules.set(file, { text, mod });
        if (!mod.hasModuleSyntax) classic.push(file);
      }
    }
  }
  visit('');
  const resolve = (file, ref) => path.posix.join(path.posix.dirname(file), ref);
  const urls = (file, includeData = false) => [...modules.get(file).text.matchAll(workerUrl)].filter(m => !m[1])
    .map(m => [m.index + m[0].indexOf(m[3], m[0].indexOf(m[2])) + m[3].length, resolve(file, m[3])])
    .filter(([, dep]) => modules.has(dep) || (includeData && data[dep]));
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
  // Everything a worker can load.
  const inWorker = new Set(), open = [roadEntry, ...[...modules].filter(([, m]) => asides.test(m.text)).map(([f]) => f), ...[...modules.keys()].flatMap(f => urls(f).map(([, dep]) => dep))];
  while (open.length) {
    const file = open.pop();
    if (inWorker.has(file) || !modules.has(file)) continue;
    inWorker.add(file);
    open.push(...imports(file).map(([, dep]) => dep));
  }
  // Positions where the build writes a key, so an edited leaf also changes the files that name it.
  const edits = file => new Map([...urls(file, inWorker.has(file)), ...(inWorker.has(file) ? imports(file) : [])]);
  const keys = new Map();
  for (const file of modules.keys()) {
    const reach = new Set([file]);
    // A table is a leaf. When it changes, invalidate the worker and the module that starts it.
    for (const f of reach) {
      if (modules.has(f)) for (const dep of edits(f).values()) reach.add(dep);
    }
    keys.set(file, digest(...[...reach].sort().map(f => modules.get(f)?.text ?? data[f])));
  }
  return { modules: keys, data, classic, edits };
}

// Runs before anything else on the page. The address must match the preload links below.
// A module shared with a worker can already have the right key.
// Map chunks, models and other files keep plain addresses, so after a change of build the browser may still hold the old
// ones for ten minutes. During that time they are revalidated, which costs a short answer when they did not change.
const versionedFetch = (data, build) => '<script>(()=>{const V=' + JSON.stringify(data) + `,B=new URL('.',document.baseURI).href,f=fetch;let T=0;
try{const k='koop.build',[b,t]=(localStorage.getItem(k)||'').split(' ');T=b==='${build}'?+t:b?Date.now()+6e5:0;localStorage.setItem(k,'${build} '+T)}catch{}
window.fetch=function(u,o){try{const q=u instanceof Request,a=new URL(q?u.url:u,B);if(a.href.startsWith(B)){const v=!q&&V[a.pathname.slice(new URL(B).pathname.length)];if(v){if(!a.search||!a.searchParams.has(v))a.search+=(a.search?'&':'?')+v;u=a.href}else if(Date.now()<T&&!o?.cache&&(!q||u.cache==='default'))o={...o,cache:'no-cache'}}}catch{}return f.call(this,u,o)}})()</script>`;

export function versionHtml(html, { modules, data, classic }) {
  const map = JSON.stringify({ imports: Object.fromEntries([...modules].map(([f, k]) => ['./' + f, './' + f + '?' + k])) });
  html = html.replace(/(<link[^>]*rel="preload"[^>]*href="\.\/)([^"?]+)(\?[^"]*)?"/g, (all, head, file, query) =>
    data[file] ? head + file + (query ? query + '&amp;' : '?') + data[file] + '"' : all);
  // An import map does not reach <script src>.
  for (const file of classic) html = html.replaceAll("new URL('" + file + "'", "new URL('" + file + '?' + modules.get(file) + "'");
  // The page itself names the bundle, so any change in code, modules or data tables is another build.
  const build = digest(html, map, JSON.stringify(data));
  const head = '<script type="importmap" data-build="' + build + '">' + map + '</script>\n' + versionedFetch(data, build);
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
          if (versions.modules.has(file)) for (const [at, dep] of [...versions.edits(file)].sort(([a], [b]) => b - a)) {
            const key = versions.modules.get(dep) ?? versions.data[dep];
            input = input.slice(0, at) + '?' + key + input.slice(at);
          }
          const { code, errors } = minifySync(file, input, {
            module: true,
            compress: { keepNames: { function: true, class: true } },
            mangle: { keepNames: true },
            codegen: { legalComments: 'inline' },
          });
          if (errors.length) throw new Error(file + ' ' + errors[0].message);
          const delta = Buffer.byteLength(text) - Buffer.byteLength(code);
          if (delta <= 0 && input === text) continue;
          const result = Buffer.byteLength(code) < Buffer.byteLength(input) ? code : input;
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
