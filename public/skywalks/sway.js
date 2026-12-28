// How a footbridge moves: slowly from side to side in the wind, and up and down under feet. The same numbers move the picture (in the vertex shader of
// mesh.js) and the floor under the player, who therefore sways with the deck, and the camera with them. Real footbridges of 50 to 400 m swing at about 1 to
// 0.3 times a second; the sizes, a few centimetres, are estimates. Still when the system asks for reduced motion.
const { PI, max, min, sin, sqrt } = Math;
export const LAG = .09; // the up and down wave runs along the deck: radians per metre

export function createSway(main) {
  const still = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const beat = 2 * PI * max(.3, min(1, 6.5 / sqrt(main)));
  let up = 0, side = 0, phase = 0, roll = 0;
  return {
    /** what the shader needs: [up, side] metres and [phase, roll] radians */
    get size() { return [up, side]; },
    get turn() { return [phase, roll]; },
    /** walkers: how many feet are on it (players and visitors), wind in m/s */
    step(dt, walkers, wind) {
      const calm = still?.matches ? 0 : 1, ease = min(1, dt * .8);
      up += (calm * min(.045, .008 + .006 * walkers + .0012 * wind) - up) * ease;
      side += (calm * min(.09, .004 + .0055 * wind) - side) * ease;
      phase = (phase + beat * dt) % (2 * PI);
      roll = (roll + beat * .43 * dt) % (2 * PI);
    },
    /** metres up and to the side at t, where the deck swings by the share `swing` */
    lift: (t, swing) => up * swing * sin(phase + LAG * t),
    drift: swing => side * swing * sin(roll),
  };
}
