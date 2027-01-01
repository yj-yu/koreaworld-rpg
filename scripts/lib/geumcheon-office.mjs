// Geumcheon-gu Office in fine detail. The game had one block 59.6 m high over the whole mapped outline of 139 m.
// The outline is mapped. The parts, their order and proportions follow the district's own labelled view of the complex and
// published photographs of the plaza side (looked at, never copied): eight storeys of glass that float on round columns over
// the open "gate", the council under a stone terrace on the left with its leaning metal end, the health centre on the right.
// Heights are scaled from the length of the outline. The rear, planting, lit rooms and sizes of small parts are estimates.
// No emblem and no banner.
import { hash, pack } from './namsan-hotels.mjs';
import { pair, width } from './severance-towers.mjs';
import { civicKit } from './civic-detail.mjs';
import { civicYard } from './civic-yard.mjs';
import { heightAt } from '../bake-props.mjs';

const { floor, round, min, max } = Math;

export async function geumcheonOffice(site) {
  const k = civicKit(site, [['trim', [176, 182, 180]], ['frame', [138, 158, 154]], ['steel', [172, 178, 178]], ['wood', [188, 142, 86]], ['black', [34, 40, 42]],
    ['white', [204, 206, 204]], ['name', [250, 252, 250], [214, 220, 216]], ['green', [64, 128, 80]], ['fin', [158, 182, 178]], ['slot', [52, 66, 68], [30, 32, 30]], ['bark', [92, 72, 54]]],
  { glass: 0x9fd0c6, opacity: .42, lights: 1.7 });
  const { cell, uv, png, strip, roof, put, tiled, write, world, detail, face, box, glassy, corner, hedge, drum, beam } = k;
  // Pale stone of the health centre and the terraces, 12 m by 5 m.
  cell('stone', 252, 516, 248, 104, (u, v, i, j) => pair([190, 188, 180].map(c => c * (i % 31 < .9 || j % 20.8 < .9 ? .85 : .95 + .07 * hash(floor(i / 31), floor(j / 20.8) + 5))), [5, 5, 5]));
  // Grey metal sheets of the council's end, 12 m by 6 m.
  cell('metal', 0, 612, 248, 124, (u, v, i, j) => pair([150, 153, 158].map(c => c * (i % 41 < 1 || j % 31 < 1 ? .74 : .95 + .08 * hash(floor(i / 41), floor(j / 31) + 11))), [5, 5, 6]));
  const { ground, deck, foot: slab, health, top, floors: n } = site.levels3;
  const { tower: [ta, tb, td, te], gate: [ga, gb], council: [ca, cb], terrace, clinic, wide: L, back: D } = site;
  const G = (x, z) => heightAt(x, z) - site.dem, W = (a, d) => world(site.at(a, d)), wall = (a, d, b, e) => strip(W(a, d), W(b, e));
  const tops = uv('deck').slice(0, 3), low = ground - 6, h = (top - 1.3 - slab) / n;
  const ring = (a, b, d, e) => [W(b, e), W(a, e), W(a, d), W(b, d)];
  const rim = (q, Y, t = .5) => {
    q.forEach((p, i) => { const s = strip(p, q[(i + 1) % 4]); s.extrusion(0, s.length, Y - .3, Y, -.35, .08, uv('trim')); });
    roof(q, Y - t, tops);
    const r = [...q].reverse(); r.forEach((p, i) => { const s = strip(p, r[(i + 1) % 4]); s.surface(0, s.length, Y - t, Y, .35, uv('grey')); });
  };
  const under = (a, b, d, e, y, name = 'soffit') => { const s = wall(a, d, b, d); s.cap(0, s.length, y, 0, d - e, uv(name)); };
  const columns = (list, d, y, Y, r = .62) => list.forEach(a => { const [x, z] = W(a, d); drum(x, z, y, Y, r, r, 'white', '', 12); });

  // ---- the floating slab ------------------------------------------------------------------------------------------------------------
  // One storey of the plaza side between a and b, "back" metres behind the front plane.
  function bay(a, b, j, back, o = {}) {
    const y = slab + j * h, f = wall(a, td, b, td), s = back ? wall(a, td + back, b, td + back) : f;
    glassy(s, 0, s.length, y, h, { seed: j * 7 + round(a), rails: 3, sash: 2.4, back: .7, deep: .13, ...o });
    if (!back) return;
    f.cap(0, f.length, y + h, 0, -back, uv('soffit')); f.cap(0, f.length, y, -back, 0, uv('deck'));
    for (const e of [wall(a, td, a, td + back), wall(b, td + back, b, td)]) e.surface(0, e.length, y, y + h, 0, uv('slot'));
  }
  // Panels of the front from the right as seen, and the darker joints that stand a little behind them.
  const dark = new Set([1, 3, 5, 7, 11]), edges = [ta, ta + 5.2, ta + 6.6, ga, gb, gb + 3.6, gb + 6.2, gb + 10.8, gb + 13.6, gb + 31, gb + 33.4, gb + 38.6, gb + 40.2, tb];
  const joint = new Set([1, 5, 7, 9, 11]);
  for (let j = 0; j < n; j++) for (let i = 0; i + 1 < edges.length; i++) {
    const a = edges[i], b = edges[i + 1], gateway = a === ga, notch = j === 6 && i >= 4 && i <= 7 || j === 4 && (i === 8 || i === 9);
    if (gateway) bay(a, b, j, j < 6 ? site.recess : .25, { tint: 'dim', rails: 3, sash: 2.3 });
    else if (notch) bay(a, b, j, 1.7, { rails: 2, sash: 2.2 });
    else bay(a, b, j, joint.has(i) ? .8 : 0, joint.has(i) ? { rails: 2 } : {});
  }
  { // rails before the open slots
    for (const [a, b, j] of [[gb, gb + 13.6, 6], [gb + 13.6, gb + 33.4, 4]]) {
      const s = wall(a, td, b, td), y = slab + j * h; s.extrusion(0, s.length, y + 1.05, y + 1.15, -.12, 0, uv('steel'));
      detail(() => { for (let t = .4; t < s.length; t += 1.3) s.extrusion(t - .03, t + .03, y, y + 1.05, -.1, -.04, uv('steel')); });
    }
  }
  for (const [s, seed] of [[wall(tb, te, ta, te), 3], [wall(ta, te, ta, td), 5]]) for (let j = 0; j < n; j++) glassy(s, 0, s.length, slab + j * h, h, { seed: seed * 31 + j, rails: 2, sash: 2.6, back: .7 });
  { // west end: clear skin on a steel frame, long fins that run past both corners
    const s = wall(tb, td, tb, te), l = s.length;
    for (let j = 0; j < n; j++) glassy(s, 0, l, slab + j * h, h, { seed: 211 + j, rails: 2, sash: 3, back: 2.2, tint: 'skin' });
    detail(() => {
      for (let y = slab + 6; y < top - .6; y += 1.5) s.extrusion(l * .48, l + 1.5, y, y + .09, .5, 1.5, uv('fin'));
      for (const [a, b] of [[.03, .24], [.24, .45]]) for (let j = 0; j < n; j += 2) {
        const y = slab + j * h; beam(s.p(l * a, y, -.5), s.p(l * b, y + h, -.5), .2, 'fin'); beam(s.p(l * b, y + h, -.5), s.p(l * a, y + 2 * h, -.5), .2, 'fin');
      }
    });
    for (const t of [.03, .24, .45]) s.extrusion(l * t - .14, l * t + .14, slab, top - .4, -.62, -.34, uv('fin'));
  }
  { const q = ring(ta, tb, td, te); for (let i = 0; i < 4; i++) if (i !== 3) corner(q[(i + 3) % 4], q[i], q[(i + 1) % 4], slab, top - .4); }
  q4(ring(ta, tb, td, te), slab + n * h, top - .3); rim(ring(ta, tb, td, te), top, 1.1);
  function q4(q, y, Y) { q.forEach((p, i) => { const s = strip(p, q[(i + 1) % 4]); s.surface(0, s.length, y, Y, 0, uv('frame')); }); }
  under(ta, tb, td, te, slab);
  // Garden and plant on the roof (the district's "sky park").
  box(ring(ga + 2, gb + 3, td + 9, te - 2), top - 1.2, top + 2.6, 'metal', 'deck');
  [[ta + 3, ga - 2], [gb + 6, gb + 20], [gb + 24, tb - 6]].forEach(([a, b], i) => hedge(ring(a, b, td + 2, td + 5), top - 1.1, 1.7, i * 7 + 3));
  detail(() => { for (let a = gb + 8; a < tb - 8; a += 3.2) { const q = ring(a, a + 2.6, td + 9, td + 12.5); box(q, top - .7, top - .55, 'black'); } });
  { const s = wall(ta, td, tb, td), t = '금천구청', K = .17, w = width(t, K); write((m, y) => s.p(site.sign - ta + w - m, y, .3), t, K, top - 4.6, 'name'); }
  // Columns: on the clinic's roof, on the terrace and down to the ground beside the gate.
  columns([ta + 1.8, ta + 8.4], td + 2, health - .2, slab); columns([ta + 1.8, ta + 8.4], te - 2, health - .2, slab);
  columns([gb + 1.6, gb + 7.6], td + 1.6, ground - 1, slab); columns([gb + 1.6, gb + 7.6], te - 2, ground - 1, slab);
  columns([tb - 11, tb - 2.4], td + 1.6, deck - .2, slab); columns([tb - 11, tb - 2.4], te - 2, deck - .2, slab);
  { // storey between the slab and the terrace, with long metal bands
    const [a, b] = site.link, q = ring(a, b, td + 1, te - 1);
    q.forEach((p, i) => {
      const s = strip(p, q[(i + 1) % 4]), m = slab - 2.2;
      glassy(s, 0, s.length, deck, m - deck, { seed: 300 + i, rails: 2, sash: 1.5 }); s.surface(0, s.length, m, slab, -.05, uv('grey'));
      detail(() => { for (let y = m + .1; y < slab - .1; y += .55) s.extrusion(0, s.length, y, y + .2, -.05, .16, uv('steel')); });
    });
  }

  // ---- council ----------------------------------------------------------------------------------------------------------------------
  {
    const plate = deck - 1.1, base = ground + 5.2, end = cb - 5, q = ring(ca, end - 2.6, 0, D);
    // Glass ground floor behind the line of columns.
    ring(ca + 1, end - 3, 3.4, D).forEach((p, i, r) => { const s = strip(p, r[(i + 1) % 4]); s.surface(0, s.length, low, ground - .4, 0, uv('concrete')); glassy(s, 0, s.length, ground - .4, base - ground + .4, { seed: 330 + i, rails: 2, sash: 2, room: 'lobby', back: 1 }); });
    under(ca, end, 0, D, base); columns([ca + 2, ca + 13, ca + 24, ca + 35, ca + 46, ca + 57], 1, ground - 1.6, base, .45);
    q.forEach((p, i) => {
      const s = strip(p, q[(i + 1) % 4]), l = s.length, m = (base + 1 + plate) / 2;
      s.surface(0, l, base, base + 1, 0, uv('stone', 0, 1, .2, 0));
      for (const [y, Y] of [[base + 1, m], [m, plate]]) glassy(s, 0, l, y, Y - y, { seed: 340 + i + round(y), rails: 2, sash: 3, back: 1 });
      // Groups of upright boards before the glass.
      detail(() => { for (let a = 1; a < l - .5; a += 1.5) if (hash(floor(a / 3), i + 9) > .32) for (const [y, Y] of [[base + 1.1, m - .15], [m + .15, plate - .1]]) s.extrusion(a - .06, a + .06, y, Y, .12, .42, uv('wood')); });
    });
    // The terrace is one plate that runs on towards the gate.
    const t = ring(terrace, cb - 3, -2.4, D); t.forEach((p, i) => { const s = strip(p, t[(i + 1) % 4]); s.surface(0, s.length, plate, deck, 0, uv('stone', 0, 1, .22, 0)); });
    roof(t, deck, tops); under(terrace, cb - 3, -2.4, D, plate); columns([terrace + 1.4, terrace + 8], -.6, ground - 1, plate, .5);
    { const s = wall(terrace, -2.4, cb - 3, -2.4), e = wall(terrace, D, terrace, -2.4); for (const r of [s, e]) { r.extrusion(0, r.length, deck + 1.02, deck + 1.1, -.22, -.12, uv('steel')); detail(() => { for (let a = .3; a < r.length; a += 2.4) r.extrusion(a - .03, a + .03, deck, deck + 1.02, -.2, -.14, uv('steel')); }); } }
    [[terrace + 3, terrace + 11, 6, 9], [tb + 3, tb + 11, 1, 3.4]].forEach(([a, b, d, e], i) => { const r = ring(a, b, d, e); box(r, deck, deck + .5, 'stone', 'leaves'); hedge(r, deck + .48, .7, i * 5 + 41, 'flowers'); });
    // Chamber behind the terrace under a wide metal roof, with a low round lantern.
    const [ra, rb] = site.canopy, R = deck + 4.4, c = ring(ra + 5, rb - 3, 5, D - 1);
    c.forEach((p, i) => { const s = strip(p, c[(i + 1) % 4]); glassy(s, 0, s.length, deck, R - deck, { seed: 370 + i, rails: 2, sash: 2, back: .9 }); });
    box(ring(ra, rb, -1.6, D), R, R + .95, 'metal', 'metal'); under(ra, rb, -1.6, D, R, 'pale');
    { const [x, z] = W(ra + 13, 12); drum(x, z, R + .8, R + 2.5, 5.2, 4.7, 'steel', 'metal', 20); drum(x, z, R + 2.5, R + 3.1, 3.6, 2.6, 'metal', 'metal', 20); }
    columns([ra + 2, ra + 12, rb - 5], .2, deck, R, .28);
    // Leaning sheets of metal at the west end, three blades with open joints.
    const y = ground + 4.4, Y = R + .95;
    for (const [d, e, lean, drop] of [[-2.2, 6.4, 0, 0], [7.2, 14.2, .5, 1.5], [15, D, 1.1, .5]]) {
      const p = (a, q, v) => { const [x, z] = W(a, q); return [x, v, z]; }, A = end - 4.5 + lean, B = end - .6 + lean, C = cb - 3.4, E = cb - lean, T = Y - drop, m = (u0, v0) => uv('metal', 0, u0, v0, 0);
      face([p(B, d, y), p(E, d, T), p(E, e, T), p(B, e, y)], m((e - d) / 12, 1));                       // outer face, leaning out
      face([p(A, d, y), p(C - 3.4, d, T), p(E, d, T), p(B, d, y)], m(.5, 1));
      face([p(B, e, y), p(E, e, T), p(C - 3.4, e, T), p(A, e, y)], m(.5, 1));
      face([p(A, e, y), p(C - 3.4, e, T), p(C - 3.4, d, T), p(A, d, y)], m((e - d) / 12, 1));
      face([p(C - 3.4, e, T), p(E, e, T), p(E, d, T), p(C - 3.4, d, T)], uv('metal', 0, .3, .5, 0));
      face([p(A, d, y), p(B, d, y), p(B, e, y), p(A, e, y)], uv('soffit'));
    }
    columns([end - 2.6], 2, ground - 2.4, y + .1, .6); columns([end - 2.6], D - 3, ground - 2.4, y + .1, .6);
  }

  // ---- health centre ----------------------------------------------------------------------------------------------------------------
  {
    const [a, b] = clinic, base = ground + 3.8, m = 4, q = (health - .5 - base) / m;
    ring(a + 1.5, b - 1, 3, D).forEach((p, i, r) => { const s = strip(p, r[(i + 1) % 4]); s.surface(0, s.length, low, ground - .4, 0, uv('concrete')); glassy(s, 0, s.length, ground - .4, base - ground + .4, { seed: 400 + i, rails: 2, sash: 2, room: 'lobby', back: 1 }); });
    under(a, b, 0, D, base); columns([a + 1.4, a + 8.6, a + 15.8, b - 1.6], 1, ground - 1, base, .45);
    const f = wall(a, 0, b, 0), e = wall(a, D, a, 0), g = wall(b, 0, b, D), r = wall(b, D, a, D);
    // Printed glass on the street side and round the east corner: panes of uneven width.
    for (const [s, seed] of [[f, 1], [e, 2]]) for (let j = 0; j < m; j++) {
      glassy(s, 0, s.length, base + j * q, q, { seed: seed * 50 + j, rails: 2, sash: 1.25, back: .8 });
      for (let t = 0, i = 0; t < s.length - 1.3; t += 1.25, i++) if (hash(i + seed * 40, j + 3) > .66) s.surface(t + .06, t + 1.19, base + j * q + .1, base + (j + 1) * q - .1, .02, uv('fin'));
    }
    // Stone with small upright windows towards the gate and at the rear.
    for (const [s, seed] of [[g, 1], [r, 2]]) {
      tiled(s, 0, s.length, base, health - .5, 0, 'stone', 12, 5);
      for (let j = 0; j < m; j++) for (let t = 1.4, i = 0; t < s.length - 1.8; t += 2.7, i++) if (hash(i + seed * 13, j) > .22) {
        const l = t + .5 * hash(i, j + seed), y = base + j * q + .9; put(s, l, l + 1.05, y, y + 1.75, .03, 'room' + floor(hash(i + seed, j + 5) * 8), .1, .19, .15, .6);
        detail(() => { s.extrusion(l - .06, l + 1.11, y + 1.75, y + 1.83, 0, .1, uv('frame')); s.extrusion(l - .06, l + 1.11, y - .08, y, 0, .1, uv('frame')); });
      }
    }
    corner(W(a, D), W(a, 0), W(b, 0), base, health - .5); rim(ring(a, b, 0, D), health);
    hedge(ring(a + 14, b - 1.5, 2, 6), health - .45, .8, 77); hedge(ring(a + 2, a + 10, 14, 19), health - .45, .8, 81);
    const t = '금천구보건소', K = .05, w = width(t, K); write((c, y) => f.p(1 + w - c, y, .14), t, K, health - 1.9, 'name');
  }

  // ---- forecourt --------------------------------------------------------------------------------------------------------------------
  const { paving, flag, pine } = civicYard(k, G); paving(site.yard.map(p => W(...p)), 'granite');
  site.flags.forEach((p, i) => flag(W(...p), ['white', 'name', 'green'][i], 10, 'steel'));
  site.pines.forEach(([a, d, t], i) => pine(W(a, d), t, i + 3));
  const asset = await pack(k, () => png({ colours: 256, dither: .6 })), rect = (a, b, d, e) => [[b, e], [a, e], [a, d], [b, d]].map(p => site.at(...p));
  return { asset, coll: [{ pts: rect(ta, tb, td, te), low: slab, h: top }, { pts: rect(...site.link, td + 1, te - 1), low: deck - 1.1, h: slab }, { pts: rect(terrace, cb - 3, -2.4, D), low: deck - 1.1, h: deck },
    { pts: rect(ca + 1, cb - 8, 3.4, D), low, h: deck - 1.1 }, { pts: rect(ca, cb - 5, 0, 3.4), low: ground + 5.2, h: deck - 1.1 }, { pts: rect(cb - 9, cb, -2.2, D), low: ground + 4.4, h: deck + 5 },
    { pts: rect(...clinic, 3, D), low, h: health }, { pts: rect(...clinic, 0, 3), low: ground + 3.8, h: health }] };
}
