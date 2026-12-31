// Cloud shadows on the ground by day.
//
// The sky draws drifting cumulus, and a cloud in front of the sun dims the whole scene at once (environment.js
// cloudShade). Here each place gets its own share: the ground under a cloud is dimmer than the ground under blue
// sky, so from a roof or from the air the city lies in patches of sun and shade that drift with the clouds.
//
// The shade is read from the sky's own cloud field (sky-clouds.js), at the point where the sun's ray to a place
// crosses the cloud layer, so a patch on the ground belongs to a cloud that can be seen. The field is laid out in
// a small map of the ground around the viewer and is worked out on the CPU, a few rows a frame.
//
// The map travels in the street glow's light (street-glow.js), which is black by day: its map and its projection
// are free then, and every lit material already has them bound. So there is no new uniform, sampler or light, and
// by night nothing changes. A positive `distance` on that light, with its `decay` at -1, marks the map as cloud shade.
// Where no shadow map is drawn the same slot carries the shade of buildings by day (block-shade.js, decay -2): there
// this module stays out.
//
// The scene's sun already has the shade of the viewer's own place (environment.js cloudShade, env.sunShade). The map
// holds each place's own share of the sun, and `distance` is one over the viewer's share, so the two cancel and what
// is left is the sun of the place. Towards the edge of the map and towards sunset the viewer's share speaks for all.
// Estimates: the height of the cloud base, and that all cloud lies in one flat layer. The sky has no position, it
// travels with the viewer, and so do the patches: they move over the ground with the wind, and with the viewer.

export const SIZE = 48, ROWS = 6, HALF = 2400, BASE = 1500;   // texels, rows worked out a frame, metres to the edge near the ground, cloud base in metres
export const DIM = .9;                                         // share of the sun a cloud takes (environment.js cloudShade)

const fract = v => v - Math.floor(v), mix = (a, b, t) => a + (b - a) * t, ease = x => x * x * (3 - 2 * x);
const smooth = (a, b, x) => ease(Math.min(1, Math.max(0, (x - a) / (b - a))));
function cell(i, j) {
  const x = fract(i * .1031), y = fract(j * .11369), t = x * (y + 32.33) + y * (x + 37.7);
  return fract(t * (t + 11)) - .5;
}

// How much cloud the sky shows in the direction (dx, h, dz): the daylight branch of the sky's cloud layer, as
// sunCloud (src/sky-clouds.js) reads it at the sun. sunH: height of the sun, for the thinner cloud of a low sun.
export function skyCover(u, dx, h, dz, sunH = h) {
  if (h <= .016 || !u.cloudCoverage?.value) return 0;
  const time = u.time.value * u.cloudSpeed.value, scale = 6040 * u.cloudScale.value / ((h + .2) * (1 - .9 * u.cloudElevation.value));
  let x = dx * scale + time * 1000 + 13.43, y = dz * scale + time * 1000 + 8.18, field = 0, weight = 1;
  for (let i = 0, layers = u.uLowCloud?.value ? 2 : 4; i < layers; i++) {
    if (i >= 2) { const cutoff = i === 2 ? .047 : .165; weight *= smooth(cutoff, cutoff * 1.6, h); }
    const a = Math.floor(x), b = Math.floor(y), t = ease(x - a);
    const layer = 1.5 * mix(mix(cell(a, b), cell(a + 1, b), t), mix(cell(a, b + 1), cell(a + 1, b + 1), t), ease(y - b));
    field += layer * weight; weight *= .495;
    const shift = time * 300 + layer * .32, next = (.8 * x - .6 * y) * 3.34 + shift;
    y = (.6 * x + .8 * y) * 3.34 + shift; x = next;
  }
  const depth = .45 * field + u.cloudCoverage.value - .445 + .175 * (1 - smooth(.04, .32, h)) - .033 * (1 - smooth(.12, .39, sunH));
  return smooth(-.083, .074, depth * u.cloudDensity.value * 2.5) * smooth(.016, .108, h);
}

