// Buildings of a substation: the control house, the hall of gas insulated switchgear, the whole station under one roof as in towns.
// ESTIMATED: sizes, walls and openings. No mark, colour or lettering of an operator.
const WALL = [.8, .78, .73];
const BASE = [.55, .54, .52];
const SHEET = [.72, .76, .78];
const BAND = [.36, .45, .52];
const GLASS = [.2, .27, .32];
const DOOR = [.42, .47, .5];
const LOUVRE = [.5, .53, .54];
const ROOF = [.5, .5, .48];
const LAMP = [1, .88, .66];

function shell(S, l, b, h, wall, base = 1) {
  S.box(0, -.3, 0, l + .1, base + .3, b + .1, BASE);
  S.box(0, base, 0, l, h - base, b, wall, { top: ROOF });
  for (const e of [-1, 1]) { S.box(e * (l / 2 - .12), h, 0, .3, .7, b + .06, wall); S.box(0, h, e * (b / 2 - .12), l - .5, .7, .3, wall); }
}
/** Panel on the wall: side 0 +z, 1 +x, 2 -z, 3 -x; t along it, y foot */
function panel(S, side, l, b, t, y, w, h, col, thick = .08) {
  const x = side % 2, e = side === 0 || side === 1 ? 1 : -1;
  return x ? S.box(e * (l / 2 + thick / 2), y, t, thick, h, w, col, { bottom: true }) : S.box(t, y, e * (b / 2 + thick / 2), w, h, thick, col, { bottom: true });
}
function lamp(S, side, l, b, t, y) {
  S.mark(0, 1);
  panel(S, side, l, b, t, y, .5, .22, LAMP, .25);
  S.mark();
}

export function control(S, { l, b, h }, lod) {
  if (!lod) return S.box(0, -.3, 0, l, h + 1, b, WALL, { top: ROOF });
  shell(S, l, b, h, WALL, .6);
  const floors = h > 6 ? 2 : 1, n = Math.max(2, Math.floor(b / 4.2));
  for (const side of [1, 3]) for (let f = 0; f < floors; f++) for (let i = 0; i < n; i++) {
    if (side === 3 && !f && i === n - 1) continue;
    const t = -b / 2 + (i + .5) * b / n;
    S.mark(0, side === 3 && i % 3 === 0 ? .5 : 0);
    panel(S, side, l, b, t, 1.4 + f * 3.8, 2.1, 1.5, GLASS);
    S.mark();
    if (lod > 1) panel(S, side, l, b, t, 1.3 + f * 3.8, 2.4, .1, WALL, .16);
  }
  const t = -b / 2 + (n - .5) * b / n;
  panel(S, 3, l, b, t, .05, 1.9, 2.3, DOOR);
  S.box(-l / 2 - .8, 2.6, t, 1.6, .18, 3, ROOF, { bottom: true });
  lamp(S, 3, l, b, t, 2.9);
  if (lod > 1) {
    S.box(-l / 2 - .7, -.1, t, 1.4, .18, 2.4, BASE);
    for (const e of [-.25, .2]) S.box(e * l, h, e * b, 1.7, 1.1, 1, LOUVRE); // air conditioning on the roof
  }
  return S;
}

export function switchgear(S, { l, b, h }, lod) {
  if (!lod) return S.box(0, -.3, 0, l, h + 1, b, SHEET, { top: ROOF });
  shell(S, l, b, h, SHEET, 1.2);
  const n = Math.max(3, Math.round(l / 9));
  for (const side of [0, 2]) {
    panel(S, side, l, b, 0, h * .72, l - 1, h * .12, BAND);
    for (let i = 0; i < n; i++) panel(S, side, l, b, -l / 2 + (i + .5) * l / n, 1.7, l / n * .5, 1.1, LOUVRE);
    if (lod > 1) for (let i = 0; i <= n * 2; i++) panel(S, side, l, b, -l / 2 + .15 + i * (l - .3) / n / 2, 1.2, .22, h - 1.3, SHEET, .14);
  }
  panel(S, 3, l, b, 0, .05, Math.min(6, b * .5), h * .62, DOOR, .12); // where the crane brings the switchgear in
  lamp(S, 3, l, b, 0, h * .7);
  const m = Math.max(2, Math.round(l / 16));
  for (let i = 0; i < m; i++) S.bar([-l / 2 + (i + .5) * l / m, h, 0], [-l / 2 + (i + .5) * l / m, h + 1.3, 0], .55, .55, lod > 1 ? 8 : 5, LOUVRE, 1);
  return S;
}

export function indoor(S, { l, b, h }, lod) {
  if (!lod) return S.box(0, -.3, 0, l, h + 1, b, WALL, { top: ROOF });
  shell(S, l, b, h, WALL, 1);
  for (const side of [0, 1, 2, 3]) {
    const L = side % 2 ? b : l, n = 4;
    panel(S, side, l, b, 0, h * .47, L + .1, .35, BASE, .1);
    for (let i = 0; i < n; i++) {
      const t = -L / 2 + (i + .5) * L / n;
      if (side === 3 && i === 1) continue;
      if (side !== 3) panel(S, side, l, b, t, 1.2, L / n * .6, 3.4, side === 1 ? DOOR : LOUVRE); // chambers of the transformers behind doors, air intakes
      S.mark(0, side === 3 && i === 2 ? .5 : 0);
      panel(S, side, l, b, t, h * .62, L / n * .5, 1.7, i % 2 ? GLASS : LOUVRE);
      S.mark();
      if (lod > 1 && side !== 3) for (let q = 1; q < 6; q++) panel(S, side, l, b, t, 1.2 + q * .55, L / n * .6, .07, BASE, .14);
    }
  }
  const t = -b / 8;
  panel(S, 3, l, b, t, .05, 2.2, 2.5, DOOR);
  S.box(-l / 2 - .9, 2.8, t, 1.8, .2, 3.6, ROOF, { bottom: true });
  lamp(S, 3, l, b, t, 3.1);
  for (const e of [-.26, .26]) {
    S.box(e * l, h, 0, 3.6, 1.9, b * .5, LOUVRE); // coolers of the transformers on the roof
    if (lod > 1) for (const f of [-.17, 0, .17]) S.bar([e * l, h + 1.9, f * b], [e * l, h + 2.1, f * b], 1.1, 1.1, 10, BASE, 1);
  }
  return S;
}
