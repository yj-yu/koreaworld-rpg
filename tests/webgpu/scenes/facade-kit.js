// The building materials of the streamer, rebuilt from the shipped patch text with small stand-in textures.
// Both renderers get the same uniform objects and geometry.
import { lightWithSky } from '/src/webgpu/light/sky-light.js';
import { W, H, json } from '../kit.js';
import { ShaderChunk } from 'three/src/renderers/shaders/ShaderChunk.js';
import { softenHighlights, streetLight } from '/src/surface-highlights.js';
import { portPatch } from '/src/webgpu/ports.js';

const pFrag = (s, pairs) => { for (const [k, v] of pairs || []) s = s.replace(`#include <${k}>`, `#include <${k}>\n${v}`); return s; };
export const n = value => ({ value });
// A repeatable picture: soft bands plus blocks, so a wrong coordinate or mip shows.
export function picture(T, size, fill, { layers = 0, srgb = false } = {}) {
  const px = new Uint8Array(size * size * 4 * (layers || 1));
  for (let i = 0; i < px.length / 4; i++) { const l = i / (size * size) | 0, x = i % size, y = (i / size | 0) % size; fill(x / size, y / size, l).forEach((v, k) => { px[i * 4 + k] = Math.max(0, Math.min(255, v * 255)); }); }
  const t = layers ? new T.DataArrayTexture(px, size, size, layers) : new T.DataTexture(px, size, size);
  Object.assign(t, { wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, magFilter: T.LinearFilter, minFilter: T.LinearMipmapLinearFilter, generateMipmaps: true, needsUpdate: true });
  if (layers) t.format = T.RGBAFormat;
  if (srgb) t.colorSpace = T.SRGBColorSpace;
  return t;
}
const wave = (x, f, p = 0) => .5 + .5 * Math.sin(6.2832 * (x * f + p));

// A 2x2 pixel block gives one slope, taken from its first row. WebGPU counts rows from the top and WebGL from the
// bottom, so fine relief gets other slopes at the same pixel. uSteady 1 swaps every slope of the patch for a fixed
// number and leaves the rest of the formula to be compared exactly.
export const steady = { value: 0 };
export function steadySlopes(s) {
  const own = ['dFdx', 'dFdy', 'fwidth'].flatMap(f => ['float', 'vec2', 'vec3'].map(t => `${t} own_${f}(${t} x) { return mix(${f}(x), ${t}(.01), uSteady); }`)).join('\n');
  s.uniforms.uSteady = steady;
  s.fragmentShader = 'uniform float uSteady;\n' + own + '\n' + s.fragmentShader.replace(/\b(dFdx|dFdy|fwidth)\(/g, 'own_$1(');
}

export async function streetMaterials(T) {
  const SH = await json('/public/data/streamer-shaders.json');
  ShaderChunk.fog_fragment = SH.ui.fogFragment;
  if (T.ShaderChunk) T.ShaderChunk.fog_fragment = SH.ui.fogFragment;
  const colour = picture(T, 64, (x, y) => [.42 + .16 * wave(x, 2), .34 + .14 * wave(y, 2, .2), .3 + .12 * wave(x + y, 1), 1]);
  const relief = picture(T, 64, (x, y) => [.46 + .08 * wave(x, 2), .46 + .08 * wave(y, 2), .44 + .14 * wave(x - y, 2), 1]);
  const array = picture(T, 64, (x, y, l) => [.2 + .5 * wave(x, 2 + l), .3 + .4 * wave(y, 3 + l), .5 + .3 * wave(x + y, 2), 1], { layers: 3 });
  const u = {
    uRelief: n(new Uint32Array(8)), uReliefAt: n(new T.Vector2()), uTrace: n(0), uWindowRates: n(new T.Vector4(.25, .3, .5, .7)), uNight: n(0), uWet: n(0), uSnow: n(0), uRain: n(0), uSkyTint: n(new T.Color(.5, .68, .9)),
    uFacadeFill: n(0), uR01O: n(new T.Vector3(0, 0, 0)), uExterior: n(1), uCladding: n(0), uScans: n(1), tScanTint: n(colour), tScanRelief: n(relief), uBlockEye: n(new T.Vector3(0, 2, 0)), uBlockMix: n(0), uBlock: n(colour),
    uR01Giwa: n(1), uR01Granite: n(1), uWallRough: n(1), uR01Fac: n(1), tR01Colour: n(array), tR01Data: n(array), tR01BrickA: n(colour), tR01At: n(relief), uRS: n(new T.Vector2(.5, 1)), uRD: n(.72),
  };
  const maps = { map: picture(T, 64, (x, y) => [.6 + .3 * wave(x, 4), .6 + .3 * wave(y, 4), .6, 1], { srgb: true }), emissiveMap: picture(T, 64, (x, y) => [.3 + .6 * wave(x, 2), .3 + .6 * wave(y, 2), .4, 1], { srgb: true }) };
  const { gl, r01v, t45v, r03u } = SH.misc, kind = {
    wall: { roughness: .9, metalness: .03, emissive: 0xffd18c }, glass: { roughness: .34, metalness: .04, emissive: 0x6da8e6 }, shop: { roughness: .65, metalness: .12, emissive: 0xffdca8 },
  };
  return { SH, u, maps, make(key) {
    const m = new T.MeshStandardMaterial({ vertexColors: true, ...kind[key], ...maps, emissiveIntensity: .8 });
    const [, , , vp, vh, fk] = SH.ui.hk.find(h => h[0] === key);
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u);
      s.vertexShader = vp === 'r01v' ? pFrag(s.vertexShader, r01v) : pFrag(s.vertexShader, [['common', `varying vec3 v${vp}W,v${vp}N,v${vp}L;${r03u}`], [vh || gl[6], `v${vp}W=(modelMatrix*vec4(transformed,1.)).xyz;v${vp}N=normalize(mat3(modelMatrix)*objectNormal);v${vp}L=mat3(modelMatrix)*transformed+(modelMatrix[3].xyz-uR01O);`]]);
      // The state of ten shop bays travels as bits, as in src/streamer.js.
      if (key === 'shop') s.vertexShader = pFrag(s.vertexShader, [['common', 'flat varying highp int vShopState;'],
        ['color_vertex', '#ifdef USE_COLOR\nvShopState = color.r >= 2. ? floatBitsToInt(color.r) : 0;\n#else\nvShopState = 0;\n#endif']]);
      if (key === 'wall') s.vertexShader = pFrag(s.vertexShader, [['common', '#ifndef USE_BATCHING_COLOR\n#undef USE_BATCHING\n#endif']]);
      s.fragmentShader = pFrag(s.fragmentShader, SH[fk]);
      s.vertexShader = pFrag(s.vertexShader, t45v);
      s.fragmentShader = pFrag(s.fragmentShader, [['common', gl[0]]]).replace('vMapUv.y>=512.', 'vT45>=256.');
      softenHighlights(s, fk);
      streetLight(s);
      steadySlopes(s);
    };
    m.customProgramCacheKey = () => 'scene-' + key;
    return m;
  } };
}

