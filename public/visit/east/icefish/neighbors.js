// The day and night sessions share one cast. Use the field's own skinned
// mesh for the stool, the jigging arm, the line and a glance at the catch.
import { visitor, outfit, SKIN, HAIR } from '../people.js';
import { STOOL, line } from './tackle.js';

const { cos, sin, atan2, min, max, hypot, PI } = Math;
const SIDE = .16, REACH = .80;
const ARM = 1, LINE = 2, HEAD = 3;

export function spot(h, i, field, water) {
  const sit = i % 5 !== 2, yaw = i * 2.1 + PI + (sit ? 0 : .2 * sin(i * 3));
  const s = sin(yaw), c = cos(yaw), back = sit ? REACH : .62;
  // The hole sits in front of the right mitten, not the middle of the knees.
  return { x: field.x + h[0] - s * back + (sit ? c * SIDE : 0),
    z: field.z + h[1] - c * back - (sit ? s * SIDE : 0),
    y: water + field.top, yaw, s, c, spot: h, k: (i * .618) % 1, sit };
}

// Draw and sample the same pale patches, including their rotation. These
// rectangles are only needed while building the skinned mesh.
export function frost(T, b, field) {
  const parts = [];
  for (let i = 0; i < 16; i++) {
    const x = field.hw * 1.7 * ((i * .618) % 1 - .5), z = field.hd * 1.8 * ((i * .381) % 1 - .5);
    const w = 5 + i % 4 * 2, d = 3 + i % 3 * 2;
    T.box(b, i & 1 ? 0xeaf2f5 : 0xc6dbe4, x, field.top + .002, z, w, .006, d, { ry: i });
    parts.push({ x, z, w, d, s: sin(i), c: cos(i), light: i & 1 });
  }
  return parts;
}

// Each hole shares one continuous icy lip with a fan of blue facets.
// A second ring near the centre would add a hairline seam and 1,056
// more triangles to the 96 holes. The line ends at the fan centre.
export function holes(T, b, points, top) {
  const n = 11, pos = [], rgb = [], normals = [];
  for (let k = 0; k < n; k++) {
    normals.push(0,1,0, 0,1,0, 0,1,0);
    rgb.push(.006,.022,.034, .012,.057,.076, .012,.057,.076);
  }
  for (const [x, z] of points) {
    T.skin(b, [[x, top + .011, z, .19, .19, 0xf6fafc], [x, top + .028, z, .1]], n);
    pos.length = 0;
    const edge = k => [x + .1 * sin(2*PI*k/n), top + .028, z + .1 * cos(2*PI*k/n)];
    for (let k = 0; k < n; k++) pos.push(x, top + .014, z, ...edge(k), ...edge(k + 1));
    T.raw(b, pos, normals, rgb);
  }
}

// Run the paper fish along three sagging cables between existing
// pairs of fence posts. No new obstacle on the ice or the entrance.
export function lanterns(T, b, field) {
  const { hw, hd, top } = field, end = hd - .6;
  for (let j = 0; j < 18; j++) {
    const x = -hw + (j + .5) * hw/9;
    const lights = j === 2 || j === 7 || j === 12;
    const height = lights ? 4.65 : .9;
    for (const z of [-end, end]) {
      T.box(b, lights ? 0x445866 : 0xe8792a, x, top + height/2, z, .05, height, .05);
      if (j < 17) T.box(b, 0xe8792a, x + hw/18, top + .8, z, hw/9, .03, .02);
    }
    if (!lights) continue;
    const cable = [];
    T.lit = 1;
    for (let i = 0; i <= 16; i++) {
      const t = i/8 - 1, z = end*t, y = top + height - .05 - .95*(1-t*t);
      cable.push([x, y, z, .016, .016, 0x465160]);
      if (i === 0 || i === 16) continue;
      const color = [0xff9a5a, 0xffe08a, 0x8fd0ff][(j+i)%3];
      T.skin(b, [[x, y-.1, z-.3, .02, .02, 0xffd890], [x, y-.1, z, .07, .14, color],
        [x, y-.1, z+.22, .03, .05], [x, y-.1, z+.36, .02, .1]], 5, false);
    }
    T.lit = 0;
    T.skin(b, cable, 3, false);
  }
}

// T.raw takes linear RGB. A contact patch uses the ice lighting at the
// boots even while the visitors are lit up for the evening session.
function iceUnder(f, parts) {
  const x = f.x + f.s * .17 * f.size, z = f.z + f.c * .17 * f.size;
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i], dx = x - p.x, dz = z - p.z;
    if (Math.abs(dx*p.c - dz*p.s) <= p.w*.5 && Math.abs(dx*p.s + dz*p.c) <= p.d*.5)
      return p.light ? [.823, .888, .913] : [.565, .708, .776];
  }
  return [.694, .807, .855];
}

export function contact(T, f, parts) {
  const { size: a, b } = f;
  const pos = [], rgb = [], norm = [], rim = iceUnder(f, parts), inner = [.27, .38, .44];
  const edge = k => [.42 * cos(k * PI/3), .008, (.17 + .59 * sin(k * PI/3)) * a];
  for (let k = 0; k < 6; k++) {
    pos.push(0, .008, .17 * a, ...edge(k), ...edge(k + 1));
    rgb.push(...inner, ...rim, ...rim);
    norm.push(0,1,0, 0,1,0, 0,1,0);
  }
  T.raw(b, pos, norm, rgb);
}

