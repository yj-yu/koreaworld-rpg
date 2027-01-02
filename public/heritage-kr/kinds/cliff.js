// Images cut into living rock (maae). The crag grows out of the slope with its worked face down hill; the figure stands out from the face in low
// relief, or is only drawn in it with cut lines, as most of the very large ones are. Documented: the name (pose, number of figures) and the heights
// in FAMOUS, rounded after the descriptions of the Korea Heritage Service; where the open ground does not allow the true width the figure is made
// smaller. Typical: a head cut deeper than the body, a halo line round it, a lotus under the feet. Estimated: every other size and the rock.
import { hash, mix, tint } from '../../nature/kit.js';
import { DARK, GRANITE, PALE } from '../stone.js';
import { pen } from '../parts/skin.js';
import { figure } from '../parts/figure.js';
import { anyHat, hat, head } from '../parts/head.js';
import { arc, circle, patch, ribbon, script } from '../parts/line.js';
import { boulder, crag, stone } from '../parts/crag.js';
import { groupOf, mudraOf, poseOf, topOf } from '../parts/image-name.js';
const { max, min } = Math;

const FAMOUS = [[/덕주사/, 13], [/용미리/, 14], [/동불암/, 15], [/영월암/, 9.6], [/소래산/, 12], [/월출산/, 7], [/금오산 마애여래입상/, 5.5], [/황상동/, 7.3], [/북미륵암/, 4.8], [/신계리마애여래입상/, 2.2], [/법주사 마애/, 5], [/미타사/, 4.1], [/자장암/, 4], [/도명산/, 9], [/태화4년/, 3]];
const LINED = /(선각|덕주사|동불암|소래산|도명산|암각|영월암)/;
const HALF = 3.5; // half width of the largest crag that the open ground of kinds.js allows

export const foot = () => [6.4, 4];

/** Everything decided about a relief before it is drawn. form: 'relief', 'lined', 'triad', 'pair', 'group', 'faces', 'head', 'letters', 'bell', 'hats'. */
export function plan(name = '', seed = 1) {
  const q = i => hash(seed, i, 150), group = groupOf(name), known = FAMOUS.find(([r]) => r.test(name));
  const pose = poseOf(name) || (q(1) < .5 ? 'standing' : 'seated');
  const form = /마애(중수)?비$|중수비/.test(name) ? 'letters' : /마애종/.test(name) ? 'bell' : /용미리/.test(name) ? 'hats' : group !== 'one' ? group : LINED.test(name) || q(2) < .16 ? 'lined' : 'relief';
  const wide = { standing: .4, seated: .92, banga: .75 }[pose];
  const height = min(known ? known[1] : pose === 'standing' ? 2 + 2.2 * q(3) : 1.5 + 1.5 * q(3), (HALF * 1.55) / wide);
  return {
    form, pose, height, wide, top: topOf(name, seed), mudra: mudraOf(name, pose, seed), age: .3 + .65 * q(4), halo: q(5) < .7,
    count: /칠불/.test(name) ? 7 : 5, hat: form === 'hats' || (pose === 'standing' && !known && q(6) < .12) ? anyHat(seed) : null, lean: .03 + .1 * q(7), ledge: q(8) < .3, col: [GRANITE, PALE, mix(GRANITE, DARK, .5)][q(9) * 3 | 0],
  };
}

const CUT = c => tint(c, .6);

/** Relief of one figure whose foot is at y on the face. */
function relief(C, p, x, y, h, seed, o = {}) {
  const place = { x, y, z: C.plane(y) - h * .015, k: h, flat: o.flat ?? .5, lean: C.lean, cut: true }, pose = o.pose || p.pose, small = !!o.small;
  const f = figure(pen(C.far, place), pen(C.near, place), { pose, top: p.top, mudra: p.mudra, col: tint(p.col, 1.07), seed, worn: p.age, sides: small ? 7 : 10, folds: small ? 3 : 6, detail: !small || p.age < .75, ...o });
  const line = pen(C.near, { x, y, z: C.plane(y), k: h, lean: C.lean }), c = CUT(p.col), mid = f.crown - f.headHalf;
  if (p.halo && !small) for (const r of [1.75, 2.15]) ribbon(line, circle(0, mid, f.headHalf * r, 14), .014, c, { closed: true, z: .025 });
  else if (p.halo) ribbon(line, circle(0, mid, f.headHalf * 1.9, 10), .018, c, { closed: true, z: .025 });
  if (!o.light || o.detail) petals(line, pose === 'standing' ? .17 : .42, small ? 5 : 7, c);
}

/** Row of lotus petals under a figure, as cut lines. */
function petals(P, half, n, col) {
  const w = half * 2 / n;
  for (let i = 0; i < n; i++) { const x = -half + w * (i + .5); ribbon(P, [[x - w * .46, 0], [x - w * .4, -.045], [x, -.085], [x + w * .4, -.045], [x + w * .46, 0]], .01, col, { z: .025 }); }
}

