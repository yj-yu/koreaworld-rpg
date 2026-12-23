// A car, a street tree and street furniture from the shipped shader text. The car holds the traps of this area: flat classes that
// change inside a triangle, more vertex attributes than WebGPU has buffers, and more varyings than it passes on.
import { W, H, json } from '../kit.js';
import { converted } from './facade-kit.js';
import { SNOW_F, SNOW_V, SWAY_GLSL, SWAY_HEAD, SWAY_U, snowLineTrees } from '/src/tree-wind.js';
import { soften, wearProp } from '/public/app-ext/prop-wear.js';
import { coverMaterial } from '/public/app-ext/snow-cover.js';

const after = (s, k, v) => s.replace(`#include <${k}>`, `#include <${k}>\n${v}`);
const n = value => ({ value });
function light(T, scene) {
  const sun = new T.DirectionalLight(0xfff0dd, 1.6); sun.position.set(5, 9, 7);
  const sky = new T.DataTexture(new Uint8Array(64 * 32 * 4).map((_, i) => i % 4 === 3 ? 255 : 40 + (i >> 8) * 5 + 60 * Math.sin((i >> 2) % 64 * .2 + i % 4)), 64, 32); sky.mapping = T.EquirectangularReflectionMapping; sky.magFilter = sky.minFilter = T.LinearFilter; sky.needsUpdate = true;
  scene.environment = sky; scene.environmentIntensity = .6;
  scene.background = new T.Color(.35, .45, .55); scene.add(sun, new T.HemisphereLight(0xbfd4ff, 0x7a6a55, 1));
}
const look = (T, from, to) => { const c = new T.PerspectiveCamera(40, W / H, .1, 300); c.position.set(...from); c.lookAt(...to); c.updateMatrixWorld(); return c; };

// Shared by the car and the bus: the uniforms and the patches of src/traffic/index.js.
async function vehiclePaint(T, cabin) {
  const { veh: V, vehGlass } = await json('/public/data/traffic-meta.json'), { misc: { lampBody } } = await json('/public/data/streamer-shaders.json');
  const u = { uNight: n(0), uVSnow: n(0), uWet: n(0), uBusRows: n([0, 0]), uA: n([1.4, -1.4, 99, 99, 99]), uW: n(new T.Vector3(.33, .34, .8)), uZ: n(1.9), uLens: n([.6, .7, 2, 1, .6, .8, -2, 1].reduce((a, v, i) => (i % 4 ? a.at(-1).push(v) : a.push([v]), a), []).map(v => new T.Vector4(...v))), uCab: n(cabin), uLamp: n(new Float32Array(64)) };
  u.uLamp.value.set([2.5, 5, -2, 1]);
  const text = new T.DataTexture(new Uint8Array(64 * 28 * 4).map((_, i) => i * 37 % 256), 64, 28); text.needsUpdate = true; u.uBusText = n(text);
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .43, metalness: .2 });
  m.defines.CAR_CABIN = 1;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = after(after(after(after(s.vertexShader, 'common', V[0]), 'color_vertex', V[1]), 'beginnormal_vertex', V[5]), 'begin_vertex', V[4]);
    s.fragmentShader = after(after(s.fragmentShader, 'common', V[2]), 'emissivemap_fragment', V[3]).replace('#include <lights_fragment_begin>', () => V[6]);
    s.fragmentShader = after(s.fragmentShader, 'lights_fragment_maps', vehGlass);
    // A street lamp beside the car, as lampBody of the streamer adds it.
    for (const [k, v] of lampBody[0]) s.vertexShader = after(s.vertexShader, k, v);
    for (const [k, v] of lampBody[1]) s.fragmentShader = after(s.fragmentShader, k, v);
  };
  return { m, u };
}
const PACKED = { aPool: 4, aStreet: 4, aHid: 1 }, instanced = (T, a, size) => new T.InstancedBufferAttribute(new Float32Array(a), size);
function vehicleData(T, g, C) {
  const count = g.attributes.position.count;
  g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
  for (const k in PACKED) g.setAttribute(k, new T.Float32BufferAttribute(Array.from({ length: count * PACKED[k] }, (_, i) => k === 'aHid' ? 0 : k === 'aPool' ? 200 + i % 5 * 40 : .3 + i % 4 * .1), PACKED[k]));
}
async function car(T) {
  const { m, u } = await vehiclePaint(T, [.8, 1, 1.5, 1, -1.5, 1]);
  const g = new T.BoxGeometry(1.8, 1.4, 4.2, 4, 5, 9).translate(0, .8, 0), count = g.attributes.position.count, C = [], P = g.attributes.position;
  // Paint, rear lamps, head lamps, indicators and wheels by height and length, as the car packs colour them.
  for (let i = 0; i < count; i++) {
    const y = P.getY(i), z = P.getZ(i);
    C.push(...(y < .3 ? [.05, .05, -.05] : z < -2 && y > .6 && y < 1 ? [.6, .02, .05] : z > 2 && y > .6 && y < 1 ? [.6, .7, .9] : y > 1 && i % 3 === 0 ? [.95, .3, .02] : [.8, .8, .82]));
  }
  vehicleData(T, g, C);
  g.setAttribute('aSig', instanced(T, [5.3, 2.6], 1));
  const mesh = new T.InstancedMesh(g, converted(T, m), 2);
  [[-1.4, 0xd04020], [1.4, 0x3060c0]].forEach(([x, c], i) => { mesh.setMatrixAt(i, new T.Matrix4().makeRotationY(i * .5).scale(new T.Vector3(1 + i * .0004, 1 - i * .0004, 1)).setPosition(x, 0, 0)); mesh.setColorAt(i, new T.Color(c)); });
  const scene = new T.Scene(); light(T, scene); scene.add(mesh);
  const set = (night, snow, wet = 0) => () => { u.uNight.value = night; u.uVSnow.value = snow; u.uWet.value = wet; };
  const back = look(T, [4, 3, -7], [0, .7, 0]), front = look(T, [-3, 2, 7], [0, .7, 0]);
  return { scene, views: [['rear day', back, set(0, 0)], ['rear night', back, set(1, 0)], ['front night', front, set(1, 0)], ['front snow', front, set(0, .8)], ['side in the rain', look(T, [-3.4, 1.3, 1.6], [-1.4, .8, .4]), set(0, 0, 1)]] };
}

