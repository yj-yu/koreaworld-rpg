// toneMapped: false means "this is the colour on the screen": lit signs, screens, lamp panels, soft shadows under feet.
// WebGLRenderer skips the camera curve for them. Here the curve runs once over the finished picture, so such a material
// writes the light that the curve turns back into its colour. This is acesFilmicToneMapping of Three, solved backwards.
import { AdditiveBlending, Matrix3, NormalBlending } from 'three/webgpu';
import { Fn, clamp, dot, max, mat3, mix, output, sRGBTransferEOTF, toneMappingExposure, vec3, vec4 } from 'three/tsl';

const back = rows => { const m = new Matrix3().set(...rows).invert(); return mat3(m); };
export const BACK = [[1.60475, -.53108, -.07367, -.10208, 1.10813, -.00605, -.00327, -.07276, 1.07602], [.59719, .35458, .04823, .07600, .90834, .01566, .02840, .13383, .83777]];
const [fromScreen, toLight] = BACK.map(back);

// The curve never quite reaches white. Above .82 the light would grow without end and set off the glow around it.
const beforeCurve = Fn(([shown]) => {
  const y = clamp(fromScreen.mul(clamp(shown, 0, .82)), 0, .93).toVar();
  const a = y.mul(.983729).oneMinus(), b = y.mul(.432951).sub(.0245786).toVar(), c = y.mul(.238081).add(.000090537);
  const x = b.add(b.mul(b).add(a.mul(c).mul(4)).sqrt()).div(a.mul(2));
  return max(toLight.mul(x), 0).mul(.6).div(toneMappingExposure);
});

// The old renderer mixes screen colours, this one mixes light. A dark veil needs more cover to look as dark.
const cover = (c, material) => material.transparent && material.blending === NormalBlending
  ? mix(c.a.clamp().oneMinus().pow(2.5).oneMinus(), c.a, dot(c.rgb, vec3(.2126, .7152, .0722)).clamp().sqrt()) : c.a;

// Glows are added to what is there. Their fading belongs to the screen colour (hence the power), or the faint rim grows
// as bright as the core.
const lightOf = (rgb, c, material) => material.blending === AdditiveBlending && !material.premultipliedAlpha
  ? vec4(beforeCurve(rgb.mul(c.a.clamp().pow(2.2))), 1) : vec4(beforeCurve(rgb), cover(c, material));

// from is the colour the material had so far, or null for the usual one.
export const displayColour = (from, material) => Fn(builder => {
  const c = vec4(from || output).toVar();
  // Only the world picture gets the curve. A still in a scene of its own is already in screen colours.
  if (!builder.renderer.getMRT()) return c;
  // A shade only takes light away. With a colour of its own it would shine on asphalt that is darker than that colour.
  if (material.userData.shade) return vec4(0, 0, 0, cover(c, material));
  return lightOf(c.rgb, c, material);
})();

// A whole shader of the game that leaves out Three's tone mapping writes screen colours too: the night sky,
// stars, exhaust. encoded: its values are sRGB, as on the screen. What is brighter than white, the sun on water, stays light.
export const screenShader = (builder, c, material, encoded) => {
  if (!builder.renderer.getMRT()) return c;
  const linear = vec4(encoded ? sRGBTransferEOTF(c.rgb.clamp()) : c.rgb.max(0), c.a).toVar();
  const light = lightOf(linear.rgb, linear, material);
  return vec4(light.rgb.add(max(c.rgb.sub(1), 0).mul(2)), light.a);
};
