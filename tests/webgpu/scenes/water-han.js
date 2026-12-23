// The Han river, its lamps and the Banpo fountain, built by public/app-ext/han-river.js (through src/han-river-build.js).
import { W, H, json } from '../kit.js';

const ORIGIN = { lat: 37.5665, lon: 126.978, kx: 88210, kz: 110990 };
async function system() {
  const river = await import('/src/hanriver.js'), GL = await import('three'), SH = await json('/public/data/streamer-shaders.json');
  river.setHanWaterShader(SH.hanWater); river.setHanRiverData(await json('/public/data/han-river.json'));
  const scene = new GL.Scene(), made = (await import('/src/han-river-build.js')).buildHanRiverSystem(scene, ORIGIN);
  // A stand-in for the baked map of lit streets.
  const n = 256, night = new Uint8Array(n * n * 4).map((_, i) => i % 4 === 3 ? 255 : (i >> 2) % 7 * 30 + (i >> 10) % 5 * 9);
  return { river, made, scene, night, n };
}
const port = (T, gl, mesh, run) => {
  if (gl) return mesh;
  const from = mesh.material, m = new T.NodeMaterial();
  Object.assign(m, { uniforms: from.uniforms, defines: from.defines, vertexShader: from.vertexShader, fragmentShader: from.fragmentShader, lights: false, fog: from.fog, vertexColors: false });
  for (const k of ['transparent', 'depthWrite', 'side', 'blending', 'forceSinglePass']) m[k] = from[k];
  run(m);
  const g = new T.BufferGeometry(); for (const [k, a] of Object.entries(mesh.geometry.attributes)) g.setAttribute(k, new T.BufferAttribute(a.array, a.itemSize)); g.setIndex(new T.BufferAttribute(mesh.geometry.index.array, 1));
  const out = new T.Mesh(g, m); out.frustumCulled = false; out.renderOrder = mesh.renderOrder; return out;
};
const camera = (T, x, y, z, dx, dy, dz, fov = 60) => { const c = new T.PerspectiveCamera(fov, W / H, .5, 3e4); c.position.set(x, y, z); c.lookAt(x + dx, y + dy, z + dz); c.updateMatrixWorld(); return c; };

async function river(T, gl) {
  const { made, scene: host, night, n, river: src } = await system(), P = gl ? {} : await import('/src/webgpu/ports/water-han.js');
  const map = new T.DataTexture(night, n, n); map.needsUpdate = true; src.tSeoulNight.value = map;
  const solid = (r, g, b) => { const t = new T.DataTexture(new Uint8Array(4 * 16).map((_, i) => [r, g, b, 255][i % 4]), 4, 4); t.needsUpdate = true; return t; };
  const sky = new T.CubeTexture([solid(150, 170, 210), solid(150, 170, 210), solid(80, 120, 200), solid(70, 70, 60), solid(230, 190, 150), solid(120, 150, 190)]); sky.needsUpdate = true;
  const source = made.group.children.find(o => o.name === 'han-water'), scene = new T.Scene(), water = port(T, gl, source, P.portHan); scene.add(water); water.frustumCulled = false;
  scene.background = new T.Color(.5, .55, .6); scene.fog = new T.Fog(0xb8c4d0, 400, 9000);
  const u = source.material.uniforms;
  const set = (tod, sun, reflect, wet = 0) => () => {
    made.update(12.34, new T.Vector3(...sun).normalize(), tod, false, { wet, cloudO: wet }, 0);
    if (reflect) { u.uRiverSky.value = sky; u.uRiverLight.value.x = 1; } else { u.uRiverSky.value = null; u.uRiverLight.value.x = 0; }
  };
  const [x, z] = made.spine[Math.round(made.spine.length * .55)], banpo = [1526, 6036];
  const wide = camera(T, x, 9, z, .9, -.08, .2), near = camera(T, x + 40, 5.3, z, .5, -.35, .7), bridge = camera(T, banpo[0] - 250, 6, banpo[1] - 180, 1, -.02, .3), high = camera(T, banpo[0] - 700, 260, banpo[1] - 500, 1, -.4, .6), sebit = camera(T, banpo[0] - 60, 8, banpo[1] - 160, .3, -.08, 1);
  return { scene, views: [
    ['day', wide, set('noon', [.4, .7, .2], true)], ['day, near', near, set('noon', [.2, .5, .7], true)], ['rain, near', near, set('noon', [.2, .5, .7], true, 1)],
    ['no probe yet', wide, set('noon', [.6, .3, .2], false)], ['sunset', wide, set('sunset', [.9, .08, .2], true)],
    ['night, bridge', bridge, set('night', [.5, .5, .2], true)], ['night, floating islands', sebit, set('night', [.2, .5, .6], true)], ['night, from the air', high, set('night', [.5, .5, .2], true)],
  ] };
}

async function riverLights(T, gl) {
  const { made } = await system(), P = gl ? {} : await import('/src/webgpu/ports/water-glsl.js'), scene = new T.Scene(); scene.background = new T.Color(.03, .04, .07);
  made.update(5.5, null, 'night'); const { lightMesh, fountainMesh } = made;
  fountainMesh.material.uniforms.uA.value = .86;
  const a = port(T, gl, lightMesh, P.portText), b = port(T, gl, fountainMesh, P.portText); scene.add(a, b); a.frustumCulled = b.frustumCulled = false;
  fountainMesh.geometry.computeBoundingSphere(); const s = fountainMesh.geometry.boundingSphere, c = s.center;
  const near = camera(T, c.x - 120, 14, c.z - 160, .8, -.02, .9), far = camera(T, c.x - 2200, 60, c.z - 500, 1, -.02, .2), side = camera(T, c.x - 60, 9, c.z - 30, 1, .02, .4);
  const show = (l, f) => () => { a.visible = l; b.visible = f; };
  return { scene, views: [['lamps near', near, show(true, false)], ['lamps far', far, show(true, false)], ['fountain', side, show(false, true)]] };
}
export default { river, riverLights };
