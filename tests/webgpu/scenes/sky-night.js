// Night sky, weather and light in the air: every small shader of ports/sky-*.js.
import { W, H, json } from '../kit.js';
import { material, shaderOf } from './sky-kit.js';

const camera = (T, eye, to, fov = 60, far = 5e4) => { const c = new T.PerspectiveCamera(fov, W / H, .5, far); c.position.set(...eye); c.lookAt(...to); c.updateMatrixWorld(); return c; };
const val = value => ({ value });
const backdrop = (T, scene) => { scene.background = new T.Color(.08, .1, .16); return scene; };

async function nightSky(T, gl) {
  const scene = backdrop(T, new T.Scene()), V = (...a) => new T.Vector3(...a);
  const uL = val(V(.6, .3, .5).normalize()), uK = val(1), uOp = val(.88), uni = { uAmt: val(1), uTime: val(3.2), uPole: val(V(.45, .62, -.64)) };
  const { VERT, FRAG } = await import('/public/journey/night-sky.js');
  const moon = new T.Mesh(new T.PlaneGeometry(4, 4), await material(T, gl, await shaderOf('/src/moon-disc.js', 'uL, uK', { uL, uK })));
  const probe = new T.Mesh(new T.SphereGeometry(4.2, 16, 12), await material(T, gl, await shaderOf('/src/environment.js', 'envNightOp', { THREE: T, envNightOp: uOp })));
  const rural = new T.Mesh(new T.SphereGeometry(2e4, 48, 24), await material(T, gl, { uniforms: uni, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.BackSide }));
  const map = new T.DataTexture(new Float32Array(32 * 16 * 4).map((_, i) => .2 * (i % 4 + 1) * (1 + Math.sin((i >> 2) * .3)) / 2), 32, 16, T.RGBAFormat, T.FloatType); map.minFilter = map.magFilter = T.LinearFilter; map.needsUpdate = true;
  const gain = val(.8), tint = val(new T.Color(1, .9, .8));
  const day = new T.Mesh(new T.SphereGeometry(1.6, 32, 16), await material(T, gl, await shaderOf('/public/app-ext/skyline-light.js', 'exp2(', { T, map, gain, tint })));
  const all = [moon, probe, rural, day]; scene.add(...all);
  const show = (o, f) => () => { all.forEach(x => { x.visible = x === o; }); f?.(); };
  const inside = camera(T, [0, 0, 0], [1, .15, .4], 90), up = camera(T, [0, 0, 0], [.3, 1, .8], 80), face = camera(T, [0, 0, 5], [0, 0, 0]);
  return { scene, views: [['moon', face, show(moon)], ['new moon', face, show(moon, () => { uL.value.set(-.95, .1, -.2).normalize(); uK.value = .6; })], ['night probe', inside, show(probe)],
    ['rural sky', up, show(rural)], ['rural horizon', inside, show(rural, () => { uni.uAmt.value = .5; })], ['measured day', inside, show(day)]] };
}

async function stars(T, gl) {
  const { createStarSky } = await import('/public/lib/star-sky.js'), data = await json('/public/data/stars-bsc5.json');
  let THREE = T;
  if (!gl) {
    THREE = { ...T, Points: (await import('/src/webgpu/ports/sky-points.js')).Points, ShaderMaterial: (await import('/src/webgpu/glsl-material.js')).GlslMaterial };
  }
  const sky = createStarSky(THREE, data), scene = new T.Scene(); scene.background = new T.Color(.02, .03, .05); scene.add(sky.points);
  const wide = camera(T, [100, 30, 50], [100.2, 31, 49.6], 80), low = camera(T, [100, 30, 50], [101, 30.3, 50], 50);
  const set = (c, lat, px) => () => { sky.set({ at: Date.UTC(2026, 11, 20, 13), lat, lon: 128, moon: null, sunAlt: -40, k: 1 }); const now = performance.now; performance.now = () => 4321; sky.frame(c, px); performance.now = now; sky.points.matrixWorldNeedsUpdate = false; };
  return { scene, views: [['rural zenith', wide, set(wide, 37.9, 1)], ['horizon, dense screen', low, set(low, 37.9, 2)]] };
}

