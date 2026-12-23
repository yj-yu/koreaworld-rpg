// Surface of the large cruise ship: the shared boat paint (./boat-geometry.js boatMaterial) with patterns made in the shader, so a ship of 347 m
// needs no textures: planks on the open decks, stone tiles or carpet on the floors inside, ceiling panels, and light that falls from above.
// The patterns are drawn in ship axes and fade out before they get finer than a pixel. One more shader than the other boats, used only near this ship.
import { boatMaterial } from './boat-geometry.js';
import { Y, BLOCK, HOUSE, PITCH, STEP, TOP } from './cruise-plan.js';

const f2 = v => v.toFixed(2);
// The outside: shade in the balconies and under the overhanging decks, plating with its seams, the painted waves at the bow, and window panes that are
// each a little different (tilt, curtains, lamps), as on a real front of a thousand cabins. shipOutside() answers the factor for the paint colour
const OUTSIDE = `
vec3 paneTilt = vec3(0.0), paneLamp = vec3(1.0); float paneGlass = 0.0, deckLamp = 0.0;
float hash2(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float seam(float v, float w);
float ribbon(float y, float c, float w) { float f = fwidth(y - c) + 1e-4; return smoothstep(-f, f, w - abs(y - c)) * step(0.02, w); }
float shipOutside(vec2 p, vec2 surf, inout vec3 col) {
  float k = 1.0, ax = abs(p.x), y = vShip.y, z = p.y; bool hull = y < 14.3 && (ax > 15.0 || z > 100.0 || z < -160.0) && abs(vFace.y) < 0.75;
  if (surf.x < 0.13 && col.b < 0.2) { // panes
    bool side = abs(vFace.x) > 0.6; float u = side ? (z - ${f2(BLOCK.z0)}) / ${f2(PITCH)} : p.x / 2.6 + 0.5, t = fract(u); vec2 cell = vec2(floor(u) + sign(p.x) * 300.0, floor((y - 0.4) / ${f2(STEP)})); float a = hash2(cell), b = hash2(cell + 7.3);
    paneGlass = 1.0; paneTilt = vec3(a - 0.5, b - 0.5, hash2(cell + 3.1) - 0.5) * 0.035; paneLamp = mix(vec3(1.05, 0.86, 0.66), vec3(0.9, 1.05, 1.3), step(0.8, b)) * (0.35 + 1.1 * a);
    k = 0.55 + 0.9 * a;
    if (surf.y > 0.45 && surf.y < 0.55) { // far model: a whole band stands for a row of windows with their piers
      float f = min(0.5, fwidth(u)), open = smoothstep(0.36 + f, 0.36 - f, abs(t - 0.5)) * mix(1.0, 0.75, smoothstep(0.2, 0.5, f)); paneLamp *= open * step(0.42, a) * 1.15; col = mix(vec3(0.62, 0.65, 0.68) / k, col, open); return k;
    }
    if (y > 19.0 && y < 38.8 && z < 96.5 && z > ${f2(BLOCK.z0 + 0.1)}) { float w = 0.16 + 0.2 * b * b + (a > 0.8 ? 0.4 : 0.0), e = min(t, 1.0 - t) - 0.14, fold = 0.85 + 0.15 * sin(z * 42.0) * (1.0 - smoothstep(0.03, 0.12, fwidth(z))), c = 1.0 - smoothstep(w, w + 0.02 + fwidth(u), e); col = mix(col, vec3(0.3, 0.285, 0.25) * fold / k, c * 0.8); paneLamp *= mix(1.0, 0.55, c); }
    return k;
  }
  if (surf.x < 0.13 && col.b > 0.4 && vFace.y > 0.7) { // pool: tiles under moving light
    float f = 1.0 - smoothstep(0.05, 0.25, fwidth(p.x) + fwidth(p.y)); vec2 w = p + 0.12 * vec2(sin(p.y * 2.3 + p.x), sin(p.x * 2.7 - p.y * 0.8)); float c = abs(sin(w.x * 2.1 + sin(w.y * 1.7)) * sin(w.y * 2.4 + sin(w.x * 1.9)));
    return (1.0 + f * (0.35 * pow(1.0 - c, 6.0) - 0.08)) * (1.0 - 0.14 * max(seam(w.x / 0.6, 0.04), seam(w.y / 0.6, 0.04)));
  }
  if (hull && surf.x < 0.4) { // painted steel
    float seams = max(seam(y / 2.6 + 0.12, 0.012), seam(z / 9.6 + 0.5 * floor(y / 2.6 + 0.12), 0.0035)); vec2 plate = vec2(floor(z / 9.6 + 0.5 * floor(y / 2.6 + 0.12)), floor(y / 2.6 + 0.12));
    k = (0.985 + 0.03 * hash2(plate)) * (1.0 - 0.13 * seams);
    float far = 1.0 - smoothstep(0.3, 1.6, fwidth(z)); paneTilt = vec3(0.0, sin(y * 2.42 + plate.x), sin(z * 2.05 + plate.y * 1.7)) * 0.006 * far; // frames showing through the plates
    if (col.r > 0.6) {
      float run = smoothstep(0.0, 1.0, abs(fract(z / 14.0) - 0.5) * 2.0); run = pow(run, 60.0) * smoothstep(3.0, 12.0, y) * step(z, 62.0); col *= mix(vec3(1.0), vec3(0.86, 0.82, 0.76), run * 0.6); // streaks below the scuppers
      float s = clamp((z - 8.0) / 160.0, 0.0, 1.0), up = s * s * (3.0 - 2.0 * s), body = sin(3.1416 * pow(s, 0.8)); // waves running up towards the bow
      float c1 = 2.0 + 4.4 * up + 0.8 * sin(z * 0.055), c2 = 2.1 + 6.6 * up + 1.1 * sin(z * 0.047 + 0.9), c3 = 2.1 + 9.4 * up + 0.9 * sin(z * 0.06 + 2.2);
      col = mix(col, vec3(0.03, 0.42, 0.55), ribbon(y, c3, 0.34 * body)); col = mix(col, vec3(0.06, 0.24, 0.5), ribbon(y, c2, 0.62 * body)); col = mix(col, vec3(0.03, 0.1, 0.3), ribbon(y, c1, 1.05 * body));
    } else if (y < 2.3) k *= mix(0.62, 1.0, smoothstep(0.1, 0.7, y + 0.12 * sin(z * 0.9) + 0.08 * sin(z * 2.3))); // wet and grown over at the water line
  }
  // funnel: two bands that follow the rake
  if (y > ${f2(Y[15] + 2.9)} && z > ${f2(TOP.funnel[0] - 5)} && z < ${f2(TOP.funnel[1] + 1)} && ax < 5.4 && col.r > 0.85 && abs(vFace.y) < 0.5) { deckLamp = 0.4 * smoothstep(62.0, 44.0, y); float q = y - ${f2(Y[15])} + 0.3 * (z + 55.0) + 0.5 * sin(z * 0.45); col = mix(col, vec3(0.03, 0.1, 0.3), ribbon(q, 9.7, 1.5)); col = mix(col, vec3(0.03, 0.42, 0.55), ribbon(q, 7.6, 0.28)); }
  // sky light that does not reach in
  if (z > ${f2(BLOCK.z0 - 1.9)} && z < 97.0) {
    if (y > 19.0 && y < 38.8 && ax > ${f2(BLOCK.wall - 0.12)} && ax < ${f2(BLOCK.hw + 0.02)}) { float e = clamp((${f2(BLOCK.hw)} - ax) / 1.7, 0.0, 1.0), v = mod(y - 19.2, ${f2(STEP)}); deckLamp = 0.1 * e * (0.4 + 0.24 * v); k *= mix(1.0, 0.64, e) * mix(1.0, 0.8, e * smoothstep(1.0, 2.5, v)); }
    else if (y > 12.98 && y < 18.97 && ax > ${f2(HOUSE.hw - 0.12)}) deckLamp = 0.34 * clamp((21.4 - ax) / 3.0, 0.0, 1.0), k *= mix(1.0, 0.62, smoothstep(13.5, 18.9, y) * clamp((21.2 - ax) / 4.0, 0.0, 1.0));
    else if (y > 38.9 && y < 42.0 && ax > 17.4 && ax < 20.5) k *= mix(0.92, 0.66, smoothstep(39.0, 42.0, y));
  }
  return k;
}`;

