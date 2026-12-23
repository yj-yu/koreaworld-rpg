// What the plain boxes of the street box pool (box-pool.js) stand for, drawn in their material: no triangles and no texture.
//   Pipes: a long box of equal thin sides (gas risers, downpipes, poles) is lit as a round tube.
//   Fans: the thin square on an air conditioner outdoor unit becomes the round fan opening behind its wire guard.
//   Piers: a box 0.31 m square is a brick or block pier of a garden wall (house-walls.js).
// Brick 190 x 57 mm and block 390 x 190 mm faces with 10 mm joints. Tones are by eye (추정).
export const MASONRY = `
// base: the box colour (red = brick, pale = block), p: metres along the wall and up, cap: height where the upright course starts
vec3 masonry(vec3 base, vec2 p, float cap) {
  float red = step(base.b * 2., base.r), up = red * step(cap, p.y);
  vec2 b = mix(vec2(.4, .2), mix(vec2(.2, .067), vec2(.067, .2), up), red);
  vec2 q = (p - vec2(0., up * cap)) / b, w = fwidth(p);
  float row = floor(q.y);
  q.x += mod(row, 2.) * .5 * (1. - up);
  vec2 f = fract(q) * b, id = vec2(floor(q.x), row);
  float h = fract(sin(dot(id, vec2(12.9898, 78.233))) * 43758.5453), px = max(w.x, w.y);
  float d = min(min(f.x, b.x - f.x), min(f.y, b.y - f.y));
  float joint = 1. - smoothstep(.005 - px * .5, .0055 + px * .5, d);
  // finer than two pixels: the average of brick and joint
  joint = mix(joint, mix(.075, .2, red), smoothstep(.2, .5, px / min(b.x, b.y)));
  vec3 c = base * mix(vec3(.62, .62, .6), vec3(.6, .43, .4), red) * mix(1., mix(.93, .74, red) + h * mix(.14, .5, red), 1. - smoothstep(.3, .8, px / b.y));
  return mix(c, mix(vec3(.3, .29, .27), vec3(.36, .335, .3), red), joint * .85);
}
`;
const HEAD = 'varying vec3 vBxP;\nvarying vec3 vBxS;\nvarying vec3 vBxN;\n';
export function boxSurface(m) {
  m.onBeforeCompile = sh => {
    sh.vertexShader = HEAD + sh.vertexShader.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
vBxS = vec3(1.);
#ifdef USE_INSTANCING
vBxS = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
#endif
vBxP = position * vBxS; vBxN = normal;
{ vec3 s = vBxS;
  // the normals of a face lean out to its long edges, which is the light on a tube
  if (s.x < .13 && abs(s.x - s.z) < .002 && s.y > s.x * 4. && abs(normal.y) < .5) objectNormal = vec3(position.x, 0., position.z);
  else if (s.y < .13 && abs(s.y - s.z) < .002 && s.x > s.y * 4. && abs(normal.x) < .5) objectNormal = vec3(0., position.y, position.z);
  else if (s.x < .13 && abs(s.x - s.y) < .002 && s.z > s.x * 4. && abs(normal.z) < .5) objectNormal = vec3(position.x, position.y, 0.); }`);
    sh.fragmentShader = HEAD + MASONRY + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
{ vec2 bw = vec2(abs(vBxN.x) > .5 ? vBxP.z : vBxP.x, vBxP.y + vBxS.y * .5);
  vec3 pier = masonry(diffuseColor.rgb, bw, 99.);
  if (abs(vBxS.x - .31) < .003 && abs(vBxS.z - .31) < .003) diffuseColor.rgb = pier;
  float r = length(vBxP.xy), R = vBxS.x * .5, px = fwidth(r), a = atan(vBxP.y, vBxP.x);
  if (vBxS.x > .3 && abs(vBxS.x - vBxS.y) < .003 && vBxS.z < .03) {
    // three broad blades, the hub, wire rings 28 mm apart and eight spokes, the ring of the opening, the case outside it
    float blade = smoothstep(-.2, .3, sin(a * 3. + r * 9.)) * smoothstep(R * .25, R * .32, r);
    vec3 fan = mix(vec3(.018), vec3(.075, .078, .08), blade);
    float ring = 1. - smoothstep(.0014, .0014 + max(px, .0008), abs(fract(r / .028) - .5) * .028), spoke = 1. - smoothstep(.002, .002 + max(px, .0008), abs(sin(a * 4.)) * r * .25);
    float wire = mix(max(ring, spoke), .2, smoothstep(.006, .016, px));
    fan = mix(fan, vec3(.5, .5, .48), max(wire * .8, 1. - smoothstep(R * .2, R * .2 + px, r)));
    diffuseColor.rgb = mix(fan, vec3(.74, .74, .71) * mix(.62, 1., smoothstep(R * .95, R, r)), smoothstep(R * .93 - px, R * .93, r));
  } }`);
  };
  m.customProgramCacheKey = () => 'box-surface-1';
  return m;
}