// A city bus: the glass band is ray traced through seats, poles and passengers, with loops that skip a turn.
async function bus(T) {
  const { m, u } = await vehiclePaint(T, [1.2, 2.6, 5, 2, -5, 1]); u.uZ.value = 0; u.uA.value = [3, -3, 99, 99, 99]; u.uW.value.set(.48, .48, 1);
  const g = new T.BoxGeometry(2.5, 2.7, 10.8, 5, 18, 24).translate(0, 1.55, 0), P = g.attributes.position, C = [];
  for (let i = 0; i < P.count; i++) C.push(...(P.getY(i) > 1.2 && P.getY(i) < 2.7 ? [0, .9, 0] : [.8, .8, .82]));
  vehicleData(T, g, C);
  g.setAttribute('aSig', instanced(T, [37.2], 1));
  const mesh = new T.InstancedMesh(g, converted(T, m), 1); mesh.setMatrixAt(0, new T.Matrix4()); mesh.setColorAt(0, new T.Color(.1, .3, .7));
  const scene = new T.Scene(); light(T, scene); scene.add(mesh);
  const set = night => () => { u.uNight.value = night; }, side = look(T, [5, 1.9, 1], [0, 1.9, 0]);
  return { scene, views: [['window day', side, set(0)], ['window night', side, set(1)], ['front', look(T, [-2.5, 2.2, 11], [0, 1.8, 5]), set(0)]] };
}
// Motorbike riders: jacket, trousers and helmet are packed as whole numbers in the instance colour.
async function rider(T) {
  const { rider: { glsl: R } } = await json('/public/data/traffic-meta.json'), u = { uNight: n(0) };
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .43, metalness: .17, side: T.DoubleSide });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = after(after(s.vertexShader, 'common', R[0]), 'color_vertex', R[1]);
    s.fragmentShader = after(after(s.fragmentShader, 'common', R[2]), 'emissivemap_fragment', R[3]);
  };
  // One band for each part number in the blue channel: skin and visor, jacket with a reflective band, trousers, helmet.
  const g = new T.CylinderGeometry(.3, .35, 1.6, 20, 16).toNonIndexed().translate(0, .8, 0), P = g.attributes.position, C = [], blue = k => (k / 255) ** 2.2;
  for (let i = 0; i < P.count; i += 3) {
    const y = (P.getY(i) + P.getY(i + 1) + P.getY(i + 2)) / 3, part = y < .4 ? 2 : y < 1 ? 1 : y < 1.2 ? 0 : 3;
    for (let k = 0; k < 3; k++) C.push(part === 1 ? y > .65 && y < .8 ? .791 : .11 : part === 2 ? .055 : .6, .2, blue(40 + part));
  }
  g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
  const mesh = new T.InstancedMesh(g, converted(T, m), 3), wear = [[0x30506e, 0x202428, 0xc03020], [0x9a2f25, 0x3a4660, 0xf0f0f1], [0x203021, 0x151515, 0x101013]];
  const color = new Float32Array(wear.flat()); mesh.instanceColor = new T.InstancedBufferAttribute(color, 3);
  for (let i = 0; i < 3; i++) mesh.setMatrixAt(i, new T.Matrix4().makeTranslation(i - 1, 0, 0));
  const scene = new T.Scene(), eye = look(T, [.6, 1.6, 4], [0, .8, 0]); light(T, scene); scene.add(mesh);
  return { scene, views: [['day', eye, () => { u.uNight.value = 0; }], ['night', eye, () => { u.uNight.value = 1; }]] };
}

