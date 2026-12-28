// The frame of a waterfall of the mainland: lip, way downhill, height as built and profile of the rock. Pure rules without three.js. The lips were looked for on the terrain with
// scripts/nature/find-fall-lips.mjs and stand in falls-list.js.
const { cos, max, min, sin, PI } = Math;

/** How far the drop is measured: a real cliff is smeared out on the terrain */
export const runOf = h => 18 + h * .62;

/** The site of a fall of the list on the ground as it is loaded now: { lip: [x, z], dir: [x, z] downhill, run, top, foot }. H: height of the ground, xz(lat, lon) */
export function stand(H, xz, fall) {
  const lip = xz(...fall.lip);
  const dir = [cos(fall.turn * PI / 8), sin(fall.turn * PI / 8)];
  const run = runOf(fall.h);
  return { lip, dir, run, top: H(...lip), foot: H(lip[0] + dir[0] * run, lip[1] + dir[1] * run) };
}

/** The fall in its own frame: s metres downstream of the lip, c metres to the left. at(s, c): [x, z] in the world */
export function frame(site) {
  const [dx, dz] = site.dir;
  const [x, z] = site.lip;
  return (s, c) => [x + dx * s - dz * c, z + dz * s + dx * c];
}

/** Profile of the rock face: how far it has come forward at a share t of the drop, 0 at the lip to 1 at the foot. Every step ends on a ledge */
export function profile(steps, height) {
  const ledge = min(9, 1.2 + height * .045);
  return t => {
    let from = 0;
    let out = 0;
    for (let k = 0; k < steps.length; k++) {
      const share = steps[k];
      const q = max(0, min(1, (t - from) / share));
      out += q * height * share * .07; // the face leans a little
      if (k < steps.length - 1 && t > from + share * .94) out += ledge * min(1, (t - from - share * .94) / (share * .06));
      from += share;
    }
    return out;
  };
}

/** Height of the fall as built, foot and place of the wall for a fall of h metres: not much more than the ground gives */
export function build(site, h) {
  const drop = site.top - site.foot;
  const height = min(h, drop + 2);
  return { height, top: site.foot + height, wall: site.run - height * .10 - min(10, height * .1) - 2, half: 12 + height * .45 + site.run * .3 };
}