// The inside: spot lights in the ceiling with their pools on the floor and cones on the walls, trays in the ceiling, wainscot with a rail and framed
// panels on every cream wall, wood grain, and polished stone that mirrors the spots. Spots sit on one grid of 2.4 m, so all of it agrees
const INSIDE = `
varying vec3 vEye; float inShine = 0.0;
float spotAt(vec2 q) { vec2 c = (fract(q / 2.4) - 0.5) * 2.4; return dot(c, c); }
float grain(vec2 q) { return 0.5 + 0.5 * sin(q.y * 38.0 + 5.0 * sin(q.x * 0.9 + q.y * 3.0) + 2.0 * sin(q.x * 2.7)); }
float shipInside(vec2 p, vec2 surf, inout vec3 col, float h) {
  float k = 1.0, wide = fwidth(p.x) + fwidth(p.y), near = 1.0 - smoothstep(0.5, 1.6, wide), hue = col.r / max(col.b, 0.01); bool wall = abs(vFace.y) < 0.3, wood = hue > 2.2 && col.r < 0.5 && col.r > 0.2 && col.g > col.b * 1.4;
  float side = abs(vFace.x) > 0.5 ? p.y : p.x;
  if (wood) k *= 0.86 + 0.24 * grain(wall ? vec2(side, h) : p.yx) * (1.0 - smoothstep(0.02, 0.09, fwidth(side) + fwidth(h)));
  if (vFace.y > 0.7 && h < 0.04) {
    k *= mix(0.97, 0.8 + 0.36 * exp(-0.8 * spotAt(p)), near);
    if (surf.x < 0.6) { // stone: the spots of the ceiling in the polish
      vec3 v = normalize(vShip - vEye); float c = max(-v.y, 0.03); vec2 hit = p + v.xz / c * 2.9; float f = 0.05 + 0.55 * pow(1.0 - c, 4.0), blur = 1.0 - smoothstep(0.35, 1.3, fwidth(hit.x) + fwidth(hit.y)); inShine = f * mix(0.16, 1.3 * exp(-spotAt(hit) * 14.0) + 0.12, blur);
    }
  } else if (vFace.y < -0.7 && h > 1.8 && hue < 1.3) {
    float d = sqrt(spotAt(p)), f = fwidth(p.x) + 0.01; vec2 q = abs(fract(p / 7.2) - 0.5) * 2.0; float e = max(q.x, q.y), cove = smoothstep(0.83, 0.86, e) * (1.0 - smoothstep(0.86, 0.93, e));
    k *= mix(0.96, 0.84 + 0.22 * exp(-d * d * 3.0), near) * (e > 0.86 ? 0.9 : 1.0); col = mix(col, vec3(1.0, 0.86, 0.66), cove * 0.55 * near); k *= 1.0 + 0.35 * cove * near;
    float on = (1.0 - smoothstep(0.09, 0.09 + f, d)) * near, rim = (1.0 - smoothstep(0.125, 0.125 + f, d)) * near; col = mix(mix(col, vec3(0.45, 0.42, 0.36), rim), vec3(1.5, 1.4, 1.2), on);
  } else if (wall && h > 0.0 && h < 6.0) {
    float c = abs(fract(side / 2.4) - 0.5) * 2.4, cone = smoothstep(-0.12, 0.35, (2.7 - h) * 0.5 + 0.1 - c); if (h > 1.0 || (hue > 1.15 && hue < 1.29)) k *= mix(1.0, 0.86 + 0.24 * cone * smoothstep(0.2, 2.2, h), 1.0 - smoothstep(0.2, 0.8, fwidth(side)));
    if (hue > 1.15 && hue < 1.29 && col.r > 0.35) { // cream walls
      float fh = fwidth(h) + 0.002, fs = fwidth(side) + 0.002, fade = 1.0 - smoothstep(0.03, 0.12, max(fh, fs));
      if (h < 0.92) { float x = abs(fract(side / 1.2) - 0.5) * 1.2, line = 1.0 - smoothstep(0.012, 0.012 + fs, abs(x - 0.6)); col = vec3(0.33, 0.2, 0.115) * (0.84 + 0.26 * grain(vec2(h * 1.0, side)) * fade); k *= (1.0 - 0.45 * line * fade) * (h < 0.11 ? 0.4 : 1.0); }
      else if (h < 0.98) { col = vec3(0.62, 0.46, 0.22); }
      else { float x = 0.5 - abs(fract(side / 1.2) - 0.5) * 1.0, l = min(abs(x * 1.2 - 0.09), min(abs(h - 1.12), abs(h - 2.02))); bool frame = x * 1.2 > 0.075 && h > 1.105 && h < 2.035; if (frame) k *= 1.0 - 0.2 * (1.0 - smoothstep(0.012, 0.012 + max(fh, fs), l)) * fade; col *= frame && x * 1.2 > 0.09 && h > 1.12 && h < 2.02 ? vec3(1.02, 0.99, 0.94) : vec3(0.95, 0.94, 0.92); }
    }
  }
  col *= vec3(1.06, 1.0, 0.92); return k;
}`;