// The cloud between the sun and a place on the ground (ox, oz) metres from the viewer, who is `up` metres above
// it. (sx, sy, sz): towards the sun. The ray meets the layer `base` metres up, and the sky shows that point to the
// viewer in a direction of its own.
export function coverAt(u, ox, oz, up, sx, sy, sz, base = BASE) {
  const t = base / sy, X = ox + sx * t, Z = oz + sz * t, Y = Math.max(.3 * base, base - up), l = Math.hypot(X, Y, Z);
  return skyCover(u, X / l, Y / l, Z / l, sy);
}

// Metres from the viewer to the edge of the map: wider from the air, in steps so the map is not worked out anew all the way up.
export const reach = altitude => altitude < 150 ? HALF : altitude < 600 ? 2 * HALF : 4 * HALF;

const GATE = 'if (any(greaterThan(spotLight.color, vec3(0.)))) {', SUN = 'sunShade(all(equal(directionalLights[1].color, vec3(0.)))) : 1.;';
// The glow's light is black by day and its part of the text is skipped. Then, with cloud shade in its map, only the
// map is read: one texel a pixel. Red is the share of the sun at that place times how far the map is trusted there,
// green is the rest of that trust, which goes to the viewer's own share. The index of the map is worked out as three
// does it a few lines above.
const READ = `
#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
#define CLOUD_MAP_INDEX UNROLLED_LOOP_INDEX
#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
#define CLOUD_MAP_INDEX NUM_SPOT_LIGHT_MAPS
#else
#define CLOUD_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
#endif
#if ( CLOUD_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
else if (spotLight.decay < 0. && spotLight.decay > -1.5 && spotLight.distance > 0.) { vec4 cloudT = texture2D( spotLightMap[ CLOUD_MAP_INDEX ], vSpotLightCoord[ i ].xy ); cloudK = cloudT.g + cloudT.r * spotLight.distance; }
#endif
#undef CLOUD_MAP_INDEX
`;

