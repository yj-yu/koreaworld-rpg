// Vite copies public/ unchanged. These modules are loaded by URL at runtime,
// so preserve file names, relative imports, exports and observable function names.
import fs from 'node:fs';
import path from 'node:path';
import { minifySync, parseSync } from 'vite';

const thirdParty = new Set(['lib/gltf-loader.js', 'lib/meshopt_decoder.js']);

export function publicModulesPlugin() {
  let publicDir;
  return {
    name: 'minify-public-modules',
    apply: 'build',
    configResolved({ build, publicDir: dir }) {
      publicDir = build.copyPublicDir && build.minify && !build.ssr && dir;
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
          if (!parseSync(file, text).module.hasModuleSyntax) continue;
          const { code, errors } = minifySync(file, text, {
            module: true,
            compress: { keepNames: { function: true, class: true } },
            mangle: { keepNames: true },
            codegen: { legalComments: 'inline' },
          });
          if (errors.length) throw new Error(file + ' ' + errors[0].message);
          const delta = Buffer.byteLength(text) - Buffer.byteLength(code);
          if (delta <= 0) continue;
          fs.writeFileSync(dest, code);
          saved += delta;
          count++;
        }
      }
      visit('');
      this.info(`Minified ${count} public modules, saved ${saved} bytes before compression`);
    },
  };
}