function tree(T) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: T.DoubleSide });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, SWAY_U); s.vertexShader = after(after(s.vertexShader, 'common', SWAY_HEAD), 'begin_vertex', SWAY_GLSL); };
  const g = new T.ConeGeometry(1.2, 4, 9, 6).translate(0, 2.4, 0), C = [];
  for (let i = 0; i < g.attributes.position.count; i++) C.push(.12 + i % 3 * .05, .3 + i % 5 * .06, .1);
  g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
  const mesh = new T.InstancedMesh(g, converted(T, m), 3);
  for (let i = 0; i < 3; i++) mesh.setMatrixAt(i, new T.Matrix4().makeScale(1, .8 + i * .2, 1).setPosition(i * 3 - 3, 0, -i));
  const scene = new T.Scene(), eye = look(T, [2, 3, 11], [0, 2, 0]); light(T, scene); scene.add(mesh);
  const set = (x, z, t) => () => { SWAY_U.uWind.value.set([x, z]); SWAY_U.uSwayT.value = t; };
  return { scene, views: [['calm', eye, set(0, 0, 0)], ['wind', eye, set(.05, .02, 3.3)], ['gust', eye, set(-.12, .04, 7.1)]] };
}
// Snow on twigs: a white line on the upper edge of what the leaf texture holds, clumps where it is green (tree-wind.js SNOW_F).
function snowTree(T) {
  const n1 = 64, tex = new T.DataTexture(new Uint8Array(n1 * n1 * 4).map((_, i) => { const p = i >> 2, x = p % n1, y = p / n1 | 0, on = (x + 2 * y) % 16 < 5 || (3 * x - y + 64) % 21 < 4; return i % 4 === 3 ? (on ? 255 : 0) : x < 32 ? [70, 60, 50][i % 4] : [40, 90, 30][i % 4]; }), n1, n1);
  tex.magFilter = tex.minFilter = T.LinearFilter; tex.needsUpdate = true;
  const u = { uSnow: n(0), uSnowL: n(new T.Vector2(9999, 0)) }, m = new T.MeshStandardMaterial({ map: tex, alphaTest: .3, roughness: .9, side: T.DoubleSide });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = after(after(s.vertexShader, 'common', 'varying float vSnUp;'), 'begin_vertex', SNOW_V);
    s.fragmentShader = after(after(s.fragmentShader, 'common', 'uniform float uSnow;varying float vSnUp;'), 'color_fragment', SNOW_F);
    snowLineTrees(s);
  };
  const mesh = new T.InstancedMesh(new T.SphereGeometry(1.4, 16, 12).translate(0, 2, 0), converted(T, m), 2);
  for (let i = 0; i < 2; i++) mesh.setMatrixAt(i, new T.Matrix4().makeRotationY(i).setPosition(i * 3.2 - 1.6, 0, 0));
  const scene = new T.Scene(), eye = look(T, [1, 2.4, 8], [0, 2, 0]); light(T, scene); scene.add(mesh);
  const set = (snow, line = 9999, k = 0) => () => { u.uSnow.value = snow; u.uSnowL.value.set(line, k); };
  return { scene, views: [['bare', eye, set(0)], ['dusting', eye, set(.15)], ['deep', eye, set(1)], ['mountain', eye, set(0, -80, .9)]] };
}

