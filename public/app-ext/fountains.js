// Moving water for fountains. src/landmarks/index.js loads it with the GLBs of plazas that have one, and rooftops.js,
// zones.js, civic-squares.js and palaces/grounds.js for the park, campus, Gwangju and Deoksugung fountains. The models hold frozen
// jets. Their places and heights are read from the shape, then every jet becomes one flat strip
// that faces the viewer, and the shader works out where the water that left the nozzle a moment
// ago is now. Timing of the shows, lamp colours and drop sizes are estimates.
let THREE;
export const useThree = T => { THREE = T; };
const G = 9.81, ARC = 1, SPLASH = 2, MIST = 3;
const WATER = /^(Square_Water|Plaza_Water|Fountain_Water_Pool)$/;
// Rows of the candle fountain, in the order of the painted basin light. Negative red: slow colour change.
const CANDLE = [[.12, .62, 1], [1, .66, .26], [.52, .26, 1]], SHOW = [-1, 0, 0], POOL = [.32, .8, 1];

// Connected pieces of a mesh in metres: { box, first vertex, triangles }.
export function pieces(geometry, matrix) {
  const p = geometry.attributes.position, ix = geometry.index, n = p.count;
  const up = new Uint32Array(n), P = new Float32Array(n * 3), v = new THREE.Vector3(), seen = new Map();
  const find = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (let i = 0; i < n; i++) {
    up[i] = i;
    v.fromBufferAttribute(p, i).applyMatrix4(matrix).toArray(P, i * 3);
    const key = Math.round(v.x * 500) + ',' + Math.round(v.y * 500) + ',' + Math.round(v.z * 500), other = seen.get(key);
    if (other === undefined) seen.set(key, i); else up[i] = find(other);
  }
  for (let i = 0; i < ix.count; i += 3) {
    const a = find(ix.getX(i));
    up[find(ix.getX(i + 1))] = a;
    up[find(ix.getX(i + 2))] = a;
  }
  const out = new Map();
  for (let i = 0; i < ix.count; i += 3) {
    const r = find(ix.getX(i));
    let c = out.get(r);
    if (!c) out.set(r, c = { box: new THREE.Box3(), vertex: ix.getX(i), tris: [] });
    c.tris.push(i);
    for (let k = 0; k < 3; k++) c.box.expandByPoint(v.fromArray(P, ix.getX(i + k) * 3));
  }
  return [...out.values()];
}

// Which part of the plaza sheet a piece is painted from (RECT in scripts/gwanghwamun/cheonggye_falls.py).
function sheetPart(x, y) {
  if (y < 152) return 'fall';
  if (y >= 268 && y < 308 && x >= 408 && x < 480) return 'stream';
  if (y >= 440 && x >= 192 && x < 264) return 'jet' + Math.floor((x - 192) / 24);
  return '';
}

const steps = a => [...new Set(a.map(x => Math.round(x * 100) / 100))].sort((x, y) => x - y).filter((x, i, s) => !i || x - s[i - 1] > .2);

