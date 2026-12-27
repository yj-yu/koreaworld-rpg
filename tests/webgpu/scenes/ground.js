// Roads, pavements, markings, terrain and the far ground sheet. The GLSL side runs the patches the way
// src/streamer.js and src/korea-stream.js put them together. The node side gives the same material to the port.
import { W, H, json } from '../kit.js';
import { lineNormal } from '/public/traffic-ext/guide-curves.js';

const include = (s, pairs) => { for (const [k, v] of pairs || []) s = s.replace(`#include <${k}>`, `#include <${k}>\n${v}`); return s; };
// Repeatable value noise for stand-in textures.
// Kept soft: drivers pick different pixels of a quad for screen derivatives, which hard texel noise blows up.
const noiseTexture = (T, seed, srgb, contrast = 1) => {
  const n = 256, d = new Uint8Array(n * n * 4), h = (x, y, k) => { const v = Math.sin((x % 64) * 127.1 + (y % 64) * 311.7 + k * 74.7 + seed) * 43758.5; return v - Math.floor(v); };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (let k = 0; k < 4; k++) d[(y * n + x) * 4 + k] = 128 + contrast * (90 * (h(x >> 2, y >> 2, k) - .5) + 12 * (h(x, y, k + 9) - .5));
  const t = new T.DataTexture(d, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter;
  if (srgb) t.colorSpace = T.SRGBColorSpace;
  t.needsUpdate = true; return t;
};
// A normal map needs a real normal: averaged noise has none.
const upright = t => { const d = t.image.data; for (let i = 2; i < d.length; i += 4) d[i] = 250; return t; };
// Stone, concrete and blocks, each turned another way (src/lot-grid.js).
// A slanting band from inside a wall to open ground, as src/wall-map.js draws it, stretched so that the small scene crosses it
const wall = T => {
  const n = 1000, data = new Uint8Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) data[j * n + i] = Math.min(255, Math.abs((i + .4 * j) % 16 - 8) * 40);
  const t = new T.DataTexture(data, n, n, T.RedFormat);
  t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true;
  return t;
};
const lots = T => {
  const d = new Uint8Array(4096); for (let i = 0; i < 1024; i++) { d[i * 4] = i * 37 % 256; d[i * 4 + 1] = i % 3; d[i * 4 + 2] = i % 5 ? 0 : 255; }
  const t = new T.DataTexture(d, 32, 32); t.magFilter = t.minFilter = T.LinearFilter; t.wrapS = t.wrapT = T.RepeatWrapping; t.needsUpdate = true; return t;
};
// A map of the sea for the whole scene: the shore runs across it, sandy on one half, and it goes on as open sea outside
const seaMap = T => {
  const d = new Uint8Array(512 * 768 * 4);
  for (let j = 0; j < 768; j++) for (let i = 0; i < 512; i++) { const near = j < 512; d.set(near ? [Math.max(0, Math.min(255, 48 + (i - 254) * 20)), 230, j > 255 ? 255 : 0, 255] : [i > 128 ? 40 : 0, 255, 0, 255], (j * 512 + i) * 4); }
  const t = new T.DataTexture(d, 512, 768); t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; return t;
};
const camera = (T, a, b, fov = 60) => { const c = new T.PerspectiveCamera(fov, W / H, .3, 20000); c.position.set(...a); c.lookAt(...b); c.updateMatrixWorld(); return c; };

const sky = T => {
  const w = 64, h = 32, d = new Float32Array(w * h * 4); for (let i = 0; i < w * h; i++) d.set([.3 + (i / w | 0) / h, .5 + .5 * (i / w | 0) / h, .9, 1], i * 4);
  const t = new T.DataTexture(d, w, h, T.RGBAFormat, T.FloatType); t.mapping = T.EquirectangularReflectionMapping; t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; return t;
};

