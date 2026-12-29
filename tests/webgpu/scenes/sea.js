// Lights far out at sea at night: the beams of the lighthouses (public/nature/sea-lights.js) and the lamps of the squid boats
// (public/nature/squid-boats.js). Both ask in the vertex shader where the eye is from inside the mesh, with inverse(modelMatrix).
import { W, H } from '../kit.js';

const DOKDO = [37.239345, 131.869811], xz = (lat, lon) => [(lon - DOKDO[1]) * 88600, -(lat - DOKDO[0]) * 111000];
async function kit(T, gl) {
  const THREE = gl ? T : { ...T, ShaderMaterial: (await import('/src/webgpu/glsl-material.js')).GlslMaterial }, scene = new T.Scene();
  scene.background = new T.Color(.01, .012, .02);
  const eye = (from, to, fov = 50) => { const c = new T.PerspectiveCamera(fov, W / H, .3, 30000); c.position.set(...from); c.lookAt(...to); c.updateMatrixWorld(); return c; };
  return { THREE, scene, eye };
}
async function lighthouse(T, gl) {
  const { createSeaLights } = await import('/public/nature/sea-lights.js'), { THREE, scene, eye } = await kit(T, gl);
  const sea = createSeaLights({ THREE, xz, H: () => 0 }, scene); sea.tick(400, 300, 1);
  const { mesh } = sea, U = mesh.material.uniforms; mesh.onBeforeRender = () => {}; // the clock stands still here
  // The beam goes round once in ten seconds, clockwise from north.
  const at = (t, mist) => () => { U.uSeaT.value = t; U.uSeaMist.value = mist; };
  return { scene, views: [['beam', eye([0, 30, 900], [0, 60, 0]), at(1.5, 0)], ['mist', eye([0, 30, 900], [0, 60, 0]), at(8, 1)], ['flash', eye([0, 30, 900], [0, 38, 0]), at(5, 0)], ['from the lamp', eye([60, 45, 60], [900, 20, 200]), at(2.7, .7)]] };
}
async function squidBoats(T, gl) {
  const { createSquidBoats } = await import('/public/nature/squid-boats.js'), { GROUNDS } = await import('/public/nature/squid-fleet.js'), { THREE, scene, eye } = await kit(T, gl);
  // Off Ulleungdo, in the night of a new moon in October.
  const [x, z] = xz(GROUNDS[8][1], GROUNDS[8][2]), old = globalThis.__game, now = Date.now; let boats;
  Date.now = () => Date.UTC(2026, 9, 10, 13); globalThis.__game = { hour: 22, weather: { mode: 'clear' } };
  try { boats = createSquidBoats({ THREE, xz, H: () => 0 }, scene); boats.tick(x, z); } finally { Date.now = now; globalThis.__game = old; }
  const mesh = scene.getObjectByName('squid-lamps'), U = mesh.material.uniforms, M = mesh.instanceMatrix.array, [bx, bz] = [M[12] + mesh.position.x, M[14] + mesh.position.z]; mesh.onBeforeRender = () => {};
  const at = mist => () => { U.uTime.value = 12.5; U.uMist.value = mist; };
  return { scene, views: [['near', eye([bx + 60, 9, bz + 150], [bx, 5, bz]), at(0)], ['fleet', eye([bx + 300, 60, bz + 5000], [bx, 0, bz], 70), at(0)], ['mist', eye([bx + 200, 20, bz + 900], [bx, 0, bz]), at(1)]] };
}
export default { lighthouse, squidBoats };