async function weatherLight(T, gl) {
  const scene = backdrop(T, new T.Scene()), THREE = T;
  const ring = new T.BufferGeometry(), p = [], t = [], ix = [];
  for (const [a, b, o] of [[1, 1.25, 0], [1.6, 2, 2]]) { const k = p.length / 3; for (let i = 0; i <= 48; i++) { const c = Math.cos(i / 24 * Math.PI), s = Math.sin(i / 24 * Math.PI); p.push(c * a, s * a, 0, c * b, s * b, 0); t.push(o, o + 1); if (i < 48) { const q = k + 2 * i; ix.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } } }
  ring.setAttribute('position', new T.Float32BufferAttribute(p, 3)); ring.setAttribute('rbT', new T.Float32BufferAttribute(t, 1)); ring.setIndex(ix);
  const bowOptions = await shaderOf('/public/app-ext/weather.js', 'rbT', { THREE, RB_2: .43 }); bowOptions.uniforms.uA.value = .7; bowOptions.uniforms.uY.value = -.4;
  const bow = new T.Mesh(ring, await material(T, gl, bowOptions));
  const puffs = async (options, port) => {
    const m = new T.InstancedMesh(new T.SphereGeometry(.5, 16, 12), await material(T, gl, options, port), 12), pose = new T.Object3D();
    for (let i = 0; i < 12; i++) { pose.position.set(i % 4 - 1.5, (i / 4 | 0) - 1, 0); pose.scale.set(.9, .6 + .05 * i, .9); pose.updateMatrix(); m.setMatrixAt(i, pose.matrix); m.setColorAt(i, new T.Color().setRGB(i / 11, i % 3 === 2 ? .7 : 0, 0)); }
    return m;
  };
  const uK = val(1), uNight = val(.4);
  const exhaust = await puffs(await shaderOf('/public/traffic-ext/exhaust.js', 'uK, uNight', { T, uK, uNight }));
  const breathOptions = await shaderOf('/public/npc/npc-places.js', 'vS', { THREE }); breathOptions.uniforms.uK.value = .8;
  const breath = await puffs(breathOptions);
  const pillarOptions = await shaderOf('/public/god/descend.js', 'vU.y*90', { THREE }); pillarOptions.uniforms.uT.value = 1.3; pillarOptions.uniforms.uA.value = .8;
  const pillar = new T.Mesh(new T.CylinderGeometry(2, 1, 6, 24, 1, true), await material(T, gl, pillarOptions));
  const all = [bow, exhaust, breath, pillar]; scene.add(...all);
  const face = camera(T, [0, 0, 4], [0, 0, 0]), show = o => () => all.forEach(x => { x.visible = x === o; });
  // From the side too: a normal left in world space looks right only when the camera looks along an axis.
  const side = camera(T, [3.2, .8, 2.4], [0, 0, 0]);
  return { scene, views: [['rainbow', face, show(bow)], ['exhaust', face, show(exhaust)], ['breath', face, show(breath)], ['exhaust from the side', side, show(exhaust)], ['breath from the side', side, show(breath)], ['pillar', camera(T, [0, .5, 6], [0, 0, 0]), show(pillar)]] };
}

