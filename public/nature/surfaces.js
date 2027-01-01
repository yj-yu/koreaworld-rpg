// Surfaces that are drawn by the shader of the shared mesh (kit.js) where triangles would be too coarse or too many: leaves with flowers, wire netting, water.
// A shape chooses one with sculpt().skin(); the place on it is kept in metres, so a rose stays 8 cm wide on a bush of any size. No texture, no draw call.
//   leaf   dense foliage on a closed body, with flowers or fruit in it, frayed at the rim        shell  the same with gaps between the leaves: an uneven outline round such a body
//   ground flat pieces lying on the earth, told apart by the bin of the first coordinate: 0 concrete blocks 20 by 10 cm in running bond, 1 stone slabs 90 by 45 cm,
//          2 mown lawn, 3 bare soil with leaf litter, 4 rolled earth, 5 broken stone, 6 pebbles under shallow water; counted on the plan of the mesh instead of along
//          the piece: 7 blocks of 20 by 20 cm, dark ones with light and brown ones among them, 8 blocks of 20 by 10, 9 slabs, 10 poured rubber with coloured grains
//   net    chain link of 75 mm; from afar fewer wires, each a pixel wide      water  the colours, ripples and sky of the lakes of the game (streamer.js, lake.1.glsl)
// ESTIMATED: size and density of leaves, how many flowers are open at a time.
const { abs, floor, max, min } = Math;

/** Marks in the third number of aNat; 64 is the ivy of kit.js, 255 lettering */
export const SKIN = { stone: 20, net: 90, leaf: 102, shell: 115, water: 40, ground: 50 };
const SPAN = 128; // metres in the 16 bits of a coordinate
const BIN = 8; // metres that a shape may use of it; the number of the bin carries the flower

/** Colours of flowers and fruit, sRGB */
export const PETALS = [
  [.76, .07, .12], [.93, .58, .68], [.96, .8, .2], [.95, .93, .9], [.6, .42, .76], [.44, .52, .84], [.85, .3, .5], [.88, .44, .12],
];
/** Radius of a flower in metres: berries and forsythia, roses, camellias, heads of hydrangea */
export const RADII = [.018, .04, .05, .08];

const nearest = (list, far) => list.reduce((best, v, i) => (far(v) < far(list[best]) ? i : best), 0);
/** The nearest colour and size for { colour, radius, open: 0 to 3 }: the bins of a leaf or shell */
export function flowerBins({ colour, radius = .04, open = 0 }) {
  const petal = colour ? nearest(PETALS, c => c.reduce((s, v, i) => s + (v - colour[i]) ** 2, 0)) : 0;
  return [petal, nearest(RADII, r => abs(r - radius)) + 4 * (colour ? open : 0)];
}

/** Three corners of a triangle on the plane it leans to least, in metres round (x, y, z): [u, v, u, v, u, v] */
export function flat([a, b, c], [x, y, z]) {
  const [p, q] = [b, c].map(d => d.map((v, i) => v - a[i]));
  const n = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]].map(abs);
  const [i, j] = n[1] >= max(n[0], n[2]) ? [0, 2] : n[0] > n[2] ? [2, 1] : [0, 1];
  const o = [x, y, z];
  return [a, b, c].flatMap(d => [d[i] - o[i], d[j] - o[j]]);
}

/** Metres in a bin as the 16 bits of the mesh */
export const packed = (metres, bin = 0, middle = BIN / 2) => Math.round((bin * BIN + max(.01, min(BIN - .01, metres + middle))) / SPAN * 65535);
/** What the shader reads out of it: [bin, metres] */
export const unpacked = v => { const m = v / 65535 * SPAN; return [floor(m / BIN), m % BIN - BIN / 2]; };

const vec = c => `vec3(${c.map(v => (v ** 2.2).toFixed(4)).join(',')})`;
const lookup = (name, type, list) => `${type} ${name}(float i) { ${list.map((v, i) => `if (i < ${i}.5) return ${v};`).join(' ')} return ${list.at(-1)}; }`;