async function kit(T, gl) {
  const SH = await json('/public/data/streamer-shaders.json'), high = await import('/src/surface-highlights.js');
  T.ShaderChunk && (T.ShaderChunk.fog_fragment = SH.ui.fogFragment);
  (await import('three')).ShaderChunk.fog_fragment = SH.ui.fogFragment;
  const n = value => ({ value });
  const edge = new Float32Array(64); // one lit shop front beside the street
  edge.set([-6.5, 1, 0, 5, 1, 0, 1, 4 | 1 << 4 | 2 << 6 | 3 << 8], 0);
  const u = {
    uTrace: n(0), uFrontage: n(null), uRain: n(0), tScanTint: n(noiseTexture(T, 1)), tScanRelief: n(noiseTexture(T, 2)), uScans: n(0),
    tTurf: n(noiseTexture(T, 3)), uTurf: n(0), tStreetGrain: n(noiseTexture(T, 4)), uStreetGrain: n(0), tStreetWear: n(noiseTexture(T, 5)), uStreetWear: n(0), tRoadAge: n(noiseTexture(T, 9)), uRoadAge: n(0), tLots: n(lots(T)), tWall: n(wall(T)), tSea: n(seaMap(T)), uSea: n(new Float32Array(24)),
    tSeoulNight: n(noiseTexture(T, 6)), uTime: n(12.34), uNight: n(0), uSkyTint: n(new T.Color(.45, .66, .85)), uWindowRates: n([.3, .4, .5, .6]), uWet: n(0), uSnow: n(0), uSnowAge: n(0),
    uHo: n(new Float32Array(128)), uSZ: n(new Float32Array(96)), uR01O: n(new T.Vector3(0, 0, 8192)), uShopEdge: n(edge), uMetroOpening: n(new Float32Array(8)),
    uSgT: n(new T.Vector3(2.3, 1.75, .85)), uSgA: n(.5), uSnowL: n(new T.Vector2(9999, 0)), uR01Walk: n(0), tR01WalkA: n(noiseTexture(T, 7, true)), tR01WalkN: n(upright(noiseTexture(T, 8))), uPlazaOrigin: n(new T.Vector2(-60, 0)),
  };
  const scene = new T.Scene(), sun = new T.DirectionalLight(0xfff0d8, 3), hemi = new T.HemisphereLight(0xb8d4ff, 0x6a6458, 1.1);
  sun.position.set(40, 70, 25); scene.add(sun, sun.target, hemi); scene.background = new T.Color(.5, .6, .7); scene.fog = new T.Fog(0xaabbcc, 40, 900);
  const patch = async (material, hook) => {
    if (gl) { material.onBeforeCompile = hook; return material; }
    const { ShaderLib } = await import('/three/three.module.js'), shader = { uniforms: {}, vertexShader: ShaderLib.standard.vertexShader, fragmentShader: ShaderLib.standard.fragmentShader };
    hook(shader);
    const { patched } = await import('/src/webgpu/ports/ground.js'), node = new T.MeshStandardNodeMaterial();
    for (const k in material) if (!(k in { type: 1, uuid: 1 })) node[k] = material[k];
    patched.find(([is]) => is(shader, material))[1](node, shader, material); return node;
  };
  const lit = (night, wet, extra = {}) => () => {
    u.uNight.value = night; u.uWet.value = wet; u.uSnow.value = u.uSnowAge.value = u.uRain.value = 0; for (const k of ['uScans', 'uTurf', 'uStreetGrain', 'uStreetWear']) u[k].value = 1;
    sun.intensity = night ? .15 : 3; hemi.intensity = night ? .12 : 1.1;
    for (const k in extra) u[k].value = extra[k];
  };
  return { SH, high, u, scene, patch, lit };
}

