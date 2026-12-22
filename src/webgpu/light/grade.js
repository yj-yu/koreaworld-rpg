// Last step: glow, the camera curve, sharpening and the print grade of public/app-ext/street-ao.js.
import { Fn, clamp, dot, max, min, mix, renderOutput, smoothstep, uniform, uv, vec2, vec3, vec4 } from 'three/tsl';
import { Vector2 } from 'three/webgpu';

// Works on display values. Neutral signs stay neutral, skies roll off gently, shade is slightly cool and sun warm.
export const printGrade = Fn(([rgb]) => {
  const y = dot(rgb, vec3(.2126, .7152, .0722)).toVar();
  const mid = y.mul(y.oneMinus()).mul(4).toVar();
  const toe = smoothstep(0, .28, y).oneMinus().mul(.014), shoulder = smoothstep(.71, 1, y).mul(.032);
  const value = y.add(mid.mul(y.sub(.42).mul(.104))).add(toe).sub(shoulder).toVar();
  const shadow = smoothstep(.12, .56, y).oneMinus().toVar(), warm = smoothstep(.42, .82, y).toVar();
  const split = mix(vec3(-.017, .004, .019).mul(shadow), vec3(.035, .006, -.033), warm).mul(mid);
  const chroma = rgb.sub(y).mul(mid.mul(.067).add(1).sub(shadow.mul(.12)).sub(warm.mul(.18))).add(split).toVar();
  // Shrink colour that does not fit the screen instead of clipping one channel.
  const peak = max(chroma.r, chroma.g, chroma.b), low = min(chroma.r, chroma.g, chroma.b);
  const room = min(value.oneMinus().div(max(peak, .0001)), value.div(max(low.negate(), .0001)));
  return value.add(chroma.mul(min(1, room)));
});

export function createFinish(renderer, image, glow, gain, haze) {
  const sharpen = uniform(0), texel = uniform(new Vector2(1, 1));
  // Sharpen in a compressed range so that a lamp next to a dark wall does not grow a halo.
  const squash = c => c.div(max(c.r, c.g, c.b).add(1)), expand = c => c.div(max(c.r, c.g, c.b).oneMinus().max(.004));
  // Read these now. RenderPipeline switches both off on the renderer while it builds this node.
  const { toneMapping, outputColorSpace } = renderer;
  const node = Fn(() => {
    const at = uv();
    const c = squash(image.sample(at).rgb).toVar();
    const taps = [[0, -1], [-1, 0], [1, 0], [0, 1]].map(([x, y]) => squash(image.sample(at.add(vec2(x, y).mul(texel))).rgb).toVar());
    const low = min(c, min(min(taps[0], taps[1]), min(taps[2], taps[3]))), high = max(c, max(max(taps[0], taps[1]), max(taps[2], taps[3])));
    const around = taps[0].add(taps[1]).add(taps[2]).add(taps[3]).mul(.25);
    // Never beyond the neighbours, so edges get steeper but do not ring.
    const crisp = clamp(c.add(c.sub(around).mul(sharpen)), low, high);
    let light = expand(crisp);
    if (glow) light = light.add(glow.rgb);
    if (haze) light = light.add(haze);
    if (gain) light = light.mul(gain);
    const shown = renderOutput(vec4(light, 1), toneMapping, outputColorSpace);
    return vec4(printGrade(clamp(shown.rgb, 0, 1)), 1);
  })();
  return { node, sharpen, texel };
}
