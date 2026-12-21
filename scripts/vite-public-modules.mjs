// Vite copies public/ unchanged. These modules are loaded by URL at runtime,
// so preserve file names, relative imports, exports and observable function names.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { minifySync, parseSync } from 'vite';

const thirdParty = new Set(['lib/gltf-loader.js', 'lib/meshopt_decoder.js']);

// A query on the worker's entry URL is not inherited by its imports. Key
// each static dependency by its source and its own dependencies, so an
// edited leaf invalidates just that leaf and the paths leading to it.
const roadEntry = 'structs/road-structs.js';
function roadRequests(file, mod) {
  const requests = new Map();
  for (const { moduleRequest: r } of [...mod.staticImports, ...mod.staticExports.flatMap(e => e.entries)]) {
    if (!r?.value.startsWith('.')) continue;
    const dep = path.posix.join(path.posix.dirname(file), r.value);
    if (/^(structs|traffic-ext)\/.*\.js$/.test(dep)) requests.set(r.end - 1, dep);
  }
  return requests;
}

function roadVersions(dir) {
  const keys = new Map();
  function key(file) {
    if (keys.has(file)) {
      if (!keys.get(file)) throw new Error('Circular road module import at ' + file);
      return keys.get(file);
    }
    keys.set(file, null);
    const text = fs.readFileSync(path.join(dir, file), 'utf8');
    const hash = createHash('sha256').update(text);
    for (const dep of roadRequests(file, parseSync(file, text).module).values()) hash.update(key(dep));
    const id = hash.digest('base64url').slice(0, 8);
    keys.set(file, id);
    return id;
  }
  key(roadEntry);
  return keys;
}

export function publicModulesPlugin() {
  let publicDir, roads;
  return {
    name: 'minify-public-modules',
    apply: 'build',
    configResolved({ build, publicDir: dir }) {
      publicDir = build.copyPublicDir && build.minify && !build.ssr && dir;
    },
    // Keep URL-based loading and the PC source intact. Both Pages builds
    // serve these modules locally, including when chunk data lives on R2.
    transform(code, id) {
      if (!publicDir || !id.endsWith('/src/streamer.js')) return;
      if (!code.includes(roadEntry)) this.error('Missing road worker entry in streamer');
      roads = roadVersions(publicDir);
      return { code: code.replace(roadEntry, roadEntry + '?' + roads.get(roadEntry)), map: null };
    },
    // The HUD registers classic scripts in order, before the main module.
    // Keep that order without adding a request or processing arbitrary scripts.
    transformIndexHtml(html) {
      if (!publicDir) return;
      return html.replace(/<script data-minify>([\s\S]*?)<\/script>/g, (_, text) => {
        const { code, errors } = minifySync('hud.js', text, {
          module: false, compress: false, mangle: { keepNames: true },
          codegen: { legalComments: 'inline' },
        });
        if (errors.length) throw new Error(errors[0].message);
        if (/<\/script/i.test(code)) throw new Error('Unsafe inline script delimiter');
        return '<script>' + code + '</script>';
      });
    },
    writeBundle({ dir }) {
      if (!publicDir || !dir || !fs.existsSync(publicDir)) return;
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
          // The same module can be imported by several roads and by the
          // main thread (e.g. carriageway.js). Use one URL for all of them.
          if (roads) for (const [at, dep] of [...roadRequests(file, mod)].sort(([a], [b]) => b - a)) {
            if (roads.has(dep)) input = input.slice(0, at) + '?' + roads.get(dep) + input.slice(at);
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
      this.info(`Minified ${count} public modules, saved ${saved} bytes before compression`);
    },
  };
}
