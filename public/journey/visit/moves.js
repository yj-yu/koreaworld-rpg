// Movements only a visit needs: drawing a bow, hands together for a wish. Same recipes as people/gestures.js.
import { GESTURES } from '../../people/gestures.js';
const { sin, min, max } = Math, mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const LIST = {
  // arg.k: 0 the hand at the string, 1 fully drawn to the jaw. arg.up: how far the bow is raised, radians
  draw_bow: [(o, t) => {
    const k = min(1, max(0, o.arg?.k ?? 0)), up = o.arg?.up || 0, sway = (.003 + .010 * (o.arg?.tired || 0)) * sin(t * (3 + 9 * (o.arg?.tired || 0)));
    o.spine(-.03 - .04 * k, -.24 * k); o.head(-.04 - up * .5, .24 * k); o.shoulders(.05 * k);
    o.hand(o.other, { off: [-.10, .10 + up * .9 + sway, .97], palm: [-1, 0, .05], fingers: [.02, .10, 1], pole: [.85, -.7, 0], hand: 'shaft', via: 'grip' });
    o.hand(o.side, { off: mix([-.33, .08 + up * .8, .70], [-.03, .13 + up * .1, .16], k), palm: [-.9, -.2, .1], fingers: [-.45, .1, 1], pole: [1, .05 + .3 * k, -.6 * k], hand: 'pinch', via: 'index' }); o.mood({ frown: .25 * k });
  }, .2],
  wish: [(o, t) => {
    o.spine(.05); o.head(.20); for (const s of ['L', 'R']) o.hand(s, { off: [-.228, -.13 + .003 * sin(t * 1.6), .33], palm: [-1, 0, 0], fingers: [-.04, 1, .25], pole: [.9, -1, -.1], hand: 'flat', via: 'palm' }); o.mood({ blink: .92, smile: .25 });
  }, .4],
};
for (const [name, [run, ease]] of Object.entries(LIST)) GESTURES[name] ||= { name, seconds: 0, run, ease, need: null };
