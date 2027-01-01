import { brick, bronze, charcoal, panel, pearl, steel } from './windows.mjs';

// Keep the covered pavement open. Only the shaft itself reaches the
// collision line. Inside the porch, a pair of glazed returns meet the doors.
function shopfront(L, e, i, site, start, end) {
  const { b, d } = L, { quad } = e;
  const size = end - start;
  if (size < 1.24) return;
  const count = Math.max(1, Math.round(size / 4));
  const trim = site.form === 'ilsan' ? bronze : steel;
  for (let j = 0; j < count; j++) {
    const l = start + j * size / count, r = start + (j + 1) * size / count;
    const a = l + .48, c = r - .48, center = (a + c) / 2;
    const slot = (i + j + site.number) % 6;
    L.foyer(b, panel(e, l, r, -.32, 5.12, .034), 7);
    L.foyer(b, panel(e, a, c, .54, 3.81, .112), slot > 2 ? 6 : slot);
    quad(d, a, c, 2.98, 3.07, .185, charcoal);
    if (c - a > 1.4) quad(d, center - .051, center + .051, .51, 3.82, .19, charcoal);
    quad(d, a - .08, c + .08, .38, .54, .26, trim);
    for (const s of [a, c]) quad(d, s - .062, s + .062, .54, 3.86, .176, charcoal);
    quad(d, a - .1, c + .1, 3.81, 3.99, .16, trim);
  }
}

function entry(L, e, i, site, width, stone, warm) {
  const { b, d } = L, { len, p, quad, bar } = e;
  const left = (len - width) * .5, right = len - left;
  const frame = warm ? bronze : steel;
  quad(b, 0, left, -7, 4.87, 0, stone);
  quad(b, right, len, -7, 4.87, 0, stone);
  quad(b, left, right, -7, -1.4, -.27, charcoal);
  shopfront(L, e, i, site, 0, left - .38);
  shopfront(L, e, i + 2, site, right + .38, len);
  for (const [side, sign] of [[left, 1], [right, -1]]) {
    const a = side + sign * .34;
    bar(b, side - .3, side + .3, -2.3, 5.61, -.35, .39, frame);
    b.pushQuad(0, p(a, -1.8, .39), p(a, 4.27, .39), p(a, 4.27, -.29), p(a, -1.8, -.29), charcoal);
    L.light(d, panel(e, side - .044, side + .044, 1.89, 3.79, .45), warm ? 'amber' : 'pearl');
    if (sign < 0) {
      // Card reader and call button, outside the moving panels.
      bar(d, side - .17, side + .17, .99, 1.59, .39, .5, charcoal);
      quad(d, side - .125, side + .125, 1.31, 1.52, .52, steel);
      L.light(d, panel(e, side - .045, side + .045, 1.09, 1.15, .52), 'green');
    }
    quad(d, side - .32, side + .32, -.36, .45, .45, charcoal);
    for (let j = 0; j < 4; j++) {
      quad(d, side - .31, side + .31, 1 + j * .91, 1.04 + j * .91, .42, steel);
    }
  }
  for (let i = 0; i < 4; i++) {
    const a = left + i * width / 4, c = a + width / 4;
    L.foyer(b, panel(e, a, c, -1.4, 4.2, -.26), i < 2 ? 0 : 1);
    // A darker transom sits above each door, behind the canopy fascia.
    L.foyer(d, panel(e, a + .075, c - .075, 3.25, 4.03, -.185), i % 2 ? 4 : 3, 0xa7b1c0);
    bar(d, a - .057, a + .057, -.5, 4.17, -.26, -.15, charcoal);
    if (i === 1 || i === 2) {
      const s = i === 1 ? c - .17 : a + .17;
      bar(d, s - .027, s + .027, .74, 1.79, -.19, -.07, pearl);
    }
  }
  for (let i = 0; i < 4; i++) {
    const a = left + width * i / 4;
    quad(d, a + .085, a + width / 4 - .085, .96, 1.04, -.139, steel);
    quad(d, a, a + width / 4, .03, .16, -.136, charcoal);
  }
  quad(b, left, right, 3.14, 3.25, -.19, charcoal);
  bar(b, left - .75, right + .75, 4.02, 4.32, -.35, 3.18, charcoal);
  bar(b, left - .69, right + .69, 4.32, 4.87, -.13, 3.05, frame);
  quad(b, left - .71, right + .71, 4.77, 4.89, 3.09, pearl);
  L.light(b, panel(e, left - .49, right + .49, 4.11, 4.22, 3.22), warm ? 'amber' : 'white');
  for (let i = 0; i < 5; i++) {
    const a = left + width * (i + .5) / 5;
    L.light(d, [p(a - .1, 3.97, 1.85), p(a + .1, 3.97, 1.85),
      p(a + .1, 3.97, 2.19), p(a - .1, 3.97, 2.19)], 'lobby');
  }
}

// Apartments start on the fourth floor. The darker stone plinth extends
// below grade at the low end of a sloping plot.
export function foyer(L, e, i, site, deck) {
  const { b, d } = L, { len, quad } = e;
  const warm = site.form === 'ilsan';
  const cladding = warm ? brick : 0x70767a;
  const door = i === site.entry;
  if (door) {
    entry(L, e, i, site, Math.min(7.2, len - 2), cladding, warm);
    quad(b, 0, len, 4.87, 5.32, 0, cladding);
  } else {
    quad(b, 0, len, -7, 5.32, 0, cladding);
    shopfront(L, e, i, site, 0, len);
  }
  quad(b, 0, len, 5.32, deck, 0, cladding);
  quad(b, 0, len, 5.12, 5.38, .092, warm ? bronze : steel);
  const bays = Math.max(1, Math.round(len / 4.4));
  for (let j = 0; j < bays; j++) {
    const s = j * len / bays + .54, t = (j + 1) * len / bays - .54;
    L.room(b, e, 9 * i + j, s, t, 5.65, deck - .34, 0xf2efeb, .11, 1, 3);
    const at = (s + t) / 2;
    if (t - s > 2.35) quad(d, at - .064, at + .064, 5.65, deck - .34, .18, charcoal);
    quad(d, s, t, 5.65, 6.16, .17, cladding);
    quad(d, s - .06, t + .06, (5.3 + deck) * .5, (5.7 + deck) * .5, .21, cladding);
  }
  quad(b, 0, len, deck - .29, deck + .04, .18, warm ? bronze : pearl);
}