export const SURFACE_HEAD = `
varying vec3 vSuAt; // counted from the origin of the mesh: world metres are too coarse for ripples in the south
uniform vec3 uSuDeep[4]; uniform vec3 uSuSky, uSuSun; uniform float uSuNight, uSuTime;
vec3 suWater = vec3(-1.);
vec2 suH(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
${lookup('suPetal', 'vec3', PETALS.map(vec))}
${lookup('suRadius', 'float', RADII)}
// one leaf in a cell: 1 on it, y: a number of its own
vec2 suLeaf(vec2 g) {
  vec2 h = suH(floor(g)), f = fract(g) - .5 - (h - .5) * .3; float a = h.x * 6.283, c = cos(a), s = sin(a);
  return vec2(1. - smoothstep(.85, 1., length(vec2(c * f.x + s * f.y, c * f.y - s * f.x) * vec2(1.95, 3.1))), h.y);
}
vec3 suNoise(vec2 p) { vec2 i = floor(p), f = fract(p), u = f * f * (3. - 2. * f); float a = suH(i).x, b = suH(i + vec2(1., 0.)).x, c = suH(i + vec2(0., 1.)).x, d = suH(i + 1.).x, k = d - c - b + a;
  return vec3(a + (b - a) * u.x + (c - a + k * u.x) * u.y, 6. * f * (1. - f) * vec2(b - a + k * u.y, c - a + k * u.x)); }
`;

