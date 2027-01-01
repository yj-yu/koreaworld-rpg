// Falling rain and snow (public/app-ext/precip.js): the new renderer runs the shipped GLSL text.
import { W, H } from '../kit.js';

async function precip(T, gl, renderer) {
  const { createPrecip } = await import('/public/app-ext/precip.js');
  const THREE = gl ? T : { ...T, ShaderMaterial: (await import('/src/webgpu/glsl-material.js')).GlslMaterial };
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(60, W / H, .1, 500);
  scene.background = new T.Color(.05, .06, .08); scene.fog = new T.Fog(0x9aa4ad, 100, 500);
  camera.position.set(3, 1.7, 5); camera.lookAt(3, 2.2, -5); camera.updateMatrixWorld();
  const lamps = [{ hx: 6, hz: -8, y: 0, h: 7 }, { hx: -3, hz: -14, y: 0, h: 7 }], old = globalThis.__game;
  const P = createPrecip({ THREE, scene, root: scene }), wind = { x: 2, y: 0, z: 1 };
  const show = (rain, snow, glow) => () => {
    globalThis.__game = { camera, surfaceAt: () => 0, streetlights: { glow, lamps, lowLamps: [] } };
    for (let i = 0; i < 90; i++) P.update(1 / 30, camera.position, { k: rain, amt: +(rain > 0) }, { k: snow, amt: +(snow > 0) }, wind);
    globalThis.__game = old;
  };
  return { scene, views: [['rain', camera, show(1, 0, 0)], ['rain at night', camera, show(.6, 0, 1)], ['snow', camera, show(0, 1, 0)], ['snow at night', camera, show(0, .7, 1)]] };
}
export default { precip };