// After street-glow.js patchGlow and far-shadow.js patchChunks. Leaves the text alone unless every place is found.
// The brace that closes the block opened by the brace at `open`, or -1. Line comments are skipped.
export function closeOf(s, open) {
  for (let i = open, deep = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === '/' && s[i + 1] === '/') { i = s.indexOf('\n', i); if (i < 0) return -1; }
    else if (ch === '{') deep++;
    else if (ch === '}' && !--deep) return i;
  }
  return -1;
}
export function patchCloud(chunk) {
  const s = chunk.lights_fragment_begin;
  if (s.includes('cloudK')) return true;
  const a = s.indexOf(GATE), c = s.indexOf(SUN, a);
  if (a < 0 || c < 0 || s.indexOf(GATE, a + 1) >= 0 || s.indexOf(SUN, c + 1) >= 0) return false;
  // straight after the brace that closes the glow's gate, whatever the glow keeps inside it: the read is the gate's other branch
  const end = closeOf(s, a + GATE.length - 1) + 1, inside = s.slice(a, end), loop = s.indexOf('#pragma unroll_loop_end', end), rest = loop < 0 ? '' : s.slice(end, loop);
  // and still inside the loop of the spot lights, where three writes the index of the light: one brace left to close before its end
  if (!end || end > c || !/RE_Direct\s*\(/.test(inside) || inside.includes('unroll_loop_end') || rest.split('}').length - rest.split('{').length !== 1) return false;
  chunk.lights_fragment_begin = 'float cloudK = 1.;\n' + s.slice(0, end) + READ + s.slice(end, c + SUN.length) + '\ndirectLight.color *= cloudK;' + s.slice(c + SUN.length);
  return true;
}

// carrier: what street-glow.js createStreetGlow returns ({ light, target }). sky: the uniforms of the sky, found in the scene when
// not given. shadows: whether the sun draws shadow maps now (without them the slot belongs to block-shade.js by day).
export function createCloudShade({ THREE: T, scene, carrier, sky = null, shadows = () => true }) {
  const light = carrier.light, px = new Uint8Array(SIZE * SIZE * 4), map = new T.DataTexture(px, SIZE, SIZE);
  for (let i = 0; i < px.length; i += 4) { px[i + 1] = px[i + 3] = 255; } // nothing trusted yet: the viewer's own sun everywhere
  map.name = 'cloud-shade'; map.magFilter = map.minFilter = T.LinearFilter; map.needsUpdate = true;
  const night = { map: null, matrix: new T.Matrix4() }, stats = { on: false, half: 0, shade: 0, rows: 0 };
  let mine = false, row = 0, shade = 0, half = 0, looked = -1e9, before = 0;
  const find = () => { scene.traverse(o => { const u = o.material?.uniforms; if (!sky && u?.cloudCoverage && u.cloudSpeed && u.time && u.sunPosition) sky = u; }); return sky; };
  function release() {
    if (!mine) return false;
    mine = stats.on = false; light.map = carrier.target?.texture || night.map; light.shadow.matrix.copy(night.matrix); light.distance = 0;
    return false;
  }
  function rows(from, n, up, dir, cover, fade) {
    for (let j = from; j < from + n; j++) {
      const v = (j + .5) / SIZE * 2 - 1, oz = -v * half;
      for (let i = 0; i < SIZE; i++) {
        const w = (i + .5) / SIZE * 2 - 1, c = coverAt(sky, w * half, oz, up, dir.x, dir.y, dir.z) * cover;
        // towards the edge of the map and towards sunset the place of the viewer speaks for all
        const trust = fade * (1 - smooth(.78, 1, Math.max(Math.abs(v), Math.abs(w)))), at = (j * SIZE + i) * 4;
        px[at] = Math.round(255 * trust * (1 - DIM * c)); px[at + 1] = Math.round(255 * (1 - trust));
      }
    }
    stats.rows += n; map.needsUpdate = true;
  }
  return {
    map, stats, light,
    // Call before the glow's own update, every frame. (x, z): the viewer; dir: towards the sun.
    update(x, z, altitude, dir, now = performance.now(), game = globalThis.__game) {
      if (!sky && now - looked > 2000) { looked = now; find(); }
      const dt = Math.min(.25, Math.max(0, (now - before) / 1000)); before = now;
      const lit = (game?.streetlights?.glow || 0) > .01, cover = sky ? 1 - (sky.uOvc?.value || 0) : 0, fade = smooth(.1, .3, dir.y); // gone before the lamps come on
      if (!sky || lit || !light.visible || !shadows() || light.decay < -1.5 || !(fade > 0) || !(cover > .05) || !sky.cloudCoverage.value) return release();
      const own = skyCover(sky, dir.x, dir.y, dir.z) * cover;
      if (!mine) { mine = stats.on = true; night.map = light.map; night.matrix.copy(light.shadow.matrix); shade = own; half = 0; }
      else shade += (own - shade) * Math.min(.16, dt * 1.6); // as environment.js eases the shade of the viewer
      // the scene's own number where it is given: it was set for the frame that is drawn next, and at a low sun it is 0
      const seen = game?.env?.sunShade;
      if (seen >= 0) shade = Math.min(1, seen);
      light.map = map;
      // the reach changes only well past a step, or hovering there would work the whole map out every frame
      const up = Math.max(0, altitude || 0), far = half && reach(up - 25) !== reach(up + 25) ? half : reach(up), k = .5 / far;
      light.shadow.matrix.set(k, 0, 0, .5 - x * k, 0, 0, -k, .5 + z * k, 0, 0, 0, .5, 0, 0, 0, 1);
      light.distance = 1 / (1 - DIM * shade); stats.shade = shade; stats.half = far;
      if (far !== half) { half = far; row = 0; rows(0, SIZE, up, dir, cover, fade); } // the whole map at once: at the start and when the reach changes
      else { rows(row, ROWS, up, dir, cover, fade); row = (row + ROWS) % SIZE; }
      return true;
    },
    release,
    dispose() { release(); map.dispose(); },
  };
}