// Two small tapered eyes follow the front facets of the face. They move
// with the head, so a raised gaze reads from across the hole.
function eyes(T, b, a) {
  for (const s of [-1, 1]) {
    const point = (x, y) => [s*x*a, y*a, (.119 - .65*x - .225*(y-.08))*a];
    const left = point(.021,.094), right = point(.039,.094);
    const pos = [...left, ...point(.03,.106), ...right, ...right, ...point(.03,.082), ...left];
    const norm = [], rgb = [];
    for (let j = 0; j < 6; j++) {
      norm.push(s*.53, .19, .825);
      rgb.push(.026, .018, .019);
    }
    T.raw(b, pos, norm, rgb);
  }
}

export function neighbor(T, b, i, options) {
  if (!options.sit) return visitor(T, b, i, options);
  const { coat, legs, hat, collar, child: a } = outfit(i);
  const knit = hat || (i % 2 ? 0x425c69 : 0x80383a), cuff = i % 3 ? 0x272735 : 0x75462c;
  const scarf = collar === SKIN ? (i % 4 ? 0x294353 : 0xc7b698) : collar;
  const ring = (y, z, w, d, col) => [0, y * a, z * a, w * a, d * a, col];
  // A low tackle box. The torso leans over two bent knees, both boots
  // stay on the ice and the lid stays put through every lift.
  T.box(b, i % 3 ? 0x365b64 : 0x943f38, 0, (STOOL - .032)/2, 0, .34, STOOL - .032, .27);
  T.box(b, 0x202b33, 0, STOOL - .016, 0, .37, .032, .29);
  for (const side of [-1, 1]) {
    const x = side * .148 * a;
    T.skin(b, [[x * .6, STOOL + .095 * a, 0, .081 * a, .084 * a, legs],
      [x, STOOL + .225 * a, .337 * a, .077 * a, .071 * a],
      [x, .064, .39 * a, .056 * a, .052 * a, legs],
      [x, .043, .51 * a, .057 * a, .039, 0x242329],
      [x, .036, .54 * a, .008, .006]], 4, false);
  }
  const coatRing = (...args) => { const r = ring(...args); r[1] += STOOL; return r; };
  T.skin(b, [coatRing(.002, .018, .19, .145, coat), coatRing(.18, .036, .235, .17),
    coatRing(.54, .08, .257, .154), coatRing(.66, .096, .108, .115, scarf)], 7);

  // The left glove rests by the knee. The other sleeve rotates at the
  // elbow with the short rod. Even a small visitor can reach the hole.
  T.skin(b, [[.202*a, STOOL+.571*a, .07*a, .071*a, .064*a, coat],
    [.233*a, STOOL+.337*a, .138*a, .063*a, .067*a],
    [.165*a, STOOL+.34*a, .30*a, .053*a, .048*a],
    [.145*a, STOOL+.32*a, .39*a, .029*a, .032*a, cuff]], 4, false);
  const elbow = STOOL + .341 * a, forward = .134 * a, length = REACH - forward;
  T.skin(b, [[-.195*a, STOOL+.57*a, .073*a, .081*a, .072*a, coat],
    [-SIDE, elbow, forward, .065*a, .065*a]], 5, false);
  T.skin(b + ARM, [[0, 0, -.053*a, .061*a, .056*a, coat],
    [0, 0, .203*a, .055*a, .05*a], [0, 0, .26*a, .051*a, .048*a, cuff],
    [0, 0, .313*a, .026*a, .024*a]], 4, false);
  T.skin(b + ARM, [[0, 0, .17*a, .014, .014, 0xb28352],
    [0, 0, .36*a, .015, .015], [0, 0, length - .06, .006, .006, 0x282d36],
    [0, 0, length, .004, .004, 0xdf4c24]], 3, false);
  line(T, b + LINE);
  T.skin(b + HEAD, [ring(-.018, .013, .047, .054, SKIN), ring(.08, .021, .084, .096),
    ring(.174, 0, .088, .095)], 6);
  T.skin(b + HEAD, [ring(.069, -.048, .098, .076, HAIR), ring(.145, -.004, .107, .118),
    ring(.19, -.012, .111, .119, knit), ring(.239, -.023, .087, .09),
    ring(.27, -.036, 0, 0)], 6);
  eyes(T, b + HEAD, a);
  return { bones: 4, pose, elbow, forward, length, size: a };
}

function pose(R, b, f, t, mood) {
  const phase = t * (3.7 + 2.4 * f.k) + f.k * 31;
  const jig = .5 - .5 * cos(phase), a = f.size;
  // Dip and lift the lure by about a hand span. The tip moves on an arc.
  // Stretch the last segment from that tip to the same hole in the ice.
  const pitch = .055 - .28 * jig * jig, shift = (cos(pitch) - 1) * f.length;
  const high = f.elbow - sin(pitch) * f.length, drop = high - .014;
  const [x, z] = f.spot;
  R.body(b, f.x, f.y, f.z, f.yaw);
  R.limb(b + ARM, -SIDE, f.elbow, f.forward, pitch);
  R.put(b + LINE, x + f.s * shift, f.y + high, z + f.c * shift, f.yaw, atan2(shift, drop), 0, hypot(shift, drop));

  // Only nearby anglers glance up, with a small stagger. Nobody flings
  // their rod over their shoulder to applaud.
  const lookDown = a < 1 ? .47 - .14*jig : .57 - .16*jig;
  let turn = -.21, interest = 0;
  if (mood.catchAt) {
    const dx = mood.catchAt[0] - f.x, dz = mood.catchAt[1] - f.z;
    if (dx*dx + dz*dz < 49) {
      const u = (1 - mood.cheer - .19 * f.k) / .8;
      if (u > 0 && u < 1) {
        interest = sin(u * PI);
        const angle = atan2(dx*f.c - dz*f.s, dx*f.s + dz*f.c);
        turn += (max(-1, min(1, angle)) - turn) * interest;
      }
    }
  }
  R.limb(b + HEAD, 0, STOOL + .642*a, .105*a, lookDown + (.13 - lookDown)*interest, 0, turn);
}
