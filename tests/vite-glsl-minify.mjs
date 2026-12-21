// A material patch is compiled only when the landmark enters the camera.
// Exercise the shipped string transform before Three expands the #includes.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MeshStandardMaterial, ShaderLib } from 'three';
import { minifyGLSL, minifyGLSLInCode } from '../scripts/vite-glsl-minify.mjs';

const src = readFileSync(new URL('../src/surface-highlights.js', import.meta.url), 'utf8');
const js = (minifyGLSLInCode(src) || src).replace(/from '(\.\/[^']+)'/g,
  (_, file) => 'from ' + JSON.stringify(new URL('../src/' + file, import.meta.url).href));
const { prepareLandmarkMaterial } = await import('data:text/javascript;base64,' + Buffer.from(js).toString('base64'));
for (const [id, name, varying = 'vParkNormal'] of [
  ['palace-kr-dosanseowon', 'Palace_Atlas.004', 'vDosan'],
  ['daegu-dodongseowon', 'dodongseowon_panel', 'vAcademy'],
  ['daegu-dodongseowon', 'dodongseowon_glow', 'vAcademy'],
  ['nonsan-donamseowon', 'donam_panel', 'vAcademy'],
  ['nonsan-donamseowon', 'donam_glow', 'vAcademy'],
  ['hamyang-namgyeseowon', 'namgye_panel', 'vAcademy'],
  ['hamyang-namgyeseowon', 'namgye_glow', 'vAcademy'],
  ['gyeongju-oksanseowon', 'oksan_panel', 'vAcademy'],
  ['gyeongju-oksanseowon', 'oksan_glow', 'vAcademy'],
  ['jangseong-piramseowon', 'piram_panel', 'vAcademy'],
  ['jangseong-piramseowon', 'piram_glow', 'vAcademy'],
  ['jeongeup-museongseowon', 'museong_panel', 'vAcademy'],
  ['jeongeup-museongseowon', 'museong_glow', 'vAcademy'],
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
  ['daejeon-station-ktx', 'daejeon-station-ktx_panel', 'vConcourse'],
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
