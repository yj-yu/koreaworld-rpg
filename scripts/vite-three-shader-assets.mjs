import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { minifyGLSL, minifyGLSLInCode } from './vite-glsl-minify.mjs';

const importId = 'virtual:seoul-three-shaders';
const virtualId = '\0' + importId;
const require = createRequire(import.meta.url);
const assetName = 'three-shaders.json';
const shaderPattern = /[\\/]three[\\/]src[\\/]renderers[\\/]shaders[\\/](ShaderChunk|ShaderLib)[\\/]([^\\/]+\.glsl\.js)$/;
const unsafe = /[\\\x60$]/;
const libExport = /export const (\w+) = \/\* glsl \*\/\x60([^\x60]*)\x60;\s*/g;

// [JS-DIET-10] The text the inline bundle carried: glslMinifyPlugin minifies each GLSL template literal on its own,
// so the same pass over the literal alone gives the same string (checked against the previous bundle, see TASKS JS-DIET-10).
function shippedText(shader) {
  const out = minifyGLSLInCode('export default \x60' + shader + '\x60;');
  return out ? out.slice(out.indexOf('\x60') + 1, out.lastIndexOf('\x60')) : shader;
}

// The Three.js source alias lets us extract the immutable shader sources before bundling.
// [JS-DIET-9] ShaderChunk sources of 3500+ chars. [JS-DIET-10] every other ShaderChunk source and every ShaderLib
// source too: ShaderChunk modules become `export default data[i]`, ShaderLib modules keep their export names.
export function threeShaderAssetsPlugin() {
  const root = path.resolve(path.dirname(require.resolve('three')), '../src/renderers/shaders');
  const sources = [];
  const modules = new Map();
  const add = text => sources.push(text) - 1;
  for (const name of fs.readdirSync(path.join(root, 'ShaderChunk')).sort()) {
    if (!name.endsWith('.glsl.js')) continue;
    const code = fs.readFileSync(path.join(root, 'ShaderChunk', name), 'utf8').replaceAll('\r\n', '\n');
    const shader = /^export default\s*\/\* glsl \*\/\s*\x60([\s\S]*)\x60;\s*$/.exec(code)?.[1];
    if (shader === undefined || unsafe.test(shader)) continue;
    modules.set('ShaderChunk/' + name, [['default', add(shader.length >= 3500 ? minifyGLSL(shader, false) : shippedText(shader))]]);
  }
  for (const name of fs.readdirSync(path.join(root, 'ShaderLib')).sort()) {
    if (!name.endsWith('.glsl.js')) continue;
    const code = fs.readFileSync(path.join(root, 'ShaderLib', name), 'utf8').replaceAll('\r\n', '\n');
    const found = [...code.matchAll(libExport)];
    if (!found.length || code.replace(libExport, '').trim() || found.some(m => unsafe.test(m[2]))) continue;
    modules.set('ShaderLib/' + name, found.map(m => [m[1], add(shippedText(m[2]))]));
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
      const m = shaderPattern.exec(id);
      const slots = m && modules.get(m[1] + '/' + m[2]);
      if (!slots) return;
      ref ??= this.emitFile({ type: 'asset', name: assetName, source: JSON.stringify(sources) });
      return "import threeShaderData from '" + importId + "';\n" + slots.map(([name, i]) => name === 'default'
        ? 'export default threeShaderData[' + i + '];'
        : 'export const ' + name + ' = threeShaderData[' + i + '];').join('\n');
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
