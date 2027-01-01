// A crane and a goose from one mesh: the same corners in six places, for a crane and a goose that stand, feed and fly. The shader goes between them and paints by zone.
// Lengths in metres for a hooded crane (about 1 m tall) and a bean goose (about 0.85 m long). Head towards +z.
import { GOOSE } from './winter-birds-plan.js';

export const POSES = ['stand', 'feed', 'fly'];
export const [BODY, BELLY, NECK, HEAD_ZONE, CROWN, BILL, LEG, TAIL, WING, TIP] = Array.from({ length: 10 }, (_, k) => k);

const CRANE_SIZE = {
  rings: [[-.34, .02], [-.2, .115], [.02, .15], [.2, .1], [.3, .045]], legs: .5, hip: [.07, 0], tail: [-.42, .2], wing: 1, neck: .038, head: .05, bill: .11,
  spine: { stand: [[.27, .72], [.36, .86], [.32, .99], [.36, 1.08]], feed: [[.27, .6], [.42, .5], [.5, .28], [.56, .12]], fly: [[.3, .66], [.45, .67], [.6, .68], [.72, .69]] },
  back: { stand: .62, feed: .58, fly: .66 },
};
const GOOSE_SIZE = {
  rings: [[-.34, .02], [-.2, .1], [.0, .135], [.17, .1], [.25, .05]], legs: .17, hip: [.06, .02], tail: [-.42, .02], wing: .78, neck: .036, head: .045, bill: .06,
  spine: { stand: [[.22, .34], [.27, .45], [.28, .55], [.31, .62]], feed: [[.22, .28], [.33, .2], [.38, .1], [.42, .05]], fly: [[.26, .66], [.34, .67], [.42, .68], [.5, .69]] },
  back: { stand: .29, feed: .28, fly: .66 },
};

/** Corners of one bird: { P: corners, Z: zones, W: weights of the wing beat, 0 on the body to 1 at the tip } */
function draw(size, pose) {
  const P = [];
  const Z = [];
  const W = [];
  const tri = (a, b, c, zone, beat = [0, 0, 0]) => {
    P.push(...a, ...b, ...c);
    Z.push(zone, zone, zone);
    W.push(...beat);
  };
  const quad = (a, b, c, d, zone, beat = [0, 0, 0, 0]) => {
    tri(a, b, c, zone, [beat[0], beat[1], beat[2]]);
    tri(a, c, d, zone, [beat[0], beat[2], beat[3]]);
  };
  /** Rings [x, y, z, half width, half height] joined by n sides */
  function tube(rings, n, zoneOf) {
    const at = ([x, y, z, w, h], k) => [x + Math.sin(k / n * 2 * Math.PI) * w, y + Math.cos(k / n * 2 * Math.PI) * h, z];
    for (let r = 0; r + 1 < rings.length; r++) {
      for (let k = 0; k < n; k++) quad(at(rings[r], k), at(rings[r], k + 1), at(rings[r + 1], k + 1), at(rings[r + 1], k), zoneOf(r, (k + .5) / n));
    }
  }
  const back = size.back[pose];
  const lean = pose === 'feed' ? -.18 : pose === 'stand' ? .12 : 0;
  tube(size.rings.map(([z, r]) => [0, back + z * lean, z, r, r * 1.08]), 6, (r, a) => (a > .3 && a < .7 ? BELLY : BODY));
  // neck and head
  const S = size.spine[pose];
  tube(S.map(([z, y], k) => [0, y, z, size.neck * (1.3 - .2 * k), size.neck * (1.3 - .2 * k)]), 4, () => NECK);
  const [hz, hy] = S[3];
  const [pz, py] = S[2];
  const l = Math.hypot(hz - pz, hy - py);
  // the bill points forward when it stands, down when it feeds
  const dir = pose === 'feed' ? [(hz - pz) / l, (hy - py) / l] : [1, pose === 'fly' ? 0 : -.12];
  const along = (t, w, h) => [0, hy + dir[1] * t, hz + dir[0] * t, w, h];
  const r = size.head;
  tube([along(-r * .7, r * .5, r * .6), along(r * .2, r * .8, r), along(r * 1.3, r * .35, r * .4)], 4, (_, a) => (a < .25 || a > .75 ? CROWN : HEAD_ZONE));
  const tip = [0, hy + dir[1] * (r * 1.2 + size.bill), hz + dir[0] * (r * 1.2 + size.bill)];
  const root = [0, hy + dir[1] * r * 1.1, hz + dir[0] * r * 1.1];
  const q = r * .32;
  tri([-q, root[1], root[2]], [q, root[1], root[2]], tip, BILL);
  tri([0, root[1] + q, root[2] - q * dir[1]], [0, root[1] - q, root[2] + q * dir[1]], tip, BILL);
  // legs: thigh and shank, thin blades across each other. They trail behind in the air
  for (const side of [-1, 1]) {
    const x = side * size.hip[0];
    const hip = [x, back - .08, size.hip[1]];
    const knee = pose === 'fly' ? [x * .5, back - .05, -.3] : [x, size.legs * .52, -.03];
    const foot = pose === 'fly' ? [x * .4, back - .04, -.3 - size.legs * .55] : [x, 0, .02 + side * .03];
    const b = .011;
    for (const [u, v] of [[hip, knee], [knee, foot]]) {
      quad([u[0] - b, u[1], u[2]], [u[0] + b, u[1], u[2]], [v[0] + b, v[1], v[2]], [v[0] - b, v[1], v[2]], LEG);
      quad([u[0], u[1], u[2] - b], [u[0], u[1], u[2] + b], [v[0], v[1], v[2] + b], [v[0], v[1], v[2] - b], LEG);
    }
  }
  // the long inner feathers that hang over the tail of a crane
  const [tz, drop] = size.tail;
  const low = pose === 'fly' ? back : back - drop;
  for (const side of [-1, 1]) {
    quad([side * .02, back + .1, -.1], [side * .1, back + .02, -.14], [side * .06, low - .02, tz - .02], [0, low + .05, tz], TAIL);
  }
  // wings: shoulder, wrist, tip. Folded they lie flat against the flank
  for (const side of [-1, 1]) {
    const open = pose === 'fly' ? size.wing : 0;
    const X = d => side * (.1 + d * open);
    const y = back + .08;
    const lie = pose === 'fly' ? 1 : .55;
    quad([X(0), y, .16 * lie], [X(.5), y, .22 * lie], [X(.48), y - .01, -.14 * lie], [X(0), y - .01, -.18 * lie], WING, [0, .45, .45, 0]);
    quad([X(.5), y, .22 * lie], [X(1.02), y, .02 * lie], [X(.9), y - .01, -.12 * lie], [X(.48), y - .01, -.14 * lie], TIP, [.45, 1, 1, .45]);
  }
  return { P, Z, W };
}

