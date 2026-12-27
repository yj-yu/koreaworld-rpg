// Boards with Hangul: a leaning name board and verse boards read from the top down. The words are documented, the letter shapes are plain strokes.
import { letters } from '../../../lib/modern-kit.mjs';
import { quad } from '../halls-chungcheong/parts-doors.mjs';

const { cos, sin } = Math;
// letters() writes to a builder in world space: this one hands its faces to a frame of the kit.
const into = f => ({ pushQuad: (bucket, a, b, c, d, hex) => f.poly([a, b, c, d], hex, bucket) });
/** Name board, w by h, its lower middle at x, y, z, the top leaning out by lean radians. */
export function hangulBoard(k, text, { x = 0, y, z, w, h, size, lean = 0.3, ground = '#2b2724', ink = '#d9b04a', rim = '#3a2a22' } = {}) {
  const c = cos(lean), s = sin(lean), g = Object.create(k); g.w = q => k.w([x + q[0], y + q[1] * c - q[2] * s, z + q[1] * s + q[2] * c]);
  g.box(-w / 2 - 0.12, w / 2 + 0.12, -0.12, h + 0.12, -0.09, 0, rim, { skip: '' }); quad(g, -w / 2, w / 2, 0, h, 0.012, ground);
  letters(into(g), text, { y: (h - size) / 2, z: 0.02, h: size, hex: ink, depth: 0.02, weight: 0.15, track: 0.3 });
}
/** Verse board on a column: one syllable under the other. */
export function hangulVerse(k, text, x, z, y0, y1, { w = 0.34, ground = '#1d1b1a', ink = '#eeeade' } = {}) {
  k.box(x - w / 2, x + w / 2, y0, y1, z - 0.06, z, ground, { skip: 'n' }); const all = [...text.replaceAll(' ', '')], step = (y1 - y0 - 0.16) / all.length, size = Math.min(step * 0.84, w * 0.78);
  all.forEach((ch, i) => letters(into(k), ch, { x, y: y1 - 0.08 - step * (i + 0.5) - size / 2, z: z + 0.004, h: size, hex: ink, depth: 0.004, weight: 0.13 }));
}
