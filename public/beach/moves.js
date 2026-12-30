// What people do on a beach and in the water, for the realistic bodies (people/gestures.js has the rules: hands count in arm lengths from
// the shoulder, x away from the middle, y up, z ahead). The origin is the ground, the seat or the point that people.js gives.
import { GESTURES } from '../people/gestures.js';

const { sin, cos, PI } = Math, both = f => { f('L', 1); f('R', -1); };
const down = (o, y) => o.height(o.floor + y * o.scale);
const LIST = {
  // on a lounger with a raised back. arg.lean: how far the back is up
  beach_lounge: [(o, t) => {
    const lean = o.arg?.lean ?? .62, b = .008 * sin(t * 1.3), up = o.arg?.knee; o.tilt(-PI / 2 + .04); down(o, .115); o.spine(lean + b); o.head(.10 - lean * .25, o.arg?.turn || 0);
    both((s, k) => o.knee(s, up && k > 0 ? .85 : .02, up && k > 0 ? 1.45 : .05, .06));
    both((s, k) => up && k < 0 ? o.hand(s, { at: 'scalp', off: [.02, -.02, -.10], palm: [0, 0, 1], fingers: [-.8, .5, 0], pole: [1, .3, -.2], hand: 'flat' }) : o.hand(s, { at: 'belly', off: [.05, .02, .03], palm: [-.1, .05, -1], fingers: [-.9, -.15, 0], pole: [1, -.4, -.4], hand: 'rest' }));
    o.mood({ blink: o.arg?.nap ? 1 : 0 });
  }],
  // flat on the back on a mat
  beach_lie: [(o, t) => {
    const b = .006 * sin(t * 1.3); o.tilt(-PI / 2 + .02); down(o, .115); o.spine(.05 + b); o.head(.12, o.arg?.turn || 0); o.knee('L', 1.05, 1.75, .05); o.knee('R', .04, .08, .10);
    o.hand('L', { at: 'belly', off: [.04, .02, .03], palm: [-.1, .05, -1], fingers: [-.9, .1, 0], pole: [1, -.4, -.4], hand: 'rest' }); o.hand('R', { off: [.42, -.90, -.08], palm: [-.2, 0, 1], fingers: [.1, -1, 0], pole: [1, 0, -.3], hand: 'loose' }); o.mood({ blink: 1 });
  }],
  // on the ground. arg.way 0: arms round the knees, 1: leaning back on the hands, 2: legs crossed
  beach_sit: [(o, t) => {
    const way = o.arg?.way || 0, b = .012 * sin(t * 1.1), turn = o.arg?.turn || 0; down(o, .125);
    if (way === 1) { o.spine(-.34 + b); o.head(.26, turn); o.knee('L', 1.56, .10, .08); o.knee('R', 1.62, .22, .06); both((s, k) => o.hand(s, { point: [k * .27 * o.scale, o.floor + .02, o.joint('Hips')[2] - .33 * o.scale], palm: [0, -1, 0], fingers: [.4, 0, -.9], pole: [.4, 0, -1], hand: 'flat' })); return; }
    if (way === 2) { o.spine(.16 + b); o.head(.02, turn); both((s, k) => o.knee(s, 1.42 + (k > 0 ? .04 : 0), 2.15, .72)); both(s => o.hand(s, { at: 'knee', off: [-.02, .05, -.08], palm: [-.1, -1, 0], fingers: [-.3, -.2, .9], pole: [1, -.5, -.3], hand: 'rest' })); return; }
    o.spine(.34 + b); o.head(-.10, turn); both(s => o.knee(s, 2.18, 1.98, .06)); both((s, k) => o.hand(s, { at: 'knee', off: [-.06, -.10 - .03 * k, .07], palm: [-.4, 0, -1], fingers: [-1, -.1, 0], pole: [1, -.5, -.2], hand: 'rest' }));
  }],
  // hanging in a swimming ring, which lies on the water round the chest. arg.water: height of the water above the ground
  beach_ring: [(o, t) => {
    o.spine(.05 + .03 * sin(t * .9)); o.head(-.08, .3 * sin(t * .31)); both((s, k) => { const a = t * 2.1 + (k > 0 ? 0 : PI); o.knee(s, .5 + .3 * sin(a), .8 + .3 * cos(a), .08); });
    both((s, k) => o.hand(s, { off: [.18, -.16, .52 + .02 * sin(t + k)], palm: [-.1, -1, .1], fingers: [-.55, -.1, .8], pole: [1, .1, -.2], hand: 'rest' })); o.mood({ smile: .5 });
  }],
  // lying back in a ring with the legs over its edge
  beach_drift: [(o, t) => {
    const w = .03 * sin(t * .8); o.tilt(-1.12 + w); down(o, .10); o.spine(.30); o.head(.25, .2 * sin(t * .23)); both((s, k) => o.knee(s, .72 + .05 * sin(t * .7 + k), .95, .14));
    both((s, k) => o.hand(s, { off: [.52, -.50, -.10 + .03 * sin(t * .9 + k)], palm: [-.1, 0, -1], fingers: [.4, -.9, 0], pole: [1, .2, -.4], hand: 'loose' })); o.mood({ smile: .3, blink: .3 });
  }],
  // standing in the water: hands on it, now and then a splash
  beach_wade: [(o, t) => {
    const u = (t + (o.arg?.at || 0)) % 9, k = u < 2.4 ? sin(PI * u / 2.4) ** 2 : 0, w = sin(t * 7) * k, deep = o.arg?.deep || .3, y = -.62 + Math.min(.42, Math.max(0, deep - .55) * .8); o.spine(.06 + .16 * k); o.head(-.03, .25 * sin(t * .4));
    both((s, q) => o.hand(s, { off: [.30 - .10 * k, y + .10 * k * (1 + w), .28 + .34 * k + .10 * w * q], palm: [-.2, -1 + .9 * k, .3 * k], fingers: [.5 - .4 * k, -.1, .9], pole: [.9, -.6, -.5], hand: 'loose' })); o.mood({ smile: .4 + .5 * k, open: .3 * k });
  }],
  // astride a board, waiting for a wave: the seat is the board
  beach_astride: [(o, t) => { down(o, .10); o.spine(.10 + .03 * sin(t * .8)); o.head(-.05, .35 * sin(t * .27)); both(s => o.knee(s, 1.05, 1.0, .42)); both(s => o.hand(s, { at: 'knee', off: [-.03, .05, -.12], palm: [-.2, -1, 0], fingers: [-.3, -.3, .9], pole: [1, -.6, -.3], hand: 'rest' })); }],
  // standing on a board with a long paddle, three strokes on a side
  beach_paddle: [(o, t) => {
    const a = t * 2.2, k = sin(a), into = .5 - .5 * cos(a); o.hips(0, -.04 * o.scale, 0); o.spine(.12 + .10 * into, (o.side === 'R' ? 1 : -1) * .18 * k); o.head(-.10); both(s => o.knee(s, .14, .22, .06));
    o.hand(o.other, { off: [-.42, -.02 - .08 * into, .52 + .10 * k], palm: [0, -.3, 1], fingers: [-.6, .5, .1], pole: [.9, -.6, -.2], hand: 'shaft', via: 'grip' }); o.hand(o.side, { off: [.10, -.62, .42 + .22 * k], palm: [-1, 0, -.1], fingers: [-.1, -.2, 1], pole: [.6, -.6, -.7], hand: 'shaft', via: 'grip' });
  }, 'paddle'],
};
for (const [name, [run, need = null]] of Object.entries(LIST)) GESTURES[name] = { name, seconds: 0, run, ease: .4, need };
export const BEACH_MOVES = Object.keys(LIST);
