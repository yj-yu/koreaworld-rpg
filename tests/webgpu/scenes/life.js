// A car and a street tree from the shipped shader text. The car holds the traps of this area: flat classes that
// change inside a triangle, more vertex attributes than WebGPU has buffers, and more varyings than it passes on.
import { W, H, json } from '../kit.js';
import { converted } from './facade-kit.js';
import { SWAY_GLSL, SWAY_HEAD, SWAY_U } from '/src/tree-wind.js';

const after = (s, k, v) => s.replace(`#include <${k}>`, `#include <${k}>\n${v}`);
const n = value => ({ value });
function light(T, scene) {
  const sun = new T.DirectionalLight(0xfff0dd, 1.6); sun.position.set(5, 9, 7);
  const sky = new T.DataTexture(new Uint8Array(64 * 32 * 4).map((_, i) => i % 4 === 3 ? 255 : 40 + (i >> 8) * 5 + 60 * Math.sin((i >> 2) % 64 * .2 + i % 4)), 64, 32); sky.mapping = T.EquirectangularReflectionMapping; sky.magFilter = sky.minFilter = T.LinearFilter; sky.needsUpdate = true;
  scene.environment = sky; scene.environmentIntensity = .6;
  scene.background = new T.Color(.35, .45, .55); scene.add(sun, new T.HemisphereLight(0xbfd4ff, 0x7a6a55, 1));
}
const look = (T, from, to) => { const c = new T.PerspectiveCamera(40, W / H, .1, 300); c.position.set(...from); c.lookAt(...to); c.updateMatrixWorld(); return c; };

async function car(T) {
  const { veh: V } = await json('/public/data/traffic-meta.json');
  const u = { uNight: n(0), uVSnow: n(0), uWet: n(0), uBusRows: n([0, 0]), uA: n([1.4, -1.4, 99, 99, 99]), uW: n(new T.Vector3(.33, .34, .8)), uZ: n(1.9), uLens: n([.6, .7, 2, 1, .6, .8, -2, 1].reduce((a, v, i) => (i % 4 ? a.at(-1).push(v) : a.push([v]), a), []).map(v => new T.Vector4(...v))), uCab: n([.8, 1, 1.5, 1, -1.5, 1]) };
  const text = new T.DataTexture(new Uint8Array(64 * 28 * 4).map((_, i) => i * 37 % 256), 64, 28); text.needsUpdate = true; u.uBusText = n(text);
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .43, metalness: .2 });
  m.defines.CAR_CABIN = 1;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = after(after(after(after(s.vertexShader, 'common', V[0]), 'color_vertex', V[1]), 'beginnormal_vertex', V[5]), 'begin_vertex', V[4]);
    s.fragmentShader = after(after(s.fragmentShader, 'common', V[2]), 'emissivemap_fragment', V[3]).replace('#include <lights_fragment_begin>', () => V[6]);
  };
  const g = new T.BoxGeometry(1.8, 1.4, 4.2, 4, 5, 9).translate(0, .8, 0), count = g.attributes.position.count, C = [], P = g.attributes.position;
  // Paint, rear lamps, head lamps, indicators and wheels by height and length, as the car packs colour them.
  for (let i = 0; i < count; i++) {
    const y = P.getY(i), z = P.getZ(i);
    C.push(...(y < .3 ? [.05, .05, -.05] : z < -2 && y > .6 && y < 1 ? [.6, .02, .05] : z > 2 && y > .6 && y < 1 ? [.6, .7, .9] : y > 1 && i % 3 === 0 ? [.95, .3, .02] : [.8, .8, .82]));
  }
  const fixed = { aPool: 4, aStreet: 4, aHid: 1 }, inst = (a, size) => new T.InstancedBufferAttribute(new Float32Array(a), size);
  g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
  for (const k in fixed) g.setAttribute(k, new T.Float32BufferAttribute(Array.from({ length: count * fixed[k] }, (_, i) => k === 'aHid' ? 0 : k === 'aPool' ? 200 + i % 5 * 40 : .3 + i % 4 * .1), fixed[k]));
  g.setAttribute('aSig', inst([5.3, 2.6], 1));
  const mesh = new T.InstancedMesh(g, converted(T, m), 2);
  [[-1.4, 0xd04020], [1.4, 0x3060c0]].forEach(([x, c], i) => { mesh.setMatrixAt(i, new T.Matrix4().makeRotationY(i * .5).setPosition(x, 0, 0)); mesh.setColorAt(i, new T.Color(c)); });
  const scene = new T.Scene(); light(T, scene); scene.add(mesh);
  const set = (night, snow, wet = 0) => () => { u.uNight.value = night; u.uVSnow.value = snow; u.uWet.value = wet; };
  const back = look(T, [4, 3, -7], [0, .7, 0]), front = look(T, [-3, 2, 7], [0, .7, 0]);
  return { scene, views: [['rear day', back, set(0, 0)], ['rear night', back, set(1, 0)], ['front night', front, set(1, 0)], ['front snow', front, set(0, .8)], ['side in the rain', look(T, [-3.4, 1.3, 1.6], [-1.4, .8, .4]), set(0, 0, 1)]] };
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
export default { car, tree };
