// Front elevation reference: Wikimedia Commons, Seoul-National.Assembly-02.jpg.
// Estimated bays, rear elevation and lighting within the existing 58 m envelope.
export function buildAssembly(A) {
  const granite = 0xd8d4ca, trim = 0xeae6dc, shadow = 0x938f88;
  const slab = (y, w, h, d, color, bottom = false) =>
    A.box('stone', 0, y, 0, w, h, d, 0, color, 0, 0, bottom);

  slab(-6, 95, 14.5, 75, 0xbab5aa);
  slab(8.5, 96, .5, 76, trim);
  // Two flights with an intermediate landing and stepped stone cheeks.
  for (let i = 0; i < 50; i++) {
    const depth = i === 24 ? 2.4 : .36;
    const z = 38 + i * .36 + (i > 24 ? 2.04 : 0) + depth / 2;
    const top = 9 - i * .18;
    A.box('stone', 0, -2, z, 40, top + 2, depth, 0, granite);
    for (const s of [-1, 1]) A.box('stone', s * 20.55, -2, z, 1.1, top + 2.5, depth, 0, trim);
  }

  // Recessed windows behind continuous horizontal spandrels and stone piers.
  A.box('glass', 0, 9, 0, 80, 24, 60, 0, 0x84909a, 2, 4);
  for (let i = 0; i < 6; i++) slab(9 + i * 4, 80.6, 1.36, 60.6, granite);
  for (const s of [-1, 1]) {
    for (let i = -20; i <= 20; i++) {
      if (s === 1 && Math.abs(i) < 4) continue;
      A.box('stone', i * 2, 9, 30.1 * s, .63, 24, .78, 0, granite);
    }
    for (let i = -15; i <= 15; i++)
      A.box('stone', 40.1 * s, 9, i * 2, .78, 24, .63, 0, granite);
  }
  // Bronze screen above the glazed central doors.
  A.box('metal', 0, 15, 30.65, 15.6, 18, .8, 0, 0x775b43);
  for (let i = -18; i <= 18; i++)
    A.box('metal', i * .42, 15, 31.12, .11, 18, .18, 0, 0xb29970);
  for (let i = 0; i < 6; i++)
    A.box('metal', 0, 15 + i * 3, 31.22, 15.6, .18, .15, 0, 0x564737);
  A.box('glass', 0, 9, 30.6, 15.6, 6, .65, 0, 0x485665, 2, 3);
  for (let i = -4; i <= 4; i++)
    A.box('stone', i * 1.95, 9, 31.1, .24, 6, .48, 0, trim);
  A.box('stone', 0, 14.6, 31.75, 16, .44, 3, 0, trim, 0, 0, true);
  A.box('glow', 0, 14.53, 32.9, 15.4, .09, .16, 0, 0xffdb9f, 0, 0, true);

  // Eight front and rear, four additional columns per side.
  function column(x, z) {
    for (const [y, r0, r1, h, color] of [
      [9, 1.59, 1.59, .48, shadow], [9.48, 1.51, 1.34, .42, trim],
      [9.9, 1.34, 1.23, 22.4, granite], [32.3, 1.23, 1.56, .7, trim],
    ]) A.frustum('heritage', x, y, z, r0, r0, r1, r1, h, 8, Math.PI / 8, color, 0, 0, false, false);
    A.frustum('glow', x, 32.83, z, 1.63, 1.63, 1.63, 1.63, .12, 8, Math.PI / 8, 0xfff8ec, 0, 0, false, true);
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 8; i++) column((i - 3.5) * 12, s * 34);
    for (let i = 1; i < 5; i++) column(s * 42, i * 13.6 - 34);
  }
  slab(33, 93, .55, 73, shadow, true);
  slab(33.55, 94, .54, 74, trim, true);
  A.box('heritage', 0, 34.09, 0, 93.6, 2.95, 73.6, 0, granite);
  A.box('glow', 0, 37, 0, 93.8, .08, 73.8, 0, 0xffda91, 0, 0, true);
  slab(37.04, 94, .35, 74, shadow, true);
  slab(37.39, 95, .61, 75, trim, true);
  for (const [y, r, h, color] of [[38, 22.5, .6, shadow], [38.6, 22, 2.9, granite], [41.5, 22.3, .5, trim]])
    A.frustum('stone', 0, y, 0, r, r, r, r, h, 48, 0, color);
  A.dome('heritage', 0, 42, 0, 21.7, 16, 21.7, 72, 14, 0x92c2b3,
    { ribs: 24, ribHex: 0x608e83, ribThick: .15 });
}
