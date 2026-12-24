// Use and weather on street furniture: rubbed and rusting paint, rain streaks, dust on ledges, dirt round the foot, uneven sheen.
//
// The props are light meshes with one colour per part. This adds what a photograph of them would show, inside the material they
// already use: no new triangles, no new draw calls and one 512 px map for every prop in the city (textures/prop_wear.webp).
// The part colour decides what a surface is: cool grey is zinc, warm grey is concrete or stone, near black is rubber or plastic,
// the rest is painted. Every prop gets its own amount and its own piece of the map from where it stands. All amounts are estimates.
//
//   wearProp(material)                      before the material is first drawn
//   wearProp(material, { where: 'glsl' })   0..1, 0 keeps a face as it is (glass, screens)
//   wearProp(material, { amount })          1 is a kerbside prop of about ten years
//   rust: false for aluminium, stone and tiles, whatever their colour
// Rain: snow-cover.js defines PROP_SOAK and gives uSnWet, how wet the city is from 1 down to 0 while it dries, the first time
// anything gets wet. Paint and metal get a film and drops, concrete, timber and rust soak it up and go dark, water stands on ledges.
// Open metal dries first; concrete, ledges and the foot last. The rates are by eye (estimated).
//   foot: false for parts that hang on a wall; plain: true for a material coloured per instance and not per vertex
// After dark every prop also takes the street light that the road and pavement materials take (streamer.setGroundFill, environment.js).
// Without it a bench or a planter stood pitch black on a pavement that was lit.
// That fill is the same everywhere. The light of the lamps and shop windows themselves comes from the map of street-glow.js, which
// every lit material reads. Phones and the low setting draw no map, only pools on the ground, and every post, bin and bollard in a
// pool stayed a black outline. There props add up the lamp heads of streamer.js treeLamps (as trees, cars and people do) and
// the 8 nearest lit fronts, per vertex and by where the face looks. The strengths are estimates, set so that a grey post beside
// a lamp looks about as bright against the paving as it does with the map.
import { three } from './prop-levels.js';
import { openShare, unsigned } from './street-glow.js';

const RANGE = [30, 64]; // metres: past the second one only the dirt round the foot is left

const map = { value: null }, on = { value: 0 }, none = { isColor: true, r: 0, g: 0, b: 0 };
const fill = { get value() { return globalThis.__game?.streamer?.mats?.road?.emissive ?? none; } };
const none64 = new Float32Array(64);
let heads;
const lamps = { get value() {
  if (!heads) {
    const s = { uniforms: {}, vertexShader: '', fragmentShader: '' };
    globalThis.__game?.streamer?.lampBody?.(s);
    heads = s.uniforms.uLamp;
  }
  return heads?.value ?? none64;
} };

