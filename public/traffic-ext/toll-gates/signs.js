// Boards over the lanes of a surveyed plaza: its name, 하이패스 over Hi-Pass lanes, 일반 over the lanes with a booth.
// One texture and one geometry for a plaza, so all of its boards are one draw. The faces and sizes are estimated.
const ROWS = [[0, 0, 512, 64], [0, 64, 256, 64], [256, 64, 256, 64]], W = 512, H = 128;

export function signSheet(name) {
  if (typeof document === 'undefined') return null;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const ctx = cv.getContext?.('2d'); if (!ctx) return null;
  const board = ([x, y, w, h], bg, text, size) => { ctx.fillStyle = bg; ctx.fillRect(x, y, w, h); ctx.fillStyle = '#fff'; ctx.font = `bold ${size}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, x + w / 2, y + h / 2 + 2, w - 12); };
  board(ROWS[0], '#1f6fb2', name, 44); board(ROWS[1], '#0b4ea2', '하이패스', 46); board(ROWS[2], '#1b7a3d', '일반', 46);
  return cv;
}

// heads: from layout.js. Returns { pos, uv, idx } in the frame of the group: x across, y up, z against the heading.
export function signFaces(heads, named) {
  const pos = [], uv = [], idx = [];
  for (const h of heads) {
    if (!h.kind && !named) continue;
    const w = h.kind ? 2.7 : h.w, t = h.kind ? .68 : 1.2, [x, y, a, b] = ROWS[h.kind], n = pos.length / 3, z = -h.v, e = h.dir > 0 ? 1 : -1;
    // Read by the drivers of the lane: they come from behind the board as seen along their heading.
    for (const [p, q] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { pos.push(h.o + e * p * w / 2, h.y + q * t / 2, z); uv.push((x + (p + 1) / 2 * a) / W, 1 - (y + (1 - q) / 2 * b) / H); }
    idx.push(n, n + 1, n + 2, n + 1, n + 3, n + 2);
  }
  return { pos, uv, idx };
}
