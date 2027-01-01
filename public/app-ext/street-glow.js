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
// The one knob for how bright lamp light is on the ground everywhere. 18 made a lit boulevard read like an overcast day
// (Gangnam-daero at 21 h: asphalt 125, paving 197, brighter than the shop windows at 173). At 4.5 asphalt reads 76 and
// paving 121, against 35 to 69 and 104 to 174 on a night photograph of the same street
// (https://commons.wikimedia.org/wiki/File:Gangnam-daero.jpg). The value is an estimate fitted to that one photograph.
// Raise it here (and the copy in src/webgpu/light/city-lights.js) if nights should be brighter. How far the pools under the
// masts stand out from the road between them is POOL below.
export const STRENGTH = 4.5;
import { createBlockShade } from './block-shade.js';

// Without shadows (phones and Low) the map is 2 m a texel and 1.5 MB instead of 8.
const LED = 9.7, SIZE = 1024, SMALL = 448, HALF = 440, UP = 1000, MAX = 3000;

const INFO = /getSpotLightInfo\s*\(\s*spotLight\s*,\s*geometryPosition\s*,\s*directLight\s*\)\s*;/;
const DIRECT = /(getSpotLightInfo\s*\([^;]*;)([\s\S]*?RE_Direct\s*\([^;]*;)/;
const SUNLIGHT = /getDirectionalLightInfo\s*\([^;]*;/;
const TAP = /spotColor\s*=\s*(texture2D\s*\(\s*spotLightMap\s*\[[^\]]*\]\s*,\s*spotLightCoord\s*\.\s*xy)\s*\)\s*;/;
const MIX = /directLight\s*\.\s*color\s*=\s*inSpotLightMap\s*\?[^;]*;/;

// A fixed patch of road used a different shadow pattern when it
// crossed a pixel on the screen. Four bilinear comparisons on a rotated
// square keep the centre on the light's texel grid. Both the desktop
// sun and a phone enabling shadows later use this shader chunk.
const SUN_DISK = /float\s+phi\s*=\s*interleavedGradientNoise[^;]+;\s*shadow\s*=\s*\(\s*texture\s*\(\s*shadowMap\s*,\s*vec3\s*\(\s*shadowCoord\.xy\s*\+\s*vogelDiskSample\b[^;]*;/;
function steadyFilter(chunk) {
  const pars = chunk.shadowmap_pars_fragment;
  if (!pars || !SUN_DISK.test(pars)) return;
  chunk.shadowmap_pars_fragment = pars.replace(SUN_DISK, `
    vec2 sunA = vec2(.60, .25) * radius;
    vec2 sunB = vec2(-.25, .60) * radius;
    shadow = .25 * (
      texture(shadowMap, vec3(shadowCoord.xy + sunA, shadowCoord.z)) +
      texture(shadowMap, vec3(shadowCoord.xy - sunA, shadowCoord.z)) +
      texture(shadowMap, vec3(shadowCoord.xy + sunB, shadowCoord.z)) +
      texture(shadowMap, vec3(shadowCoord.xy - sunB, shadowCoord.z))
    );`);
}

export function patchGlow(chunk) {
  const light = chunk.lights_fragment_begin;
  if (light.includes('glowLevel')) return true;
  if (!INFO.test(light) || !MIX.test(light)) return false;
  steadyFilter(chunk);
  // By day the light is black. Skip the map and the material for every pixel.
  // Without shadows (phones and Low) lamps light matt surfaces only. The gloss costs more than the map.
  const matt = call => `
#if !defined(USE_SHADOWMAP) && (defined(STANDARD) || defined(LAMBERT) || defined(PHONG))
  #ifdef STANDARD
  vec3 glowSkin = material.diffuseContribution;
  #else
  vec3 glowSkin = material.diffuseColor;
  #endif
  reflectedLight.directDiffuse += directLight.color * (saturate(dot(geometryNormal, directLight.direction)) * RECIPROCAL_PI) * glowSkin;
#else
  ${call}
#endif
`;
  // By day the same slot carries the shade of buildings (block-shade.js) where no shadow map is drawn: decay below -1.5.
  const shade = `
#if !defined(USE_SHADOWMAP) && NUM_SPOT_LIGHT_MAPS > 0
if (spotLight.decay < -1.5) {
  vec2 shadeAt = vSpotLightCoord[ i ].xy / vSpotLightCoord[ i ].w, shadeRim = abs(shadeAt * 2. - 1.);
  float shadeK = spotLight.distance * (1. - smoothstep(.86, .99, max(shadeRim.x, shadeRim.y)));
  if (shadeK > 0.) {
    // Heights jump at the rim of the shade, so compare the four texels around first and blend the answers.
    vec2 shadeP = shadeAt * vec2(textureSize(spotLightMap[ 0 ], 0)) - .5, shadeF = fract(shadeP);
    ivec2 shadeI = ivec2(floor(shadeP));
    vec4 shadeH = vec4(texelFetch(spotLightMap[ 0 ], shadeI, 0).r, texelFetch(spotLightMap[ 0 ], shadeI + ivec2(1, 0), 0).r, texelFetch(spotLightMap[ 0 ], shadeI + ivec2(0, 1), 0).r, texelFetch(spotLightMap[ 0 ], shadeI + ivec2(1), 0).r);
    shadeH = smoothstep(.1, .8, shadeH + dot(spotLight.position - geometryPosition, spotLight.direction) - ${UP}.);
    glowShade = 1. - shadeK * mix(mix(shadeH.x, shadeH.y, shadeF.x), mix(shadeH.z, shadeH.w, shadeF.x), shadeF.y);
  }
}
#endif
`;
  const gated = ('float glowShade = 1.;\n' + light).replace(DIRECT, (_, info, rest) => `${shade}if (any(greaterThan(spotLight.color, vec3(0.)))) {\n${info}${rest.replace(/RE_Direct\s*\([^;]*;/, matt)}\n}`);
  // People are round and stand upright, so they show where light comes from:
  // compare the light 5 m away on four sides (GLOW_BODY, people/materials.js).
  const step = (5 / HALF / 2).toFixed(6), at = (tap, x, y) => `${tap} + vec2(${x}, ${y})).r`;
  const tapped = gated.replace(TAP, (all, tap) => `${all}
#ifdef GLOW_BODY
  vec2 glowSide = vec2(${at(tap, step, '0.')} - ${at(tap, '-' + step, '0.')}, ${at(tap, '0.', '-' + step)} - ${at(tap, '0.', step)}) / max(2. * spotColor.r, 1e-3);
#endif`);
  chunk.lights_fragment_begin = tapped.replace(SUNLIGHT, info => `${info}
#if UNROLLED_LOOP_INDEX == 0 && !defined(USE_SHADOWMAP)
directLight.color *= glowShade;
#endif
`).replace(MIX, call => `
if (spotLight.decay < 0.) {
  // Alpha holds brightness times lamp foot height, so overlapping lamps average.
  float glowSum = max(spotColor.r, 1e-5);
  float glowLevel = dot(spotLight.position - geometryPosition, spotLight.direction);
  float over = ${UP}. - glowLevel - spotColor.a / glowSum;
  // Nothing above the lamp heads, and nothing on a road passing underneath.
  float lit = (1. - smoothstep(6., 13., over)) * smoothstep(-6., -2.5, over);
  float up = dot(geometryNormal, spotLight.direction);
  // Paving, walls and signs shine on each other, so above the lamp heads a wall is dim but not black (BOUNCE). Roofs get none.
  lit = max(lit, ${BOUNCE} * exp(-max(over, 0.) / ${RISE}.) * smoothstep(-6., -2.5, over) * (1. - smoothstep(.2, .6, up)));
  // Lamps stand all around, so a wall gets a good part of the light from the
  // side. Soffits only see what the pavement returns.
  directLight.direction = normalize(spotLight.direction * 1.2 + geometryNormal);
  // Streets with lamps close together are not lit many times brighter: masts
  // there carry weaker lamps. The placement has no wattage, so level it here.
  directLight.color = inSpotLightMap ? spotLight.color * spotColor.rgb * (lit / (1. + .3 * glowSum) * mix(.3, 1., smoothstep(-.5, 1., up))) : vec3(0.);
#ifdef GLOW_BODY
  // Between two masts more light falls on a face than on the pavement. The rest
  // comes back from the ground, shop windows and signs all around (estimate).
  if (inSpotLightMap) {
    // Keep the key light aimed from the lamp. A large normal bias lights
    // both cheeks equally. Roll off overlapping pools before skin clips.
    directLight.direction = normalize(spotLight.direction * .78 + mat3(viewMatrix) * vec3(glowSide.x, 0., glowSide.y) * (.9 / max(1., length(glowSide))) + geometryNormal * .39);
    directLight.color = spotLight.color * spotColor.rgb * (1.1 * lit / (1. + .57 * glowSum));
  }
#endif
  directLight.visible = true;
} else {
  ${call}
}
`);
  return true;
}

// Share of the light left r metres from the foot of a lamp at height h. Street
// optics throw light sideways to even out the road, so it falls off more slowly
// than from a bare bulb. The factor .75 is an estimate of that spread.
//
// A boulevard mast (its light hangs at MAST) also throws a stronger core below itself: POOL more at its foot, gone about
// CORE * 2 mast heights away. With the lamp level at a quarter (STRENGTH) the even spread alone left no pool to be seen on
// Gangnam-daero. The core lifts the ground under the mast by about half and leaves the dark road between masts as it is.
// Estimates (추정), by eye: real fittings differ, and no photometric file of a Seoul mast was at hand.
export const MAST = 9.9, POOL = .95, CORE = .8;
export const falloff = (r, h) => (1 + .75 * (r / h) ** 2) ** -1.5 + (Math.abs(h - MAST) < .01 ? POOL * Math.exp(-((r / h / CORE) ** 2)) : 0);

// Most shops light their front until about ten, then close one by one (estimate).
export const openShare = hour => {
  const h = ((hour ?? 20) + 18) % 24; // hours since six in the morning
  return h < 16 ? 1 : Math.max(.2, 1 - (h - 16) * .2);
};

// The sunset preset starts over an hour before the sun is down. Street lamps in Seoul are switched about 15 minutes
// after sunset and 15 minutes before sunrise (the city's switching rule as given to us, not checked against a
// document here: 추정). They used to glow at a quarter from the start of the preset, 72 minutes before sunset with the
// sun 10 degrees up. Now they are off until 12 minutes after sunset and full at 18; in the morning full until 18
// minutes before sunrise and off at 12. The six minute ramp stands for districts switching one after another and
// lamps warming up (추정). A sunset chosen by hand at another hour keeps a fixed level.
export function lampLevel(tod, hour, set, rise) {
  const ramp = h => Math.min(1, Math.max(0, h * 10 - 2));
  if (tod === 'morning') return rise - hour < 1.3 ? ramp(rise - hour) : 0;
  if (tod !== 'sunset') return tod === 'night' ? 1 : 0;
  const late = hour - set;
  return Math.abs(late) < 1.3 ? ramp(late) : .6;
}

let times = null;
const levelNow = tod => {
  const game = globalThis.__game, at = (tod === 'sunset' || tod === 'morning') && game?.env?.sunAt, sun = at && times?.(at.lat, at.lon);
  return lampLevel(tod, game?.clockH?.(), sun?.set, sun?.rise);
};

// Height of the light, reach in metres, strength, white (0 warm lamp to 1 shop or neutral lamp, in eighths; 2 screen).
// Strengths are relative to a street lamp and estimated, as are the lamp
// positions themselves. Shop fronts come from the ground floor signs. A ninth
// entry in a row scales its light, a tenth its reach (floodlit landmark walls). An eleventh
// says that the list already follows the hour, shop by shop. A twelfth is for bare bulbs, as warm as an alley lamp. A front is a large pane, so its light
// falls off slowly: at 4.5 m still about half of what it gives close to the glass.
// FRONT: light of a lit shop front on the paving before it, against a street lamp at its foot. On night photographs
// of Gangnam-daero the paving before lit fronts is two to three times as bright as the carriageway under the lamps
// (https://commons.wikimedia.org/wiki/File:Gangnam-daero.jpg); at .42 it was no brighter than the road. Estimate
// (추정) from that picture, not a measured illuminance.
const NONE = [];
export const FRONT = .75;
// Keep the sign of the displayed tile until its replacement is on the card.
function* shownSigns(streamer) {
  const tiles = streamer?.relief?.tiles;
  if (tiles) {
    for (const e of tiles.values()) {
      const data = (e.waiting ? e.back : e)?.signMesh?.userData;
      if (data) yield data;
    }
  } else for (const tile of streamer?.root?.children || []) for (const o of tile.children) yield o.userData;
}

// Closed shops still cover the painted fronts below. Only change the lighting
// rows. The doors and the hours map both use the original signInfo rows.
export function signFronts(game, x, z, range, ground = false) {
  const near = [];
  const add = (rows, hours) => {
    for (const s of rows || []) {
      if (ground && s[7] !== 1 || !(Math.abs(s[0] - x) < range && Math.abs(s[1] - z) < range)) continue;
      const on = s[7] === 1 && !s[10] ? hours?.get(s) : undefined;
      if (typeof on !== 'boolean') { near.push(s); continue; }
      const row = s.slice();
      row[10] = true;
      if (!on) row[8] = 0;
      near.push(row);
    }
  };
  for (const u of shownSigns(game?.streamer)) add(u.signInfo, u.serviceHours);
  for (const rows of game?.streetlights?.areaFronts?.values() || []) add(rows);
  return near;
}

// Painted shops of ordinary buildings, where no sign on the same wall stands for them already.
export function unsigned(rows, painted = []) {
  const cells = new Map(), key = (x, z) => Math.floor(x / 5) + ',' + Math.floor(z / 5);
  for (const s of rows) if (s[7] === 1) { const k = key(s[0], s[1]); cells.has(k) ? cells.get(k).push(s) : cells.set(k, [s]); }
  const signed = p => {
    for (const i of [-5, 0, 5]) for (const j of [-5, 0, 5]) for (const s of cells.get(key(p[0] + i, p[1] + j)) || [])
      if (Math.hypot(s[0] - p[0], s[1] - p[1]) < 4 && s[5] * p[5] + s[6] * p[6] > .7) return true;
  };
  return painted.filter(p => !signed(p));
}

// Colour of a mast lamp by the street it stands on: 0 warm white, 1 neutral white. Seoul's colour temperature
// standard for outdoor lighting sets road lamps by road width: 4,000 to 5,000 K on roads of 25 m and more (gwangno,
// daero), 3,500 to 5,000 K from 12 m (jungno), 3,000 to 4,000 K under 12 m (soro) and 3,000 to 3,500 K on every road
// inside the Four Great Gates:
// https://urban.seoul.go.kr/UpisArchive/DATA/PWEB/STATIC/4_%EC%98%A5%EC%99%B8%EC%A1%B0%EB%AA%85%20%EC%83%81%EA%B4%80%EC%83%89%EC%98%A8%EB%8F%84%20%EA%B8%B0%EC%88%A0%EA%B8%B0%EC%A4%80%20%EC%88%98%EB%A6%BD.pdf
// The lamp knows the width of its carriageway only (scripts/build-data.mjs WIDTH or OpenStreetMap), not the whole road
// between the lots. Estimates (추정): 17 m of carriageway stand for a road of 25 m (two pavements of 4 m) and 8.5 m
// for one of 12 m; the two screen colours (how a camera on automatic white balance shows such lamps, by eye from
// night photographs of Gangnam-daero) and the middle step; and that every lamp follows the standard.
export const lampWhite = (carriageway, inner) => inner || !(carriageway >= 8.5) ? 0 : carriageway >= 17 ? 1 : .5;
// Inside the Four Great Gates, as an ellipse through Donuimun, Heunginjimun, Sukjeongmun and the wall on Namsan
// (estimate, 추정: the wall is not an ellipse; positions of the gates from OpenStreetMap).
export const innerCity = (lat, lon) => ((lat - 37.5735) / .0225) ** 2 + ((lon - 126.9885) / .0215) ** 2 < 1;

// What a list of fronts gives off together. A change calls for a new map.
export const frontLight = fronts => fronts.reduce((sum, s) => sum + (s[7] === 1 ? s[8] ?? 1.2 : 0), fronts.length * 1e3);
// ALLEY: light of an alley lamp (보안등, the first list of low lamps) on the ground at its foot, for each unit of its dim. A lamp
// on a utility pole hangs at 5.2 m against 9.9 m for a boulevard mast, so with about a quarter of the output (40 W against
// 150 W) the ground right under it is about as bright: (40 / 150) / (5.2 / 9.9) ** 2 = .97. At 1.3 the pool under an alley lamp
// was .39 of a mast's and a lit alley was hardly brighter than an unlit one once the lamp level came down. Estimate (추정):
// the wattages are typical LED fittings, no public inventory; 2.4 times the dim of .42 (ALLEY_LAMP in src/props/streetlights.js)
// gives 1 at the foot.
export const ALLEY = 2.4;
// Boards above the ground floor and boards on edge. A lit plate of area A and luminance L hanging y metres up gives the ground
// most light y / sqrt(3) in front of its wall: .325 L A / y^2 lux. With L = 400 cd/m2 for a lit board (추정: within what light boxes
// of shopping streets give, no Seoul survey was at hand), 30 lux below a street lamp as 1 and SHARE of the boards lit (추정),
// k = 4.3 SHARE A / y^2. Boards within CELL metres on one wall shine as one. LOW: what hangs lower belongs to the shop front (FRONT).
const PLATE = 4.3, SHARE = .7, CELL = 8, LOW = 4.2, BIG = 14;
// boards: flat lists of seven [x, z, bottom, top, half width, nx, nz] (userData.rects of src/signs.js, __floorSigns.rects), blades: flat
// lists of four [x, z, bottom, top], .6 m wide and lit on both sides. ground(x, z): height of the pavement.
export function signGroups(boards, blades, x, z, reach = 170) {
  const groups = new Map();
  const add = (px, pz, y0, y1, area, nx, nz) => {
    if (!(area > 0) || Math.abs(px - x) > reach || Math.abs(pz - z) > reach) return;
    const y = (y0 + y1) / 2, way = nx || nz ? Math.round(Math.atan2(nz, nx) * 4 / Math.PI) & 7 : 8;
    const id = [Math.floor(px / CELL), Math.floor(pz / CELL), Math.floor(y / 4), way].join();
    let g = groups.get(id);
    if (!g) groups.set(id, g = { x: 0, z: 0, y: 0, nx, nz, area: 0 });
    area = Math.min(area, BIG); g.x += px * area; g.z += pz * area; g.y += y * area; g.area += area;
  };
  // Above a sloping pavement a ground floor can clear LOW too. The first
  // rects follow signInfo, followed by the extra boards without a shop.
  for (const board of boards) {
    const r = board.rects || board;
    for (let i = 0; i + 6 < r.length; i += 7) {
      const s = board.signInfo?.[i / 7];
      if (s?.[7] === 1 && !s[10] && s[0] === r[i] && s[1] === r[i + 1] && s[2] === r[i + 2] && board.serviceHours?.get(s) === false) continue;
      add(r[i], r[i + 1], r[i + 2], r[i + 3], 2 * r[i + 4] * (r[i + 3] - r[i + 2]), r[i + 5], r[i + 6]);
    }
  }
  for (const r of blades) for (let i = 0; i + 3 < r.length; i += 4) add(r[i], r[i + 1], r[i + 2], r[i + 3], 1.2 * (r[i + 3] - r[i + 2]), 0, 0);
  for (const g of groups.values()) { g.x /= g.area; g.z /= g.area; g.y /= g.area; }
  return [...groups.values()];
}
export function signLights(groups, ground, out = []) {
  for (const g of groups) {
    const foot = ground(g.x, g.z), y = g.y - foot, off = y / 1.732, k = PLATE * SHARE * g.area / (y * y);
    if (y < LOW || y > 40 || k < .03) continue;
    // White and coloured diodes: a little cooler than the lamps of the shop window (추정).
    out.push({ x: g.x + g.nx * off, z: g.z + g.nz * off, y: foot, h: y, r: Math.min(45, y * 3.2), k, w: 1.375 });
  }
  return out;
}
// BOUNCE: share of the street's light on a wall above the lamp heads, RISE: metres in which it falls to a third. It stands for what
// paving, facing walls, boards, screens and cars throw upwards. A wall takes about half of BOUNCE (the last factor of
// directLight.color in patchGlow). Both by eye (추정): the upper floors of Gangnam-daero should be dim, not black.
export const BOUNCE = .6, RISE = 25;
// A mast that the placement put under a rail viaduct: the deck is within DECK m of the lamp head and its underside (rail level
// less the 1.9 m of viaduct-lights.js) is less than ROOM m above the head. Such a street has no 10 m masts; the lamps under the
// deck light it (viaduct-lights.js), so the mast gives no light to the map. Under Seongsu station the road took 1.0 to 1.4 from
// masts on top of .7 from the deck lamps and read brighter than an open boulevard. DECK and ROOM are estimates (추정).
const DECK = 5, ROOM = 3;
export const underDeck = (near, x, z, y) => { const d = near?.(x, z, DECK); return !!d && d[2] - y > 4 && d[2] - 1.9 - y < LED + ROOM; };
export function glowSources(lamps, low, fronts = [], open = 1, out = [], screens = [], inner = false, deck = null) {
  out.length = 0;
  // Screens stand upright, so they reach far for their strength. Pale blue is what their changing pictures add up to.
  for (const p of screens) out.push({ x: p.x, z: p.z, y: p.y, h: 5, r: 24, k: .55, w: 2 });
  for (const p of lamps) { const x = p.tee ? p.x : p.hx, z = p.tee ? p.z : p.hz; if (!underDeck(deck, x, z, p.y)) out.push({ x, z, y: p.y, h: MAST, r: 50, k: p.tee ? 1.25 : 1, w: lampWhite(p.w, inner) }); }
  low.forEach((list, i) => { for (const p of list) out.push({ x: p.hx, z: p.hz, y: p.y, h: p.h, r: p.r ?? p.h * 3.2, k: p.dim * (i ? 1.3 : ALLEY), w: 0 }); });
  for (const [x, z, y, , , nx, nz, floor, share = 1.2, reach = 1.3, own, bulb] of fronts) if (floor === 1 && share > 0) out.push({ x: x + nx * 1.4 * reach, z: z + nz * 1.4 * reach, y: y - 2.9, h: 2.4 * reach, r: 8 * reach, k: FRONT * (own ? 1 : open) * share, w: bulb ? 0 : 1 });
  return out;
}

// The lamps themselves, as points of light. A far lamp is smaller than a pixel
// but still the brightest thing on the street, so its point keeps a minimum
// size and dims slowly instead. LED street lamps are shielded from above.
export function lampHeads(lamps, low, out = [], inner = false) {
  out.length = 0;
  for (const p of lamps) out.push([p.tee ? p.x : p.hx, p.y + LED, p.tee ? p.z : p.hz, p.tee ? 1.2 : 1, lampWhite(p.w, inner)]);
  for (const list of low) for (const p of list) out.push([p.hx, p.y + p.h, p.hz, p.dim * .5, 0]);
  return out;
}
function createHeads(THREE, renderer) {
  const geometry = new THREE.BufferGeometry(), at = new THREE.BufferAttribute(new Float32Array(MAX * 3), 3), power = new THREE.BufferAttribute(new Float32Array(MAX * 2), 2);
  geometry.setAttribute('position', at); geometry.setAttribute('aPower', power); geometry.setDrawRange(0, 0);
  const material = new THREE.ShaderMaterial({
    uniforms: { uGlow: { value: 0 }, uPx: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec2 aPower; uniform float uPx; varying float vK; varying float vT;
void main() {
  vT = aPower.y;
  vec4 p = modelViewMatrix * vec4(position, 1.);
  float d = max(1., -p.z);
  // Towards the viewer by a hand, clear of the lamp housing.
  gl_Position = projectionMatrix * vec4(p.xyz * (1. - .45 / d), 1.);
  float size = 4.2 * projectionMatrix[1][1] * uPx / d;
  gl_PointSize = clamp(size, 15. * uPx / 540., .26 * uPx);
  float above = cameraPosition.y - position.y;
  vK = aPower.x * mix(1., .8, smoothstep(60., 420., d)) * smoothstep(2.5, 14., d) * (1. - .8 * smoothstep(0., 25., above));
}`,
    fragmentShader: `uniform float uGlow; varying float vK; varying float vT;
void main() {
  vec2 q = gl_PointCoord * 2. - 1.;
  float r2 = dot(q, q);
  if (r2 >= 1.) discard;
  float edge = (1. - r2) * (1. - r2);
  float light = 9. / (1. + 420. * r2) + .30 / (1. + 12. * r2);
  // A neutral white lamp (lampWhite) keeps a paler halo.
  vec3 tint = mix(vec3(1., .74, .46), vec3(1., .92, .80), 1. / (1. + 30. * r2));
  gl_FragColor = vec4(mix(tint, vec3(1., .97, .92), .6 * vT) * (light * edge * vK * uGlow), 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
  });
  const points = new THREE.Points(geometry, material);
  points.name = 'lamp-heads'; points.frustumCulled = false; points.renderOrder = 3; points.visible = false;
  return {
    points,
    set(heads) {
      const n = Math.min(MAX, heads.length);
      for (let i = 0; i < n; i++) { at.setXYZ(i, heads[i][0], heads[i][1], heads[i][2]); power.setXY(i, heads[i][3], heads[i][4] || 0); }
      at.needsUpdate = power.needsUpdate = true; geometry.setDrawRange(0, n);
    },
    show(glow) {
      points.visible = glow > .01;
      material.uniforms.uGlow.value = glow * glow; material.uniforms.uPx.value = renderer.domElement.height * .5 * (renderer.viewScale || 1);
    },
  };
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
  Object.defineProperty(light, 'visible', { get: () => !!renderer.isWebGLRenderer || sun.castShadow && renderer.shadowMap.enabled, set() {}, configurable: true });
  const heads = createHeads(THREE, renderer);
  scene.add(light, light.target, heads.points);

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
  float v = mod(position.z, 4.) + .01; vW = floor(position.z / 4. + .01) / 8.; vP = vec2(floor(mod(v, 2.)) * 2. - 1., floor(v * .5) * 2. - 1.) * aLamp.x; vL = aLamp;
  gl_Position = vec4((position.xy + vP) / ${HALF}., 0., 1.);
}`,
    fragmentShader: `varying vec2 vP; varying vec4 vL; varying float vW;
void main() {
  float r2 = dot(vP, vP), h = vL.y, edge = max(0., 1. - r2 / (vL.x * vL.x));
  float core = abs(h - ${MAST}) < .01 ? ${POOL} * exp(-r2 / (h * h * ${(CORE * CORE).toFixed(4)})) : 0.;
  float e = vL.z * edge * edge * (pow(1. + .75 * r2 / (h * h), -1.5) + core);
  gl_FragColor = vec4(e * (vW > 1.5 ? vec3(.80, .89, 1.1) : mix(vec3(1., .80, .58), vec3(1., .91, .78), vW)), e * vL.w);
}`,
  });
  const mesh = new THREE.Mesh(geometry, material), stage = new THREE.Scene(), camera = new THREE.OrthographicCamera(), sources = [], black = new THREE.Color(0), clear = new THREE.Color();
  mesh.frustumCulled = false; stage.add(mesh);
  const shade = scene.userData.blockShade = createBlockShade({ THREE, renderer });
  let cx = 1e9, cz = 1e9, cy = 0, drawn = sun.castShadow, version, low = [], fronts = [], shine = 0, open = 1, boards = 0, looked = -1e9, hours = 0;
  renderer.domElement.addEventListener?.('webglcontextrestored', () => { cx = 1e9; });

  function shopFronts(game, x, z) {
    const near = signFronts(game, x, z, 170);
    // The single lamps of the WebGPU renderer read the same list.
    const painted = unsigned(near, game?.streamer?.litShops?.(x, z));
    if (game?.streetlights) game.streetlights.paintedFronts = painted;
    return near.concat(painted);
  }

  // Boards of the street signs, the upper floors and the street modules (areaSigns: Map of lists of seven).
  function signLists(game) {
    const boards = [globalThis.__floorSigns?.rects || NONE, ...game?.streetlights?.areaSigns?.values() || []], blades = [];
    for (const u of shownSigns(game?.streamer)) if (u.rects) { boards.push(u.serviceHours?.size ? u : u.rects); blades.push(u.blades || NONE); }
    return [boards, blades];
  }
  const signCount = game => signLists(game).reduce((sum, lists) => lists.reduce((n, l) => n + (l.rects || l).length, sum), 0);
  function upperSigns(game, x, z) {
    return game?.heightAt ? signLights(signGroups(...signLists(game), x, z), game.heightAt) : NONE;
  }

  function draw(lamps, lowLamps, fronts, open, x, y, z, screens, inner, game) {
    let n = 0;
    glowSources(lamps, lowLamps, fronts, open, sources, screens, inner, scene.userData.railNear?.deck);
    for (const s of upperSigns(game, x, z)) sources.push({ ...s, k: s.k * open });
    for (const s of sources) {
      const dx = s.x - x, dz = s.z - z;
      if (n === MAX || Math.abs(dx) > HALF + s.r || Math.abs(dz) > HALF + s.r) continue;
      for (let v = 0; v < 4; v++) { spot.setXYZ(n * 4 + v, dx, -dz, v + 4 * Math.round(s.w * 8)); lamp.setXYZW(n * 4 + v, s.r, s.h, s.k, s.y - y); }
      n++;
    }
    spot.needsUpdate = lamp.needsUpdate = true;
    geometry.setDrawRange(0, n * 6);
    const size = sun.castShadow ? SIZE : SMALL;
    if (target.width !== size) target.setSize(size, size);
    const before = renderer.getRenderTarget(), alpha = renderer.getClearAlpha(), auto = renderer.shadowMap.autoUpdate;
    renderer.getClearColor(clear);
    renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(target); renderer.setClearColor(black, 0); renderer.clear();
    if (n) renderer.render(stage, camera);
    renderer.setRenderTarget(before); renderer.setClearColor(clear, alpha); renderer.shadowMap.autoUpdate = auto;
  }

  return {
    light, target, shade,
    update(x, y, z, now = performance.now(), game = globalThis.__game, dir) {
      const lights = game?.streetlights;
      // Without shadow maps the sun has the slot until it is about 4 degrees high. Lamp heads glow before that, their light hardly shows.
      // At night dir is the moon, which may stand high: the slot stays with the lamps.
      const collider = game?.streamer?.collider, high = !sun.castShadow && light.visible && collider?.byChunk && dir && game.env?.tod !== 'night' ? Math.min(1, Math.max(0, (dir.y - .06) / .08)) : 0;
      const glow = lights?.glow || 0, on = light.visible && glow > .01 && !high;
      if (lights) { lights.mapped = light.visible; lights.level = levelNow; }
      light.intensity = on ? STRENGTH * glow * glow : 0;
      heads.show(on || high && glow > .01 ? glow : 0);
      if (high) {
        if (light.decay > -2) { light.decay = -2; light.map = shade.target.texture; target.dispose(); cx = 1e9; }
        const drawn = shade.update(x, y, z, dir, collider, now);
        if (drawn) {
          const [sx, sy, sz] = shade.at, [nx, ny, nz] = shade.nudge(dir), k = .5 / shade.half;
          light.target.position.set(sx, sy, sz); light.position.set(sx, sy + UP - ny, sz);
          light.shadow.matrix.set(k, 0, 0, .5 - (sx - nx) * k, 0, 0, -k, .5 + (sz - nz) * k, 0, 0, 0, .5, 0, 0, 0, 1);
        }
        light.distance = high;
        return drawn;
      }
      if (light.decay < -1) { light.decay = -1; light.distance = 0; light.map = target.texture; shade.rest(); }
      if (!on) return false;
      // Lamps under rail viaducts (props-ext/viaduct-lights.js) are low lamps too. A new list means they were placed again.
      // So are the lamps of the Han River bridges (han-river.js), which draws their heads itself.
      const deck = scene.userData.viaductLights?.low, han = scene.userData.hanLamps, next = deck || han ? [lights.lowLamps[0], lights.lowLamps[1], deck || NONE, han || NONE] : lights.lowLamps;
      // Equal totals can belong to different shops after a change of hours.
      const revision = game?.streamer?.relief?.hoursRevision ?? 0;
      let shops = revision !== hours;
      if (shops) {
        hours = revision; looked = now; open = openShare(game.clockH?.());
      } else if (now - looked > 3000) {
        const found = shopFronts(game, cx, cz), share = openShare(game.clockH?.()), sum = frontLight(found) + (lights.screens?.length || 0);
        const count = signCount(game);
        shops = Math.abs(sum - shine) > .01 || Math.abs(share - open) > .05 || count !== boards;
        looked = now; open = share; shine = sum; boards = count;
      }
      if (!shops && drawn === sun.castShadow && Math.hypot(x - cx, z - cz) < 40 && version === lights.version && next[0] === low[0] && next[1] === low[1] && next[2] === low[2] && next[3] === low[3]) return false;
      cx = Math.round(x); cz = Math.round(z); cy = Math.round(y); version = lights.version; low = [...next]; drawn = sun.castShadow;
      light.target.position.set(cx, cy, cz); light.position.set(cx, cy + UP, cz);
      const k = .5 / HALF;
      light.shadow.matrix.set(k, 0, 0, .5 - cx * k, 0, 0, -k, .5 + cz * k, 0, 0, 0, .5, 0, 0, 0, 1);
      // Where the map lies, not where the sun was last worked out (that follows the player only every 30 km).
      const o = game.manifest?.origin, inner = !!o && innerCity(o.lat - cz / o.kz, o.lon + cx / o.kx);
      heads.set(lampHeads(lights.lamps, low.slice(0, 3), [], inner));
      fronts = shopFronts(game, cx, cz); boards = signCount(game); shine = frontLight(fronts) + (lights.screens?.length || 0);
      draw(lights.lamps, low, fronts, open, cx, cy, cz, lights.screens, inner, game);
      return true;
    },
  };
}

// Alone in the place of the wide shadow (far-shadow.js), which loads this file itself.
export function createFarShadow({ THREE, scene, sun, renderer, version }) {
  let glow, still, decks, asked = false;
  try { glow = patchGlow(THREE.ShaderChunk) && createStreetGlow({ THREE, scene, sun, renderer }); } catch (e) { console.warn('Street glow', e); }
  // Phones start without the sun's shadow, so far-shadow.js and its kept shadow of still things (still-shadow.js) never came, and a
  // phone set to High drew every house, tower and box into the shadow map in every frame (Gangnam: about 240,000 triangles). The kept
  // shadow comes now, the first time the sun casts. It adds no light, so no shader changes; the wide far shadow stays a computer's.
  // Both maps hold 16 bit depth here: 24 MB in all at 2048 instead of the 32 MB of three's own map (four colour bytes, 24 bit depth).
  const keep = (x, z) => {
    const on = sun.castShadow && renderer.shadowMap.enabled && renderer.isWebGLRenderer;
    if (on && !asked) {
      asked = true;
      import('./still-shadow.js').then(m => { still = m.createStillShadow({ THREE, scene, sun, far: null, renderer, bits: 16 }); }).catch(e => console.warn('Kept shadow', e));
      import('./deck-shade.js').then(m => { decks = m.createDeckShade(THREE, scene, sun); }).catch(e => console.warn('Deck shade', e));
    }
    // Build only on an enabled frame with the *current* roads, even if
    // the player changed quality or left the bridge during the import.
    if (!decks && !still) return;
    const v = version?.(), now = performance.now();
    decks?.(on && globalThis.__game?.streamer, x, z, v, now);
    still?.update(v, now);
  };
  if (!glow && !renderer.isWebGLRenderer) return null;
  return { light: glow?.light, count: 0, update: (x, y, z, altitude, dir) => { glow?.update?.(x, y, z, undefined, undefined, dir); keep(x, z); } };
}

// Building shade by day also opens the eye: shade-eye.js lifts the exposure there. It starts itself in the game.
if (globalThis.document) import(new URL('./shade-eye.js', import.meta.url).href).catch(() => 0);