// The lit fronts nearest the viewer: x, y, z of the middle of the pane, strength, then where it faces. A front fades out before
// its place in the list goes to a nearer one. Rows as in glowSources of street-glow.js.
const FRONTS = 8, PANE = 1.5, REACH = 60;
export function nearFronts(rows, x, z, k, open, out) {
  const all = [];
  for (const s of rows) {
    const d = Math.hypot(s[0] - x, s[1] - z), w = (s[8] ?? 1.2) * (s[10] ? 1 : open) * k;
    if (s[7] === 1 && d < REACH && w > .01) all.push([d, w, s]);
  }
  all.sort((a, b) => a[0] - b[0]);
  const cut = all[FRONTS]?.[0] ?? REACH, soft = Math.max(4, cut * .25);
  out.fill(0);
  for (let i = 0, n = Math.min(FRONTS, all.length); i < n; i++) {
    const [d, w, s] = all[i], t = Math.min(1, (cut - d) / soft);
    if (t <= 0) break;
    out.set([s[0], s[2] - 2.9 + PANE, s[1], w * t * t * (3 - 2 * t), s[5], 0, s[6], 0], i * 8);
  }
  return out;
}
let rows = [], rowsAt = [1e9, 1e9, -1e9], placed = -1e9;
const shops = { list: new Float32Array(FRONTS * 8), get value() {
  const g = globalThis.__game, lights = g?.streetlights, glow = lights?.glow || 0, eye = g?.camera?.position, out = this.list;
  // streetlights.mapped can only be set. Its effect is that the pools on the ground are not drawn.
  if (!eye || !lights || lights.pools?.material.uniforms?.uPool?.value === 0 || !(glow > .01)) { if (out[3]) out.fill(0); return out; }
  const now = performance.now();
  if (now - placed < 100) return out; // once for all props of a frame
  placed = now;
  if (Math.hypot(eye.x - rowsAt[0], eye.z - rowsAt[1]) > 20 || now - rowsAt[2] > 4000) {
    const x = Math.round(eye.x / 20) * 20, z = Math.round(eye.z / 20) * 20, signs = [];
    const add = list => { for (const s of list || []) if (s[7] === 1 && Math.abs(s[0] - x) < 80 && Math.abs(s[1] - z) < 80) signs.push(s); };
    for (const tile of g.streamer?.root?.children || []) for (const o of tile.children) add(o.userData.signInfo);
    for (const list of lights.areaFronts?.values() || []) add(list);
    rows = signs.concat(unsigned(signs, g.streamer?.litShops?.(x, z)));
    rowsAt = [eye.x, eye.z, now];
  }
  return nearFronts(rows, eye.x, eye.z, glow * glow * SHOP, openShare(g.clockH?.()), out);
} };
const SHOP = .2; // of a lamp, for each front of about 5 m: three or four of them side by side light a wall
let asked = false;
function load() {
  if (asked || !globalThis.Image || !globalThis.document?.baseURI) return;
  asked = true;
  three.then(THREE => {
    const url = new URL('textures/prop_wear.webp', document.baseURI).href, tex = new THREE.Texture();
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.anisotropy = 4;
    const use = image => { tex.image = image; tex.needsUpdate = true; map.value = tex; on.value = 1; };
    const plain = () => { const img = new Image(); img.onload = () => use(img); img.src = url; };
    // Decoded off the main thread and flipped there: sent as an image, the picture was decoded on the frame that first drew it
    // (7.5 ms on a phone preset). The same pixels: no premultiplying and no colour conversion, as three sends an image.
    if (!globalThis.createImageBitmap || !globalThis.fetch) return plain();
    fetch(url).then(r => r.ok ? r.blob() : Promise.reject()).then(b => createImageBitmap(b, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }))
      .then(bmp => { tex.flipY = false; use(bmp); }, plain);
  });
}

const VERTEX_HEAD = 'uniform vec4 uLamp[16];\nuniform vec4 uFront[16];\nvarying vec4 vStreetNear;\nvarying vec4 vWearP;\nvarying vec3 vWearN;\n';
const VERTEX = `#include <begin_vertex>
vWearN = normal;
{
  vec3 wearAt = modelMatrix[3].xyz, size = vec3(1.);
#ifdef USE_BATCHING
  wearAt += batchingMatrix[3].xyz;
  size = vec3(length(batchingMatrix[0].xyz), length(batchingMatrix[1].xyz), length(batchingMatrix[2].xyz));
#endif
#ifdef USE_INSTANCING
  wearAt += instanceMatrix[3].xyz;
  size *= vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
#endif
  vWearP.xyz = position * size;
  vWearP.w = fract(sin(dot(floor(wearAt.xz * 4.), vec2(12.9898, 78.233))) * 43758.5453);
}`;

// Lamps as in misc.lampBody of data/shaders/streamer-shaders, with batches, and weaker: pools are small and lie on the ground only. A pane is wide, so its light falls off slowly and bends
// round an edge; nothing goes backwards through the wall.
const NEAR = `#include <project_vertex>
vStreetNear = vec4(0.);
// World normal from objectNormal: the WebGPU port has no transformedNormal. Scale is divided out as in webgpu/ports/life-patch.js.
vec3 face = objectNormal;
#ifdef USE_BATCHING
face = mat3(batchingMatrix) * face;
#endif
#ifdef USE_INSTANCING
{ mat3 propTurn = mat3(instanceMatrix); face = propTurn * (face / vec3(dot(propTurn[0], propTurn[0]), dot(propTurn[1], propTurn[1]), dot(propTurn[2], propTurn[2]))); }
#endif
face = normalize(mat3(modelMatrix) * face);
vStreetNear.w = face.y;
if (uLamp[0].w > 0. || uFront[0].w > 0.) {
  vec4 lit = vec4(transformed, 1.);
#ifdef USE_BATCHING
  lit = batchingMatrix * lit;
#endif
#ifdef USE_INSTANCING
  lit = instanceMatrix * lit;
#endif
  lit = modelMatrix * lit;
  float lamp = 0., shop = 0.;
  for (int i = 0; i < 16; i++) {
    if (uLamp[i].w <= 0.) break;
    vec3 d = uLamp[i].xyz - lit.xyz;
    float q = dot(d, d), r = sqrt(q + .01);
    lamp += uLamp[i].w * max(d.y, 0.) / ((q + 9.) * r) * (.2 + .8 * max(dot(face, d) / r, 0.));
  }
  for (int i = 0; i < 8; i++) {
    vec4 pane = uFront[2 * i];
    if (pane.w <= 0.) break;
    vec3 d = pane.xyz - lit.xyz;
    float q = dot(d, d);
    shop += pane.w / (1. + q / 16.) * smoothstep(-.4, .8, -dot(d, uFront[2 * i + 1].xyz)) * (.2 + .8 * max(dot(face, d) / sqrt(q + .25), 0.));
  }
  vStreetNear.rgb = .55 * lamp * vec3(1., .82, .64) + shop * vec3(1., .91, .78);
}`;

