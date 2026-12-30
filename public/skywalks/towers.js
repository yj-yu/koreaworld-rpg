// The towers. Their outline is what a source tells of it (the X of Yeongcheon for a star, the eighteen rings of Uiryeong); `gate`, `a` and `arch` are the
// usual shapes and stand where no source describes the tower. S: sculpt() in the frame of the bridge, t: place along it, foot: ground, deck and top: heights.
const { PI, cos, sin, max } = Math;
const WHITE = [.86, .87, .86], CONCRETE = [.62, .61, .58], LAMP = [.96, .94, .86];

const TOWER = {
  gate(S, { t, foot, deck, top, x, r }) {
    for (const s of [-1, 1]) S.bar([s * (x + .5), foot, t], [s * x, top, t], r, r * .75, 8, WHITE, 1);
    for (const y of [top - .5, (deck + top) / 2 + 1.2, foot + (deck - foot) * .55]) if (y < deck - 1 || y > deck + 2.6) S.box(0, y - r * .6, t, 2 * x, r * 1.2, r * 1.3, WHITE, { bottom: true });
  },
  a(S, { t, foot, deck, top, x, r }) {
    const wide = x + max(.6, (top - foot) * .09), at = y => x * .15 + (wide - x * .15) * (top - y) / (top - foot);
    for (const s of [-1, 1]) S.bar([s * max(wide, at(foot)), foot, t], [s * x * .15, top, t], r, r * .7, 8, WHITE, 1);
    S.box(0, deck - 1, t, 2 * at(deck), r * 1.4, r * 1.4, WHITE, { bottom: true });
    for (const s of [-1, 1]) S.box(s * x / 2, top - 1.4, t, x, .4, .5, WHITE, { bottom: true }); // saddles of the two cables
  },
  // two legs that cross over the walkway
  x(S, { t, foot, deck, top, x, r }) {
    const cross = deck + (top - deck) * .52, wide = x + (deck - foot) * .1, high = x * 1.25;
    for (const s of [-1, 1]) {
      S.bar([s * wide, foot, t], [s * (x + .4), deck, t], r, r, 8, WHITE);
      S.bar([s * (x + .4), deck, t], [0, cross, t + s * r * .5], r, r * .9, 8, WHITE);
      S.bar([0, cross, t + s * r * .5], [-s * high, top, t], r * .9, r * .7, 8, WHITE, 1);
    }
    S.box(0, deck - 1, t, 2 * x + .8, r * 1.3, r * 1.3, WHITE, { bottom: true });
  },
  arch(S, { t, foot, deck, top, x, r }) {
    const spring = deck + (top - deck) * .45, n = 10;
    for (const s of [-1, 1]) S.bar([s * (x + .4), foot, t], [s * (x + .1), spring, t], r, r * .9, 8, WHITE);
    const at = i => { const a = PI * i / n; return [-cos(a) * (x + .1), spring + sin(a) * (top - spring), t]; };
    for (let i = 0; i < n; i++) S.bar(at(i), at(i + 1), r * .85, r * .85, 6, WHITE);
  },
  // two masts with rings one above another between them
  rings(S, k) {
    TOWER.gate(S, k);
    const { t, deck, top, x } = k, N = 18, low = deck + 3.4, gap = (top - low - 1) / N, R = x * .82;
    for (let j = 0; j < N; j++) {
      const y = low + gap * (j + .5), m = 12, at = i => { const a = 2 * PI * i / m; return [cos(a) * R, y + sin(a) * gap * .4, t + sin(a) * R * .5]; };
      for (let i = 0; i < m; i++) S.bar(at(i), at(i + 1), .06, .06, 3, WHITE);
    }
  },
};

export function* buildTowers(S, plan) {
  const { b, towers, cables, deck, under } = plan;
  for (const [i, t] of towers.entries()) {
    const top = cables.top[i], y = deck(t), foot = under(t) - .5, x = cables.off, r = max(.22, (top - foot) / 75);
    S.mark(0, 0);
    S.box(0, foot - 1.2, t, 2 * x + 3 + r * 4, 2.2, 3 + r * 3, CONCRETE, { taper: .9 });
    TOWER[b.shape](S, { t, foot, deck: y, top, x: x + r + .12, r });
    // where the cables lie on the tower, and a lamp on it at night
    for (const s of [-1, 1]) S.box(s * x, top - .35, t, .5 + r, .5, .9, CONCRETE, { bottom: true });
    if (b.night) S.mark(0, 1).box(0, y + (top - y) * .5, t, .16, .16, r * 2 + .3, LAMP, { bottom: true }).mark(0, 0);
    yield;
  }
}