async function lightPools(T, gl) {
  const TM = await json('/public/data/traffic-meta.json'), LM = await json('/public/data/landmarks-meta.json');
  const scene = backdrop(T, new T.Scene());
  const uGlow = val(1), uTrace = val(1), uPool = val(1), plane = () => new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), blend = { transparent: true, depthWrite: false, blending: T.AdditiveBlending };
  const tail = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}', src = await (await fetch('/src/props/streetlights.js')).text();
  const body = f => `uniform float uGlow;uniform vec3 uColor;varying vec2 vP;varying vec3 vW;void main(){${f}${tail}`;
  const trace = src.match(/replace\('#include <tonemapping_fragment>',\s*(?:\/\*.*?\*\/\s*)*`([\s\S]*?)`\)/)[1];
  const place = (geometry, m) => { const im = new T.InstancedMesh(geometry, m, 9), o = new T.Object3D(); for (let i = 0; i < 9; i++) { o.position.set((i % 3 - 1) * 9, 0, (i / 3 | 0) * -14); o.scale.set(5, 1 - i * .06, 6); o.rotation.y = i * .3; o.updateMatrix(); im.setMatrixAt(i, o.matrix); } im.frustumCulled = false; return im; };
  // Same edits as createStreetlights makes on its pool material.
  const lampVert = TM.lampVert.replace('void main(){', 'varying float vK;void main(){vK=1.;').replace('p=instanceMatrix*p;', 'p=instanceMatrix*p;vK=length(instanceMatrix[1].xyz);');
  const lampFrag = body(TM.lightPoolFrag).replace('void main(){', 'uniform float uTrace,uPool;varying float vK;void main(){').replace('#include <tonemapping_fragment>', trace);
  const g = new T.BufferGeometry(), a = plane().attributes.position.array, b = new T.PlaneGeometry(2, 2).translate(0, 0, 2).attributes.position.array;
  g.setAttribute('position', new T.Float32BufferAttribute([...a, ...b], 3)); g.setIndex([0, 2, 1, 2, 3, 1, 4, 6, 5, 6, 7, 5]);
  g.setAttribute('aType', new T.InstancedBufferAttribute(new Float32Array(9).map((_, i) => i % 4 === 3 ? 0 : 7 + i * .3), 1));
  const colour = c => val(new T.Color().setRGB(...c));
  const lamp = place(g, await material(T, gl, { ...blend, uniforms: { uGlow, uColor: colour(TM.led || [1, .82, .64]), uTrace, uPool }, vertexShader: lampVert, fragmentShader: lampFrag }));
  const alley = place(plane(), await material(T, gl, { ...blend, uniforms: { uGlow, uColor: colour([1, .82, .64]), uTrace, uPool }, vertexShader: lampVert, fragmentShader: lampFrag }));
  const bus = place(plane(), await material(T, gl, { ...blend, uniforms: { uGlow, uColor: colour(TM.canopyLed || [1, .9, .78]) }, vertexShader: TM.poolVert, fragmentShader: body(TM.busPoolFrag) }));
  const via = place(plane(), await material(T, gl, await shaderOf('/public/props-ext/viaduct-lights.js', 'r2>=1.', { THREE: T, uGlow, rgb: [1, .85, .65] })));
  // Three towers with lit edges, in the layout landmarks/index.js builds.
  const trim = LM.skyline.trim, anchors = new T.DataTexture(new Float32Array(16 * 16 * 4), 16, 16, T.RGBAFormat, T.FloatType), pos = [], axis = [], uv = [], rgb = [], ix = [], gain = val(new T.Color(1, 1, 1));
  for (let i = 0; i < 3; i++) { anchors.image.data.set([i * 160 - 160, 0, -700 - i * 300, 1], (i * 4 + 3) * 4); for (const [x, y, z, X, Y, Z, c, r] of [[0, 0, 0, 0, 180, 0, 0xffc070, .8], [0, 180, 0, 70, 180, 30, 0x70c0ff, .5], [70, 180, 30, 70, 20, 30, 0xff6080, 1.6]]) { const k = pos.length / 3; ix.push(k, k + 1, k + 2, k, k + 2, k + 3); for (let j = 0; j < 4; j++) { const e = j === 1 || j === 2; pos.push(...(e ? [X, Y, Z] : [x, y, z])); axis.push(X - x, Y - y, Z - z); uv.push(j < 2 ? -r : r, i * 2 + +e); rgb.push(c >> 16, c >> 8 & 255, c & 255); } } }
  anchors.needsUpdate = true;
  const rg = new T.BufferGeometry(); for (const [k, v, n] of [['position', pos, 3], ['normal', axis, 3], ['uv', uv, 2], ['color', rgb, 3]]) rg.setAttribute(k, new T.Float32BufferAttribute(v, n)); rg.setIndex(ix);
  const roof = new T.Mesh(rg, await material(T, gl, { ...blend, vertexColors: true, side: T.DoubleSide, uniforms: { anchors: val(anchors), gain }, vertexShader: trim.v, fragmentShader: trim.f })); roof.frustumCulled = false;
  const all = [lamp, alley, bus, via, roof]; scene.add(...all);
  const street = camera(T, [3, 1.7, 16], [0, 3, -10]), down = camera(T, [4, 26, 12], [0, 0, -12]), far = camera(T, [0, 60, 200], [0, 80, -600], 50);
  const show = (o, f) => () => { all.forEach(x => { x.visible = x === o; }); f?.(); };
  return { scene, views: [['lamp street', street, show(lamp)], ['lamp above, traced', down, show(lamp, () => { uTrace.value = 2; })], ['lamp street, light map on', street, show(lamp, () => { uPool.value = .4; })], ['alley', street, show(alley, () => { uTrace.value = uPool.value = 1; })], ['bus stop', down, show(bus, () => { uGlow.value = .9; })], ['viaduct', down, show(via)], ['roof lights', far, show(roof)]] };
}