// A large figure drawn with lines, the head alone in relief.
function lined(C, p, y, h) {
  const c = CUT(p.col), P = pen(C.far, { y, z: C.plane(y), k: h, lean: C.lean }), z = .012, sits = p.pose !== 'standing', share = sits ? .24 : .17, chin = 1 - share * 1.25;
  const put = (pts, w = .012, closed = false) => ribbon(P, pts, w, c, { z, closed });
  const place = { y: y + chin * h, z: C.plane(y + chin * h) - h * .01, k: share * h, flat: .55, lean: C.lean, cut: true };
  head(pen(C.far, place), pen(C.near, place), { col: tint(p.col, 1.07), seed: C.seed, top: p.top, worn: .4, sides: 10 });
  const s = chin - .02, w = sits ? .27 : .165;
  for (const e of [-1, 1]) {
    put([[e * .06, s + .02], [e * w * .8, s - .02], [e * w, s - .1], [e * (sits ? .32 : .2), s - .3], [e * (sits ? .3 : .19), sits ? .24 : .36]]);
    if (sits) put([[e * .3, .26], [e * .43, .14], [e * .4, .03], [e * .1, .02]]);
    else put([[e * .14, .36], [e * .135, .1], [e * .15, .02], [0, .012]]);
  }
  if (sits) { put(arc(.05, .06, .33, .1, -1.4, 1.2, 6)); put([[-.24, .4], [-.27, .24], [-.26, .13]], .03); put([[.25, .34], [.05, .26], [-.05, .27]], .03); }
  else { put([[-.17, s - .27], [-.08, s - .2], [-.03, s - .1]], .02); put([[.17, s - .3], [.07, s - .28], [-.03, s - .24]], .02); for (const e of [-1, 1]) put(arc(e * .06, .0, .045, .02, -1.5, 1.5, 3)); }
  const low = sits ? .3 : .08, n = sits ? 4 : 7;
  for (let i = 0; i < n; i++) put(arc(0, s - .06 - (s - .12 - low) * i / n, w * (sits ? .62 : .68), -.07, -1.5, 1.5, 6), .008);
  const mid = chin + share * .5;
  for (const r of [.72, .9]) put(circle(0, mid, share * r, 16), .01, true);
  petals(P, sits ? .42 : .2, 7, c);
}

/** Bell with a monk who strikes it: the relief of Seoksu-dong. */
function bell(C, p, y) {
  const P = pen(C.near, { y, z: C.plane(y), lean: C.lean }), c = CUT(p.col), body = tint(p.col, 1.1);
  const side = [[.48, 0], [.5, .1], [.47, .5], [.38, .85], [.2, 1.02]], all = [...side, ...side.map(([x, v]) => [-x, v]).reverse()];
  patch(P, all.map(([x, v]) => [x + .35, v]), body, .03); ribbon(P, all.map(([x, v]) => [x + .35, v]), .03, c, { z: .04, closed: true });
  for (const v of [.12, .8]) ribbon(P, [[-.1, v], [.8, v]], .025, c, { z: .045 });
  ribbon(P, circle(.35, .4, .1, 10), .02, c, { closed: true, z: .045 });
  ribbon(P, [[.25, 1.02], [.28, 1.2], [.42, 1.2], [.45, 1.02]], .04, c, { z: .04 });
  ribbon(P, [[-.35, 1.35], [1.05, 1.35], [1.05, -.05]], .05, c, { z: .04 });
  relief(C, { ...p, halo: false }, -.75, y - .05, 1.25, C.seed, { pose: 'standing', top: 'bald', mudra: 'breast', small: true });
  ribbon(P, [[-.62, .72], [-.1, .62]], .05, c, { z: .16 });
}

/** Two heads with flat hats set on the top of the rock, whose own face is the body: the pair of Yongmi-ri. */
function hats(C, p, y, h) {
  const k = h * .15, c = CUT(p.col);
  for (const e of [-1, 1]) {
    const x = e * 1.25, top = h * (e > 0 ? .97 : 1) + .25, z = C.plane(top) - .85, place = { x, y: top + k * .2, z, k };
    stone(C.far, [[h * .82, 1.2, .8, x, z], [h * .93, 1.15, .8, x, z], [top, .7, .5, x, z]], { n: 9, rough: .08, seed: C.seed + e, col: p.col, moss: 0 });
    head(pen(C.far, place), pen(C.near, place), { col: p.col, seed: C.seed + e, top: 'hat', worn: .4, sides: 10 });
    hat(pen(C.far, { x, z }), top + k * 1.18, k * .8, e < 0 ? 'round' : 'square', p.col, C.seed + e);
    const P = pen(C.far, { x, y, z: C.plane(y), k: h - y, lean: C.lean });
    for (let i = 0; i < 6; i++) ribbon(P, arc(0, .82 - i * .13, .085, -.06, -1.5, 1.5, 5), .008, c, { z: .006 });
    for (const s of [-1, 1]) ribbon(P, [[s * .05, .97], [s * .1, .9], [s * .105, .6], [s * .1, .05]], .009, c, { z: .006 });
    ribbon(P, [[-.09, .66], [0, .72], [.07, .7]], .016, c, { z: .008 });
  }
}

