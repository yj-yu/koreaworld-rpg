// Estimated longboard stances. The rider and board use the same anchors locally and in another player's view.
// +x is left, +z is the nose. The heights are above the water, in metres.
import { mulQ, turn } from '../../../people/shape.js';

export const boardAhead = pose => pose === 'tread' ? 1.8 : 0;
export const bodyHeight = pose => pose === 'tread' ? -1.3 : pose === 'snowboard' ? .1 : pose === 'hands_lap' ? -.22 : .12;
export const poseFor = pose => pose === 'snowboard' ? poseRide : pose === 'hands_lap' ? poseWait : pose === 'crawl' || pose === 'fly' ? posePaddle : null;
// Blending a paddle over a pop-up turns the same hips twice and drags a foot through the board.
export function fitBoard(pose, active) {
  const run = poseFor(pose); if (!run) return null;
  return (o, t) => { if (!active(o.arg)) return; o.w = 1; run(o, t); };
}
const { sin, cos, min, max, PI } = Math, both = f => { f('L', 1); f('R', -1); };
const aroundX = a => [sin(a / 2), 0, 0, cos(a / 2)], aroundY = a => [0, sin(a / 2), 0, cos(a / 2)];
const ease = f => { const k = min(1, max(0, f)); return k * k * (3 - 2 * k); };
const mix = (a, b, w) => a + (b - a) * w, flat = [0, -1, 0];
const braceRail = (o, s, point) => o.hand(s, { point, palm: flat, fingers: [.09, 0, 1], pole: [.58, .18, -1], hand: 'flat' });
const hips = (o, p) => { const h = o.joint('Hips'); o.hips(p[0] - h[0], p[1] - h[1], p[2] - h[2], false); };
function deck(o, pose) {
  const { pitch = 0, roll = 0 } = o.arg, q = mulQ(aroundX(pitch), [0, 0, sin(roll / 2), cos(roll / 2)]);
  // The board floats 3 cm above mean water, with the top of its deck another 8 cm above that.
  const y = o.floor + .11 - bodyHeight(pose);
  return { q, at(x, h, z) { const p = turn(q, [x, h, z]); p[1] += y; return p; } };
}

// Hands brace on the rails, then the feet slide up under the body before the rider rises. Left foot forward.
export function poseRide(o, t) {
  const { lean = 0, down = .15, pitch = 0, roll = 0 } = o.arg, board = deck(o, 'snowboard'), size = o.scale;
  const pop = (.5 - down) / .35, press = ease(pop / .46), turnIn = ease((pop - .19) / .61), high = ease((pop - .49) / .51);
  const bank = lean + .37 * roll, brace = .025 * sin(t * 4.5);
  o.tilt(mix(1.535 + pitch, .67, press) - .42 * high, -1.18 * turnIn, -.3 * bank);
  hips(o, board.at((.042 + .12 * bank) * size * turnIn, .117 * size + o.leg * (.29 * press + (.3 + brace - .1 * bank * bank) * high), (-.28 + .19 * press) * size));
  o.spine(mix(-.19, .19, press), (.45 - .16 * bank) * turnIn, -.11 * bank); o.head(mix(-.72, -.28, press), (.73 + lean * .32) * turnIn);
  both((s, k) => {
    const slide = ease((pop - (k > 0 ? .18 : .1)) / .43), toe = (k > 0 ? -.94 : -1.55) * slide, foot = mulQ(board.q, aroundY(toe));
    const p = board.at(size * mix(.09 * k, .055, slide), size * (.19 - .112 * slide + .06 * sin(PI * slide)), mix(-.29 * size - o.leg * .966, (.31 * k - .06) * size, slide));
    o.foot(s, p, mulQ(foot, aroundX(PI / 2 + 2.28 * (1 - slide))), o.w, turn(foot, [k * mix(1, .16, slide), .14, slide]));
    const reach = ease((pop - .32) / .42);
    if (reach < 1) braceRail(o, s, board.at(.215 * k * size, .02, .11 * size));
    if (reach) o.hand(s, { off: [.28, -.36 - .23 * bank * k + brace, 1.02 * k], level: true, palm: flat, fingers: [.18, -.09, k], pole: [.5, -.92, -.29], hand: 'rest', k: reach });
  });
}

// To paddle, lean down and swing both legs over the rails. Sit back up when the board comes to rest.
function resting(o, t, seated) {
  const { pitch = 0, roll = 0, push = 1, changing } = o.arg, size = o.scale;
  const board = deck(o, seated ? 'hands_lap' : 'crawl'), phase = t * 4.4;
  const f = changing ? ease(t / .6) : 1, prone = seated ? 1 - f : f;
  if (prone) o.tilt((1.535 + pitch) * prone, 0, (roll + .08 * sin(phase) * push) * prone);
  hips(o, board.at(0, (.108 + .009 * prone) * size, (-.05 - .23 * prone) * size));
  o.spine(mix(.16 + .03 * sin(t * .78), -.19, prone)); o.head(mix(-.11, -.72, prone), mix(.37 * sin(t * .72), .09 * sin(phase), prone));
  both((s, k) => {
    const p = board.at(mix(.35, .09, ease((prone - .6) / .4)) * k * size, mix(-.26, .19, ease(prone / .65)) * size, mix(.2 * size, -.29 * size - o.leg * .966, prone));
    o.foot(s, p, mulQ(board.q, aroundX(PI / 2 + 2.28 * prone)), o.w, turn(board.q, [k, .1 - .23 * prone, 1 - prone]));
    if (prone < 1) o.hand(s, { at: 'knee', off: [-.022, .04, -.09], palm: flat, fingers: [-.3, -.3, .9], pole: [1, -.6, -.3], hand: 'rest' });
    if (!prone) return;
    if (!push && !seated) return braceRail(o, s, board.at(.215 * k * size, .02, .11 * size));
    // Reach past the rail and draw the water back, alternating the recovery.
    const a = phase + (k > 0 ? 0 : PI), x = sin(a), z = cos(a);
    o.hand(s, { off: [.34 + .14 * max(0, x), -.44 - .51 * x, .94 * z], level: true, palm: [0, -.5, -1], fingers: [.19, -.95, .72 * z], pole: [.94, .25, -.18], hand: 'flat', k: prone });
  });
}
export function poseWait(o, t) { resting(o, t, true); }
export function posePaddle(o, t) { resting(o, t, false); }
