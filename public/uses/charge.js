// The meter that fills while a key or button is held: up, down again, up. Letting go fires it. Pure.
const FILL = 1.15; // seconds from empty to full
const LEAST = .08; // seconds: shorter than this is a slip of the finger

export function createCharge(fill = FILL) {
  const c = { power: 0, t: 0, held: false, armed: false };
  /** Answers the power once when the key is let go, else null */
  c.step = (dt, down) => {
    if (!down) c.armed = true; // a key that was down before does not count
    if (down && c.armed) {
      c.t = c.held ? c.t + dt : 0;
      c.held = true;
      const p = c.t / fill % 2;
      c.power = p < 1 ? p : 2 - p;
      return null;
    }
    if (!c.held) return null;
    c.held = false;
    const { power } = c;
    c.power = 0;
    return c.t < LEAST ? null : power;
  };
  c.reset = () => Object.assign(c, { power: 0, t: 0, held: false, armed: false });
  return c;
}
