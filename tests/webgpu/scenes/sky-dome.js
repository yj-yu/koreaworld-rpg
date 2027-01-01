// The sky of environment.js at every hour and weather it can show.
import { W, H, json } from '../kit.js';

async function sky(T, gl) {
  const extra = { uCitySkyglow: { value: 0 }, uHa: { value: 0 }, uOvc: { value: 0 } };
  const { Sky } = await import(gl ? 'three/addons/objects/Sky.js' : '/src/webgpu/sky.js'), { cloudSky } = await import('/src/sky-clouds.js'), SH = await json('/public/data/streamer-shaders.json');
  const mesh = new Sky();
  mesh.material.fragmentShader = cloudSky(mesh.material.fragmentShader).replace('#include <tonemapping_fragment>', SH.skyFrag);
  const u = mesh.material.uniforms; Object.assign(u, extra); mesh.scale.setScalar(5e4); mesh.rotation.y = .4;
  const scene = new T.Scene(); scene.add(mesh);
  const cam = (dir, fov = 75) => { const c = new T.PerspectiveCamera(fov, W / H, .5, 2e5); c.position.set(300, 40, -900); c.lookAt(300 + dir[0], 40 + dir[1], -900 + dir[2]); c.updateMatrixWorld(); return c; };
  // Values of applyTod and setOvercast: sun height in degrees, cover, density, turbidity, rayleigh, mie, city glow, haze, overcast.
  const set = (alt, cover, density, turbidity, rayleigh, mie, glow, haze, overcast, disc = 1) => () => {
    u.sunPosition.value.setFromSphericalCoords(1, (90 - alt) * Math.PI / 180, 2.6);
    Object.entries({ cloudCoverage: cover, cloudDensity: density, turbidity, rayleigh, mieCoefficient: mie, uCitySkyglow: glow, uHa: haze, uOvc: overcast, showSunDisc: disc, time: 7.5 }).forEach(([k, v]) => { u[k].value = v; });
  };
  const away = cam([-.4, .25, .9]), sunny = cam([.5, .35, -.85]), top = cam([.2, .9, .3], 90), horizon = cam([-.7, .02, .5], 50);
  return { scene, views: [
    ['noon away', away, set(50, .32, .4, 2, 1, .005, 0, .08, 0)], ['noon sun', sunny, set(22, .32, .4, 2, 1, .005, 0, .08, 0)],
    ['noon top', top, set(60, .32, .4, 2, 1, .005, 0, .08, 0)], ['half cloud', away, set(40, .62, .65, 7, .8, .005, 0, .08, .5)],
    ['rain', sunny, set(35, .93, .9, 12, .6, .005, 0, .08, 1)], ['morning', horizon, set(12, .3, .4, 4, 1.6, .005, 0, 0, 0)],
    ['sunset', sunny, set(3, .42, .4, 6, 2, .004, 0, .26, 0)], ['sunset away', away, set(2, .42, .4, 6, 2, .004, 0, .26, 0)],
    ['dusk', sunny, set(-3, .42, .4, 6, 2, .004, .5, .26, 0)], ['last light', horizon, set(-9, .42, .4, 6, 2, .004, .9, .26, .3)],
    ['night city', horizon, set(-20, .25, .4, 1, .3, .001, 1, 0, 0)], ['night rain', horizon, set(-20, .6, .9, 12, .6, .001, 1, 0, 1)],
  ] };
}
export default { sky };
