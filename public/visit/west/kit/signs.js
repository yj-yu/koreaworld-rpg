// One sheet of writing for a place: boards with a title and lines, all in Korean as on the real ones. Fonts, colours and frames are drawn by eye.
const ROW = 1024, PAD = 4;

/** boards: { key: { w, h, title, lines, back, ink, head } } in pixels, packed in rows, small ones under each other beside a tall one. Gives { map, uv(key) } */
export function signSheet(THREE, boards) {
  let x = 0, y = 0, row = 0, col = 0, down = 0, W = 0; const at = {};
  for (const [key, b] of Object.entries(boards)) {
    if (b.w > col || down + b.h > row) { x += col; col = b.w; down = 0; if (x + b.w > ROW) { x = 0; y += row; row = 0; } }   // else: under the one before
    at[key] = [x, y + down, b.w, b.h]; down += b.h; row = Math.max(row, down); W = Math.max(W, x + b.w);
  }
  const H = y + row, canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  const g = canvas.getContext('2d'); if (g) for (const key in boards) paint(g, boards[key], at[key]);
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  return { map, height: H, uv(key) { const [a, b, w, h] = at[key]; return [(a + PAD) / W, 1 - (b + h - PAD) / H, (a + w - PAD) / W, 1 - (b + PAD) / H]; } };
}

function paint(g, { title, lines = [], back = '#efe6cf', ink = '#2a1d12', head = '#7d2c20', frame = true, vertical = false }, [x, y, w, h]) {
  g.fillStyle = back; g.fillRect(x, y, w, h); g.textAlign = 'center'; g.textBaseline = 'middle';
  if (frame) { g.strokeStyle = head; g.lineWidth = 4; g.strokeRect(x + 9, y + 9, w - 18, h - 18); }
  if (vertical) { const n = title.length, size = Math.min(w * .7, (h - 30) / n); g.fillStyle = head; g.font = `700 ${size}px serif`; [...title].forEach((c, i) => g.fillText(c, x + w / 2, y + 15 + (i + .5) * (h - 30) / n)); return; }
  const rows = lines.length, top = rows ? Math.min(h * .3, 58) : h - 24; g.fillStyle = head; g.font = `700 ${top * .72}px serif`; g.fillText(title, x + w / 2, y + 14 + top / 2, w - 34);
  if (!rows) return; const each = (h - top - 34) / rows; g.fillStyle = ink; g.font = `600 ${Math.min(each * .72, 25)}px sans-serif`;
  lines.forEach((t, i) => g.fillText(t, x + w / 2, y + 18 + top + (i + .5) * each, w - 38));
}