// Reads the frozen jets of one water mesh and says which pieces to take away.
export function readJets(id, mesh) {
  const jets = [], gone = [], all = pieces(mesh.geometry, mesh.matrixWorld);
  const middle = b => [(b.min.x + b.max.x) / 2, b.min.y, (b.min.z + b.max.z) / 2];
  if (id === 'gwanghwamun-square') {
    const color = mesh.geometry.attributes.color, frozen = all.filter(c => color.getX(c.vertex) > .5), arcs = [], upright = [];
    for (const c of frozen) {
      gone.push(c);
      (c.box.max.x - c.box.min.x > 4 ? arcs : upright).push(c.box);
    }
    // The model has water on every fourth nozzle of a regular field (102 of the 133 real ones fit). All of them play.
    const spots = upright.map(middle), xs = steps(spots.map(s => s[0])), zs = steps(spots.map(s => s[2]));
    zs.forEach((z, j) => xs.forEach((x, i) => {
      let y = 0, w = 0;
      for (const s of spots) { const k = 1 / (.01 + (s[0] - x) ** 2 + (s[2] - z) ** 2) ** 2; y += s[1] * k; w += k; }
      jets.push({ at: [x, y / w, z], h: 2.2 + .7 * ((i * 3 + j * 2) % 5) / 4, phase: j * .55 + Math.abs(i - 3) * .5, glow: SHOW, splash: .34 });
    }));
    // 77 streams cross over the walkway, taking turns from both rows of nozzles.
    if (arcs.length) {
      const x0 = Math.min(...arcs.map(b => b.min.x)), x1 = Math.max(...arcs.map(b => b.max.x));
      const z0 = Math.min(...arcs.map(b => b.min.z)), z1 = Math.max(...arcs.map(b => b.max.z));
      for (let k = 0; k < 77; k++) {
        const z = z0 + (z1 - z0) * k / 76, side = k % 2, x = side ? x1 : x0;
        const near = arcs.filter(b => side ? b.max.x > x1 - .3 : b.min.x < x0 + .3).sort((a, b) => Math.abs(a.min.z - z) - Math.abs(b.min.z - z))[0];
        jets.push({ kind: ARC, at: [x, near.min.y, z], h: 3.5, phase: k * .17, to: [side ? x0 - x1 : x1 - x0, 0], glow: SHOW, splash: .4 });
      }
    }
  } else if (id === 'gwanghwamun-statues') {
    for (const c of all) {
      const { min, max } = c.box;
      if (max.x - min.x > 1 || max.y - min.y < .5) continue;
      gone.push(c);
      // Every nozzle was modelled as two thin strands. Keep the taller one.
      const spot = middle(c.box), h = max.y - min.y, twin = jets.find(j => Math.hypot(j.at[0] - spot[0], j.at[2] - spot[2]) < .3);
      if (twin) twin.h = Math.max(twin.h, h);
      else jets.push({ at: spot, h, phase: min.z * .8 + min.x * .3, glow: POOL, splash: .3 });
    }
  } else {
    const uv = mesh.geometry.attributes.uv, map = mesh.material.map, v = new THREE.Vector2();
    map.updateMatrix();
    for (const c of all) {
      v.fromBufferAttribute(uv, c.vertex).applyMatrix3(map.matrix).multiplyScalar(512);
      const part = sheetPart(v.x, v.y), { min, max } = c.box;
      if (part === 'stream') gone.push(c);
      else if (part.startsWith('jet')) {
        gone.push(c);
        // These burn low and steady like candles, without a show.
        jets.push({ at: middle(c.box), h: max.y - min.y, phase: min.x * 1.7 + min.z, still: 1, glow: CANDLE[+part[3]] || CANDLE[0], splash: .3 });
      } else if (part === 'fall') {
        for (let k = 0, n = 16; k < n; k++) jets.push({ kind: MIST, at: [max.x + .06, min.y + .28, min.z + (max.z - min.z) * (k + .5) / n], h: .62 + .2 * (k * 5 % 4) / 3, phase: k * 2.7, glow: [.30, .34, .62] });
      }
    }
  }
  return { jets, gone };
}

// Where the water of a mesh is heard (public/sfx/street-places.js): the middle, half width and summed height of its jets, and of its falls.
function heard(mesh, jets) {
  const spots = [];
  for (const kind of ['jets', 'fall']) {
    const own = jets.filter(j => (j.kind === MIST) === (kind === 'fall')), n = own.length;
    if (!n) continue;
    const at = i => own.reduce((s, j) => s + j.at[i], 0) / n, x = at(0), z = at(2);
    spots.push({ kind, x, y: at(1), z, r: own.reduce((r, j) => Math.max(r, Math.hypot(j.at[0] - x, j.at[2] - z)), 0) * .7, flow: own.reduce((s, j) => s + j.h + (j.drop || 0), 0) * (kind === 'fall' ? 12 : 1) });
  }
  const list = globalThis.__koopJets ||= new Set(), entry = { mesh, spots };
  list.add(entry);
  mesh.geometry.addEventListener('dispose', () => list.delete(entry));
}

// One mesh for all jets of a plaza.
export function jetGeometry(jets) {
  const pos = [], at = [], jet = [], glow = [], idx = [], box = new THREE.Box3();
  const add = (j, kind, rows, base, h, still = 0) => {
    const o = pos.length / 3, to = kind === ARC ? j.to : [still, 0];
    for (const [a, b] of rows) {
      pos.push(...base); at.push(a, b);
      jet.push(h, j.phase % 1000, to[0], to[1]); glow.push(...j.glow, kind + (kind === ARC ? (j.drop || 0) / 10 : 0));
    }
    for (let k = 0; k < rows.length - 2; k += 2) idx.push(o + k, o + k + 1, o + k + 3, o + k, o + k + 3, o + k + 2);
    const [x, y, z] = base, r = kind === ARC || !kind ? .5 : h;
    box.expandByPoint(new THREE.Vector3(x - r, y - (kind === MIST ? r : kind === ARC ? j.drop || 0 : 0), z - r)).expandByPoint(new THREE.Vector3(x + r, y + (kind === SPLASH ? .1 : h * 1.1), z + r));
  };
  const strip = n => Array.from({ length: n * 2 + 2 }, (_, i) => [i % 2 ? 1 : -1, (i >> 1) / n]), quad = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
  const flat = quad.map(([a, b]) => [a, -b]);
  for (const j of jets) {
    const kind = j.kind || 0, [x, y, z] = j.at;
    if (kind === MIST) { add(j, MIST, quad, j.at, j.h); continue; }
    add(j, kind, strip(kind === ARC ? 12 : 1), j.at, j.h, j.still);
    if (j.splash) add(j, SPLASH, flat, kind === ARC ? [x + j.to[0], y - (j.drop || 0) + .03, z + j.to[1]] : [x, y + .03, z], j.splash);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); // lit from the sky: droplets scatter
  g.setAttribute('aAt', new THREE.Float32BufferAttribute(at, 2));
  g.setAttribute('aJet', new THREE.Float32BufferAttribute(jet, 4));
  g.setAttribute('aGlow', new THREE.Float32BufferAttribute(glow, 4));
  g.setIndex(idx);
  g.boundingBox = box.expandByScalar(.01);
  g.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
  return g;
}