// Snow along the upper edge of every leaf of a forest shrub: upright cards whose normal faces sideways (snow-cover.js LEAF).
function snowShrub(T) {
  const n1 = 64, tex = new T.DataTexture(new Uint8Array(n1 * n1 * 4).map((_, i) => { const p = i >> 2, x = p % 16 - 8, y = (p / n1 | 0) % 16 - 8; return i % 4 === 3 ? (x * x + y * y * 2 < 40 ? 255 : 0) : [110, 70, 40][i % 4] + y * 4; }), n1, n1);
  tex.magFilter = tex.minFilter = T.LinearFilter; tex.needsUpdate = true;
  const u = { uSnCov: n(0), uSnWet: n(0), uSnFoot: n(0), uSnEye: n(new T.Vector3(1, 1, 3)) };
  const m = converted(T, coverMaterial(new T.MeshStandardMaterial({ map: tex, alphaTest: .4, roughness: .9, side: T.DoubleSide }), u, '', true));
  const mesh = new T.InstancedMesh(new T.PlaneGeometry(1, 1).translate(0, .5, 0), m, 3), scene = new T.Scene(), eye = look(T, [.3, .8, 2.6], [0, .5, 0]);
  for (let i = 0; i < 3; i++) mesh.setMatrixAt(i, new T.Matrix4().makeRotationY(i * 1.05 + .2));
  light(T, scene); scene.add(mesh);
  const set = (cover, wet) => () => { u.uSnCov.value = cover; u.uSnWet.value = wet; };
  return { scene, views: [['bare', eye, set(0, 0)], ['thin', eye, set(.3, .2)], ['deep', eye, set(1, 0)]] };
}

// The trodden lines across a snowy square (snow-cover.js TROD).
function snowSquare(T) {
  const eye = look(T, [0, 9, 26], [0, 0, 0]), u = { uSnCov: n(0), uSnWet: n(0), uSnFoot: n(0), uSnEye: n(new T.Vector3(0, 9, 26)) };
  const m = converted(T, coverMaterial(new T.MeshStandardMaterial({ color: 0x8c857b, roughness: .8 }), u, '', false, true));
  const scene = new T.Scene(); light(T, scene); scene.add(new T.Mesh(new T.PlaneGeometry(70, 70).rotateX(-Math.PI / 2), m));
  const set = (cover, wet) => () => { u.uSnCov.value = cover; u.uSnWet.value = wet; };
  return { scene, views: [['thin', eye, set(.4, .2)], ['deep', eye, set(1, 0)]] };
}

