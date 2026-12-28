// A material patch is compiled only when the landmark enters the camera.
// Exercise the shipped string transform before Three expands the #includes.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { threeShaderAssetsPlugin } from '../scripts/vite-three-shader-assets.mjs';
import { MeshStandardMaterial, ShaderLib } from 'three';
import { minifyGLSL, minifyGLSLInCode } from '../scripts/vite-glsl-minify.mjs';
import * as street from '../src/street-surfaces.js';

const src = readFileSync(new URL('../src/surface-highlights.js', import.meta.url), 'utf8');
const js = (minifyGLSLInCode(src) || src).replace(/from '(\.\/[^']+)'/g,
  (_, file) => 'from ' + JSON.stringify(new URL('../src/' + file, import.meta.url).href));
const finishes = await import('data:text/javascript;base64,' + Buffer.from(js).toString('base64'));
// The deferred glass code must see live changes of time and weather
// through the very same uniform objects as the first street draw.
for (const key of ['tracePass', 'streetIrradiance', 'windowRates', 'eveningFill', 'wetFrontage', 'STRIPS', 'roadDepth']) {
  assert.ok(street[key], key);
  assert.equal(finishes[key], street[key], key);
}
const { prepareLandmarkMaterial } = finishes;
for (const [id, name, varying = 'vParkNormal'] of [
  ['palace-kr-dosanseowon', 'Palace_Atlas.004', 'vDosan'],
  ['daegu-dodongseowon', 'dodongseowon_panel', 'vAcademy'],
  ['daegu-dodongseowon', 'dodongseowon_glow', 'vAcademy'],
  ['nonsan-donamseowon', 'donam_panel', 'vAcademy'],
  ['nonsan-donamseowon', 'donam_glow', 'vAcademy'],
  ['hamyang-namgyeseowon', 'namgye_panel', 'vAcademy'],
  ['hamyang-namgyeseowon', 'namgye_glow', 'vAcademy'],
  ['andong-byeongsanseowon-mandaeru', 'mandaeru_panel', 'vPavilion'],
  ['ganghwa-bugeunri-dolmen', 'ganghwa_dolmen_panel'],
  ['gochang-dolmen-park', 'gochang_panel'],
  ['hwasun-dolmen-park', 'hwasun_dolmen_park_panel'],
  ['suncheon-seonamsa-seungseongyo', 'seonamsa_panel'],
  ['haenam-daeheungsa-daeungbojeon', 'daeheungsa_panel', 'vTempleLight'],
  ...['changdeokgung','changdeokgung-donhwamun'].flatMap(id =>
    ['Stone_Granite','Timber_Dancheong','Roof_Giwa','Night_Emissive',
     id==='changdeokgung'?'Bronze_Gold':'Bronze_Hardware'].map(name=>[id,name,'vRoyal'])),
  ['busan-station-ktx', 'BusanStationKtx_panel', 'vBusan'],
  ['daejeon-korail-towers', 'DaejeonKorailTowers_panel', 'vOffice'],
  ['goryeong-jisan-tumuli', 'jisan_panel', 'vRidge'],
  ['haman-marisan-tumuli', 'marisan_panel', 'vRidge'],
  ['gimhae-daeseongdong-tumuli', 'gimhae_daeseongdong_panel', 'vRidge'],
  ['hapcheon-okjeon-tumuli', 'hapcheon_okjeon_panel', 'vRidge'],
  ['goseong-songhakdong-tumuli', 'goseong_songhakdong_panel', 'vRidge'],
  ['namwon-yugok-durak-tumuli', 'namwon_yugok_durak_panel', 'vRidge'],
  ['changnyeong-gyodong-tumuli', 'changnyeong_gyodong_panel', 'vRidge'],
]) {
  const mat = new MeshStandardMaterial();
  mat.name = name;
  prepareLandmarkMaterial(mat, false, null, null, id);
  const shader = { uniforms: {} };
  const stages = ['vertexShader', 'fragmentShader'];
  for (const key of stages) shader[key] = minifyGLSL(ShaderLib.standard[key], false).trim();
  mat.onBeforeCompile(shader);
  for (const key of stages) {
    assert.ok(shader[key].includes(varying), id + ' ' + key);
    const stuck = shader[key].split('\n').find(line => /\S\s*#|^\s*#include\s*<[^>]+>\s*\S/.test(line));
    assert.equal(stuck, undefined, id + ' ' + key + ' directive joined: ' + stuck);
  }
  mat.dispose();
}

// Vite emits both quoted and interpolated literals. Keep a single physical
// newline at either end, even when a comment or blank line disappears.
const declarations = 'uniform float uTest;\nvarying vec4 vStoneNeighbour;\n';
for (const source of [
  JSON.stringify('\n\n' + declarations + '  // end of declaration\n'),
  '`\n' + declarations + '${"float n = 1.;"}\n\n`',
]) {
  const input = 'const patch = ' + source + ';';
  const out = minifyGLSLInCode(input);
  assert.ok(out && out.length < input.length);
  const mod = await import('data:text/javascript;base64,' + Buffer.from(out + 'export {patch}').toString('base64'));
  assert.ok(mod.patch.startsWith('\nuniform ') && mod.patch.endsWith(';\n'));
}
console.log('[PASS] Landmark shader joins and GLSL preprocessor line boundaries');

// Exercise the build plugin, including the index indirection and emitted JSON.
// The compiler also patches these strings by exact match for snow and night.
const pack = threeShaderAssetsPlugin();
let data;
const emitFile = asset => {
  assert.equal(asset.name, 'three-shaders.json');
  data = JSON.parse(asset.source);
  return 'preload';
};
let count = 0;
for (const name of [
  'landmarks/night.js', 'tree-distance.js', 'tree-wind.js', 'props/streetlights.js',
  'props/park-props.js', 'props/sidewalk-props.js', 'props/boulevard-grates.js',
]) {
  const file = fileURLToPath(new URL('../src/' + name, import.meta.url));
  const source = readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
  const built = pack.transform.call({ emitFile }, source, file);
  const restored = built.slice(built.indexOf('\n') + 1).replace(/threeShaderData\[(\d+)\]/g, (_, i) => {
    assert.equal(typeof data[i], 'string');
    count++;
    return '`' + data[i] + '`';
  });
  const expected = source.replace(/\/\* glsl \*\/\s*(`[^`]*`)/g, (_, literal) => {
    const code = 'export default ' + literal + ';';
    return (minifyGLSLInCode(code) || code).slice('export default '.length, -1);
  });
  assert.equal(restored, expected, name);
}
assert.equal(count, 29);
console.log('[PASS] Street, landmark and park materials match all 29 inline shader fragments');

// The build also takes the spaces out of `void main() {`. A patch that searches for it with spaces works on the dev server only (the
// inside of the big airport terminals was invisible in the built game). Search with /void\s+main\s*\(\s*\)\s*\{/ instead.
const spaced = /\.(?:replace|replaceAll|split|indexOf|includes)\(\s*(['"`])void main\(\) \{/;
assert.ok(spaced.test("v.replace('void main() {', x)"));
for (const dir of ['src', 'public']) {
  const root = new URL('../' + dir + '/', import.meta.url);
  for (const f of readdirSync(root, { recursive: true })) if (f.endsWith('.js')) assert.ok(!spaced.test(readFileSync(new URL(f.replaceAll('\\', '/'), root), 'utf8')), dir + '/' + f);
}
console.log('[PASS] No shader patch depends on spaces the build removes');
