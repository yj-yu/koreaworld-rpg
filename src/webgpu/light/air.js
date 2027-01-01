// The colour of thick air (rain, snow, dust, fog) is chosen as it looks on the screen, and today's renderer mixes it in after the
// camera curve. Here it is mixed as light, before the curve, which turned the pale sky of a snowfall into dark grey. While a picture
// is drawn the air holds the light that the curve turns back into its colour. Clear air keeps its value: distance there is light.
import { Color, Matrix3, Vector3 } from 'three/webgpu';
import { BACK } from './display.js';

const [fromScreen, toLight] = BACK.map(rows => new Matrix3().set(...rows).invert());
const v = new Vector3(), min = Math.min, max = Math.max;
// beforeCurve of display.js in numbers.
export function lightOfScreen(colour, exposure, out = new Color()) {
  v.set(min(.82, max(0, colour.r)), min(.82, max(0, colour.g)), min(.82, max(0, colour.b))).applyMatrix3(fromScreen);
  for (const k of ['x', 'y', 'z']) {
    const y = min(.93, max(0, v[k])), a = 1 - y * .983729, b = y * .432951 - .0245786, c = y * .238081 + .000090537;
    v[k] = (b + Math.sqrt(b * b + 4 * a * c)) / (2 * a);
  }
  v.applyMatrix3(toLight).multiplyScalar(.6 / exposure);
  return out.setRGB(max(0, v.x), max(0, v.y), max(0, v.z));
}
// weather.js writes the length of the air as a near below zero. It grows out of clear air, so the colour does too.
const thickness = near => { const t = min(1, max(0, (12000 + near) / 8000)); return near < 0 ? t * t * (3 - 2 * t) : 0; };
const was = [new Color(), new Color()], light = new Color();
export function withAirLight(scene, exposure, draw) {
  const lake = globalThis.__game?.streamer?.lakeUniforms, colours = [];
  if (scene.fog) colours.push([scene.fog.color, thickness(scene.fog.near)]);
  if (lake?.uFogCol && lake.uFogNear) colours.push([lake.uFogCol.value, thickness(lake.uFogNear.value)]);
  colours.forEach(([c, k], i) => { was[i].copy(c); if (k > 0) c.lerp(lightOfScreen(c, exposure, light), k); });
  try { return draw(); } finally { colours.forEach(([c], i) => c.copy(was[i])); }
}