// [surfaceDetail, colour, uv size]. Colours above 1 or below 0 are the packed lane data of src/chunk-worker.js.
const road = (half, flags, r, g, b) => [16 * Math.round(half * 10) + flags, [r, g, b], [-1, 1, 0, 12, half / 5]];
const STRIPS = [
  road(7, 0, .2, 1, 0), road(5.2, 1, .2, 1, 32), road(9, 2, .2, .9, 4 + 64), road(9, 8, .22, 1, 1), road(3, 0, .2, .6, 0), road(7, 0, -.2 - .25 * (1 + 8 + 512 * 11), 1, 0),
  [1, [.42, .41, .4], [0, 4, 0, 60]], [1, [.4, .3, .2], [-20, -16, 0, 60]], [-1, [.4, .4, .4], [0, 1, 0, 60]], [2, [7 / 30, 1, 1], [-7, 7, -.5, 12.5]],
  [3, [.7, .7, .6], [-.1, .1, 0, 60]], [4, [.7, .5, .1], [0, 2, 0, 60]], [5, [.7, .7, .6], [0, 1, 0, 60]], [0, [.3, .3, .3], [-1, 1, 0, 12]], [.16, [.3, .28, .25], [-.8, .8, 0, 12]],
  [8, [.1, 3, .1], [-3, 3, 0, 60]], [6, [.7, .7, .6], [0, .3, 0, 60]],
  // A painted lane line: half its width last. The shader reads its place on the screen to widen it far away.
  [3, [.7, .7, .6], [-.08, .08, 0, 60], .08], [4, [.7, .5, .1], [-.08, .08, 0, 60], .08],
];
function roadGeometry(T) {
  const at = { position: [], normal: [], color: [], uv: [], surfaceDetail: [] }, index = [], wide = 4.2, x0 = -STRIPS.length * wide / 2;
  STRIPS.forEach(([d, c, [u0, u1, v0, v1], line], s) => {
    for (let i = 0; i <= 12; i++) for (let j = 0; j < 2; j++) {
      const side = j ? line : -line;
      at.position.push(line ? x0 + (s + .5) * wide + side : x0 + (s + j * .96) * wide, .02 * s, 10 - i * 5); at.normal.push(...line ? lineNormal(1, 0, side) : [.02, 1, 0]); at.color.push(...c); at.uv.push(j ? u1 : u0, v0 + (v1 - v0) * i / 12); at.surfaceDetail.push(d);
      if (i && j) { const a = at.uv.length / 2 - 4; index.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
    }
  });
  const g = new T.BufferGeometry(); for (const k in at) g.setAttribute(k, new T.Float32BufferAttribute(at[k], k === 'uv' ? 2 : k === 'surfaceDetail' ? 1 : 3));
  g.setIndex(index); return g;
}
async function roads(T, gl) {
  const { SH, high, u, scene, patch, lit } = await kit(T, gl), gls = SH.misc.gl;
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: .94, metalness: .02, envMapIntensity: .25, map: noiseTexture(T, 11, false, .5), roughnessMap: noiseTexture(T, 12), emissive: 0x0a0c10, ...high.roadDepth });
  const hook = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = include(include(s.vertexShader, SH.misc.r01v), [['common', gls[4]], ['worldpos_vertex', gls[5]]]);
    s.fragmentShader = include(s.fragmentShader, SH.road);
    s.fragmentShader = include(s.fragmentShader, [['common', 'uniform vec4 uMetroOpening[2];'], ['color_fragment', `if(uMetroOpening[1].x>0.) {
      vec4 a=uMetroOpening[0], b=uMetroOpening[1]; vec2 d=vR01W.xz-a.xy;
      if(abs(vR01W.y-b.z)<.8 && abs(dot(d,a.zw))<b.x && abs(dot(d,vec2(-a.w,a.z)))<b.y) discard;
    }`]]);
    high.softenHighlights(s, 'road'); high.streetLight(s);
  };
  scene.add(new T.Mesh(roadGeometry(T), await patch(material, hook)));
  const above = camera(T, [0, 34, 4], [0, 0, -16]), walk = camera(T, [-9, 1.7, 9], [-5, 0, -8]), low = camera(T, [14, 1.7, 9], [10, .4, -30]);
  const opening = new Float32Array([-8, -4, 1, 0, 3, 2, 0, 0]);
  return { scene, views: [
    ['day above', above, lit(0, 0)], ['day before the scans arrive', walk, lit(0, 0, { uScans: 0, uStreetWear: 0 })], ['day walk', walk, lit(0, 0)], ['day low', low, lit(0, 0)], ['rain', walk, lit(0, 1, { uRain: 1 })], ['rain low', low, lit(0, .8, { uRain: .6 })],
    ['snow', above, lit(0, .2, { uSnow: .9 })], ['old snow', walk, lit(0, .1, { uSnow: .7, uSnowAge: 1 })], ['frost', walk, lit(0, 0, { uSnow: .2, uSnowAge: -1 })], ['drying', walk, lit(0, .5)], ['night above', above, lit(1, 0)], ['wet night', walk, lit(1, 1)], ['wet night low', low, lit(.8, 1, { uRain: 1 })], ['cinematic', walk, lit(0, .7, { uTrace: 2 })], ['aged', walk, lit(0, 0, { uTrace: 1, uRoadAge: 1 })],
    ['sky probe, rain', walk, () => { lit(0, 1, { uTrace: 0 })(); scene.environment = sky(T); }],
    ['stair opening', above, () => { lit(0, 0, { uTrace: 0 })(); u.uMetroOpening.value.set(opening); }],
  ] };
}

