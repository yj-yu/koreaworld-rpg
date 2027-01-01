// Tandem freefall in the instructor's frame, +z ahead. The passenger's pelvis hangs
// below the harness. Legs trail between the instructor's, with heels up. Estimates.
const { sin, cos } = Math;

export function fitFall(active) {
  return (o, t) => {
    if (!active(o.arg)) return;
    o.w = 1;
    const scale = o.arg.scale || 1, y = .1 / scale, z = -.43 / scale;
    o.tilt(1.48);
    const h = o.joint('Hips');
    o.hips(-h[0], y - h[1], z - h[2], false);
    o.spine(-.1); o.head(-.55);
    for (const side of ['L', 'R']) {
      const k = side === 'L' ? 1 : -1, flutter = .015 * sin(3.5 * t + k);
      o.foot(side, [k * .085 * o.scale, y + (.37 + flutter) * o.leg, z - .84 * o.leg], [sin(2), 0, 0, cos(2)], 1, [k * .19, -1, 0]);
      o.hand(side, { off: [.49, -.08 + flutter, .72], palm: [0, -1, 0], fingers: [.05, .09, 1], pole: [.93, -.44, -.34], level: true, hand: 'flat' });
    }
  };
}