// Boxes with the attributes the chunk worker writes: one bay is 3 m wide, one floor 3.35 m high.
export function blocks(T, list) {
  const pos = [], nor = [], uv = [], col = [], det = [], idx = [];
  list.forEach(({ x, z, w, d, h, c, detail = null, tag = 0 }, b) => {
    const face = (p, nn, bays, roof) => {
      const at = pos.length / 3, row = 512 * (b * 2 + 1 + tag) + 16;
      p.forEach((v, i) => {
        pos.push(...v); nor.push(...nn); col.push(...c);
        uv.push(roof ? v[0] / 3 : [0, bays, bays, 0][i], roof ? v[2] / 3 : row + v[1] / 3.35);
        det.push(roof ? 9500 : detail ?? v[1]);
      });
      idx.push(at, at + 1, at + 2, at, at + 2, at + 3);
    };
    const [a, e, f, g] = [x - w / 2, x + w / 2, z - d / 2, z + d / 2], nx = Math.round(w / 3), nz = Math.round(d / 3);
    face([[a, 0, g], [e, 0, g], [e, h, g], [a, h, g]], [0, 0, 1], nx); face([[e, 0, f], [a, 0, f], [a, h, f], [e, h, f]], [0, 0, -1], nx);
    face([[e, 0, g], [e, 0, f], [e, h, f], [e, h, g]], [1, 0, 0], nz); face([[a, 0, f], [a, 0, g], [a, h, g], [a, h, f]], [-1, 0, 0], nz);
    face([[a, h, g], [e, h, g], [e, h, f], [a, h, f]], [0, 1, 0], 1, true);
  });
  const g = new T.BufferGeometry(), set = (k, a, s) => g.setAttribute(k, new T.BufferAttribute(new Float32Array(a), s));
  set('position', pos, 3); set('normal', nor, 3); set('uv', uv, 2); set('color', col, 3); set('surfaceDetail', det, 1); g.setIndex(idx);
  return g;
}
export function daylight(T, scene) {
  const sun = new T.DirectionalLight(0xfff0d8, 2.4), sky = new T.HemisphereLight(0xa8c8f0, 0x807868, 1.1);
  sun.position.set(30, 50, 40); scene.add(sun, sun.target, sky);
  scene.background = new T.Color(.55, .68, .82); scene.fog = new T.Fog(0xa0b4c8, 150, 1600);
}
export const camera = (T, a, b, fov = 55) => { const c = new T.PerspectiveCamera(fov, W / H, .3, 3000); c.position.set(...a); c.lookAt(...b); c.updateMatrixWorld(); return c; };
// The game converts built-in materials in its renderer. The test page uses a plain one, so do the same here.
export function converted(T, material) {
  if (!T.MeshStandardNodeMaterial) return material;
  const node = new T[material.type.replace('Material', 'NodeMaterial')]();
  for (const k in material) if (k in node && typeof material[k] !== 'function' && !['uuid', 'id', 'type'].includes(k)) node[k] = material[k];
  // Materials with one program share it, as they do in the game.
  const key = material.customProgramCacheKey(); node.customProgramCacheKey = () => key;
  lightWithSky(node, material);
  portPatch(node, material, null);
  return node;
}
