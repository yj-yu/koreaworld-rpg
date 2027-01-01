// The Cheonggyecheon lantern festival (public/props-ext/cheonggye-lanterns.js): painted paper, lit paper and light on the water.
import { camera, converted, daylight, steadySlopes } from './facade-kit.js';
import { json } from '../kit.js';
import { frame, join, layout, meshes } from '/public/props-ext/cheonggye-lanterns.js';

async function lanterns(T) {
  const D = await json('/public/data/cheonggyecheon.json'), L = layout(D), U = { uLanLit: { value: 0 }, uLanTime: { value: 0 } }, scene = new T.Scene(); daylight(T, scene);
  const { body, pool } = meshes(T, L, U); pool.onBeforeRender = () => {};
  for (const m of [body, pool]) { const own = m.material.onBeforeCompile; m.material.onBeforeCompile = s => { own(s); steadySlopes(s); }; m.material = converted(T, m.material); m.castShadow = false; scene.add(m); }
  const spot = (F, a, b, y) => [F.x + F.ux * a + F.nx * (F.mid + b), F.water + y, F.z + F.uz * a + F.nz * (F.mid + b)];
  const view = kind => { const [s, , x, z] = L.pieces.find(p => p[1] === kind), F = frame(D, s); return [camera(T, spot(F, -4, -4, 1.7), spot(F, 0, 0, 1.4), 55), x, z]; };
  const show = (kind, lit) => { const [c, x, z] = view(kind); return [kind + (lit ? '-lit' : ''), c, () => { U.uLanLit.value = pool.visible = lit; body.geometry.setDrawRange(0, join(L.pile.items, body.geometry.index.array, x, z)); body.geometry.index.needsUpdate = true; scene.background.setScalar(lit ? .02 : .6); }]; };
  return { scene, views: [show('tree', 0), show('gate', 0), show('carp', 1), show('lotus', 1), show('moon', 1), show('crane', 1)] };
}
export default { lanterns };
