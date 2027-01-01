// Gable ends without the usual long wind boards: boards cut off level at the purlins, and the carved wooden pendant under the ridge.
import { roofLine } from '../halls-chungcheong/parts-hall.mjs';

const { abs, max, round } = Math;
/** h is what timberHall() returns. Upright boards on both gables from the level y up to the tiles. */
export function levelBoards(k, h, y, hex, { board = 0.32, inset = 0.14 } = {}) {
  const Y = roofLine(h.eave, h.rise), top = z => Y(1 - abs(z) / h.EZ) - 0.1; let half = h.EZ; while (half > 0.5 && top(half) < y + 0.08) half -= 0.05;
  const n = round(2 * half / board);
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
    const a = -half + 2 * half * i / n, b = a + 2 * half / n, x = s * (h.EX - inset), P = [[x, y, a], [x, y, b], [x, max(y, top(b)), b], [x, max(y, top(a)), a]], c = k.v(hex, 0.14);
    k.poly(s < 0 ? P : [...P].reverse(), c); k.poly(s < 0 ? [...P].reverse() : P, c.map(v => v * 0.6));
    if (i) k.box(s > 0 ? x : x - 0.03, s > 0 ? x + 0.03 : x, y, top(a) - 0.05, a - 0.03, a + 0.03, c.map(v => v * 0.7), { skip: s > 0 ? 'wtns' : 'etns' });
  }
  for (const s of [-1, 1]) k.beam([s * (h.EX - inset), y, -half], [s * (h.EX - inset), y, half], 0.12, 0.14, hex, { ends: 'both' });
}
// Right half of the pendant from its foot upwards as [half width, height]: a scrolled leaf that hangs from the meeting barge boards.
const LEAF = [[0.02, 0], [0.16, 0.1], [0.1, 0.2], [0.34, 0.32], [0.24, 0.44], [0.46, 0.58], [0.3, 0.7], [0.4, 0.84], [0.14, 1]];
/** Pendant on both gables, high metres tall, its head just under the ridge. */
export function pendant(k, h, { high = 1, hex = '#3f7a62', rim = '#c9a456' } = {}) {
  const y = h.eave + h.rise - 0.2 - high;
  for (const s of [-1, 1]) {
    const f = k.at(s * (h.EX + 0.03), 0, s * Math.PI / 2);
    for (const [q, z, c] of [[1, 0, rim], [0.78, 0.02, hex]]) for (let i = 0; i + 1 < LEAF.length; i++) {
      const [a, p] = LEAF[i], [b, r] = LEAF[i + 1], Yy = v => y + high * (0.5 + (v - 0.5) * (q + 0.08)); f.poly([[-a * q * high, Yy(p), z], [a * q * high, Yy(p), z], [b * q * high, Yy(r), z], [-b * q * high, Yy(r), z]], f.v(c, 0.06));
    }
    f.box(-0.05, 0.05, y + high * 0.2, y + high, -0.06, 0, rim, { skip: 's' });
  }
}
