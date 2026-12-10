import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { minifyGLSL } from './vite-glsl-minify.mjs';

const importId = 'virtual:seoul-three-shaders';
const virtualId = '\0' + importId;
const require = createRequire(import.meta.url);
const assetName = 'three-shaders.json';
const chunkPattern = /[\\/]three[\\/]src[\\/]renderers[\\/]shaders[\\/]ShaderChunk[\\/]([^\\/]+\.glsl\.js)$/;
const libPattern = /[\\/]three[\\/]src[\\/]renderers[\\/]shaders[\\/]ShaderLib[\\/]([^\\/]+\.glsl\.js)$/;

// The Three.js source alias lets us extract the immutable shader chunks before bundling.
export function threeShaderAssetsPlugin() {
  const dir = path.resolve(path.dirname(require.resolve('three')), '../src/renderers/shaders/ShaderChunk');
  const sources = [];
  const slots = new Map();
  for (const name of fs.readdirSync(dir).sort()) {
    if (!name.endsWith('.glsl.js')) continue;
    const code = fs.readFileSync(path.join(dir, name), 'utf8');
    const shader = /^export default\s*\/\* glsl \*\/\s*\x60([\s\S]*)\x60;\s*$/.exec(code)?.[1];
    if (!shader || shader.length < 0 || /[\\\x60$]/.test(shader)) continue;
    slots.set(name, sources.length);
    sources.push(minifyGLSL(shader.replaceAll('\r\n', '\n'), false));
  }
  // ShaderLib/*.glsl.js: `export const vertex = ...; export const fragment = ...;` (material programs). Same JSON, so they cost no JS bytes either.
  const libDir = path.resolve(dir, '../ShaderLib'), libSlots = new Map();
  for (const name of fs.readdirSync(libDir).sort()) {
    if (!name.endsWith('.glsl.js')) continue;
    const code = fs.readFileSync(path.join(libDir, name), 'utf8').replaceAll('\r\n', '\n');
    const parts = [...code.matchAll(/export const (\w+) = \/\* glsl \*\/\x60([\s\S]*?)\x60;/g)];
    const rest = parts.reduce((c, m) => c.replace(m[0], ''), code).trim();
    if (!parts.length || rest || parts.some(m => /[\\\x60$]/.test(m[2]))) continue;
    libSlots.set(name, parts.map(m => { sources.push(minifyGLSL(m[2], false)); return [m[1], sources.length - 1]; }));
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
      const lib = libSlots.get(libPattern.exec(id)?.[1]);
      if (lib) {
        ref ??= this.emitFile({ type: 'asset', name: assetName, source: JSON.stringify(sources) });
        return "import threeShaderData from '" + importId + "';\n" + lib.map(([k, i]) => 'export const ' + k + ' = threeShaderData[' + i + '];').join('\n');
      }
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