/** All six places: { crane: { stand, feed, fly }, goose: {...}, zone, beat, triangles } */
export function shapes() {
  const all = {};
  let first = null;
  for (const [name, size] of [['crane', CRANE_SIZE], ['goose', GOOSE_SIZE]]) {
    all[name] = {};
    for (const pose of POSES) {
      const d = draw(size, pose);
      first ||= d;
      all[name][pose] = d.P;
    }
  }
  return { ...all, zone: first.Z, beat: first.W, triangles: first.Z.length / 3 };
}

// Colours by zone for hooded, red-crowned and white-naped cranes and the bean goose, linear light
const PLUMAGE = [
  [[.14, .145, .15], [.10, .105, .11], [.72, .71, .66], [.72, .71, .66], [.10, .04, .035], [.36, .35, .28], [.03, .03, .032], [.075, .078, .082], [.13, .135, .14], [.03, .03, .032]],
  [[.76, .75, .70], [.66, .65, .60], [.025, .025, .03], [.74, .73, .68], [.52, .03, .02], [.27, .28, .21], [.03, .03, .032], [.03, .03, .033], [.76, .75, .70], [.74, .73, .68]],
  [[.22, .24, .26], [.13, .14, .155], [.66, .65, .60], [.66, .65, .60], [.62, .60, .55], [.40, .39, .24], [.42, .17, .15], [.42, .43, .43], [.28, .30, .32], [.05, .05, .055]],
  [[.115, .085, .06], [.27, .235, .19], [.10, .068, .045], [.075, .05, .034], [.065, .043, .03], [.16, .075, .02], [.52, .19, .035], [.40, .38, .35], [.12, .092, .068], [.045, .037, .032]],
];
export const palette = () => new Float32Array(PLUMAGE.flat(2));

export const HEAD = `
attribute vec3 aCraneFeed; attribute vec3 aCraneFly; attribute vec3 aGoose; attribute vec3 aGooseFeed; attribute vec3 aGooseFly; attribute vec2 aZone;
attribute vec4 aLife; // kind, head down, wings open, beat or step
uniform vec3 uFbPal[40]; varying vec3 vFbCol;
`;
export const PLACE = `
vec3 transformed;
{
  bool goose = aLife.x > ${GOOSE - .5};
  vec3 up = goose ? aGoose : position, feed = goose ? aGooseFeed : aCraneFeed, fly = goose ? aGooseFly : aCraneFly;
  transformed = mix(mix(up, feed, aLife.y), fly, aLife.z);
  float beat = sin(aLife.w * 6.2832) * aLife.z; transformed.y += (.34 * beat + .05) * aZone.y * aZone.y * 1.1; transformed.x *= 1. - .1 * aZone.y * beat * beat;
  if (aZone.x > ${LEG - .5} && aZone.x < ${LEG + .5} && aLife.z < .1) transformed.z += (position.x > 0. ? 1. : -1.) * .11 * sin(aLife.w * 6.2832) * max(0., 1. - position.y * 2.);
  vFbCol = uFbPal[int(aLife.x + .5) * 10 + int(aZone.x + .5)];
}
`;