/** After the colour of the corner is known. vInk: the coordinates and the mark */
export const SURFACE_COLOUR = `
{
  float suKind = floor(vInk.z * 255. + .5); vec2 suM = vInk.xy * ${SPAN}.; vec2 suD = fwidth(suM), suP = fwidth(vSuAt.xz); float suF = max(max(suD.x, suD.y), 1e-5);
  if (suKind > ${SKIN.net - 4}. && suKind < ${SKIN.net + 4}.) {
    float gap = .075 * exp2(max(0., ceil(log2(suF * 6. / .075))));
    vec2 e = .5 - abs(fract(vec2(suM.x + suM.y, suM.x - suM.y) * .7071 / gap) - .5);
    if (min(e.x, e.y) > max(.0025, .55 * suF) / gap) discard;
  } else if (suKind > ${SKIN.leaf - 4}. && suKind < ${SKIN.shell + 4}.) {
    vec2 bin = floor(suM / ${BIN}.), q = suM - bin * ${BIN}.; bool open = suKind > ${SKIN.shell - 6}.;
    // from afar a flower stands for a few that touch, so that it stays seen as a dot; at most four times as wide
    float own = suRadius(mod(bin.y, 4.)), r = own * exp2(clamp(ceil(log2(suF * 1.3 / own)), 0., 2.)), cell = r * 2.7;
    float crowd = suNoise(q / .34 + bin * 3.).x, share = floor(bin.y / 4.) * .3 * (.45 + 1.1 * crowd);
    vec2 g = q / cell, h = suH(floor(g) + 71.), f = fract(g) - .5 - (suH(floor(g) + 13.) - .5) * .5; float d = length(f) * 2.7 / (.72 + .28 * h.y), turn = atan(f.y, f.x);
    d *= 1. + .05 * cos(turn * 5. + h.y * 40.);
    float blurred = smoothstep(.6, 1.6, suF / r); vec3 petal = suPetal(bin.x) * (.82 + .3 * h.y);
    bool flower = h.x < share && d < 1.;
    float size = .075 * exp2(max(0., ceil(log2(suF * 3. / .075))));
    vec2 one = suLeaf(q / size), two = suLeaf(q / size + vec2(.5, .47)); float on = max(one.x, two.x), tone = one.x > .5 ? one.y : two.y;
    // the rim of the body, where one looks along it, frays leaf by leaf: the outline is made of leaves and not of the few edges of the shape
    float face = abs(dot(normalize(vNormal), normalize(vViewPosition)));
    if (face < (flower ? (open ? .3 : .2) + .3 * h.y : on > .5 ? (open ? .3 : .16) + .42 * tone : .6)) discard;
    if (open && !flower && (on < .5 || crowd < .3 + .3 * tone)) discard;
    vec3 green = diffuseColor.rgb * mix(.42, .7 + .85 * tone * tone, on) * (.8 + .4 * crowd);
    green = mix(green, diffuseColor.rgb, smoothstep(.2, .7, suF));
    // rings of petals, darker towards the heart; the wide heads are balls of small florets
    vec3 bloom = petal * (own > .07 ? (1.1 - .4 * d * d) * mix(.62 + .5 * suLeaf(q / .03).x, .9, smoothstep(.004, .015, suF)) : (.5 + .55 * smoothstep(0., .8, d)) * (.9 + .14 * sin(d * 13. + turn + h.x * 9.)));
    diffuseColor.rgb = mix(flower ? bloom : green, mix(green, petal, share * .4), blurred);
  } else if (suKind > ${SKIN.ground - 4}. && suKind < ${SKIN.ground + 4}.) {
    float sort = floor(suM.x / ${BIN}.); vec2 q = vec2(mod(suM.x, ${BIN}.), suM.y); vec2 at = vSuAt.xz; float broad = suNoise(at * .21).x;
    bool mixed = false; if (sort > 6.5 && sort < 9.5) { q = vec2(at.x * .891 - at.y * .454, at.x * .454 + at.y * .891); mixed = sort < 7.5; sort = sort > 8.5 ? 1. : 0.; }
    if (sort < 1.5) {
      vec2 size = mixed ? vec2(.2) : sort < .5 ? vec2(.2, .1) : vec2(.9, .45); float row = floor(q.y / size.y); vec2 c = vec2(q.x / size.x + .5 * mod(row, 2.), q.y / size.y), e = (.5 - abs(fract(c) - .5)) * size;
      float fine = 1. - smoothstep(.25, .7, suF / size.y), gap = sort < .5 ? .0035 : .006, joint = 1. - smoothstep(gap, gap + max(suF, .002), min(e.x, e.y));
      diffuseColor.rgb *= (.93 + .14 * broad) * mix(1., (.88 + .24 * suH(floor(c) + 7.).x) * (1. - .42 * joint), fine);
      if (mixed) { float one = suH(floor(c) + 29.).y; diffuseColor.rgb *= mix(vec3(1.), one < .09 ? vec3(2.3, 2.25, 2.15) : one < .16 ? vec3(1.5, 1.2, 1.) : one < .5 ? vec3(1.12) : vec3(.7), 1. - smoothstep(.3, 1.1, suF / size.y)); }
    } else if (sort > 9.5) {
      vec2 g = suH(floor(at / .012) + 3.); float close = 1. - smoothstep(.004, .02, suF); diffuseColor.rgb *= (.94 + .12 * broad) * (1. + close * (g.x < .16 ? .5 : g.x > .86 ? -.38 : (g.y - .5) * .16));
    } else if (sort > 4.5) {
      // broken stone: every stone a tone of its own, dark between them
      bool wet = sort > 5.5; vec2 g = at / (wet ? .1 : .048), c = floor(g), one = c; float near = 1. - smoothstep(.012, .05, suF), d = 9., d2 = 9.;
      if (near > 0.) for (int i = 0; i < 9; i++) { vec2 k = c + vec2(mod(float(i), 3.) - 1., floor(float(i) / 3.) - 1.), e = g - k - .5 - (suH(k + 3.) - .5) * .9; e *= vec2(.85, 1.2); float l = dot(e, e); if (l < d) { d2 = d; d = l; one = k; } else d2 = min(d2, l); }
      vec2 h = suH(one + 17.); vec3 tone = mix(vec3(.62 + .75 * h.x), vec3(1.06, 1., .92) * (.6 + .7 * h.x), step(.7, h.y));
      diffuseColor.rgb *= mix(vec3(.88), tone * mix(.26, 1.08, smoothstep(.02, wet ? .22 : .42, sqrt(d2) - sqrt(d))), near) * (.9 + .2 * broad);
      if (wet) { // clear shallow water over them: darker towards the middle, the sky on it
        vec3 n = normalize(vec3((suNoise(at * 2.1 + uSuTime * vec2(.16, .11)).y) * .05, 1., (suNoise(at * 2.6 - uSuTime * vec2(.12, .09)).z) * .05)), v = normalize((vec4(vViewPosition, 0.) * viewMatrix).xyz); float rim = .02 + .98 * pow(1. - clamp(dot(n, v), 0., 1.), 5.);
        vec3 sky = mix(uSuDeep[2], uSuSky, .32 * (1. - uSuNight)); suWater = sky * sky * rim * .8; diffuseColor.rgb *= vec3(.42, .47, .40) * (1. - rim);
      }
    } else {
      float a = suNoise(at * 2.3).x, b = suNoise(at * 9.).x, close = 1. - smoothstep(.01, .06, suF), d = suNoise(at * vec2(47., 39.)).x, scrap = suLeaf(at / .11).x * step(.62, suH(floor(at / .11) + 5.).y);
      float amount = sort < 2.5 ? .55 : sort < 3.5 ? .5 : .16;
      diffuseColor.rgb *= 1. + amount * ((a - .5) * .6 + (b - .5) * .45 + (d - .5) * .9 * close + (broad - .5) * .8);
      if (sort > 2.5 && sort < 3.5) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.19, .085, .032) * (.6 + suH(floor(at / .11)).x), scrap * .8 * (1. - smoothstep(.03, .09, suF)));
    }
  } else if (suKind > ${SKIN.water - 4}. && suKind < ${SKIN.water + 4}.) {
    // the recipe of the lakes, for water a few metres wide and out of the wind
    vec2 at = vSuAt.xz; float fine = 1. - smoothstep(.05, .5, max(suP.x, suP.y));
    vec3 a = suNoise(at * .9 + uSuTime * vec2(.16, .11)), b = suNoise(at * 3.1 - uSuTime * vec2(.3, .22));
    vec3 n = normalize(vec3((a.y * .05 + b.y * .035 * fine), 1., (a.z * .05 + b.z * .035 * fine))), v = normalize((vec4(vViewPosition, 0.) * viewMatrix).xyz), l = normalize(uSuSun);
    float rim = .0204 + .9796 * pow(1. - clamp(dot(n, v), 0., 1.), 5.);
    vec3 col = mix(mix(uSuDeep[0], uSuDeep[1], clamp(a.x, 0., 1.)), mix(uSuDeep[2], uSuSky, .32 * (1. - uSuNight)), .052 + .78 * rim);
    col += pow(clamp(dot(n, normalize(l + v)), 0., 1.), 260.) * .7 * (1. - uSuNight);
    suWater = col * col * (.92 + .59 * min(col, vec3(1.))); diffuseColor.rgb = vec3(0.);
  }
}
`;
export const SURFACE_LIGHT = 'if (suWater.x >= 0.) totalEmissiveRadiance = suWater;';

/** Uniforms: those of the lakes by reference, so that both change together with the sky */
export function surfaceUniforms(THREE) {
  const lake = globalThis.__game?.streamer?.lakeUniforms;
  const colour = (r, g, b) => new THREE.Vector3(r, g, b);
  return {
    uSuDeep: lake?.uHC || { value: [colour(.1, .22, .26), colour(.16, .3, .33), colour(.5, .62, .7), colour(.5, .6, .7)] },
    uSuSky: lake?.uSkyTint || { value: new THREE.Color(.55, .68, .8) },
    uSuSun: lake?.uSunDir || { value: colour(.3, .85, .4) },
    uSuNight: lake?.uNight || { value: 0 }, uSuTime: lake?.uTime || { value: 0 },
  };
}
