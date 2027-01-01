// Shapes of the animals of the flats, one unit long, looking along +z, and the mouth of a burrow. All three animals sit in one mesh: the shader shows the parts of a kind.
//   aPart: x 0 crabs and 1 mudskipper and 2 the big claw of a fiddler crab, y how far the part swings with a step, z its phase
import { CRAB, FIDDLER, SKIPPER } from './mud-life-plan.js';

/** Collects triangles with a colour and a part */
function pile() {
  const P = [];
  const C = [];
  const A = [];
  const tri = (pts, colour, part) => pts.forEach(p => { P.push(...p); C.push(...colour); A.push(...part); });
  return {
    P, C, A, tri,
    /** A closed ring of points raised to a top point and closed below: a shell */
    shell(ring, top, colour, under, part) {
      ring.forEach((a, k) => {
        const b = ring[(k + 1) % ring.length];
        tri([a, b, top], colour, part);
        tri([b, a, [top[0], a[1] - .06, top[2]]], under, part);
      });
    },
    /** A flat spike from a to b, seen from both sides and from above */
    spike(a, b, w, colour, part) {
      tri([[a[0], a[1], a[2] - w], [a[0], a[1], a[2] + w], b], colour, part);
      tri([[a[0], a[1], a[2] + w], [a[0], a[1], a[2] - w], b], colour, part);
    },
  };
}
export function animals() {
  const S = pile();
  // ---- crab: x is its width, 1 wide and .65 long ----
  const brown = [.105, .088, .058];
  const olive = [.075, .072, .05];
  const still = [0, 0, 0];
  S.shell([[-.5, .2, .24], [.5, .2, .24], [.42, .2, -.28], [-.42, .2, -.28]].reverse(), [0, .37, -.02], brown, olive, still);
  for (const side of [-1, 1]) {
    for (let k = 0; k < 4; k++) {
      const z = .16 - .13 * k;
      const part = [0, 1, (k * .5 + (side > 0 ? .25 : 0)) % 1];
      const knee = [side * (.74 + .05 * k), .36, z * 1.7];
      S.spike([side * .42, .2, z], knee, .05, olive, part);
      S.tri([[knee[0], knee[1], knee[2] - .035], [knee[0], knee[1], knee[2] + .035], [side * (.95 + .04 * k), 0, z * 2.3]], olive, part);
      S.tri([[knee[0], knee[1], knee[2] + .035], [knee[0], knee[1], knee[2] - .035], [side * (.95 + .04 * k), 0, z * 2.3]], olive, part);
    }
    // small claws in front, eyes on their stalks
    S.spike([side * .36, .18, .25], [side * .16, .1, .5], .07, [.19, .17, .15], still);
    S.spike([side * .2, .28, .22], [side * .24, .52, .27], .03, [.03, .028, .025], still);
  }
  // the one big claw of a male fiddler crab, white and red
  S.spike([.34, .2, .25], [-.32, .34, .56], .13, [.62, .22, .10], [2, 0, 0]);
  S.spike([.1, .26, .4], [-.46, .22, .60], .08, [.70, .66, .58], [2, 0, 0]);

  // ---- mudskipper: length 1 along z ----
  const skin = [.085, .092, .082];
  const belly = [.17, .17, .145];
  const rings = [[.5, .02, .1], [.36, .085, .13], [.12, .075, .12], [-.2, .05, .10], [-.5, .008, .09]];
  for (let k = 0; k + 1 < rings.length; k++) {
    const [z0, r0, y0] = rings[k];
    const [z1, r1, y1] = rings[k + 1];
    const swing = q => [1, q < -.1 ? 1 : 0, q];
    for (let e = 0; e < 5; e++) {
      const [a, b] = [e, e + 1].map(q => q / 5 * 2 * Math.PI);
      const at = (z, r, y, t) => [Math.sin(t) * r, y + Math.cos(t) * r, z];
      const colour = Math.cos((a + b) / 2) < -.3 ? belly : skin;
      S.tri([at(z0, r0, y0, a), at(z1, r1, y1, a), at(z1, r1, y1, b)], colour, swing(z1));
      S.tri([at(z0, r0, y0, a), at(z1, r1, y1, b), at(z0, r0, y0, b)], colour, swing(z1));
    }
  }
  for (const side of [-1, 1]) {
    S.spike([side * .06, .09, .2], [side * .2, .01, .08], .05, belly, [1, 0, 0]);
    S.tri([[side * .05, .2, .38], [side * .02, .2, .31], [side * .035, .265, .345]], [.02, .02, .02], [1, 0, 0]);
    S.tri([[side * .02, .2, .31], [side * .05, .2, .38], [side * .035, .265, .345]], [.02, .02, .02], [1, 0, 0]);
  }
  // fins on the back, spotted blue in the season
  for (const [z0, z1, h] of [[.18, .02, .24], [-.04, -.36, .13]]) {
    S.tri([[0, .18, z0], [0, .15, z1], [0, .18 + h, (z0 + z1) / 2]], [.075, .12, .17], [1, 0, 0]);
    S.tri([[0, .15, z1], [0, .18, z0], [0, .18 + h, (z0 + z1) / 2]], [.075, .12, .17], [1, 0, 0]);
  }
  return S;
}

export const HEAD = `
attribute vec3 aPart; attribute vec4 aLife; // kind, way it has gone in body lengths, wave of the claw, how far it is out of the burrow
`;
export const MOVE = `
vec3 transformed = position;
{
  float kind = aLife.x; bool shown = kind > ${SKIPPER - .5} ? abs(aPart.x - 1.) < .1 : aPart.x < .1 || (aPart.x > 1.5 && kind > ${CRAB + .5} && kind < ${FIDDLER + .5} && aLife.z >= 0.);
  if (!shown) transformed = vec3(0.);
  else if (kind > ${SKIPPER - .5}) { transformed.x += aPart.y * .10 * sin(aLife.y * 9. + position.z * 7.) * smoothstep(0., -.5, position.z); }
  else { transformed.z += aPart.y * .09 * sin((aLife.y * 1.4 + aPart.z) * 6.2832) * abs(position.x); if (aPart.x > 1.5) { transformed.y += .32 * max(aLife.z, 0.); transformed.x -= .2 * max(aLife.z, 0.) * step(position.x, 0.); } }
  transformed.y -= (1. - aLife.w) * .8;
}
`;
/** A burrow: a dark mouth with thrown out mud on one side and pellets around it. vMh: -1 to 1 */
export const HOLE = `
varying vec2 vMh; varying vec2 vMhK;
float mhH(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void mhPaint(inout vec4 c) {
  float d = length(vMh * vec2(1., 1.25)), mouth = 1. - smoothstep(.13, .19, d), rim = (1. - smoothstep(.2, .5, length(vMh - vec2(.16, .1)))) * (1. - mouth);
  vec2 g = vMh * 7.5 + vMhK.x * 40., i = floor(g), f = fract(g) - .5; float h = mhH(i), pellet = (1. - smoothstep(.16, .26, length(f - (vec2(mhH(i + 7.), h) - .5) * .4))) * step(.55, h) * (1. - smoothstep(.55, 1., d)) * step(.25, d);
  c.rgb = mix(mix(vec3(.075, .068, .055), vec3(.135, .122, .098), pellet), vec3(.008, .007, .006), mouth); c.a = max(mouth, max(rim * .55, pellet * .8)) * vMhK.y;
}
`;