const FRAGMENT_HEAD = 'uniform sampler2D tWear;\nuniform float uWear;\nuniform vec3 uStreetFill;\nvarying vec4 vStreetNear;\nvarying vec4 vWearP;\nvarying vec3 vWearN;\n';
const body = (where, amount, foot, lit, rust) => `{
  float wearFar = length(vViewPosition);
  float wear = uWear * ${amount.toFixed(2)} * (${where});
  float solid = ${rust ? 'smoothstep(.65, .8, length(vWearN))' : '0.'}; // 0 on plastic and cloth, see soften()
  wear *= smoothstep(.3, .42, length(vWearN));
  vec3 up = normalize(vWearN), wn = abs(up), wpx = dFdx(vWearP.xyz), wpy = dFdy(vWearP.xyz);
  float seed = vWearP.w, ledge = smoothstep(.6, .85, up.y);
  vec3 c = diffuseColor.rgb;
  float hi = max(c.r, max(c.g, c.b)), lo = min(c.r, min(c.g, c.b)), sat = (hi - lo) / (hi + 1e-4);
  float grey = 1. - smoothstep(.16, .32, sat), dark = 1. - smoothstep(.015, .06, hi);
  float zinc = grey * smoothstep(-.004, .012, c.b - c.r) * smoothstep(.1, .2, hi) * (1. - smoothstep(.7, .85, hi));
  float stone = (1. - smoothstep(.22 + .2 * hi, .4 + .2 * hi, sat)) * smoothstep(.0, .02, c.r - c.b) * smoothstep(.1, .2, hi);
  // leaves, and timber: neither rusts, and leaves are left alone
  float leaf = step(c.r * 1.04, c.g) * step(c.b * 1.6, c.r), wood = step(c.g * 1.2, c.r) * step(c.r * .4, c.g) * step(c.b * 1.25, c.g) * (1. - smoothstep(.4, .5, hi));
  wear *= 1. - leaf;
  float paint = 1. - max(max(max(zinc, stone), dark), wood);
  // the foot, from the ground up (a stair well below the pavement stays clean): splashed dirt with an uneven upper edge
  float low = ${foot ? '(1. - smoothstep(.02, .5 + .3 * seed, vWearP.y)) * smoothstep(-.9, -.4, vWearP.y)' : '0.'};
  vec3 w = vec3(.33, 0., .5);
  float near = wear * (1. - smoothstep(${RANGE[0].toFixed(1)}, ${RANGE[1].toFixed(1)}, wearFar)), run = 0., drop = 0.;
  if (near > .01) {
    // one projection per pixel, along the axis the face looks at
    vec2 uv, gx, gy;
    if (wn.y > max(wn.x, wn.z)) { uv = vWearP.xz; gx = wpx.xz; gy = wpy.xz; }
    else if (wn.x > wn.z) { uv = vWearP.zy + vec2(.37, .21); gx = wpx.zy; gy = wpy.zy; }
    else { uv = vWearP.xy; gx = wpx.xy; gy = wpy.xy; }
    vec2 shift = vec2(seed * 17.3, seed * 7.9);
    w = textureGrad(tWear, uv * .9 + shift, gx * .9, gy * .9).rgb;
    run = textureGrad(tWear, uv * vec2(1.7, .42) + shift.yx, gx * vec2(1.7, .42), gy * vec2(1.7, .42)).g * (1. - smoothstep(.3, .6, wn.y));
#ifdef PROP_SOAK
    // drops of 2 to 6 mm on whatever does not soak them up, gone before they are finer than a pixel
    vec2 cell = uv * 95., id = floor(cell), at = fract(cell) - .5;
    vec3 h = fract(sin(vec3(dot(id, vec2(127.1, 311.7)), dot(id, vec2(269.5, 183.3)), dot(id, vec2(419.2, 371.9))) + seed * 6.) * 43758.5453);
    float size = .07 + .2 * h.z * h.z;
    at -= (h.xy - .5) * .56;
    drop = max(0., 1. - dot(at, at) / (size * size)) * step(.35 + .5 * w.b, fract(h.x * 7.3 + h.y));
    drop *= 1. - smoothstep(.15, .45, 95. * max(length(gx), length(gy)));
#endif
  }
  float mottle = (w.b - .5) * near;
  low *= wear * clamp(.75 + 1.6 * (w.b - .5) + .9 * (w.r - .33), 0., 1.);
  c *= 1. + mottle * (.32 + .5 * stone + .14 * zinc);
  c *= 1. + (seed - .5) * .12 * wear;
  // sun-faded paint, more on what looks up
  c = mix(c, vec3(dot(c, vec3(.3, .59, .11))) * 1.12 + .012, paint * wear * (.05 + .13 * seed + .1 * ledge));
  // rain takes the dust off ledges and carries it down the faces
  c = mix(c, c * vec3(.5, .47, .43), run * near * (.1 + .34 * stone + .16 * seed) * (1. - dark));
  c = mix(c, vec3(.27, .25, .22), ledge * wear * (.16 + .3 * w.b * near) * (1. - .5 * stone));
  c = mix(c, mix(c * vec3(.42, .37, .31), vec3(.085, .07, .055), .45), low * .72);
  // bare and rusting spots, most at the foot
  float share = (.006 + .03 * seed * seed + .1 * low) * (paint + zinc * (.08 + .5 * low)) * solid * near;
  // the map holds 1 - sqrt(share of the surface that wears sooner); the fine grain breaks up the edge
  float sound = 1. - w.r + (.5 - w.b) * .035, line = sqrt(max(share, 0.));
  float bare = 1. - smoothstep(line - .022, line + .004, sound), halo = (1. - smoothstep(line, line * 1.6 + .01, sound)) * step(.001, share);
  c = mix(c, c * vec3(.86, .66, .5), halo * .55 * (1. - bare));
  c = mix(c, mix(vec3(.15, .058, .022), vec3(.055, .03, .02), w.b), bare * .92);
#ifdef PROP_SOAK
  float pore = max(max(stone, wood * .7), max(bare, low * .8)), footing = ${foot ? '1. - smoothstep(.05, .7, vWearP.y)' : '0.'};
  float dry = max(.02, .5 - .2 * pore - .14 * footing - .12 * ledge + .3 * (w.b - .5) * (1. - smoothstep(20., 50., wearFar)));
  float soak = smoothstep(dry, dry + .22, uSnWet) * (1. - .7 * smoothstep(.3, .7, -up.y)), pool = soak * ledge * smoothstep(.62, .42, w.b);
  c *= 1. - soak * (.1 + .36 * pore);
  c = max(c + (c - dot(c, vec3(.3, .59, .11))) * .18 * soak, vec3(0.));
  drop *= soak * (1. - pore) * (1. - pool);
#endif
  diffuseColor.rgb = max(c, vec3(0.));
  // the same share per colour as a cover in the road (road-covers.js); less on the sides, least from below
  totalEmissiveRadiance += uStreetFill * min(diffuseColor.rgb / .17, vec3(1.)) * (up.y > 0. ? .6 + .4 * up.y : .6 + .35 * up.y);
${lit ? `  roughnessFactor = clamp(mix(roughnessFactor, .48 + .1 * seed, zinc * wear * .6) + mottle * .42 + (.32 * ledge + .2 * run * near) * wear, .08, 1.);
  roughnessFactor = mix(roughnessFactor, .93, max(bare, low * .8));
  metalnessFactor *= 1. - max(max(bare, low * .85), max(ledge * .5, stone) * wear);