const NOISE = /* glsl */ `
float wetHash(vec2 p){ return fract(sin(dot(mod(p, 289.), vec2(12.9898, 78.233))) * 43758.5453); }
float wetNoise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(wetHash(i), wetHash(i + vec2(1., 0.)), f.x), mix(wetHash(i + vec2(0., 1.)), wetHash(i + vec2(1., 1.)), f.x), f.y);
}
`;

// reach: metres at which the jets have faded out and are no longer drawn.
export function jetMaterial(time, reach) {
  const m = new THREE.MeshStandardMaterial({ name: 'Fountain_Jets', color: 0xffffff, emissive: 0xffffff, roughness: .6, metalness: 0, transparent: true, depthWrite: false });
  const far = { value: reach };
  m.customProgramCacheKey = () => 'lm-jets';
  m.onBeforeCompile = shader => {
    shader.uniforms.uWetTime = time;
    shader.uniforms.uJetReach = far;
    shader.vertexShader = 'uniform float uWetTime;\nuniform float uJetReach;\nattribute vec2 aAt;\nattribute vec4 aJet;\nattribute vec4 aGlow;\nvarying vec4 vJet;\nvarying vec4 vJetLamp;\nvarying float vJetFade;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', /* glsl */ `
  float jetTime = mod(uWetTime, 990.);
  float jetH = aJet.x;
  vec3 jetEye = transpose(mat3(modelMatrix)) * (cameraPosition - modelMatrix[3].xyz);
  vec3 transformed = position;
  if (aGlow.w < .5) {
    // Slow waves of pressure run over the field. Now and then it all drops to knee height.
    float wave = .5 + .5 * sin(jetTime * .8 - aJet.y);
    float calm = smoothstep(-.95, -.55, sin(jetTime * .19));
    jetH *= mix((.34 + .66 * wave) * mix(.35, 1., calm), .93 + .07 * sin(jetTime * 2.3 + aJet.y), aJet.z);
    transformed.y += aAt.y * jetH * 1.06;
    vec2 away = normalize(jetEye.xz - position.xz + vec2(1e-4));
    transformed.xz += vec2(away.y, -away.x) * aAt.x * (.07 + .09 * jetH);
  } else if (aGlow.w < 1.5) {
    float s = aAt.y;
    float drop = (aGlow.w - 1.) * 10.; // metres from the nozzle down to where it lands
    transformed += vec3(aJet.z * s, jetH * 4. * s * (1. - s) - drop * s * s, aJet.w * s);
    vec3 along = vec3(aJet.z, jetH * (4. - 8. * s) - 2. * drop * s, aJet.w);
    transformed += normalize(cross(along, jetEye - transformed)) * aAt.x * (.04 + .08 * s);
  } else if (aGlow.w < 2.5) {
    transformed += vec3(aAt.x, 0., aAt.y) * jetH;
  } else {
    vec2 away = normalize(jetEye.xz - position.xz + vec2(1e-4));
    transformed += vec3(away.y * aAt.x, aAt.y * .8, -away.x * aAt.x) * jetH;
  }
  vJet = vec4(aAt, jetH, aJet.y);
  vJetLamp = aGlow;
  vJetFade = 1. - smoothstep(.7, 1., length(jetEye - position) / uJetReach);`);
    shader.fragmentShader = 'uniform float uWetTime;\nvarying vec4 vJet;\nvarying vec4 vJetLamp;\nvarying float vJetFade;\n' + NOISE +
      shader.fragmentShader.replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
  float wetT = mod(uWetTime, 990.), wetH = vJet.z, kind = vJetLamp.w, wet = 0., lampNear = 1.;
  float seed = vJet.w * 7.31;
  if (kind < .5) {
    // Upright: the same height holds water on its way up and water falling back.
    float y = vJet.y * wetH * 1.06, x = vJet.x * (.07 + .09 * wetH);
    float v0 = sqrt(${(2 * G).toFixed(2)} * wetH), left = sqrt(max(0., 1. - y / wetH));
    float up = v0 * (1. - left) / ${G}, down = v0 * (1. + left) / ${G}, top = v0 / ${G};
    float blur = smoothstep(.02, .12, fwidth(y));
    float bend = (wetNoise(vec2(seed, (wetT - up) * 5.)) - .5) * .16 * up;
    float wide = .017 * max(1., wetH / 8.) / sqrt(max(left, .1)) + .5 * fwidth(x);
    float clump = mix(wetNoise(vec2((x - bend) * 34. + seed, (wetT - up) * 27.)), .55, blur);
    float core = (1. - smoothstep(wide * .5, wide * 1.35, abs(x - bend))) * mix(1., smoothstep(.22, .62, clump), smoothstep(.15, .8, up / top));
    float q = (x - bend) / (.035 + .075 * wetH * (down - top) / top);
    float drops = mix(smoothstep(.58, .8, wetNoise(vec2(q * 5. + seed * 1.7, (wetT - down) * 30.))), .2, blur);
    float veil = drops * max(0., 1. - q * q) * step(y, wetH);
    wet = max(core * step(y, wetH) * .92, veil * .62);
    lampNear = .35 + .9 * exp(-y * min(1.1, 4. / wetH)); // tall show jets are lit higher up
  } else if (kind < 1.5) {
    float age = vJet.y * ${(2 * Math.SQRT2 / Math.sqrt(G)).toFixed(4)} * sqrt(wetH);
    float blur = smoothstep(.25, .9, fwidth(vJet.x));
    float clump = mix(wetNoise(vec2(vJet.x * 2.2 + seed, (wetT - age) * 24.)), .55, blur);
    float bend = (wetNoise(vec2(seed + 3., (wetT - age) * 6.)) - .5) * .9 * vJet.y;
    wet = (1. - smoothstep(.2, .62, abs(vJet.x - bend))) * mix(1., smoothstep(.25, .6, clump), smoothstep(.05, .5, vJet.y)) * .8;
    lampNear = .4 + .8 * exp(-vJet.y * 3.);
  } else if (kind < 2.5) {
    // Rings and hopping drops where the water lands.
    float r = length(vJet.xy);
    vec2 outward = vJet.xy / max(r, .05);
    float hop = wetNoise(vJet.xy * 7. - outward * wetT * 6. + seed);
    float ring = .5 + .5 * sin(r * 17. - wetT * 11. + seed);
    wet = (1. - smoothstep(.25, 1., r)) * (smoothstep(.5, .8, hop) * .6 + .16 * ring);
  } else {
    float r = length(vJet.xy);
    float puff = wetNoise(vec2(vJet.x * 2.1 + seed, vJet.y * 2.1 - wetT * 1.5)) * .6 + wetNoise(vec2(vJet.x * 5. - seed, vJet.y * 5. - wetT * 2.6)) * .4;
    wet = pow(max(0., 1. - r), 1.4) * smoothstep(.25, .8, puff) * .6;
    lampNear = .5;
  }
  wet *= vJetFade;
  if (wet < .012) discard;
  diffuseColor = vec4(mix(vec3(.50, .63, .68), vec3(.93, .96, .97), smoothstep(.15, .8, wet)), diffuseColor.a * wet);`)
        .replace('#include <emissivemap_fragment>', /* glsl */ `#include <emissivemap_fragment>
  vec3 jetLamp = vJetLamp.rgb;
  if (jetLamp.r < 0.) jetLamp = mix(vec3(.75, .85, 1.), .5 + .5 * cos(wetT * .21 + vJet.w * .22 + vec3(0., 2.1, 4.2)), .7);
  totalEmissiveRadiance *= jetLamp * lampNear;`);
  };
  return m;
}

// The painted cascade: the sheet slides down faster and faster, the foam drifts off and the basin
// ripples. Two copies half a turn apart hide the seam. The painted lamp light stays where it is.
export function flowSheet(m, time) {
  m.customProgramCacheKey = () => 'lm-falls';
  m.onBeforeCompile = shader => {
    shader.uniforms.uWetTime = time;
    shader.fragmentShader = 'uniform float uWetTime;\n' + shader.fragmentShader.replace('#include <map_fragment>', /* glsl */ `
  vec2 sheetPx = vMapUv * 512., wetA = vMapUv, wetB = vMapUv;
  vec4 part = vec4(0.);
  float turn = 0., wetMix = 0., drift = 0., wetT = mod(uWetTime, 990.);
  if (sheetPx.y < 152.) { part = vec4(4., 4., 504., 144.); turn = 1.05; }
  else if (sheetPx.y < 268.) { part = vec4(4., 156., 504., 108.); turn = 2.6; drift = 1.; }
  else if (sheetPx.y < 308. && sheetPx.x < 336.) { part = vec4(4., 272., 328., 32.); turn = .5; }
  else if (sheetPx.x > 448. && sheetPx.y > 440. && sheetPx.y < 488.) { part = vec4(452., 444., 56., 40.); turn = .35; }
  if (turn > 0.) {
    vec2 q = clamp((sheetPx - part.xy) / part.zw, 0., 1.);
    // Time since the lip, not height: that is what makes it speed up.
    float fall = drift > .5 ? q.y : (sqrt(q.y + .12) - .3464) / .7119;
    float s = fract(fall - wetT / turn), sway = drift * .012 * sin(q.x * 60. + wetT * 2.1 + q.y * 9.);
    wetA = (part.xy + vec2(clamp(q.x + sway, 0., 1.), s) * part.zw) / 512.;
    wetB = (part.xy + vec2(clamp(1. - q.x + sway, 0., 1.), fract(s + .5)) * part.zw) / 512.;
    wetMix = smoothstep(.1, .9, abs(2. * s - 1.));
  } else if (sheetPx.x < 192. && sheetPx.y > 308.) {
    vec2 q = sheetPx * .11;
    vec2 ripple = vec2(sin(q.y * 1.9 + wetT * 2.3) + sin(q.x * 1.1 + q.y * .7 - wetT * 1.7), sin(q.x * 2.3 - wetT * 2.) + sin(q.y * 1.3 + q.x * .5 + wetT * 1.4));
    wetA = clamp(sheetPx + ripple * 1.1, vec2(3., 311.), vec2(189., 509.)) / 512.;
  }
  vec3 painted = texture2D(map, vMapUv).rgb, flow = texture2D(map, wetA).rgb;
  if (turn > 0.) {
    vec3 other = texture2D(map, wetB).rgb;
    flow = mix(mix(flow, other, wetMix), max(flow, other), 2. * wetMix * (1. - wetMix));
    // Foam keeps its painted white edge under the fall and its darker tail.
    if (drift > .5) flow = mix(flow, textureLod(map, vMapUv, 3.).rgb * clamp(flow / max(textureLod(map, wetA, 5.).rgb, vec3(.03)), 0., 2.2), .75);
  }
  diffuseColor.rgb *= flow;`).replace('#include <emissivemap_fragment>', /* glsl */ `
  {
    vec3 lamps = texture2D(emissiveMap, vEmissiveMapUv).rgb;
    if (turn > 0.) {
      float moving = dot(flow, vec3(.3, .5, .2)), usual = dot(textureLod(map, vMapUv, 4.).rgb, vec3(.3, .5, .2));
      lamps = textureLod(emissiveMap, vEmissiveMapUv, 3.).rgb * clamp(moving / max(usual, .03), .08, 2.4);
    } else lamps = texture2D(emissiveMap, vEmissiveMapUv + wetA - vMapUv).rgb;
    totalEmissiveRadiance *= lamps;
  }`);
  };
}

// The history channel: small waves running south over the painted sky.
export function flowChannel(m, time) {
  m.customProgramCacheKey = () => 'lm-channel';
  m.onBeforeCompile = shader => {
    shader.uniforms.uWetTime = time;
    shader.vertexShader = 'varying vec3 vWetAt;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWetAt = (modelMatrix * vec4(position, 1.)).xyz;');
    shader.fragmentShader = 'uniform float uWetTime;\nvarying vec3 vWetAt;\n' + NOISE + shader.fragmentShader.replace('#include <normal_fragment_maps>', /* glsl */ `#include <normal_fragment_maps>
  {
    float wetT = mod(uWetTime, 990.);
    vec2 p = vWetAt.xz * vec2(5., 3.2) - vec2(0., wetT * 2.6);
    float near = 1. - smoothstep(.12, .6, max(fwidth(p.x), fwidth(p.y)));
    float a = wetNoise(p) + .5 * wetNoise(p * 2.3 - vec2(wetT * .7, wetT));
    vec2 slope = vec2(wetNoise(p + vec2(.35, 0.)) + .5 * wetNoise((p + vec2(.35, 0.)) * 2.3 - vec2(wetT * .7, wetT)) - a,
                      wetNoise(p + vec2(0., .35)) + .5 * wetNoise((p + vec2(0., .35)) * 2.3 - vec2(wetT * .7, wetT)) - a);
    normal = normalize(normal - (viewMatrix * vec4(slope.x, 0., slope.y, 0.)).xyz * .55 * near);
    diffuseColor.rgb *= 1. + (a - .75) * .7 * near;
    diffuseColor.rgb += vec3(.35, .4, .42) * smoothstep(1.12, 1.35, a) * near;
  }`);
  };
}

// Fountains of other models. at: jets in the model's own frame. dry: is this corner part of a frozen jet?
const ring = (n, f) => Array.from({ length: n }, (_, i) => f(i * Math.PI * 2 / n, i));
const PLACES = {
  // World music fountain in three stepped basins: the rings and arcs of scripts/blender/gen_a69_seoul_arts_center.py.
  'seoul-arts-center': {
    reach: 300,
    basins: [[81.585, .38, 1], [96, 1.12, 1.45], [108.525, 1.99, 1]],
    dry(x, y, z) { return this.basins.some(([cx, level]) => y > level + .04 && Math.hypot(x - cx, z - 34.1) < 4.8); },
    at() {
      return this.basins.flatMap(([x, y, k], j) => [[14, .5, 4.3 * k, 0], [10, 1, 3.4 * k, .9], [16, 1.9, 2.4, 1.8], [18, 2.9, 1.8, 2.7]].flatMap(([n, r, h, late]) =>
        ring(n, (a, i) => ({ at: [x + r * Math.cos(a), y, 34.1 + r * Math.sin(a)], h: h * (1 + .06 * Math.cos(i * 1.4)), phase: j * 1.3 + late + (late > 1 ? 0 : a), glow: SHOW, splash: r > 1.5 ? .34 : 0 })))
        .concat(ring(8, (a, i) => ({ kind: ARC, at: [x + .5 * Math.cos(a), y, 34.1 + .5 * Math.sin(a)], h: 3.28, to: [4.15 * Math.cos(a), 4.15 * Math.sin(a)], phase: i * .9 + j, glow: SHOW, splash: .4 }))));
    },
  },
  // Dancing floor fountain of 9.5 x 9.5 m: 121 nozzles, 0.7 to 2.5 m (plaza.seoul.go.kr). Only its place, on the south side, is an estimate.
  'seoul-plaza': {
    reach: 200, open: seoulPlazaOpen,
    at: ground => Array.from({ length: 121 }, (_, i) => {
      const u = i % 11 - 5, v = Math.floor(i / 11) - 5, x = u * .92, z = 56 + v * .92;
      return { at: [x, ground(x, z) + .07, z], h: 2.5 - .18 * Math.max(Math.abs(u), Math.abs(v)), phase: Math.hypot(u, v) * .75, glow: SHOW, splash: .32 };
    }),
  },
  // Spray on the upper bowl of the garden basin (SEOKJOJEON_SPEC poolC, poolTop and fnt, turned by .017).
  seokjojeon: {
    reach: 160,
    at: () => [{ at: [-1.45, 2.15, 55.63], h: 1.45, phase: 0, still: .7, glow: POOL, splash: .24 },
      ...ring(6, (a, i) => ({ at: [-1.45 + .13 * Math.cos(a), 2.15, 55.63 + .13 * Math.sin(a)], h: .95, phase: i * .4, still: .5, glow: POOL })),
...[[10, .93, 2.13, 1.4, .5], [16, 2.08, .68, .93, .35]].flatMap(([n, r, y, drop, out]) => ring(n, (a, i) => (
        { kind: ARC, at: [-1.45 + r * Math.cos(a), y, 55.63 + r * Math.sin(a)], to: [out * Math.cos(a), out * Math.sin(a)], h: .04, drop, phase: i * 1.3, glow: POOL, splash: .22 })))],
  },
};
// Provincial offices share one model with three plumes.
const OFFICE = {
  reach: 130,
  dry: (x, y, z) => y > 1.09 && y < 3.5 && Math.abs(z - 12.6) < .3 && [-3.2, 0, 3.2].some(c => Math.abs(x - c) < .3),
  at: () => [-3.2, 0, 3.2].flatMap((x, i) => [{ at: [x, 1.12, 12.6], h: i === 1 ? 2.5 : 1.75, phase: i * .8, still: .6, glow: POOL, splash: .36 },
    ...ring(4, a => ({ kind: ARC, at: [x + .1 * Math.cos(a + .8), 1.12, 12.6 + .1 * Math.sin(a + .8)], h: .8, drop: .33, to: [.95 * Math.cos(a + .8), .95 * Math.sin(a + .8)], phase: a + i, glow: POOL, splash: .25 }))]),
};

// Notice for 2026: 28 April to 30 September, 40 minutes from every full hour, 10:00 to 17:40. A skating rink stands there in winter.
export function seoulPlazaOpen(now = Date.now(), hour = globalThis.__game?.hour ?? globalThis.__game?.clockH?.()) {
  const d = new Date(now + 9 * 36e5), day = (globalThis.__game?.month ?? d.getUTCMonth() + 1) * 100 + d.getUTCDate(), h = hour ?? d.getUTCHours() + d.getUTCMinutes() / 60;
  return day >= 428 && day <= 930 && h >= 10 && h < 18 && h % 1 < 2 / 3;
}

// Takes the triangles away for which gone(first corner of the triangle) is true.
function cut(g, gone) {
  const keep = [];
  for (let i = 0; i < g.index.count; i += 3) if (!gone(i)) keep.push(g.index.getX(i), g.index.getX(i + 1), g.index.getX(i + 2));
  const less = keep.length < g.index.count;
  if (less) g.setIndex(keep);
  return less;
}

const night = () => { const e = globalThis.__game?.env; return Math.min(1, Math.max(e?.tod === 'night' ? 1 : 0, e?.dark || 0)); }; // dark only counts the dusk

function settle(e, scene, jets, time, reach, open) {
  const mesh = new THREE.Mesh(jetGeometry(jets), jetMaterial(time, reach));
  mesh.name = 'fountain-jets';
  mesh.renderOrder = 2;
  const { center, radius } = mesh.geometry.boundingSphere, k = e.scale || 1, c = Math.cos(e.ry || 0) * k, s = Math.sin(e.ry || 0) * k;
  e.jets = { mesh, x: center.x * c + center.z * s, z: center.z * c - center.x * s, reach: reach + radius, open };
  scene.add(mesh);
  mesh.updateWorldMatrix(true, false);
  mesh.geometry.addEventListener('dispose', () => mesh.material.dispose());
  heard(mesh, jets);
  if (!e.glb) mesh.onBeforeRender = () => { mesh.material.emissiveIntensity = night(); };
  return mesh;
}

// scene: the loaded GLB before its parts are placed. Returns the mesh of jets.
export function prepareFountains(T, e, scene, time, heightAt) {
  useThree(T);
  const place = PLACES[e.id] || (/cityhall-province/.test(e.glb) ? OFFICE : null);
  if (place) {
    const v = new THREE.Vector3();
    if (place.dry) scene.traverse(o => {
      if (!o.isMesh || !o.geometry.index) return;
      const p = o.geometry.attributes.position, ix = o.geometry.index, wet = new Uint8Array(p.count);
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); wet[i] = place.dry(v.x, v.y, v.z); }
      cut(o.geometry, i => wet[ix.getX(i)] || wet[ix.getX(i + 1)] || wet[ix.getX(i + 2)]);
    });
    return settle(e, scene, place.at((x, z) => (heightAt ? heightAt(e.x + x, e.z + z) - e.y : 0)), time, place.reach, place.open);
  }
  let water = null;
  scene.traverse(o => { if (o.isMesh && WATER.test(o.material.name)) water = o; });
  if (!water) return null;
  const { jets, gone } = readJets(e.id, water);
  if (!jets.length) return null;
  const drop = new Set(gone.flatMap(c => c.tris));
  cut(water.geometry, i => drop.has(i));
  if (e.id === 'cheonggye-plaza') flowSheet(water.material, time);
  if (e.id === 'gwanghwamun-square') flowChannel(water.material, time);
  return settle(e, scene, jets, time, e.id === 'gwanghwamun-square' ? 260 : 130);
}

// Fountains outside the landmark models: one mesh in world metres around its own middle. It takes the time and the
// darkness from the game when it is drawn. show(p) hides it out of reach.
export function jetField(T, parent, jets, reach = 160) {
  useThree(T);
  const [x, y, z] = jets[0].at, time = { value: 0 };
  const local = jets.map(j => ({ ...j, at: [j.at[0] - x, j.at[1] - y, j.at[2] - z] })), mesh = new THREE.Mesh(jetGeometry(local), jetMaterial(time, reach));
  heard(mesh, local);
  mesh.name = 'fountain-jets';
  mesh.renderOrder = 2;
  mesh.position.set(x, y, z);
  mesh.material.emissiveIntensity = 0;
  mesh.onBeforeRender = () => {
    time.value = performance.now() / 1000;
    mesh.material.emissiveIntensity = night();
  };
  parent.add(mesh);
  mesh.updateWorldMatrix(true, false);
  const { center, radius } = mesh.geometry.boundingSphere;
  return {
    mesh,
    show(p, on = true) { mesh.visible = on && Math.hypot(p.x - x - center.x, p.z - z - center.z) < reach + radius; },
    dispose() { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose(); },
  };
}

// The park fountains (scripts/lib/facility-props/water.mjs). rooftops.js leaves the frozen water out of their models.
// e: elements of the instance matrix. Large basins get more and higher jets (estimate).
export function propJets(e, rect) {
  const jets = [], sx = Math.hypot(e[0], e[2]), sz = Math.hypot(e[8], e[10]), seed = Math.abs(e[12] * 1.7 + e[14]) % 40, tall = Math.min(2.4, Math.max(.85, Math.sqrt(Math.min(sx, sz))));
  const at = (x, y, z) => [e[12] + e[0] * x + e[8] * z, e[13] + y, e[14] + e[2] * x + e[10] * z], dir = (x, z) => [e[0] * x + e[8] * z, e[2] * x + e[10] * z];
  const up = (x, y, z, h, phase, splash = 0) => jets.push({ at: at(x, y, z), h, phase: seed + phase, still: .55, glow: POOL, splash });
  const arc = (x, y, z, dx, dz, h, drop, phase) => jets.push({ kind: ARC, at: at(x, y, z), to: dir(dx, dz), h, drop, phase: seed + phase, glow: POOL, splash: .22 });
  if (rect) {
    for (const [x, h] of [[-1.6, 1.5], [0, 2.1], [1.6, 1.5]]) up(x, .42, 0, h * tall, Math.abs(x), .45);
    const n = Math.min(17, Math.round(4 + 5 * sx));
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) arc(-2.35 + 4.7 * i / (n - 1), .33, s * 1.5, 0, -s * .78, .5 * tall, .03, i * .5);
  } else {
    // The bowl on top stays small on a wide basin, so its spray is placed in metres.
    up(0, 1.6, 0, 1.15 * tall, 0, .32);
    ring(8, (a, i) => jets.push({ kind: ARC, at: at(0, 1.6, 0), to: [.34 * Math.cos(a) * Math.max(1, sx), .34 * Math.sin(a) * Math.max(1, sx)], h: .8 * tall, drop: .02, phase: seed + i * .7, glow: POOL }));
    ring(8, (a, i) => arc(.97 * Math.cos(a), 1.09, .97 * Math.sin(a), .4 * Math.cos(a), .4 * Math.sin(a), .03, .78, i));
    const n = Math.min(24, Math.round(6 + 4 * sx));
    ring(n, (a, i) => arc(2.3 * Math.cos(a), .34, 2.3 * Math.sin(a), -.75 * Math.cos(a), -.75 * Math.sin(a), .62 * tall, .03, i * .6));
  }
  return jets;
}

// One mesh for the park fountains near the viewer. slots: [instanced mesh, is it the long basin?].
export function propFountains(T, scene, slots) {
  let field = null, was = 0;
  const each = (p, f) => {
    for (const [m, rect] of slots) for (let k = 0, a = m.instanceMatrix.array, end = m.count * 16; k < end; k += 16)
      if (Math.hypot(a[k + 12] - p.x, a[k + 14] - p.z) < 200) f(a, k, rect);
  };
  return {
    update(p, on) {
      // Runs every frame: only a number tells whether other fountains are near now.
      let now = 0;
      each(p, (a, k) => { now = (now * 31 + a[k + 12] * 7 + a[k + 13] + a[k + 14] * 13 + 1) % 1e9; });
      if (now !== was) {
        const jets = [];
        was = now;
        each(p, (a, k, rect) => jets.push(...propJets(a.slice(k, k + 16), rect)));
        field?.dispose();
        field = jets.length ? jetField(T, scene, jets) : null;
      }
      field?.show(p, on);
    },
    dispose() { field?.dispose(); field = null; was = 0; },
  };
}

// OSM fountain areas without a model of their own (campus zones): rows of jets inside the outline [x, z, ...]. Nozzles are estimates.
export function areaJets(ring, y) {
  const jets = [], xs = ring.filter((_, i) => !(i % 2)), zs = ring.filter((_, i) => i % 2), n = xs.length;
  const inside = (x, z) => { let c = false; for (let i = 0, j = n - 1; i < n; j = i++) if ((zs[i] > z) !== (zs[j] > z) && x < (xs[j] - xs[i]) * (z - zs[i]) / (zs[j] - zs[i]) + xs[i]) c = !c; return c; };
  const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), step = Math.max(1.6, Math.sqrt((x1 - x0) * (z1 - z0) / 40)), m = .6;
  for (let x = x0 + step / 2; x < x1; x += step) for (let z = z0 + step / 2; z < z1; z += step)
    if ([[-m, 0], [m, 0], [0, -m], [0, m]].every(([a, b]) => inside(x + a, z + b))) jets.push({ at: [x, y, z], h: 1.6, phase: (x + z) * .35, glow: POOL, splash: .34 });
  return jets;
}
// The round basin of the 5.18 square: r = its mean radius.
export function basinJets(x, y, z, r, main, n, small, share) {
  return [{ at: [x, y, z], h: main, phase: 0, still: .6, glow: POOL, splash: .6 },
    ...ring(6, (a, i) => ({ at: [x + .3 * Math.cos(a), y, z + .3 * Math.sin(a)], h: main * .7, phase: i * .5, still: .4, glow: POOL })),
    ...ring(n, (a, i) => ({ at: [x + Math.sin(a) * r * share, y, z + Math.cos(a) * r * share], h: small, phase: i * .52, glow: POOL, splash: .36 }))];
}
// The offline garden cook uses the same bowl, gravity and cutoff.
export function gardenBowl() {
  const { at, reach } = PLACES.seokjojeon;
  return { jets: at(), reach, gravity: G, arc: ARC };
}

// Seokjojeon garden: four bronze figures spout into the bowl (they come with the surveyed building).
// The spray in the middle is PLACES.seokjojeon.
export function gardenJets(cx, y, cz) {
  return ring(4, (_, j) => j * Math.PI / 2 + .7854).flatMap((a, i) => [-.06, .06].map(o => {
    const dx = Math.sin(a + o), dz = Math.cos(a + o);
    return { kind: ARC, at: [cx + 2.94 * dx, y + 1.29, cz + 2.94 * dz], to: [-2.03 * dx, -2.03 * dz], h: .905, drop: 1.04, phase: i * 2.1 + o, glow: POOL, splash: .3 };
  }));
}
