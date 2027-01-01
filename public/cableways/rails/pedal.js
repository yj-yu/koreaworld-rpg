// How a rail bike rolls: four people on a steel cart, one of them the player. Pure.
//   Published: 15 to 20 km/h on the level. ESTIMATES: the mass of the cart (230 kg) and of the people, the power of the legs, the friction of
//   small steel wheels, the drag of a cart without a body, the brake. With them 190 watts, light work for four, give the published speed.
export const CART = { mass: 230 + 75, crew: 190, roll: .008, drag: 1.6 * .5 * 1.2, push: 150, brake: 1.6, top: 8.3 }; // kg, W, -, kg/m, N, m/s2, m/s (30 km/h, where the guides brake)
const G = 9.81;

/** legs: 0 to 1, hand: 0 to 1 on the brake, grade: rise per metre in the way it goes. -> new speed */
export function roll(v, dt, legs, hand, grade) {
  const c = CART, pull = legs * Math.min(c.push, c.crew / Math.max(v, .3)), hold = c.mass * G * c.roll + c.drag * v * v;
  let a = (pull - c.mass * G * grade) / c.mass; const stop = hold / c.mass + hand * c.brake + (v > c.top ? 1.2 : 0);
  if (v < .02 && a <= stop) return 0; // friction holds it on a slight slope
  return Math.max(0, v + (a - stop) * dt);
}
/** km/h on the level after a long time */
export function cruise() { let v = 0; for (let t = 0; t < 300; t += .1) v = roll(v, .1, 1, 0, 0); return v * 3.6; }