#ifdef PROP_SOAK
  roughnessFactor = mix(roughnessFactor, min(roughnessFactor, mix(mix(.24, .12, run), .5, pore)), soak);
  roughnessFactor = mix(roughnessFactor, .06, max(pool, smoothstep(0., .2, drop) * .7));
  metalnessFactor *= 1. - .6 * pool;
#endif
  // orange peel of thick paint, pits of cast concrete, the step at the edge of a bare spot
  // (no branch here: WebGPU takes derivatives only where every pixel goes the same way)
  {
    float bump = (mottle * (.00035 + .0018 * stone) - bare * .0007) * (1. - smoothstep(8., 16., wearFar));
#ifdef PROP_SOAK
    bump = bump * (1. - .9 * pool) + .0005 * sqrt(drop + 1e-6);
#endif
    vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx);
    float det = dot(sx, r1);
    vec3 tilt = sign(det) * (dFdx(bump) * r1 + dFdy(bump) * r2);
    normal = normalize(abs(det) * normal - tilt);
  }
` : ''}}
`;

// Plastic, cloth and rubber props do not rust. Their normals are stored at half length: the lighting normalises them, and the
// length tells this shader. No extra attribute, so every prop still fits one page (prop-levels.js). A quarter leaves the prop as
// it is, for shop windows and lit signs.
export function soften(geometry, length = .5) {
  const n = geometry.attributes.normal;
  if (n?.array instanceof Float32Array && !n.normalized && n.array[0] ** 2 + n.array[1] ** 2 + n.array[2] ** 2 > .5) for (let i = 0; i < n.array.length; i++) n.array[i] *= length;
  return geometry;
}