export function cruiseMaterial(THREE) {
  const mat = boatMaterial(THREE), base = mat.onBeforeCompile;
  mat.onBeforeCompile = s => {
    base(s);
    const floors = [0, ...Object.values(Y)].map(y => `if (position.y > ${y.toFixed(2)} - 0.03) f = ${y.toFixed(2)};`).join(' ');
    s.vertexShader = 'varying vec3 vShip;\nvarying vec3 vFace;\nvarying float vDeck;\nvarying vec3 vEye;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nvShip = position; vFace = normal; vEye = (cameraPosition - modelMatrix[3].xyz) * mat3(modelMatrix); { float f = -99.0; ${floors} vDeck = f; }`);
    s.fragmentShader = `varying vec3 vShip;
varying vec3 vFace;
varying float vDeck;
${OUTSIDE}
${INSIDE}
float seam(float v, float w) { float f = fwidth(v), d = abs(fract(v) - 0.5) * 2.0; return (1.0 - smoothstep(w, w + 2.0 * f, 1.0 - d)) * (1.0 - smoothstep(0.12, 0.45, f)); }
` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
{ float h = vShip.y - vDeck, k = 1.0; vec2 p = vShip.xz;
  if (vSurf.y < 0.0 && vSurf.y > -0.9) {
    bool ground = vFace.y > 0.7 && h < 0.04;
    if (ground && vSurf.x < 0.6) {
      float a = floor(p.x / 0.9) + 3.0 * floor(p.y / 0.9), fine = 1.0 - smoothstep(0.1, 0.5, fwidth(p.x) + fwidth(p.y));
      k = 1.0 + fine * (0.05 * sin(a * 2.4) + 0.05 * sin(p.x * 5.0 + 2.6 * sin(p.y * 3.1 + a))); k *= 1.0 - 0.32 * max(seam(p.x / 0.9, 0.012), seam(p.y / 0.9, 0.012));
    } else if (ground) {
      vec2 q = abs(fract(p / 0.8) - 0.5); float d = q.x + q.y, f = fwidth(p.x) + fwidth(p.y); k = 0.94 + 0.2 * (smoothstep(0.30, 0.34, d) - smoothstep(0.42, 0.46, d)) * (1.0 - smoothstep(0.15, 0.6, f));
      k *= 1.0 + 0.1 * (fract(sin(dot(floor(p * 90.0), vec2(12.9, 78.2))) * 43758.5) - 0.5) * (1.0 - smoothstep(0.004, 0.02, f));
    } else if (abs(vFace.y) < 0.3) k = 0.74 + 0.3 * smoothstep(0.0, 1.3, h) - 0.1 * smoothstep(1.9, 2.8, h);
    k *= shipInside(p, vSurf, diffuseColor.rgb, h);
    k *= vFace.y > 0.7 ? (h < 0.04 ? 0.94 : 1.12) : vFace.y < -0.7 ? 1.06 : 0.86 + 0.2 * abs(vFace.x) + 0.08 * vFace.z;
  } else if (vSurf.y >= 0.0 && vSurf.x > 0.85 && vSurf.x < 0.9 && vFace.y > 0.7 && vColor.r > vColor.b * 1.6) {
    float row = floor(p.x / 0.14), end = p.y / 2.4 + 0.37 * row; k = 1.0 + 0.09 * sin(row * 5.1 + floor(end) * 2.3) * (1.0 - smoothstep(0.05, 0.2, fwidth(p.x))); k *= 1.0 - 0.45 * max(seam(p.x / 0.14, 0.045), seam(end, 0.003));
  }
  if (vSurf.y >= 0.0 && vSurf.y < 0.9) k *= shipOutside(p, vSurf, diffuseColor.rgb);
  diffuseColor.rgb *= k; }`).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (vSurf.y >= 0.0) normal = normalize(normal + mat3(viewMatrix) * paneTilt);').replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nif (paneGlass > 0.5) { material.specularColor = vec3(0.13); material.specularColorBlended = vec3(0.13); } // coated glass').replace('vec3(1.0, 0.76, 0.44) * max(vSurf.y, 0.0) * boatLit', 'vec3(1.0, 0.76, 0.44) * paneLamp * max(vSurf.y, 0.0) * boatLit').replace('if (vSurf.y < 0.0) { reflectedLight.directDiffuse *= 0.0;', 'totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.8, 0.55) * deckLamp * boatLit; // lamps of the balconies and the promenade\nif (vSurf.y > 0.5 && diffuseColor.b > diffuseColor.r + 0.2) totalEmissiveRadiance = diffuseColor.rgb * boatLit * 0.8; // lit water keeps its colour\nif (vSurf.y < 0.0) { reflectedLight.indirectDiffuse *= 0.4; totalEmissiveRadiance *= vSurf.y > -0.9 ? 1.45 : 1.15; totalEmissiveRadiance += vec3(1.0, 0.93, 0.8) * inShine; reflectedLight.directDiffuse *= 0.0;');
  };
  mat.customProgramCacheKey = () => 'cruise-surf';
  return mat;
}
/** glass of the balcony fronts and wind screens seen from outside: tinted, with the sky in it */
export const screenMaterial = THREE => new THREE.MeshStandardMaterial({ color: 0x3a6c78, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.36, depthWrite: false, side: THREE.DoubleSide, flatShading: true });
