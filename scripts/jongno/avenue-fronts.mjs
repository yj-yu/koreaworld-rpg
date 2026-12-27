// Upper storeys of twelve buildings on Jong-ro and in Gwancheol-dong. Only used to bake worker table 20 (frontage numbers 900 to 929).
// The mapped wall with its shops, signs, windows and night lights stays. These parts lie on it, in the near tiles only: no draw call.
// Edge numbers follow the outlines of c_1_-1. Which photograph, sketch or aerial picture was looked at: data/jongno/avenue.json.
// Read from them: the kind of parts, their colours, bays and rows. Sizes in metres, depths and joints are estimates.
import { rgb, wall } from '../snu-station/upper-fronts.mjs';
const SHOP = 4.45; // the shops, their boards and awnings below stay clear

// Christian Literature Society, Jong-ro 68: rusticated ends, a cornice over the second floor, five fluted half columns, a heavy top cornice.
function classic(width, storey, floors) {
  const { parts, piece, band } = wall(width), stone = rgb('cbb999'), light = rgb('dccdb0'), shade = rgb('9d8f74'), H = storey * floors;
  const end = 3.9, low = 2 * storey, top = H - 1.9;
  for (const x of [end / 2, width - end / 2]) {
    for (const s of [-1, 1]) piece(x + s * (end / 2 - .55), 1.1, SHOP, top, stone, .16, -.01);
    for (let y = SHOP + .75; y < top - .3; y += .82) for (const s of [-1, 1]) piece(x + s * (end / 2 - .55), 1.1, y, y + .045, shade, .165);
    for (let f = 1; f < floors - 1; f++) { const y = f * storey + (f === 1 ? .7 : 0); piece(x, 1.75, y + storey * .19, y + storey * .19 + .14, light, .13, -.01); if (f > 1) piece(x, 1.75, y + storey * .86, y + storey * .86 + .16, light, .15, -.01); }
  }
  band(low - .3, low - .05, light, .2, -.01); band(low - .05, low + .12, light, .42, -.01);
  const mid = width - 2 * end, n = 5;
  for (let i = 0; i < n; i++) {
    const x = end + (i + .5) * mid / n - mid / n / 2 + mid / n * i / (n - 1) ;
    piece(x, 1.02, low + .12, low + .62, light, .3, -.01); piece(x, .86, low + .62, top - .5, stone, .22, -.01);
    for (const d of [-.26, 0, .26]) piece(x + d, .13, low + .7, top - .55, light, .29, .2);
    piece(x, 1.06, top - .5, top, light, .32, -.01);
  }
  band(top, top + .55, light, .24, -.01); band(top + .55, top + .8, shade, .3, -.01); band(top + .8, top + 1.15, light, .62, -.01);
  return parts;
}
// Seoul YMCA: pale frame of deep piers, green-blue tiles (as blue as the wall shader takes, a bluer one turns into its grey glass) under every window from the third to the seventh floor, a row of low windows on top.
function ymca(width, bays, storey, blank = false) {
  const { parts, piece, band } = wall(width), frame = rgb('e2ded2'), tile = rgb('8fa898'), joint = rgb('6f8777'), H = storey * 8, step = width / bays;
  band(storey + .55, 2 * storey + .3, frame, .1, -.01); band(H - storey - .55, H - storey + .75, frame, .2, -.01); band(H - .95, H, frame, .22, -.01);
  if (blank) { band(2 * storey + .3, H - storey - .55, frame, .08, -.01); return parts; }
  for (let i = 0; i <= bays; i++) { const w = i % bays ? .85 : .6, x = Math.max(w / 2, Math.min(width - w / 2, i * step)); piece(x, w, SHOP, H - .95, frame, .34, -.01); }
  for (let i = 0; i < bays; i++) for (let f = 2; f < 7; f++) {
    const y = f * storey, x = (i + .5) * step, w = step - .85; piece(x, w, y - (f > 2 ? .5 : 0), y + .95, tile, .06);
    piece(x, w, y + .2, y + .23, joint, .065); if (f % 2) for (const s of [-1, 1]) piece(x + s * w / 6, .03, y - .4, y + .9, joint, .067);
  }
  return parts;
}
// Parking tower behind Bosingak: no windows, painted yellow green, sheet joints.
function tower(width, H) {
  const { parts, piece, band } = wall(width), lime = rgb('bccb36'), dark = rgb('93a023');
  piece(width / 2, width, SHOP, H - .02, lime, .06, -.01);
  for (let y = SHOP + 3; y < H - 1; y += 3.2) band(y, y + .05, dark, .065);
  piece(width / 2, .05, SHOP, H - .1, dark, .065); band(H - .4, H, rgb('d8dfae'), .1, -.01);
  return parts;
}
// Jong-ro 78 at the Avenue of Youth: cream frame round the two shop floors, dark grey metal above with two paler stripes at every floor.
function metal(width, bays, storey, floors) {
  const { parts, piece, band } = wall(width), cream = rgb('ddd3bd'), pale = rgb('8b8a8c'), mid = rgb('706f72'), H = storey * floors, low = 2 * storey + .2;
  for (let i = 0; i <= bays; i++) { const w = i % bays ? .7 : .5; piece(Math.max(w / 2, Math.min(width - w / 2, i * width / bays)), w, SHOP, low, cream, .12, -.01); }
  band(low - .75, low, cream, .16, -.01); band(low, low + .1, rgb('38373a'), .3, -.01);
  for (let f = 2; f < floors; f++) { const y = f * storey; band(y + .12, y + .24, pale, .03); band(y + .36, y + .54, mid, .03); band(y + .64, y + .72, pale, .03); }
  band(H - .3, H, cream, .2, -.01);
  return parts;
}
// Tall blocks of the 1980s and 1990s: upright fins, or a grid of piers and floor bands in front of the windows.
function fins(width, n, y0, H, colour, w = .24, out = .4) { const { parts, piece } = wall(width); for (let i = 0; i <= n; i++) piece(Math.max(w / 2, Math.min(width - w / 2, i * width / n)), w, y0, H, colour, out, -.01); return parts; }
function grid(width, n, storey, floors, colour) {
  const parts = fins(width, n, SHOP, storey * floors, colour, .7, .32), { band, parts: rows } = wall(width);
  for (let f = 2; f <= floors; f++) band(f * storey - .45, f * storey + (f < floors ? .5 : 0), colour, .24, -.01);
  return [...parts, ...rows];
}
function slabs(width, storey, floors, colour) { const { parts, band } = wall(width); for (let f = 2; f <= floors; f++) band(f * storey - .5, f * storey + (f < floors ? .75 : 0), colour, .28, -.01); return parts; }
// Jong-ro 60-1: a white band over the glazed ground floor, frosted glass boxes with thin pale frames above it.
function frosted(width, bays, storey, floors) {
  const { parts, piece, band } = wall(width), white = rgb('e8ebe8'), frost = rgb('e9f2ee');
  band(SHOP - .1, SHOP + .95, white, .2, -.01);
  for (let f = 2; f <= floors; f++) band(f * storey - .16, f * storey, white, .16, -.01);
  for (let i = 0; i <= bays; i++) piece(Math.max(.06, Math.min(width - .06, i * width / bays)), .1, SHOP + .95, floors * storey, white, .16, -.01);
  for (let i = 0; i < bays; i++) for (let f = 1; f < floors; f++) if ((i * 5 + f * 3) % 4 < 2) piece((i + .5) * width / bays, width / bays - .14, Math.max(SHOP + .95, f * storey), (f + 1) * storey - .16, frost, .05);
  return parts;
}
// Jong-ro 62-1: black panels with short pale dashes that run in slanting waves.
function dashes(width, H) {
  const { parts, piece } = wall(width), black = rgb('26272c'), pale = rgb('b9babd'); piece(width / 2, width, SHOP, H - .1, black, .05, -.01);
  for (let r = 0, y = SHOP + .5; y < H - .6; r++, y += .62) for (let x = .7 + .55 * Math.sin(r * .55) + (r % 2) * .8; x < width - .55; x += 1.65) if (x > .55) piece(x, .95, y, y + .17, pale, .056);
  return parts;
}
const beige = rgb('d6cbae'), cream = rgb('e0d9c8'), alloy = rgb('a9b9af'), white = rgb('ececea'), pale = rgb('d5dcd9');
export const avenueFronts = {
  900: { 3: classic(21.9, 5, 6) },
  901: { 2: ymca(11.102, 1, 3.8, true), 3: ymca(7.355, 1, 3.8), 4: ymca(52.505, 9, 3.8) },
  902: { 0: tower(7.003, 43.1), 1: tower(6.501, 43.1), 2: tower(7.106, 43.1), 3: tower(6.403, 43.1) },
  903: { 4: metal(20.3, 5, 26.3 / 7, 7), 5: metal(7.94, 2, 26.3 / 7, 7), 6: metal(25.505, 7, 26.3 / 7, 7) },
  904: { 3: grid(10.504, 4, 42.5 / 9, 9, cream), 4: grid(9.643, 4, 42.5 / 9, 9, cream), 5: grid(12.567, 5, 42.5 / 9, 9, cream), 6: grid(10.916, 4, 42.5 / 9, 9, cream) },
  905: { 0: fins(15.77, 7, SHOP, 37.3, beige), 2: fins(36.735, 16, SHOP, 37.3, beige), 10: fins(21.219, 9, SHOP, 37.3, beige), 11: fins(36.566, 16, SHOP, 37.3, beige) },
  906: { 0: fins(25.85, 12, SHOP, 44.1, alloy, .16, .3), 1: fins(14.143, 7, SHOP, 44.1, alloy, .16, .3), 7: fins(16.53, 8, SHOP, 44.1, alloy, .16, .3) },
  907: { 1: slabs(9.405, 40 / 11, 11, white), 12: slabs(16.331, 40 / 11, 11, white) },
  908: { 0: frosted(17.3, 6, 3.5, 5), 3: frosted(15.2, 5, 3.5, 5), 4: frosted(17.801, 6, 3.5, 5) },
  909: { 3: dashes(15.2, 21) },
  910: { 0: fins(21.467, 5, SHOP, 28.6, pale, .1, .14), 7: fins(12.05, 3, SHOP, 28.6, pale, .1, .14) },
};
