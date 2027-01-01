// Build-time window and lobby maps for two detail levels. The painted
// rows are shared by every lit material so the game can combine them.
import { PNG } from 'pngjs';
import { GLASS, GLOW, createLeveled } from './leveled-kit.mjs';

export const PALETTE = {
  amber: [255, 188, 108], white: [249, 229, 188], cobalt: [18, 130, 255],
  red: [252, 45, 19], lobby: [255, 221, 168], blue: [145, 204, 250],
  pearl: [224, 237, 255], green: [116, 219, 181],
};
const names = Object.keys(PALETTE);
const clamp = v => Math.max(0, Math.min(255, Math.round(v)));

export function paint(p, x, y, c) {
  p.data.set([clamp(c[0]), clamp(c[1]), clamp(c[2]), 255], 4 * (y * p.width + x));
}

function lobby(day, night) {
  // The top 24 rows of the existing images are spare even on the
  // 80-storey tower. Use them for a palette and eight strips of
  // ground-floor glass. Recessed cove lights, reflected ceiling lines,
  // columns and a deeper entrance read at eye level on both devices.
  for (const img of [day, night]) {
    const width = img.width / 8;
    for (let x = 0; x < img.width; x++) {
      const spot = names[Math.floor(x / img.width * names.length)];
      for (let y = 0; y < 4; y++) paint(img, x, y, img === day ? [255, 255, 255] : PALETTE[spot]);
      const index = Math.floor(x / width), u = Math.floor((x % width) * 32 / width);
      const brass = index === 0 || index === 1;
      const dark = index >= 5;
      for (let j = 0; j < 20; j++) {
        const pos = (u + index * 7) % 26;
        const pier = pos < (brass ? 2 : 4);
        const desk = !brass && j >= 12 && j <= 15 && pos >= 8 && pos < 24;
        const column = pos < 13 ? .77 : .49;
        const light = (j === 2 && (pos > 4 || brass)) || (j === 5 && pos > 7 && pos < 11);
        const reflection = j > 15 && !pier && pos > 5 && pos < 12;
        const gain = (light ? 1 : pier ? .072 : desk ? .13 : j > 15 ? reflection ? .39 : .17
          : j < 6 ? .34 : column - .018 * (j - 6)) * (dark ? .103 : .84);
        const ambient = (35 + j + (u + 2 * j + index * 4) % 23) * (pier ? .51 : 1);
        const daylight = [ambient + 72 * gain, ambient + 26 + 49 * gain, ambient + 35 + 30 * gain];
        const glow = (index === 4 ? PALETTE.pearl : PALETTE.lobby).map(c => c * gain);
        paint(img, x, j + 4, img === day ? daylight : glow);
      }
    }
  }
}

// In each image the first 24 lines belong to colour swatches and the
// foyer. Apartments start at the bottom. The remaining band above them
// can hold a pattern for the screens that hide mechanical floors.
export function leveledGlass({ rows, height: h = 512, pixels = 6, nightWidth = 512, screenPitch = 1.18, deflateStrategy = 3 }) {
  if (h - rows * pixels < 24) throw Error('Facade has no space for the lobby');
  const day = new PNG({ width: 256, height: h });
  const night = new PNG({ width: nightWidth, height: h });
  lobby(day, night);
  const L = createLeveled({ matte: { rough: .56, metal: .14 }, glass: { rough: .29, metal: .26 },
    emissive: [1, 1, 1] });
  function face(k, m, points, color, coords, normals) {
    if (!k.pushQuad(m, ...points, color)) throw Error('Collapsed glass panel');
    const B = k.buckets[m];
    if (normals) {
      const [a, b] = normals;
      B.norm.splice(B.norm.length - 12, 12, ...a, ...a, ...b, ...b);
    }
    (B.uv ??= []).push(...coords);
  }
  const pane = (k, pts, start, end, low, high, color = 0xffffff, normals) => {
    const l = start / 64, r = end / 64, v = 1 - (pixels * low + (low ? 0 : .5)) / h, w = 1 - high * pixels / h;
    face(k, GLASS, pts, color, [l, v, l, w, r, w, r, v], normals);
  };
  const foyer = (k, pts, slot, color = 0xffffff) => {
    const u = (slot + .05) / 8, v = (slot + .95) / 8, lo = 23 / h, hi = 5 / h;
    face(k, GLASS, pts, color, [u, lo, u, hi, v, hi, v, lo]);
  };
  const screen = (k, pts, start, end, heightA, heightB, color, normals) => {
    const l = start / 64, r = end / 64, bottom = h - rows * pixels - 1;
    const v = bottom / h;
    if (bottom <= 25) throw Error('No screen pattern in the window atlas');
    const cut = meters => Math.max(25, bottom - screenPitch * meters) / h;
    face(k, GLASS, pts, color, [l, v, l, cut(heightA), r, cut(heightB), r, v], normals);
  };
  const light = (k, pts, type = 'lobby', color = 0xffffff) => {
    const idx = names.indexOf(type);
    if (idx < 0) throw Error('Unknown light colour ' + type);
    const u = (idx + .5) / names.length, v = 2 / h;
    face(k, GLOW, pts, color, [u, v, u, v, u, v, u, v]);
  };
  const finish = doc => {
    const [base, mask] = [day, night].map(img => doc.createTexture().setMimeType('image/png')
      .setImage(PNG.sync.write(img, { colorType: 2, deflateStrategy })));
    for (const m of doc.getRoot().listMaterials()) {
      if (/_water$|_glow$/.test(m.getName()))
        m.setBaseColorTexture(base).setEmissiveTexture(mask).setEmissiveFactor([1, 1, 1]);
    }
  };
  return { ...L, day, night, pane, foyer, light, screen, finish };
}