const LAND = [[.1, .2, .06], [.2, .5, .1], [.36, .34, .32], [.5, .42, .28], [.1, .15, .3], [.14, .14, .15], [.3, .33, .26], [.15, .142, .122]];
function landGeometry(T, wide, n, bump) {
  const g = new T.PlaneGeometry(wide, wide, n, n).rotateX(-Math.PI / 2), p = g.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / wide, z = p.getZ(i) / wide; p.setY(i, bump * Math.max(0, Math.sin(x * 9) * Math.cos(z * 7) - .25)); c.set(LAND[(Math.floor((x + .5) * 7) + 3 * Math.floor((z + .5) * 7)) % LAND.length], i * 3); }
  g.setAttribute('color', new T.BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
}
const landHook = ({ SH, u }, plaza) => s => {
  const TR = SH.terrain, gls = SH.misc.gl, extra = plaza ? SH.plaza : ['', '', '', ''];
  Object.assign(s.uniforms, u);
  s.vertexShader = include(s.vertexShader, [['begin_vertex', TR[5] || ''], ['common', `varying vec3 vTrW,vTrN,vTrL;${SH.misc.r03u}`], [gls[6], 'vTrW=(modelMatrix*vec4(transformed,1.)).xyz;vTrN=normalize(mat3(modelMatrix)*objectNormal);vTrL=mat3(modelMatrix)*transformed+(modelMatrix[3].xyz-uR01O);']]);
  s.fragmentShader = include(s.fragmentShader, [['common', TR[0] + extra[0]], [gls[7], TR[1] + extra[1]], [gls[8], TR[2] + extra[2]], [gls[9], TR[3] + extra[3]], [gls[10], gls[1]], ['lights_fragment_end', TR[6] || ''], ['opaque_fragment', TR[4] || '']]);
  if (plaza) return;
  // Season tint and the winter snow line, then the finer ground layer.
  let f = s.fragmentShader; const i = f.indexOf(';', f.indexOf('trSn=uSnow')) + 1;
  f = f.slice(0, i) + 'trSn=max(trSn,uSnowL.y*S(uSnowL.x,uSnowL.x+150.,vTrW.y+(tMs-.5)*90.)*(1.-w0)*S(.45,.88,tN.y));' + f.slice(i);
  f = f.replace(/void\s+main\s*\(\s*\)\s*\{/, 'uniform vec2 uSnowL;void main(){');
  f = f.replace('#include <emissivemap_fragment>', '{float sgN=clamp((diffuseColor.g-max(diffuseColor.r,diffuseColor.b))/max(diffuseColor.g,1e-3)*4.,0.,1.);\n#ifdef KR_CANOPY\nsgN*=1.-canopyK;\n#endif\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.42,.42,.16)))*uSgT,sgN*uSgA);}\n#include <emissivemap_fragment>');
  s.vertexShader = include(s.vertexShader, [['common', gls[2]], [gls[6], gls[3]]]);
  s.fragmentShader = include(f, [['common', SH.ground[0]], [gls[7], SH.ground[1]]]).replace(gls[11], SH.ground[2] + '\n' + gls[11]);
};
const landMaterial = T => new T.MeshStandardMaterial({ vertexColors: true, roughness: .96, metalness: .02, envMapIntensity: .22, emissive: 0x0a0c10 });
async function terrain(T, gl) {
  const k = await kit(T, gl), { u, scene, patch, lit } = k;
  scene.add(new T.Mesh(landGeometry(T, 70, 70, 9), await patch(landMaterial(T), landHook(k))));
  const above = camera(T, [0, 46, 30], [0, 0, 0]), near = camera(T, [-12, 5, 14], [-4, .5, -4]), eye = camera(T, [22, 6, 26], [0, 1, -10]);
  return { scene, views: [
    ['day above', above, lit(0, 0)], ['day before the scans arrive', near, lit(0, 0, { uScans: 0, uTurf: 0, uStreetGrain: 0 })], ['day near', near, lit(0, 0)], ['day', eye, lit(0, 0)], ['rain', near, lit(0, 1)], ['snow', eye, lit(0, 0, { uSnow: 1 })], ['old snow', eye, lit(0, .1, { uSnow: .7, uSnowAge: 1 })], ['frost', near, lit(0, 0, { uSnow: .2, uSnowAge: -1 })], ['drying', near, lit(0, .5)],
    ['night', above, lit(1, 0)], ['wet night', near, lit(1, 1)], ['cinematic', near, lit(0, .3, { uTrace: 2 })], ['opening', above, () => { lit(0, 0, { uTrace: 0 })(); u.uHo.value.set([3, 4, .8, .6, 6, 3, 0, 0]); }],
    ['worn lots', near, lit(0, 0, { uRoadAge: 1, uTrace: 1 })], ['worn lots from above', above, lit(0, 0, { uRoadAge: 1, uTrace: 0 })],
  ] };
}
// Waves, surf on sand and white water on rocks, as public/nature/sea.js maps them. Off everywhere else in this file.
async function sea(T, gl) {
  const k = await kit(T, gl), { u, scene, patch, lit } = k, g = landGeometry(T, 400, 40, 0), p = g.attributes.position, c = g.attributes.color;
  for (let i = 0; i < p.count; i++) { const wet = p.getX(i) > -5; p.setY(i, wet ? 0 : .8); c.setXYZ(i, ...(wet ? [.015, .048, .135] : p.getZ(i) > 0 ? [.46, .39, .25] : [.25, .36, .2])); }
  g.computeVertexNormals(); scene.add(new T.Mesh(g, await patch(landMaterial(T), landHook(k))));
  u.uSea.value.set([-2550, -2550, .1, 1, -16384, -16384, 1 / 128, 1, .008, .05, .1, .02, .34, .085, .05, .3]);
  u.uSea.value.set([.31, .262, .192, 1], 20); // a beach with a tone of its own (public/beach)
  const eye = camera(T, [-14, 3, 40], [60, 0, 10]), high = camera(T, [-60, 90, 120], [30, 0, 0]), rocks = camera(T, [-14, 6, -30], [20, 0, -60]);
  return { scene, views: [['beach', eye, lit(0, 0)], ['from the air', high, lit(0, 0)], ['rocks', rocks, lit(0, 0)], ['night', eye, lit(1, 0)], ['cinematic', eye, lit(0, 0, { uTrace: 2 })], ['no sea map', high, () => { lit(0, 0)(); u.uSea.value.fill(0); }]] };
}
async function mountains(T, gl) {
  const k = await kit(T, gl), { u, scene, patch, lit } = k, land = landHook(k);
  // The far sheet hides each kilometre that has a detailed tile.
  const cover = new Uint8Array(16 * 4); cover[4 * 5 + 1] = cover[4 * 6 + 2] = cover[4 * 9] = 255;
  const tiles = new T.DataTexture(cover, 4, 4); tiles.needsUpdate = true;
  const hook = s => {
    land(s); s.uniforms.uTiles = { value: tiles }; s.uniforms.uCorner = { value: [-4, -4] };
    s.fragmentShader = 'uniform sampler2D uTiles;uniform vec2 uCorner;\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nivec2 ti=ivec2(floor(vTrW.xz/1000.)-uCorner);if(texelFetch(uTiles,ti/2,0)[(ti.x&1)+2*(ti.y&1)]>.5)discard;');
  };
  scene.fog = new T.Fog(0xaabbcc, 800, 9000); scene.add(new T.Mesh(landGeometry(T, 8000, 90, 900), await patch(landMaterial(T), hook)));
  const high = camera(T, [500, 1500, 5200], [0, 200, 0]), top = camera(T, [0, 6500, 900], [0, 0, 0]);
  return { scene, views: [['day', high, lit(0, 0)], ['from the air', top, lit(0, 0)], ['winter peaks', high, lit(0, 0, { uSnowL: new T.Vector2(300, .85) })], ['dusk', high, lit(.5, 0, { uSnowL: new T.Vector2(9999, 0) })], ['city glow', top, lit(1, 0)]] };
}
async function plaza(T, gl) {
  const k = await kit(T, gl), { scene, patch, lit } = k;
  scene.add(new T.Mesh(landGeometry(T, 70, 70, 0), await patch(landMaterial(T), landHook(k, true))));
  const cam = camera(T, [4, 9, 20], [4, 0, 0]);
  return { scene, views: [['procedural', cam, lit(0, 0, { uR01Walk: 0 })], ['paving', cam, lit(0, 0, { uR01Walk: 1 })], ['paving, rain', cam, lit(0, 1, { uR01Walk: 1 })]] };
}
export default { roads, terrain, sea, mountains, plaza };
