// Lamp light on everything around the viewer.
//
// Street lamps used to draw a flat glowing decal on the road. A decal misses
// people, cars and walls, and it was dropped wherever the ground was uneven, so
// half the lamps of a wide boulevard lit nothing. Here every lamp adds its
// light to one map of the ground around the viewer, and all lit materials read
// that map once. The cost does not grow with the number of lamps.
//
// It reaches as far as the lamps are placed (props/streetlights.js, 420 m).
//
// The map travels in a spot light above the viewer. three then binds it for
// every material without a new uniform. A negative decay marks the light.
export const STRENGTH = 12;
const SIZE = 1024, HALF = 440, UP = 1000, MAX = 1500;

const INFO = /getSpotLightInfo\s*\(\s*spotLight\s*,\s*geometryPosition\s*,\s*directLight\s*\)\s*;/;
const DIRECT = /(getSpotLightInfo\s*\([^;]*;)([\s\S]*?RE_Direct\s*\([^;]*;)/;
const MIX = /directLight\s*\.\s*color\s*=\s*inSpotLightMap\s*\?[^;]*;/;

export function patchGlow(chunk) {
  const light = chunk.lights_fragment_begin;
  if (light.includes('glowLevel')) return true;
  if (!INFO.test(light) || !MIX.test(light)) return false;
  // By day the light is black. Skip the map and the material for every pixel.
  const gated = light.replace(DIRECT, (_, info, rest) => `if (any(greaterThan(spotLight.color, vec3(0.)))) {\n${info}${rest}\n}`);
  chunk.lights_fragment_begin = gated.replace(MIX, call => `
if (spotLight.decay < 0.) {
  // Alpha holds brightness times lamp foot height, so overlapping lamps average.
  float glowSum = max(spotColor.r, 1e-5);
  float glowLevel = dot(spotLight.position - geometryPosition, spotLight.direction);
  float over = ${UP}. - glowLevel - spotColor.a / glowSum;
  // Nothing above the lamp heads, and nothing on a road passing underneath.
  float lit = (1. - smoothstep(6., 13., over)) * smoothstep(-6., -2.5, over);
  float up = dot(geometryNormal, spotLight.direction);
  // Lamps stand all around, so a wall gets a good part of the light from the
  // side. Soffits only see what the pavement returns.
  directLight.direction = normalize(spotLight.direction * 1.2 + geometryNormal);
  // Streets with lamps close together are not lit many times brighter: masts
  // there carry weaker lamps. The placement has no wattage, so level it here.
  directLight.color = inSpotLightMap ? spotLight.color * spotColor.rgb * (lit / (1. + .5 * glowSum) * mix(.3, 1., smoothstep(-.5, 1., up))) : vec3(0.);
  directLight.visible = true;
} else {
  ${call}
}
`);
  return true;
}

// Share of the light left r metres from the foot of a lamp at height h. Street
// optics throw light sideways to even out the road, so it falls off more slowly
// than from a bare bulb. The factor .4 is an estimate of that spread.
export const falloff = (r, h) => (1 + .4 * (r / h) ** 2) ** -1.5;

// Most shops light their front until about ten, then close one by one (estimate).
export const openShare = hour => {
  const h = ((hour ?? 20) + 18) % 24; // hours since six in the morning
  return h < 16 ? 1 : Math.max(.2, 1 - (h - 16) * .2);
};

// The sunset preset starts over an hour before the sun is down. Lamps glow dimly
// until then and reach full output about 15 minutes after sunset. A sunset
// chosen by hand at another hour keeps a fixed level.
export function lampLevel(tod, hour, set) {
  if (tod !== 'sunset') return tod === 'night' ? 1 : 0;
  const late = hour - set;
  return Math.abs(late) < 1.3 ? .25 + .75 * Math.min(1, Math.max(0, late * 4 + .5) / 1.5) : .6;
}

let times = null;
const levelNow = tod => {
  const game = globalThis.__game, at = tod === 'sunset' && game?.env?.sunAt;
  return lampLevel(tod, game?.clockH?.(), at && times?.(at.lat, at.lon)?.set);
};

// Height of the light, reach in metres, strength, white (0 lamp, 1 shop).
// Strengths are relative to a street lamp and estimated, as are the lamp
// positions themselves. Shop fronts come from the ground floor signs.
export function glowSources(lamps, low, fronts = [], open = 1, out = []) {
  out.length = 0;
  for (const p of lamps) out.push({ x: p.tee ? p.x : p.hx, z: p.tee ? p.z : p.hz, y: p.y, h: 9.9, r: 42, k: p.tee ? 1.25 : 1, w: 0 });
  for (const list of low) for (const p of list) out.push({ x: p.hx, z: p.hz, y: p.y, h: p.h, r: p.h * 3.2, k: p.dim * 1.3, w: 0 });
  for (const [x, z, y, , , nx, nz, floor] of fronts) if (floor === 1) out.push({ x: x + nx * 1.4, z: z + nz * 1.4, y: y - 2.9, h: 2.4, r: 8, k: .42 * open, w: 1 });
  return out;
}

export function createStreetGlow({ THREE, scene, sun, renderer }) {
  import(new URL('../lib/sun-times.js', import.meta.url).href).then(m => { times = m.sunTimes; }, () => {});
  const target = new THREE.WebGLRenderTarget(SIZE, SIZE, { type: THREE.HalfFloatType, depthBuffer: false });
  // The game bundles only some of three's classes. The renderer reads fields, so
  // a plain light with those of a spot light will do. The map is laid flat over
  // the ground, without the perspective a real spot light would give it.
  const light = Object.assign(new THREE.DirectionalLight(0xffffff, 0), { type: 'SpotLight', isDirectionalLight: false, isSpotLight: true, distance: 0, angle: 1.5, penumbra: 0, decay: -1, map: target.texture });
  light.name = 'street-glow';
  light.shadow = { matrix: new THREE.Matrix4(), updateMatrices() {}, dispose() {} };
  Object.defineProperty(light, 'visible', { get: () => sun.castShadow && renderer.shadowMap.enabled, set() {}, configurable: true });
  scene.add(light, light.target);

  // One quad per lamp: corner offset from the lamp, reach, height, strength, foot.
  const geometry = new THREE.BufferGeometry(), index = new Uint16Array(MAX * 6);
  for (let i = 0; i < MAX; i++) index.set([0, 1, 2, 2, 1, 3].map(v => v + i * 4), i * 6);
  const spot = new THREE.BufferAttribute(new Float32Array(MAX * 12), 3), lamp = new THREE.BufferAttribute(new Float32Array(MAX * 16), 4);
  geometry.setAttribute('position', spot); geometry.setAttribute('aLamp', lamp);
  geometry.setIndex(new THREE.BufferAttribute(index, 1));
  const material = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, transparent: true, toneMapped: false, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor,
    vertexShader: `attribute vec4 aLamp; varying vec2 vP; varying vec4 vL; varying float vW;
void main() {
  float v = mod(position.z, 4.) + .01; vW = step(3.5, position.z); vP = vec2(floor(mod(v, 2.)) * 2. - 1., floor(v * .5) * 2. - 1.) * aLamp.x; vL = aLamp;
  gl_Position = vec4((position.xy + vP) / ${HALF}., 0., 1.);
}`,
    fragmentShader: `varying vec2 vP; varying vec4 vL; varying float vW;
void main() {
  float r2 = dot(vP, vP), h = vL.y, edge = max(0., 1. - r2 / (vL.x * vL.x));
  float e = vL.z * edge * pow(1. + .4 * r2 / (h * h), -1.5);
  gl_FragColor = vec4(e * mix(vec3(1., .80, .58), vec3(1., .91, .78), vW), e * vL.w);
}`,
  });
  const mesh = new THREE.Mesh(geometry, material), stage = new THREE.Scene(), camera = new THREE.OrthographicCamera(), sources = [], black = new THREE.Color(0), clear = new THREE.Color();
  mesh.frustumCulled = false; stage.add(mesh);
  let cx = 1e9, cz = 1e9, cy = 0, version, low = [], fronts = [], open = 1, looked = -1e9;
  renderer.domElement.addEventListener?.('webglcontextrestored', () => { cx = 1e9; });

  function shopFronts(x, z) {
    const near = [];
    for (const tile of globalThis.__game?.streamer?.root?.children || []) for (const o of tile.children) for (const s of o.userData.signInfo || [])
      if (Math.abs(s[0] - x) < 170 && Math.abs(s[1] - z) < 170) near.push(s);
    return near;
  }

  function draw(lamps, lowLamps, fronts, open, x, y, z) {
    let n = 0;
    for (const s of glowSources(lamps, lowLamps, fronts, open, sources)) {
      const dx = s.x - x, dz = s.z - z;
      if (n === MAX || Math.abs(dx) > HALF + s.r || Math.abs(dz) > HALF + s.r) continue;
      for (let v = 0; v < 4; v++) { spot.setXYZ(n * 4 + v, dx, -dz, v + 4 * s.w); lamp.setXYZW(n * 4 + v, s.r, s.h, s.k, s.y - y); }
      n++;
    }
    spot.needsUpdate = lamp.needsUpdate = true;
    geometry.setDrawRange(0, n * 6);
    const before = renderer.getRenderTarget(), alpha = renderer.getClearAlpha(), auto = renderer.shadowMap.autoUpdate;
    renderer.getClearColor(clear);
    renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(target); renderer.setClearColor(black, 0); renderer.clear();
    if (n) renderer.render(stage, camera);
    renderer.setRenderTarget(before); renderer.setClearColor(clear, alpha); renderer.shadowMap.autoUpdate = auto;
  }

  return {
    light, target,
    update(x, y, z, now = performance.now(), game = globalThis.__game) {
      const lights = game?.streetlights;
      const glow = lights?.glow || 0, on = light.visible && glow > .01;
      if (lights) { lights.mapped = light.visible; lights.level = levelNow; }
      light.intensity = on ? STRENGTH * glow * glow : 0;
      if (!on) return false;
      const next = lights.lowLamps;
      let shops = false;
      if (now - looked > 3000) {
        const found = shopFronts(cx, cz), share = openShare(game.clockH?.());
        shops = found.length !== fronts.length || Math.abs(share - open) > .05;
        looked = now; open = share;
      }
      if (!shops && Math.hypot(x - cx, z - cz) < 40 && version === lights.version && next[0] === low[0] && next[1] === low[1]) return false;
      cx = Math.round(x); cz = Math.round(z); cy = Math.round(y); version = lights.version; low = [...next];
      light.target.position.set(cx, cy, cz); light.position.set(cx, cy + UP, cz);
      const k = .5 / HALF;
      light.shadow.matrix.set(k, 0, 0, .5 - cx * k, 0, 0, -k, .5 + cz * k, 0, 0, 0, .5, 0, 0, 0, 1);
      draw(lights.lamps, low, fronts = shopFronts(cx, cz), open, cx, cy, cz);
      return true;
    },
  };
}

