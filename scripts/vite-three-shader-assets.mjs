import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { minifyGLSL } from './vite-glsl-minify.mjs';

const importId = 'virtual:seoul-three-shaders';
const virtualId = '\0' + importId;
const require = createRequire(import.meta.url);
const assetName = 'three-shaders.json';
const chunkPattern = /[\\/]three[\\/]src[\\/]renderers[\\/]shaders[\\/]ShaderChunk[\\/]([^\\/]+\.glsl\.js)$/;

// The Three.js source alias lets us extract the immutable shader chunks before bundling.
export function threeShaderAssetsPlugin() {
  const dir = path.resolve(path.dirname(require.resolve('three')), '../src/renderers/shaders/ShaderChunk');
  const sources = [];
  const slots = new Map();
  for (const name of fs.readdirSync(dir).sort()) {
    if (!name.endsWith('.glsl.js')) continue;
    const code = fs.readFileSync(path.join(dir, name), 'utf8');
    const shader = /^export default\s*\/\* glsl \*\/\s*\x60([\s\S]*)\x60;\s*$/.exec(code)?.[1];
    if (!shader || shader.length < 3500 || /[\\\x60$]/.test(shader)) continue;
    slots.set(name, sources.length);
    sources.push(minifyGLSL(shader.replaceAll('\r\n', '\n'), false));
  }
  let ref;

  return {
    name: 'seoul-three-shader-assets',
    apply: 'build',
    buildStart() {
      ref = undefined;
    },
    resolveId(id) {
      if (id === importId) return virtualId;
    },
    load(id) {
      if (id !== virtualId) return;
      return [
        'const response = await fetch(import.meta.ROLLUP_FILE_URL_' + ref + ');',
        "if (!response.ok) throw new Error('Three.js shader data: HTTP ' + response.status);",
        'export default await response.json();',
      ].join('\n');
    },
    transform(_code, id) {
      const slot = slots.get(chunkPattern.exec(id)?.[1]);
      if (slot === undefined) return;
      ref ??= this.emitFile({ type: 'asset', name: assetName, source: JSON.stringify(sources) });
      return "import threeShaderData from '" + importId + "';\nexport default threeShaderData[" + slot + '];';
    },
    transformIndexHtml: {
      order: 'post',
      handler(_html, ctx) {
        if (!ctx.bundle) return;
        const src = Object.values(ctx.bundle).find(item => item.type === 'asset' && item.names?.includes(assetName))?.fileName;
        if (!src) return;
        return [{ tag: 'link', injectTo: 'head', attrs: { rel: 'preload', as: 'fetch', crossorigin: 'anonymous', href: './' + src } }];
      },
    },
  };
}
