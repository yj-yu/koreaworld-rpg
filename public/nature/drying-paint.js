// Shader of what hangs on the racks and of the nets and roofs over them, as pictures drawn on flat sheets (farmland-shapes.js). hanging.js puts solid things in their place round
// the player, so UNITS and the numbers below are shared with it. ESTIMATED: all shapes and colours. No picture is used.

/** By load: heights of the bars, metres from one piece to the next, length of a piece */
export const UNITS = [
  { bars: [1.62, 3.08], step: .13, size: .50 }, // pollack
  { bars: [1.62, 3.08], step: .07, size: .30 }, // saury, a hand's breadth holds two
  { bars: [.98, 1.92, 2.86], step: .17, size: .66 }, // radish leaves
  { bars: [2.15, 3.78], step: .16, size: 1.36 }, // persimmons, fourteen on a string
];
export const FRUITS = 14;
export const POST = 2.4; // metres between the posts

const f = v => v.toFixed(3);
const pick = get => UNITS.slice(0, -1).reduceRight((rest, u, k) => `(load < ${k + .5} ? ${f(get(u))} : ${rest})`, f(get(UNITS.at(-1))));
const bar = k => pick(u => u.bars[k] ?? u.bars.at(-1));

/** Colours by load, shared with the solid things. n, m: two draws 0 to 1, t: 0 at the bar to 1 at the lower end, dry: 0 to 1 */
export const LOAD_COLOUR = `
vec3 dryCol(float load, float n, float m, float t, float dry) {
  if (load < .5) return mix(vec3(.27, .215, .13), vec3(.36, .33, .27), n) * (1. - .25 * smoothstep(.75, 1., t));
  if (load < 1.5) return mix(vec3(.15, .135, .10), vec3(.20, .205, .20), n);
  if (load < 2.5) return mix(mix(vec3(.13, .16, .045), vec3(.20, .17, .06), n), vec3(.36, .35, .19), smoothstep(.4, .0, t)) * (.75 + .5 * m);
  return mix(vec3(.80, .24, .025), vec3(.42, .105, .016), clamp(dry + .25 * (n - .5), 0., 1.)) * (.85 + .3 * m);
}
`;

/** frmRack(): a rack as an upright sheet. frmCover(): net and roof */
export const DRYING = LOAD_COLOUR + `
uniform vec3 uFrmNear; uniform float uFrmDry; // x, z and reach of the solid things round the player
void frmRack(inout vec3 c, float u, float y, float px, float seed, float mark, float tall) {
  vec2 at = (cameraPosition - vFrmV).xz - uFrmNear.xy; if (dot(at, at) < uFrmNear.z * uFrmNear.z) discard;
  bool bare = mark > 3.5; float load = bare ? mark - 4. : mark, steps = ${pick(u => u.step)}, size0 = ${pick(u => u.size)};
  float a = ${bar(0)}, b = ${bar(1)}, d = ${bar(2)}, tier = y < a + .06 ? a : y < b + .06 ? b : d, id = floor(u / steps), x = (fract(u / steps) - .5) * steps, drop = tier - y;
  float n = frmH(vec2(id, tier + seed * 50.)), size = size0 * (load > 2.5 ? 1. : .85 + .3 * n), t = drop / size, thin = smoothstep(steps * .4, steps * 1.25, px);
  float post = smoothstep(.09, .05, abs(fract(u / ${f(POST)}) - .5) * ${f(POST)}) * step(y, tall), beam = smoothstep(.07, .035, abs(y - tier)), body;
  if (load < 1.5) body = smoothstep(.052, .036, abs(x) * (load < .5 ? 1. : 1.7) + .05 * smoothstep(.55, 1., t) * step(.0, drop));
  else if (load < 2.5) body = step(abs(x), .025 + .075 * smoothstep(.0, .5, t)) * step(.30 + .3 * t, frmN(vec2(u * 34., y * 7. + seed * 9.)) + .25);
  else { float q = fract(t * ${f(FRUITS)}) - .5; body = max(step(length(vec2(x, q * ${f(1.36 / FRUITS)})), .036), step(abs(x), .004)); }
  body = mix(body, load < 1.5 ? .72 : load < 2.5 ? .8 : .56, thin) * step(.02, drop) * step(t, 1.) * (load < 1.5 ? uFrmHung : bare ? 0. : 1.);
  float wood = max(post, beam); if (max(wood, body) < .45) discard;
  vec3 frame = load < 1.5 ? vec3(.13, .105, .08) : vec3(.33, .35, .36); // logs for fish, steel pipe for the rest
  c = mix(dryCol(load, n, frmH(vec2(id, 5. + floor(t * ${f(FRUITS)}))), t, uFrmDry) * (load < 1.5 ? 1. : .72), frame, step(body, wood - .001));
}
void frmCover(inout vec3 c, float k, float u, float a, float y, float seed, float wall, float px, float wide) {
  if (k < 12.5) { // black net on wires, sun comes through its holes
    float hem = step(wide * .5 - .12, abs(a)), wire = smoothstep(.05, .02, abs(fract(u / 4.8) - .5) * 4.8);
    c = mix(vec3(.020, .021, .024) + .02 * frmN(vec2(u * .7, a * 2.)), vec3(.16, .17, .18), max(hem, wire) * .6);
    if (!gl_FrontFacing) c += vec3(.03, .032, .036); if (hem < .5 && px < .02 && frmN(vec2(u, a) * 150.) > .86) discard; return;
  }
  vec3 sheet = seed < .4 ? vec3(.10, .20, .36) : seed < .7 ? vec3(.40, .43, .44) : vec3(.12, .25, .16); // painted steel in ribs, some rust
  float rib = smoothstep(.36, .5, abs(fract(u / .25) - .5)) * (1. - smoothstep(.08, .2, px));
  c = sheet * (.92 + .16 * frmN(vec2(u * .5, a))) * (1. - .22 * rib); c = mix(c, vec3(.20, .10, .05), .5 * smoothstep(.72, .9, frmN(vec2(u * 1.3, a * .6 + seed * 20.))));
  if (wall > .5) c = mix(vec3(.30, .31, .31), vec3(.36, .37, .37), step(.5, fract(a / .25))); else if (!gl_FrontFacing) c = vec3(.13, .125, .12);
}
`;