async function flightLights(T, gl) {
  const xyz = [], flow = []; for (let i = 0; i < 400; i++) { xyz.push((i % 20) * 60 - 600, 0, -(i / 20 | 0) * 90); flow.push(i % 3 ? 0 : 20, i % 3 ? 0 : 9, i % 3 ? i % 3 : i % 2 ? .4 : -.4, i % 3 ? 0 : 1); }
  const u = { night: val(1), time: val(2.5), g: 0 }, options = await shaderOf('/public/app-ext/flight-lights.js', 'flow', { THREE: T, night: u.night, time: u.time });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3)); g.setAttribute('flow', new T.Float32BufferAttribute(flow, 4));
  options.uniforms.altitude.value = 320; options.uniforms.horizon.value = 6000;
  const Points = gl ? T.Points : (await import('/src/webgpu/ports/sky-points.js')).Points;
  const scene = backdrop(T, new T.Scene()), pts = new Points(g, await material(T, gl, options)); pts.frustumCulled = false; scene.add(pts);
  const tinted = g.clone(); tinted.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(1200).map((_, i) => (i * 37 % 101) / 101), 3));
  const plain = new Points(tinted, new T.PointsMaterial({ size: 26, vertexColors: true, color: 0x88bbff, transparent: true, opacity: .7 })); plain.frustumCulled = false; scene.add(plain);
  const c = camera(T, [0, 320, 300], [0, 0, -700]);
  return { scene, views: [['aerial', c, () => { plain.visible = false; }], ['built-in points', c, () => { plain.visible = true; pts.visible = false; plain.material.opacity = .5; }]] };
}
// All lamp light of the city in one map, read by every lit material (public/app-ext/street-glow.js).
async function cityLights(T, gl, renderer) {
  const { createStreetGlow, patchGlow } = await import('/public/app-ext/street-glow.js'), scene = backdrop(T, new T.Scene()), add = (...a) => { const m = new T.Mesh(...a); scene.add(m); return m; };
  let THREE = T;
  if (gl) {
    patchGlow(T.ShaderChunk);
    // The scene has no shadow maps, but the port follows the look with shadows on: keep the gloss that phones leave out.
    T.ShaderChunk.lights_fragment_begin = T.ShaderChunk.lights_fragment_begin.replaceAll('!defined(USE_SHADOWMAP)', '0');
  }
  else {
    (await import('/src/webgpu/light/city-lights.js')).useCityLights();
    THREE = { ...T, Points: (await import('/src/webgpu/ports/sky-points.js')).Points, WebGLRenderTarget: T.RenderTarget, ShaderMaterial: (await import('/src/webgpu/glsl-material.js')).GlslMaterial };
  }
  const grey = new T.MeshStandardMaterial({ color: 0x999590, roughness: .85 }), gloss = new T.MeshStandardMaterial({ color: 0x335577, roughness: .3 });
  add(new T.PlaneGeometry(900, 900, 8, 8).rotateX(-Math.PI / 2), grey);
  for (let i = 0; i < 8; i++) { const w = add(new T.BoxGeometry(9, 5 + i * 3, 9), i % 2 ? grey : gloss); w.position.set(i * 14 - 50, 3, -22); w.rotation.y = i * .3; }
  add(new T.SphereGeometry(3, 32, 16), gloss).position.set(4, 3, 6);
  add(new T.BoxGeometry(60, .4, 8), grey).position.set(0, 12, -4); // a deck above lamps standing on the ground
  const sun = new T.DirectionalLight(0xffffff, .05); sun.castShadow = true; sun.position.set(1, 3, 2); scene.add(sun, new T.HemisphereLight(0x223355, 0x111111, .4));
  const lamps = Array.from({ length: 40 }, (_, i) => ({ x: (i % 10) * 27 - 120, z: (i / 10 | 0) * 30 - 40, y: i % 4 ? 0 : .5, tee: i % 3 === 0, hx: (i % 10) * 27 - 118, hz: (i / 10 | 0) * 30 - 41 }));
  const game = { streetlights: { glow: 1, lamps, lowLamps: [[{ hx: 8, hz: 12, y: 0, h: 4, dim: .6 }], []], version: 1 }, clockH: () => 21 };
  const shadows = renderer.shadowMap.enabled; renderer.shadowMap.enabled = true;
  const glow = createStreetGlow({ THREE, scene, sun, renderer });
  sun.castShadow = true; glow.update(3, 0, 5, 1e4, game);
  Object.defineProperty(glow.light, 'visible', { get: () => true, set() {} }); renderer.shadowMap.enabled = shadows; sun.castShadow = false;
  const street = camera(T, [2, 1.7, 34], [0, 4, 0]), top = camera(T, [60, 130, 140], [0, 0, 0]);
  return { scene, views: [['street', street], ['from above', top], ['dusk', street, () => { glow.light.intensity = 3; }], ['day', top, () => { glow.light.intensity = 0; sun.intensity = 2; }],
    ['in a hall', street, () => { const lamp = scene.children.find(o => o.isPointLight); lamp.position.set(3, 4, 14); lamp.intensity = 60; sun.intensity = .3; }]] };
}
export default { cityLights, nightSky, stars, weatherLight, lightPools, flightLights };
