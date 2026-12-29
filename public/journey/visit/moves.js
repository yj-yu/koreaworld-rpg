// Movements only a visit needs: drawing a bow, hands together for a wish. Same recipes as people/gestures.js.
import { GESTURES } from '../../people/gestures.js';
const { sin, min, max } = Math, mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
export const RECOVER = .62; // seconds from release to the next ready pose
const ease = t => { t = min(1, max(0, t)); return t * t * (3 - 2 * t); };
const LIST = {
  // arg.k: 0 the hand at the string, 1 fully drawn to the jaw. arg.up: how far the bow is raised, radians
  draw_bow: [(o, t) => {
    const f = o.arg?.release;
    let k = min(1, max(0, o.arg?.k ?? 0)), back = 0, down = 0;
    if (f) {
      // Estimated follow-through. Keep the bow arm steady while the
      // string hand travels back, then lower it outside the shoulder.
      k += (f.pull - k) * (1 - ease((f.t - .15) / (RECOVER - .15)));
      back = f.pull * ease(f.t / .185) * (1 - ease((f.t - .19) / .29));
      down = f.pull * ease((f.t - .13) / .20) * (1 - ease((f.t - .32) / (RECOVER - .32)));
    }
    const up = o.arg?.up || 0, sway = (.003 + .010 * (o.arg?.tired || 0)) * sin(t * (3 + 9 * (o.arg?.tired || 0)));
    o.spine(-.03 - .04 * k, -.24 * k); o.head(-.04 - up * .5, .24 * k); o.shoulders(.05 * k);
    o.hand(o.other, { off: [-.10, .10 + up * .9 + sway, .97], palm: [-1, 0, .05], fingers: [.02, .10, 1], pole: [.85, -.7, 0], hand: 'shaft', via: 'grip' });
    const off = mix([-.33, .08 + up * .8, .70], [-.03, .13 + up * .1, .16], k);
    off[0] += .16 * back + .11 * down; off[1] -= .10 * back + .22 * down; off[2] -= .11 * back;
    o.hand(o.side, { off, palm: [-.9, -.2, .1], fingers: [-.45, .1, 1], pole: [1 - .25 * back, .05 + .3 * k + .28 * back - .20 * down, -.6 * k - 1.7 * back], hand: 'pinch', via: 'index' });
    if (f) o.fingers(o.side, 'rest', min(1, back + down));
    o.mood({ frown: .25 * k });
  }, .2],
  wish: [(o, t) => {
    o.spine(.05); o.head(.20); for (const s of ['L', 'R']) o.hand(s, { off: [-.228, -.13 + .003 * sin(t * 1.6), .33], palm: [-1, 0, 0], fingers: [-.04, 1, .25], pole: [.9, -1, -.1], hand: 'flat', via: 'palm' }); o.mood({ blink: .92, smile: .25 });
  }, .4],
  // palms together while walking (hands.js carry)
  palms: [o => { for (const s of ['L', 'R']) o.hand(s, { off: [-.228, -.15, .33], palm: [-1, 0, 0], fingers: [-.04, 1, .25], pole: [.9, -1, -.1], hand: 'flat', via: 'palm' }); o.head(.10); }, .4],
  // down on the heels, a stone between both hands. arg.point: the stone, in the person's own space
  stack: [o => {
    o.hips(0, -.62 * o.leg, -.10 * o.scale); const p = o.arg?.point; o.spine(.42 + max(0, min(.5, .55 - (p?.[1] ?? .5)))); o.head(.10); if (!p) return;
    for (const s of ['L', 'R']) { const k = s === o.side ? -1 : 1; o.hand(s, { point: [p[0] + k * (o.arg.r || .08), p[1], p[2] - .02], palm: [-1, -.1, 0], fingers: [-.1, -.35, 1], pole: [.9, -.6, -.3], hand: 'pinch', via: 'index' }); } o.mood({ frown: .15 });
  }, .35],
};
for (const [name, [run, ease]] of Object.entries(LIST)) GESTURES[name] ||= { name, seconds: 0, run, ease, need: null };
