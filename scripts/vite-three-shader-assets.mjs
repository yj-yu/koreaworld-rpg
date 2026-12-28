import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { cloudSky } from '../src/sky-clouds.js';
import { minifyGLSL, minifyGLSLInCode } from './vite-glsl-minify.mjs';

const importId = 'virtual:seoul-three-shaders';
const virtualId = '\0' + importId;
const require = createRequire(import.meta.url);
const assetName = 'three-shaders.json';
const shaderPattern = /[\\/]three[\\/]src[\\/]renderers[\\/]shaders[\\/](ShaderChunk|ShaderLib)[\\/]([^\\/]+\.glsl\.js)$/;
const unsafe = /[\\\x60$]/;
const libExport = /export const (\w+) = \/\* glsl \*\/\x60([^\x60]*)\x60;\s*/g;

// The text the inline bundle carried: glslMinifyPlugin minifies each GLSL template literal on its own,
// so the same pass over the literal alone gives the same string (checked against the previous bundle, see TASKS).
function shippedText(shader) {
  const out = minifyGLSLInCode('export default \x60' + shader + '\x60;');
  return out ? out.slice(out.indexOf('\x60') + 1, out.lastIndexOf('\x60')) : shader;
}

// The Three.js source alias lets us extract the immutable shader sources before bundling.
// ShaderChunk sources of 3500+ chars. every other ShaderChunk source and every ShaderLib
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
  // The addon ships two large GLSL literals. Store their final sources
  // in the same hashed preload as ShaderLib, excluding Three's unused FBM.
  const skyPath = require.resolve('three/addons/objects/Sky.js').replaceAll('\\', '/');
  const sky = fs.readFileSync(skyPath, 'utf8').replaceAll('\r\n', '\n');
  const skySlots = [];
  const packedSky = sky.replace(/(vertexShader|fragmentShader):\s*\/\* glsl \*\/\s*\x60([^\x60]*)\x60/g,
    (_, name, text) => {
      if (unsafe.test(text)) throw new Error('Unexpected interpolation in Sky.' + name);
      skySlots.push(name);
      const program = name === 'fragmentShader' ? cloudSky(text) : text;
      return name + ': threeShaderData[' + add(minifyGLSL(program, false)) + ']';
    });
  if (skySlots.join() !== 'vertexShader,fragmentShader') throw new Error('Three Sky shader definitions changed');
  // Environment reflections and the final colour transform use the same
  // renderer and preload. Extract constants directly from Three's sources.
  // No runtime substitution and no new request on the critical path.
  const lighting = new Map();
  for (const [name, count] of [
    ['extras/PMREMGenerator.js', 5],
    ['renderers/webgl/WebGLOutput.js', 2],
    ['renderers/WebGLCubeRenderTarget.js', 2],
  ]) {
    const file = path.resolve(root, '../..', name).replaceAll('\\', '/');
    const source = fs.readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
    const constants = new Map(Array.from(source.matchAll(/^const (\w+_SAMPLES) = (\d+);/gm),
      ([, key, value]) => [key, value]));
    let found = 0;
    const packed = source.replace(/\/\* glsl \*\/\s*\x60([^\x60]*)\x60/g, (_, body) => {
      const text = body.replace(/\$\{\s*(\w+_SAMPLES)\s*\}/g, (match, key) => constants.get(key) ?? match);
      if (unsafe.test(text)) throw new Error('Unexpected interpolation in ' + name);
      found++;
      return 'threeShaderData[' + add(shippedText(text)) + ']';
    });
    if (found !== count) throw new Error('Three shader definitions changed in ' + name);
    lighting.set(file, packed);
  }
  // Static fragments for authored glass, displays and clocks share the
  // renderer's shader dictionary. Keep live uniforms and patches in JS.
  for (const name of ['street-surfaces.js', 'surface-highlights.js']) {
    const facadeFile = fileURLToPath(new URL('../src/' + name, import.meta.url)).replaceAll('\\', '/');
    const facadeSource = fs.readFileSync(facadeFile, 'utf8').replaceAll('\r\n', '\n');
    lighting.set(facadeFile, facadeSource.replace(/\/\* glsl \*\/\s*\x60([^\x60]*)\x60/g, (_, text) => {
      if (unsafe.test(text)) throw new Error('Unexpected interpolation in facade GLSL');
      // Fragments can follow an expanded #include ending in #endif.
      // They are preprocessor input, so retain a physical line break at both joins.
      return 'threeShaderData[' + add('\n' + minifyGLSL(text, false) + '\n') + ']';
    }));
  }
  // Keep street and landmark material sources together in the existing hashed preload.
  // Preserve the shipped text exactly. Weather patches and WebGPU look for lines in it.
  for (const [name, count] of [
    ['signs.js', 3], ['window-interior.js', 2], ['landmarks/night.js', 5],
    ['tree-distance.js', 5], ['tree-wind.js', 7], ['props/streetlights.js', 3],
    ['props/park-props.js', 3], ['props/sidewalk-props.js', 5], ['props/boulevard-grates.js', 1],
  ]) {
    const file = fileURLToPath(new URL('../src/' + name, import.meta.url)).replaceAll('\\', '/');
    let found = 0;
    lighting.set(file, fs.readFileSync(file, 'utf8').replaceAll('\r\n', '\n').replace(/\/\* glsl \*\/\s*\x60([^\x60]*)\x60/g, (_, text) => {
      if (unsafe.test(text)) throw new Error('Unexpected interpolation in ' + name);
      found++;
      return 'threeShaderData[' + add(shippedText(text)) + ']';
    }));
    if (found !== count) throw new Error('Shader text changed in ' + name + ': found ' + found);
  }
  // Keep the immutable CSS material palette beside the other renderer
  // lookup tables. Values, key order and Color.NAMES are preserved.
  const colorsPath = path.resolve(root, '../../math/Color.js').replaceAll('\\', '/');
  const colors = fs.readFileSync(colorsPath, 'utf8');
  const table = /const _colorKeywords = (\{[^}]*\});/.exec(colors);
  const palette = Object.fromEntries(Array.from(table?.[1].matchAll(/'([a-z]+)':\s*0x([\da-f]{6})/gi) || [],
    ([, name, hex]) => [name, parseInt(hex,16)]));
  if (Object.keys(palette).length !== 148) throw new Error('Unexpected Three.js colour table');
  lighting.set(colorsPath, colors.replace(table[0], 'const _colorKeywords = threeShaderData[' + add(palette) + '];'));
  // The RG16F split-sum texture is shader data too. Put its two byte
  // planes in the same hashed preload. The high bytes are less noisy
  // than the mantissas. Reconstruct words explicitly on either endian.
  const dfgPath = path.join(root, 'DFGLUTData.js').replaceAll('\\', '/');
  const dfg = fs.readFileSync(dfgPath, 'utf8');
  const lut = /const DATA = new Uint16Array\(\s*\[([^\]]*)\]\s*\);/.exec(dfg);
  const words = lut?.[1].split(',').map(s => s.trim()).filter(Boolean);
  if (words?.length !== 512 || !words.every(s => /^0x[\da-f]{4}$/i.test(s)))
    throw new Error('Unexpected format for Three.js 16x16 RG16F DFG texture');
  const pixels = Buffer.alloc(1024);
  words.forEach((word, i) => {
    pixels[i] = Number(word) >>> 8;
    pixels[512 + i] = Number(word) & 255;
  });
  const index = add(pixels.toString('base64'));
  lighting.set(dfgPath, dfg.replace(lut[0],
    'const bytes = atob(threeShaderData[' + index + ']);\n' +
    'const DATA = Uint16Array.from({length:512},(_,i)=>bytes.charCodeAt(i)*256+bytes.charCodeAt(i+512));'));
  let ref, sawSky;

  return {
    name: 'seoul-three-shader-assets',
    apply: 'build',
    config() { return { define: { __PACKED_SKY__: 'true' } }; },
    buildStart() {
      ref = undefined;
      sawSky = false;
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
      const isSky = id.replaceAll('\\', '/') === skyPath;
      const light = lighting.get(id.replaceAll('\\', '/'));
      if (!slots && !isSky && !light) return;
      ref ??= this.emitFile({ type: 'asset', name: assetName, source: JSON.stringify(sources) });
      const header = "import threeShaderData from '" + importId + "';\n";
      if (light) return header + light;
      if (isSky) { sawSky = true; return header + packedSky; }
      return header + slots.map(([name, i]) => name === 'default'
        ? 'export default threeShaderData[' + i + '];'
        : 'export const ' + name + ' = threeShaderData[' + i + '];').join('\n');
    },
    transformIndexHtml: {
      order: 'post',
      handler(_html, ctx) {
        if (!ctx.bundle) return;
        if (!sawSky) throw new Error('Missing packed Sky module');
        const src = Object.values(ctx.bundle).find(item => item.type === 'asset' && item.names?.includes(assetName))?.fileName;
        if (!src) return;
        return [{ tag: 'link', injectTo: 'head', attrs: { rel: 'preload', as: 'fetch', crossorigin: 'anonymous', href: './' + src } }];
      },
    },
  };
}
