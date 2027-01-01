// The city builders load their road rules by address (public/structs/road-structs.js). As single files that is some forty
// requests, five steps deep: on a phone line the first tiles waited for each step. The build writes them into the entry
// as one file. Its content key already covers everything it imports, and the single files stay for the page and the tools.
import fs from 'node:fs';
import path from 'node:path';
import { rolldown } from 'rolldown';
import { keyOf } from './content-keys.mjs';

const ENTRY = 'structs/road-structs.js';

export async function roadBundle(input) {
  const bundle = await rolldown({ input, external: /^node:/, treeshake: { moduleSideEffects: true }, logLevel: 'silent' });
  try {
    const { output } = await bundle.generate({ format: 'esm', codeSplitting: false, comments: { legal: true, annotation: false, jsdoc: false },
      minify: { compress: { keepNames: { function: true, class: true } }, mangle: { keepNames: true } } });
    if (output.length !== 1) throw new Error('The road rules must stay one file');
    return output[0].code;
  } finally { await bundle.close(); }
}

export function roadBundlePlugin() {
  let publicDir;
  return {
    name: 'road-rules-bundle',
    apply: 'build',
    configResolved({ build, publicDir: dir }) { publicDir = build.minify && !build.ssr && build.copyPublicDir && dir; },
    writeBundle: {
      // After the copy of public/ has been minified and keyed.
      order: 'post', sequential: true,
      async handler({ dir }) {
        const dest = publicDir && path.join(dir, ENTRY);
        if (!dest || !fs.existsSync(dest)) return;
        // Tables get the key of their bytes, and the last line keeps the key of the module: public/sw.js checks both.
        const last = /\n\/\/[\w-]{6}$/.exec(fs.readFileSync(dest, 'utf8'))?.[0] ?? '', code = await roadBundle(path.join(publicDir, ENTRY));
        fs.writeFileSync(dest, code.trimEnd().replace(/(new URL\(\s*(["'`]))([\w./-]+\.(?:json|bin))(?=\2\s*,\s*import\.meta\.url)/g, (all, head, q, ref) => {
          const file = path.join(path.dirname(dest), ref);
          return fs.existsSync(file) ? all + '?' + keyOf(fs.readFileSync(file)) : all;
        }) + last);
      },
    },
  };
}
