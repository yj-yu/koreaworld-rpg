import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { minifyGLSL } from './vite-glsl-minify.mjs';

const importId = 'virtual:seoul-three-shaders';
const virtualId = '\0' + importId;
const require = createRequire(import.meta.url);
const assetName = 'three-shaders.json';

export function threeShaderAssetsPlugin() {
  const dir = path.resolve(path.dirname(require.resolve('three')), '../src/renderers/shaders/ShaderChunk');
  const suffix = '.glsl.js';
  const chunkNames = new Set(fs.readdirSync(dir).filter(name => name.endsWith(suffix))
    .map(name => name.slice(0, -suffix.length)));
  let ref;

  return {
    name: 'seoul-three-shader-assets',
    apply: 'build',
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
    transform(code, id) {
      // Three's package entry already contains its ShaderChunk sources as string literals.
      if (!/[\\/]three[\\/]build[\\/]three\.module\.js$/.test(id)) return;
      const sources = [];
      const transformed = code.replace(/^var (\w+) = ("(?:[^"\\]|\\.)*");\r?$/gm, (line, name, literal) => {
        if (!chunkNames.has(name)) return line;
        const shader = JSON.parse(literal);
        if (shader.length < 3500) return line;
        const slot = sources.length;
        sources.push(minifyGLSL(shader, false));
        return 'var ' + name + ' = threeShaderData[' + slot + '];';
      });
      if (!sources.length) return;
      ref = this.emitFile({ type: 'asset', name: assetName, source: JSON.stringify(sources) });
      return "import threeShaderData from '" + importId + "';\n" + transformed;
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