const worn = new WeakSet();
export function wearProp(material, { where = '1.', amount = 1, foot = true, plain = false, rust = true } = {}) {
  if (!material || !(material.vertexColors || plain) || worn.has(material)) return material;
  worn.add(material);
  load();
  const lit = !!material.isMeshStandardMaterial, hook = lit ? '#include <lights_physical_fragment>' : '#include <lights_lambert_fragment>';
  const compile = material.onBeforeCompile, key = material.customProgramCacheKey, own = Object.hasOwn(material, 'customProgramCacheKey');
  const tag = `prop-wear|${where}|${amount}|${foot}|${rust}|${own ? '' : compile}`;
  material.onBeforeCompile = function (shader, renderer) {
    compile.call(this, shader, renderer);
    if (!shader.fragmentShader.includes(hook)) return;
    shader.uniforms.tWear = map;
    shader.uniforms.uWear = on;
    shader.uniforms.uStreetFill = fill;
    shader.uniforms.uLamp = lamps;
    shader.uniforms.uFront = shops;
    shader.vertexShader = VERTEX_HEAD + shader.vertexShader.replace('#include <begin_vertex>', VERTEX).replace('#include <project_vertex>', NEAR);
    shader.fragmentShader = FRAGMENT_HEAD + shader.fragmentShader.replace(hook, body(where, amount, foot, lit, rust) + hook)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.indirectDiffuse += min(diffuseColor.rgb, vec3(.9)) * vStreetNear.rgb;');
  };
  material.customProgramCacheKey = function () { return tag + (own ? key.call(this) : ''); };
  material.needsUpdate = true;
  return material;
}

// The same light without the wear, for props whose look is their own: bags, tables, banners, bollards. The base material must
// compile the usual blocks of three; anything else about it stays as it is.
export function streetLit(material) {
  if (!material || worn.has(material)) return material;
  worn.add(material);
  const compile = material.onBeforeCompile, key = material.customProgramCacheKey, own = Object.hasOwn(material, 'customProgramCacheKey');
  material.onBeforeCompile = function (shader, renderer) {
    compile.call(this, shader, renderer);
    Object.assign(shader.uniforms, { uStreetFill: fill, uLamp: lamps, uFront: shops });
    shader.vertexShader = 'uniform vec4 uLamp[16];\nuniform vec4 uFront[16];\nvarying vec4 vStreetNear;\n' + shader.vertexShader.replace('#include <project_vertex>', NEAR);
    shader.fragmentShader = 'uniform vec3 uStreetFill;\nvarying vec4 vStreetNear;\n' + shader.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
reflectedLight.indirectDiffuse += min(diffuseColor.rgb, vec3(.9)) * vStreetNear.rgb + uStreetFill * min(diffuseColor.rgb / .17, vec3(1.)) * (vStreetNear.w > 0. ? .6 + .4 * vStreetNear.w : .6 + .35 * vStreetNear.w);`);
  };
  material.customProgramCacheKey = function () { return 'street-lit|' + (own ? key.call(this) : compile); };
  material.needsUpdate = true;
  return material;
}