// Worn street furniture: painted steel, zinc, concrete and plastic side by side, and the plain material of the small boxes.
async function props(T) {
  const wear = n(await new T.TextureLoader().loadAsync('/public/textures/prop_wear.webp')), on = n(1);
  wear.value.wrapS = wear.value.wrapT = T.RepeatWrapping;
  const weather = { uSnCov: n(0), uSnWet: n(0), uSnFoot: n(0), uSnEye: n(new T.Vector3()) };
  const worn = (m, options) => {
    const wrapped = wearProp(m, options).onBeforeCompile;
    m.onBeforeCompile = s => { wrapped.call(m, s); s.uniforms.tWear = wear; s.uniforms.uWear = on; };
    return converted(T, coverMaterial(m, weather));
  };
  const scene = new T.Scene(); light(T, scene);
  const envMap = scene.environment;
  const painted = worn(new T.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .4, envMap, envMapIntensity: .6 }));
  [[.02, .16, .08], [.42, .44, .46], [.5, .46, .4], [.7, .1, .05]].forEach((c, i) => {
    const g = new T.CylinderGeometry(.3, .35, 1.6, 12).translate(0, .8, 0), count = g.attributes.position.count;
    g.setAttribute('color', new T.Float32BufferAttribute(Array.from({ length: count * 3 }, (_, k) => c[k % 3]), 3));
    const mesh = new T.InstancedMesh(i === 3 ? soften(g) : g, painted, 1);
    mesh.setMatrixAt(0, new T.Matrix4().setPosition(i - 1.5, 0, 0)); scene.add(mesh);
  });
  const boxes = new T.InstancedMesh(new T.BoxGeometry(.6, .5, .4), worn(new T.MeshLambertMaterial(), { plain: true, foot: false, amount: .8 }), 2);
  for (let i = 0; i < 2; i++) { boxes.setMatrixAt(i, new T.Matrix4().setPosition(i * 1.4 - .7, .3, 1)); boxes.setColorAt(i, new T.Color(i ? 0x8a8f94 : 0x2f6f4a)); }
  scene.add(boxes);
  // Props whose height differs from one to the next: Three places these itself, the patch still reads where they stand.
  const g = new T.BoxGeometry(.4, .5, .4), up = g.attributes.position.array.map((v, i) => i % 3 === 1 && v > 0 ? .5 : 0);
  g.morphAttributes.position = [new T.Float32BufferAttribute(up, 3)]; g.morphTargetsRelative = true;
  const paint = worn(new T.MeshLambertMaterial({ color: 0x9a8f80 }));
  // One pool with two copies and one with a single copy, which Three would treat as a plain mesh.
  for (const [at, copies] of [[-1.3, 2], [.1, 1]]) {
    const tall = new T.InstancedMesh(g, paint, copies);
    for (let i = 0; i < copies; i++) { tall.setMatrixAt(i, new T.Matrix4().setPosition(at + i * 2.6, .3, 1.4)); tall.setMorphAt(i, { morphTargetInfluences: [copies > 1 ? .2 + i * .7 : .6] }); }
    tall.morphTexture.needsUpdate = true; scene.add(tall);
  }
  return { scene, views: [['near', look(T, [1.2, 1.5, 4], [0, .7, 0]), () => { on.value = 1; weather.uSnWet.value = 0; }], ['rain', look(T, [1.2, 1.5, 4], [0, .7, 0]), () => { weather.uSnWet.value = 1; }], ['far', look(T, [4, 3, 18], [0, .7, 0])], ['map not loaded', look(T, [1.2, 1.5, 4], [0, .7, 0]), () => { on.value = 0; weather.uSnWet.value = 0; }]] };
}
// Pavement clutter: one multi-draw page whose shader reads each thing's colour row (paint, board design) and the part it is.
async function clutter(T) {
  const { clutterMaterial, clutterParts, PART } = await import('/public/props-ext/street-clutter.js'), { createLevelPage } = await import('/public/app-ext/prop-levels.js');
  const atlas = new T.DataTexture(new Uint8Array(64 * 64 * 4).map((_, i) => i % 4 === 3 ? 255 : (i >> 2) % 64 * 3 + (i >> 8) * (1 + i % 4) & 255), 64, 64); atlas.needsUpdate = true;
  const m = converted(T, clutterMaterial(T, atlas)), scene = new T.Scene(), holder = new T.Group(), c = new T.Color(); light(T, scene);
  const kinds = clutterParts(T).map((g, k) => {
    const mesh = new T.InstancedMesh(g, m, 2); holder.add(mesh);
    for (let i = 0; i < 2; i++) { mesh.setMatrixAt(i, new T.Matrix4().makeRotationY(i * .5).setPosition(k % 3 * 1.8 - 1.8, 0, (k / 3 | 0) * -1.6 + i * 5)); mesh.setColorAt(i, c.setRGB(k / 8, i / 8, (k + i) % 5 / 8)); }
    mesh.count = k === PART.moto ? 0 : 2;
    return mesh;
  });
  const page = createLevelPage({ THREE: T, scene, material: m, name: 'clutter', cap: 32, own: true, sources: kinds.map(mesh => ({ mesh })) });
  page.sync(); page.show(true);
  return { scene, views: [['near', look(T, [1.5, 2.2, 5], [0, .6, -1])], ['all', look(T, [6, 5, 12], [0, .5, 1])]] };
}
export default { car, bus, rider, tree, snowTree, snowShrub, snowSquare, props, clutter };
