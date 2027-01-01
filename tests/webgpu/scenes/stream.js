// The Cheonggyecheon up close (public/props-ext/cheonggye-stream.js): walls, paving, banks, water and plants from the shipped text.
import { camera, converted, daylight, steadySlopes } from './facade-kit.js';
import { json } from '../kit.js';
import { setCheonggyeData, cgcShape } from '/src/cheonggyecheon.js';
import buildCgcMeshes from '/public/app-ext/cheonggyecheon.js';
import { createCheonggyeStream, at } from '/public/props-ext/cheonggye-stream.js';

async function stream(T) {
  setCheonggyeData(await json('/public/data/cheonggyecheon.json'));
  const scene = new T.Scene(), night = { value: 0 }, old = globalThis.__game, base = document.createElement('base'); daylight(T, scene);
  buildCgcMeshes(T, cgcShape(), scene, new T.MeshStandardMaterial({ color: 0x224455 }), night, { value: 12 });
  const C = scene.getObjectByName('cheonggyecheon').userData.cgc, P = at(C, 590), n = [P.nx, P.nz], u = [P.nz, -P.nx];
  const spot = (a, b, y) => [P.x + u[0] * a + n[0] * b, P.y + y, P.z + u[1] * a + n[1] * b];
  const game = { camera: { position: new T.Vector3(...spot(0, 0, 2)) }, news: { now: () => Date.UTC(2026, 6, 10) }, weather: { wet: 0, snowCover: 0 } };
  base.href = '/public/'; document.head.prepend(base); globalThis.__game = game;
  const api = createCheonggyeStream({ THREE: T }, scene);
  for (let i = 0; i < 240 && !(api.stats && api.pictures); i++) { api.update(); await new Promise(r => setTimeout(r, 25)); }
  api.dispose = () => {}; base.remove(); globalThis.__game = old;
  const done = new Map();
  scene.traverse(o => {
    if (!o.isMesh) return; const m = o.material;
    if (!done.has(m)) { const own = m.onBeforeCompile; if (Object.hasOwn(m, 'onBeforeCompile')) m.onBeforeCompile = s => { own(s); steadySlopes(s); }; done.set(m, converted(T, m)); }
    o.material = done.get(m); if (o.name === 'cgc-water') o.visible = false;
  });
  const views = [['procession', spot(-34, -P.hw[1] + 5, 1.8), spot(-22, -P.hw[1], 1.9)], ['walkway', spot(-14, -P.hw[1] + 1.7, 1.9), spot(10, -P.hw[1] + 3, 1.2)], ['water', spot(-8, 0, 1.8), spot(14, 2, .1)], ['night', spot(-14, -P.hw[1] + 1.7, 1.9), spot(10, -P.hw[1] + 3, 1.2), 1]];
  return { scene, views: views.map(([name, a, b, dark = 0]) => [name, camera(T, a, b, 65), () => { night.value = dark; }]) };
}
export default { stream };
