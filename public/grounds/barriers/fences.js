// Open fences that follow the slope: steel pickets, welded mesh, chain link, wire between the posts of a field, wood, and the steel beam beside a road.
// From afar posts and rails, near by also what is between them: every bar is a narrow strip seen from both sides.
// ESTIMATED: colours, bars and spacing (posts of a mesh fence are usually 2 m apart, the pickets of a fence 10 to 15 cm; they are drawn wider apart so that a
// piece keeps to its triangles). Arms with barbed wire are not drawn.
import { hash, tint } from '../../nature/kit.js';
import { beam } from '../../countryside/roadside/beams.js';
import { spans, strip } from './lay.js';

const UP = [0, 1, 0];
const ALONG = [1, 0, 0];
const BARS = 170; // pickets or wires of a piece
const GREEN = [.16, .36, .24];
const ZINC = [.64, .66, .67];
const PAINT = [[.86, .87, .86], [.2, .36, .28], [.3, .31, .33], [.5, .36, .24]];
const TIMBER = [[.45, .33, .22], [.5, .39, .28]];
const CONCRETE = [.62, .61, .58];

// posts: metres between two from afar, thick: of a post, rails: heights as shares of the fence, fill: what is between them
const FORMS = {
  picket: { posts: 4, thick: .05, rails: [.12, .94], rail: .022, fill: 'pickets', gap: .16, colour: s => PAINT[s.look % 4] },
  low: { posts: 4, thick: .04, rails: [.15, .92], rail: .02, fill: 'pickets', gap: .18, colour: s => PAINT[s.look % 3] },
  mesh: { posts: 4, thick: .035, rails: [.05, .97], rail: .016, fill: 'mesh', gap: .3, colour: () => GREEN },
  chain: { posts: 4, thick: .035, rails: [.03, .98], rail: .018, fill: 'chain', gap: .45, colour: s => (s.look % 3 ? ZINC : GREEN) },
  wire: { posts: 3, thick: .05, rails: [.95], rail: .007, fill: 'strands', gap: 0, colour: s => (s.look % 2 ? ZINC : CONCRETE) },
};

const FILL = {
  pickets(near, q, y, high, n, colour) {
    for (let i = 0; i < n; i++) {
      const x = q.long * (i + .5) / n;
      strip(near, [x, y(x) + high * .04, 0], [x, y(x) + high, 0], .012, ALONG, colour);
    }
  },
  mesh(near, q, y, high, n, colour) {
    for (let i = 1; i < n; i++) {
      const x = q.long * i / n;
      strip(near, [x, y(x) + high * .05, 0], [x, y(x) + high * .97, 0], .005, ALONG, colour);
    }
    for (const h of [.28, .51, .74]) strip(near, [0, y(0) + high * h, 0], [q.long, y(q.long) + high * h, 0], .008, UP, colour);
  },
  chain(near, q, y, high, n, colour) {
    // wires at half a right angle both ways, cut at the ends of the span
    const [low, top] = [high * .03, high * .98];
    const tall = top - low;
    const m = Math.max(1, Math.ceil(n / 2));
    const step = (q.long + tall) / m;
    for (let i = 0; i < m; i++) {
      const at = (i + .5) * step - tall;
      const [t0, t1] = [Math.max(0, -at), Math.min(tall, q.long - at)];
      if (t1 - t0 < .1) continue;
      for (const turned of [false, true]) {
        const place = t => {
          const x = turned ? q.long - at - t : at + t;
          return [x, y(x) + low + t, 0];
        };
        strip(near, place(t0), place(t1), .006, ALONG, colour);
      }
    }
  },
  strands(near, q, y, high, n, colour) {
    for (const h of [.25, .48, .72]) strip(near, [0, y(0) + high * h, 0], [q.long, y(q.long) + high * h, 0], .006, UP, colour);
  },
};

function* open(site, env, { far, near }) {
  const form = FORMS[site.name];
  const { high } = site;
  const colour = form.colour(site);
  const thick = form.thick * Math.max(1, high / 3);
  const all = spans(site, env, form.posts);
  const total = all.reduce((s, q) => s + q.long, 0);
  const bars = Math.min(BARS, form.gap ? total / form.gap : 0);
  const post = (S, p) => S.at(p.x, p.y, p.z, 0).bar([0, -.15, 0], [0, high + .04, 0], thick, thick, 4, tint(colour, .92), S === near ? 1 : 0);
  let last = null;
  for (const q of all) {
    if (!last || last.x !== q.a.x || last.z !== q.a.z) post(far, q.a);
    post(far, q.b);
    last = q.b;
    for (const S of [far, near]) S.at(q.a.x, q.a.y, q.a.z, q.yaw);
    const y = x => (q.b.y - q.a.y) * x / q.long;
    for (const h of form.rails) strip(far, [0, y(0) + high * h, 0], [q.long, y(q.long) + high * h, 0], form.rail, UP, colour);
    FILL[form.fill](near, q, y, high, Math.max(1, Math.floor(bars * q.long / total)), site.name === 'wire' ? ZINC : colour);
    if (q.long > 2.4 && form.posts > 3) post(near, { x: (q.a.x + q.b.x) / 2, z: (q.a.z + q.b.z) / 2, y: env.H((q.a.x + q.b.x) / 2, (q.a.z + q.b.z) / 2) });
    yield;
  }
}

function* wood(site, env, { far, near }) {
  const colour = TIMBER[site.look % 2];
  const { high } = site;
  for (const [i, q] of spans(site, env, 2.6).entries()) {
    for (const S of [far, near]) S.at(q.a.x, q.a.y, q.a.z, q.yaw);
    const rise = q.b.y - q.a.y;
    far.box(0, -.2, 0, .12, high + .2, .12, tint(colour, .85 + .2 * hash(i, site.look, 3)));
    strip(far, [0, high * .9, 0], [q.long, rise + high * .9, 0], .06, UP, colour);
    strip(far, [0, high * .5, 0], [q.long, rise + high * .5, 0], .06, UP, colour);
    strip(near, [0, high * .96, 0], [q.long, rise + high * .96, 0], .05, [0, 0, 1], tint(colour, 1.1));
    yield;
  }
  const [x, z] = site.points.at(-1);
  far.at(x, env.H(x, z), z, 0).box(0, -.2, 0, .12, high + .2, .12, colour);
}

const BEAM = { low: .41, high: .3, thick: .06 }; // metres below the top of the rail: its lower and upper edge

/** Steel beam with two ridges on posts, as public/countryside/roadside/bend.js has beside bends */
function* rail(site, env, { far, near }) {
  const all = spans(site, env, 4);
  const at = (p, l = 0) => [p.x, p.y + l, p.z];
  for (const q of all) {
    for (const S of [far, near]) S.at(0, 0, 0);
    beam(far, at(q.a), at(q.b), { low: site.high - BEAM.low + .1, high: site.high, thick: BEAM.thick }, ZINC, [true, true]);
    beam(near, at(q.a), at(q.b), { low: site.high - BEAM.high + .1, high: site.high - BEAM.high + .17, thick: .12 }, tint(ZINC, 1.1), [true, true]);
    for (const p of q === all.at(-1) ? [q.a, q.b] : [q.a]) far.at(p.x, p.y, p.z, q.yaw).bar([0, -.2, 0], [0, site.high - .06, 0], .055, .055, 4, tint(ZINC, .85));
    yield;
  }
}

export const FENCES = { picket: open, low: open, mesh: open, chain: open, wire: open, wood, rail };
