// The downstream face of a dam body: how steep it is and where it meets the valley.
//   The ground of the game already has a soft ridge where the dam stands (fit.js), flatter than the real face. The face therefore takes its documented slope, or the
//   steepest one that keeps it over that ridge, up to `most`. Where even that is too steep the shapes lie on the ground.
const { max, min } = Math;
export const OVER = .7; // metres a face keeps above the ground of the map

/** Height that covers the ground round a corner of the mesh, also half way to the next one */
export const cover = (fit, s, d) => max(fit.ground(s, d - 4), fit.ground(s, d), fit.ground(s, d + 4)) + OVER;
/** The same over the width w of a bay */
export const coverBay = (fit, s, d, w) => max(cover(fit, s - w / 2, d), cover(fit, s, d), cover(fit, s + w / 2, d));

/** steep, most: metres out for a metre down. half: half the width of the crest. Returns { slope, toe(s), at(s, d) } */
export function valleyFace(fit, axis, { steep, most, half }) {
  const deep = max(4, fit.crest - fit.down);
  let slope = steep;
  for (const q of [.3, .4, .5, .6, .7]) {
    for (let d = half + 12; d < half + deep * most; d += 12) {
      const drop = fit.crest - fit.ground(q * axis.L, d) - OVER;
      if (drop > 2) slope = max(slope, min(most, (d - half) / drop));
    }
  }
  // Under a real dam only the ground beyond its foot is natural: it tells how high the body stands at each place along the crest
  const beyond = half + deep * slope + 12;
  const toe = s => half + max(0, min(deep + 2, fit.crest - fit.ground(s, beyond))) * slope;
  return { slope, half, toe, at: (s, d) => max(fit.crest - (d - half) / slope, cover(fit, s, d)) };
}
