// One small scene per ported shader. The GLSL side builds the shipped material from
// the shipped text, the node side runs the port on the same uniform objects.
import { W, H, json } from '../kit.js';
import skyDome from './sky-dome.js';
import skyNight from './sky-night.js';
import han from './water-han.js';

async function lake(T, gl) {
  const { waveLake } = await import('/src/tree-wind.js'), SH = await json('/public/data/streamer-shaders.json');
  const C = (...a) => ({ value: new T.Color(...a) }), n = value => ({ value });
  // A stand-in for last frame: banded colour, view depth in alpha.
  const frame = new T.DataTexture(new Float32Array(64 * 36 * 4).map((_, i) => i % 4 === 3 ? 60 + (i >> 8) * 14 : .15 + .1 * (i >> 2 & 3) * (i % 4)), 64, 36, T.RGBAFormat, T.FloatType);
  frame.needsUpdate = true;
  const u = {
    uLakeFrame: n(frame), uLakeClip: n(new T.Matrix4()), uLakeValid: n(0), uTime: n(12.34), uNight: n(0), uSkyTint: C(.5, .65, .85),
    uHC: n([[.1, .24, .3], [.16, .33, .38], [.55, .68, .78], [.2, .3, .4]].map(c => new T.Color(...c))), uWave: n(1), uIce: n(0),
    uSunDir: n(new T.Vector3(.3, .35, .6)), uSunCol: C(1, .9, .7), uFogCol: C(.6, .7, .8), uFogNear: n(300), uFogFar: n(3000),
  };
  let material;
  if (gl) material = new T.ShaderMaterial({ uniforms: u, vertexShader: SH.lake[0], fragmentShader: waveLake(SH.lake[1]) });
  else { material = new T.NodeMaterial(); material.uniforms = u; (await import('/src/webgpu/ports/lake.js')).portLake(material); }
  const g = new T.PlaneGeometry(4000, 4000, 40, 40).rotateX(-Math.PI / 2).translate(0, 35, 0), uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (i % 7) / 4, (i % 5) / 5);
  const scene = new T.Scene(), clip = new T.Matrix4(); scene.background = new T.Color(.5, .6, .7); scene.add(new T.Mesh(g, material));
  const cam = (a, b) => { const c = new T.PerspectiveCamera(60, W / H, .5, 8000); c.position.set(...a); c.lookAt(...b); c.updateMatrixWorld(); return c; };
  const set = (night, wave, ice, mirror) => () => { u.uLakeValid.value = +!!mirror; if (mirror) u.uLakeClip.value.copy(clip.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse)); u.uNight.value = night; u.uWave.value = wave; u.uIce.value = ice; };
  const near = cam([0, 38, 0], [60, 33, 60]), far = cam([0, 80, 0], [500, 30, 500]), moat = cam([60, 45, -250], [109, 35, -292]);
  // A second compile with other scene settings must not reuse names from the first.
  const refog = f => () => { scene.fog = new T.Fog(0xffffff, 1, 9000); f(); };
  return { scene, views: [['near day', near, set(0, 1, 0)], ['near night, wind', near, set(1, 1.8, 0)], ['near day, mirror', near, set(0, 1, 0, near)], ['far, part frozen', far, set(0, .6, .5)], ['moat day', moat, refog(set(0, 1, 0))], ['moat night', moat, set(1, 1, 0)]] };
}
export default { lake, ...skyDome, ...skyNight, ...han };