function many(C, p, y, h) {
  const n = p.count, k = min(1.35, h * .62);
  for (let i = 0; i < n; i++) {
    const main = i === (n >> 1), x = (i - (n - 1) / 2) * (4.4 / n), up = main ? 0 : .28 * hash(C.seed, i, 160), sits = main || hash(C.seed, i, 161) < .3;
    relief(C, p, x, y + up, k * (main ? 1.25 : sits ? .62 : .95), C.seed + i, { pose: sits ? 'seated' : 'standing', top: i % 2 ? 'crown' : 'knot', mudra: i % 2 ? 'breast' : 'earth', small: true, light: true, sides: n > 5 ? 5 : 6, detail: main && n <= 5 }); // seven figures keep within the far budget on a steep face
  }
}

function threesome(C, p, y, h) {
  const k = min(h, p.pose === 'standing' ? 3.6 : 2.4), gap = k * (p.pose === 'standing' ? .42 : .62);
  relief(C, p, 0, y, k, C.seed);
  for (const e of [-1, 1]) relief(C, p, e * gap, y - .02, k * .78, C.seed + e, { pose: 'standing', top: 'crown', mudra: 'breast', small: true });
}

function draw(C, p, y, h) {
  if (p.form === 'lined') return lined(C, p, y, h);
  if (p.form === 'triad') return threesome(C, p, y, h);
  if (p.form === 'group' || p.form === 'faces') return many(C, p, y, h);
  if (p.form === 'bell') return bell(C, p, y);
  if (p.form === 'hats') return hats(C, p, y, C.h);
  if (p.form === 'pair') { for (const e of [-1, 1]) relief(C, p, e * h * p.wide * .54, y, h, C.seed + e, { small: true }); return null; }
  if (p.form === 'letters') { const P = pen(C.near, { y, z: C.plane(y), lean: C.lean }); return script(P, 0, h, 6, 8, h / 9.2, CUT(p.col), C.seed); }
  if (p.form === 'head') { const place = { y: y + .3, z: C.plane(y + .3), k: h * .42, flat: .7, lean: C.lean, cut: true }; return void head(pen(C.far, place), pen(C.near, place), { col: tint(p.col, 1.07), seed: C.seed, top: p.top, worn: p.age, sides: 12 }); }
  return relief(C, p, 0, y, h, C.seed);
}

export function* make({ far, near, out, at, seed, name }) {
  const p = plan(name, seed), front = 1.25, ground = max(at.ground(-1.5, front), at.ground(0, front), at.ground(1.5, front));
  far.at(at.x, at.y, at.z, at.yaw); near.at(at.x, at.y, at.z, at.yaw);
  let h = p.height; if (p.form === 'pair') h = min(h, HALF * .92 / p.wide); if (['letters', 'group', 'faces'].includes(p.form)) h = min(h, 2.3);
  const y = ground + .3 + min(.7, h * .12), across = { triad: h * .9, group: 2.7, faces: 2.7, pair: h * p.wide * 1.1, bell: 1.9, hats: 2.7, letters: h * .5 }[p.form] ?? h * p.wide * .62;
  const face = p.form === 'hats' ? h * .86 : y + (p.form === 'bell' ? 1.6 : h) * 1.1 + .25, panel = min(HALF - .35, max(1, across)), w = min(HALF, panel + .7 + .6 * hash(seed, 151));
  const plane = crag(far, at, { w, h: face * (p.form === 'hats' ? 1 : 1.1), back: 2.6, z: front, lean: p.lean, panel, col: p.col, seed, dome: p.form === 'hats' ? .1 : .16, peak: min(.12, .6 / face) });
  yield;
  draw({ far, near, plane, lean: p.lean, seed, h: face }, p, y, h);
  yield;
  if (p.ledge && face < 6 && p.form !== 'hats') { // a block that lies over the image like a roof
    const t = face * 1.02, z = plane(t) - .85, a = min(w * .66, across + .4);
    stone(far, [[t - .2, a * .85, .95, 0, z], [t, a, 1.15, 0, z], [t + .3, a * .85, 1, 0, z], [t + .5, a * .5, .6, 0, z]], { n: 11, rough: .24, seed: seed + 5, col: tint(p.col, .92), moss: 0, ends: 'both' });
  }
  for (const e of [-1, 1]) boulder(far, at, e * (w - .2), front - .1 - .7 * hash(seed, 153 + e), .7 + .5 * hash(seed, 155 + e), .5 + .7 * hash(seed, 157 + e), .6, p.col, seed + e);
  for (const u of [-1, 0, 1]) for (const v of [.2, -1.3]) out.solid(...at.at(u * (w - .9), v), 1.05, at.y + face);
}
