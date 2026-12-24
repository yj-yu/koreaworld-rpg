// Yongsan-gu Office in fine detail. The game had an upright block over the mapped outline, which is the edge of the roof.
// The real building is a prism of blue glass that grows towards the top: all four walls lean out under a deep dark eave.
// Ten storeys and 44.6 m above ground were published when it opened in 2010. How far the walls lean, the low glass prow
// at the north end and the base follow published photographs of the street side (looked at, never copied). The rear, the
// roof racks, planting and lit rooms are estimates. The hall and council beside it are not built here. No emblem.
import { hash, pack } from './namsan-hotels.mjs';
import { mix, pair, width } from './severance-towers.mjs';
import { civicKit } from './civic-detail.mjs';
import { civicYard } from './civic-yard.mjs';
import { heightAt } from '../bake-props.mjs';

const { floor, round, min, max } = Math;

export async function yongsanOffice(site) {
  const k = civicKit(site, [['trim', [168, 178, 184]], ['frame', [104, 134, 150]], ['steel', [150, 158, 162]], ['black', [32, 38, 44]], ['white', [206, 208, 206]],
    ['name', [246, 250, 250], [210, 220, 222]], ['green', [64, 128, 80]], ['eave', [92, 106, 118], [12, 14, 16]], ['bark', [92, 72, 54]]], { glass: 0x6fb0cc, opacity: .5, lights: 1.6 });
  const { cell, uv, png, strip, roof, put, tiled, write, world, detail, face, pane, box, glassy, hedge, drum, beam } = k;
  cell('stone', 252, 516, 248, 104, (u, v, i, j) => pair([204, 202, 194].map(c => c * (i % 31 < .9 || j % 20.8 < .9 ? .85 : .95 + .07 * hash(floor(i / 31), floor(j / 20.8) + 5))), [5, 5, 5]));
  // One storey of the leaning walls, 12 m long: blue panes above, dark and pale upright panels of uneven width below.
  for (let n = 0; n < 4; n++) cell('bars' + n, n % 2 * 252, 626 + (n >> 1) * 68, 248, 64, (u, v, i, j) => {
    const p = floor(i / 6.2), t = hash(p, n * 7 + 1), room = floor(i / 41) + n * 13, lit = hash(room, 4) > .56, seam = i % 6.2 < 1;
    if (j < 2) return pair([128, 160, 174], [12, 14, 16]);
    if (j > 46) { const day = mix([74, 134, 160], [52, 104, 132], (j - 46) / 18).map(c => c * (seam ? .8 : .94 + .1 * hash(p, n + 60))); return pair(day, lit ? [34, 44, 48] : [6, 9, 12]); }
    const day = t > .6 ? [34, 50, 66] : t > .5 ? [122, 148, 160] : mix([82, 134, 162], [48, 90, 118], v);
    return pair(day.map(c => c * (seam ? .72 : 1)), seam ? [8, 10, 12] : t > .6 ? [6, 8, 10] : lit ? mix([214, 204, 172], [122, 112, 86], v) : [9, 13, 17]);
  });
  // Clear skin of the two ends, 12 m by 4 m: large panes in a steel grid.
  cell('skin', 0, 762, 248, 62, (u, v, i, j) => { const bar = i % 31 < 1.4 || j % 31 < 1.4, a = floor(i / 31), b = floor(j / 31); return pair(bar ? [150, 178, 190] : mix([96, 156, 182], [48, 96, 122], .3 + .6 * hash(a, b + 3)).map(c => c * (.96 + .08 * hash(i >> 2, j >> 2))), bar ? [12, 15, 17] : hash(a + 3, b) > .7 ? [58, 68, 66] : [9, 14, 18]); });

  const { ground, base, eave, top, floors: n, prow } = site.levels3, { rings, wide: L } = site, low = ground - 9;
  const G = (x, z) => heightAt(x, z) - site.dem, W = (a, d) => world(site.at(a, d)), wall = (a, d, b, e) => strip(W(a, d), W(b, e));
  const ring = (a, b, d, e) => [W(b, e), W(a, e), W(a, d), W(b, d)], tops = uv('deck').slice(0, 3), mid = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t);
  // A wall between two plan lines at two heights. t runs clockwise on the map, v upwards.
  const plane = (p, q, P, Q, y, Y) => {
    const at = (t, v, out = 0) => { const [a, d] = mid(mid(p, q, t), mid(P, Q, t), v), [x, z] = W(a, d); if (!out) return [x, y + (Y - y) * v, z]; const [nx, nz] = normal; return [x + nx * out, y + (Y - y) * v, z + nz * out]; };
    const [a, b] = [W(...P), W(...Q)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), normal = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l].map(v => -v);
    const quad = (t, T, v, V, c, out = 0) => face([at(t, v, out), at(t, V, out), at(T, V, out), at(T, v, out)], c);
    // Metres along the head line, whatever the height: run(t, v) and back again.
    const dir = Q.map((c, i) => (c - P[i]) / l), run = (t, v) => { const o = mid(mid(p, q, t), mid(P, Q, t), v); return (o[0] - P[0]) * dir[0] + (o[1] - P[1]) * dir[1]; };
    const t = (x, v) => { const a = run(0, v), b = run(1, v); return (x - a) / (b - a); };
    return { at, quad, length: l, span: l, run, t };
  };
  const walls = rings.foot.map((p, i) => plane(p, rings.foot[(i + 1) % 4], rings.head[i], rings.head[(i + 1) % 4], base, eave));

  // ---- leaning walls ------------------------------------------------------------------------------------------------------------------
  walls.forEach((w, i) => {
    const m = max(1, round(w.length / 12)), ends = i % 2 === 1;                                                     // 0 street, 1 north end, 2 rear, 3 south end
    if (ends) for (let j = 0; j < n; j++) for (let q = 0; q < m; q++) w.quad(q / m, (q + 1) / m, j / n, (j + 1) / n, uv('skin', 1, 0, 1, 0));
    // The panels stand upright although both ends of the wall slant, so the drawing is cut at the ends instead of squeezed.
    else for (let j = 0; j < n; j++) for (let q = -2; q * 12 < w.span + 12; q++) {
      const name = 'bars' + floor(hash(q + i * 9 + 20, j + 2) * 4), v = j / n, V = (j + 1) / n, [l, r, R, B] = [w.t(q * 12, v), w.t(q * 12 + 12, v), w.t(q * 12 + 12, V), w.t(q * 12, V)].map(t => min(1, max(0, t)));
      if (r - l < 1e-4 && R - B < 1e-4) continue;
      const u = (t, e) => { const f = 1 - (w.run(t, e) - q * 12) / 12; return uv(name, f, f, e === v ? 1 : 0, e === v ? 1 : 0)[0]; };
      const pts = [[l, v], [B, V], [R, V], [r, v]].filter(([t, e], a, all) => { const [x, y] = all[(a + 1) % all.length]; return Math.abs(t - x) > 1e-4 || e !== y; });
      face(pts.map(([t, e]) => w.at(t, e)), pts.map(([t, e]) => u(t, e)));
    }
    detail(() => {
      for (let j = 0; j <= n; j++) beam(w.at(0, j / n, .06), w.at(1, j / n, .06), ends ? .16 : .24, ends ? 'frame' : 'trim');
      if (ends) for (let t = 0; t <= 4; t++) beam(w.at(t / 4, 0, .05), w.at(t / 4, 1, .05), .18, 'frame');
      // Upright blades on the long walls, in front of the dark panels.
      else for (let j = 0; j < n; j++) for (let q = 0; q < w.length / 2.4; q++) if (hash(q + i * 31, j * 5 + 1) > .52) {
        const x = (q + .2 + .6 * hash(q, j + 9)) * 2.4, [t, T] = [w.t(x, (j + .3) / n), w.t(x, (j + .94) / n)]; if (min(t, T) < .01 || max(t, T) > .99) continue;
        const a = w.at(t, (j + .3) / n, .02), b = w.at(T, (j + .94) / n, .02), c = w.at(T, (j + .94) / n, .4), e = w.at(t, (j + .3) / n, .4), u = uv(hash(q, j) > .4 ? 'black' : 'frame');
        face([a, b, c, e], u); face([e, c, b, a], u);
      }
    });
    // Edges of the prism.
    beam(w.at(0, 0), w.at(0, 1), .42, 'trim');
  });
  // Deep eave that rises to the edge of the roof, then a thin rim.
  rings.head.forEach((p, i) => { const w = plane(p, rings.head[(i + 1) % 4], rings.roof[i], rings.roof[(i + 1) % 4], eave, top - .5); w.quad(0, 1, 0, 1, uv('eave')); detail(() => { for (let t = 1; t < w.length / 6; t++) beam(w.at(t * 6 / w.length, .02, .05), w.at(t * 6 / w.length, .98, .05), .09, 'frame'); }); });
  rings.roof.forEach((p, i) => { const s = wall(...p, ...rings.roof[(i + 1) % 4]); s.surface(0, s.length, top - .5, top, 0, uv('trim')); });
  roof([...rings.roof].map(p => W(...p)).reverse(), top - .02, uv('grey').slice(0, 3));
  // The walls are drawn from the street clockwise, a flat top wants the same order as ring().
  face(rings.foot.map(p => { const [x, z] = W(...p); return [x, base, z]; }), uv('soffit'));
  { const s = walls[0], t = '용산구청', K = .15, w = width(t, K), v0 = .8, run = rings.head[1][0] - rings.head[0][0]; write((m, y) => s.at((site.sign + w - m - rings.head[0][0]) / run, v0 + y / (eave - base), .5), t, K, 0, 'name'); }

  // ---- glass prow under the north end: the skin runs on down to a slanting edge ---------------------------------------------------------
  {
    const f = rings.foot, h = rings.head, slope = (eave - base), ext = v => mid(f[1], h[1], (v - base) / slope), rearN = v => mid(f[2], h[2], (v - base) / slope);
    const [a0, a1] = site.wedge, P = (a, d, y) => { const [x, z] = W(a, d); return [x, y, z]; }, d0 = f[0][1];
    const A = P(a0, d0, base), B = P(...f[1], base), C = P(...ext(prow), prow), D = P(a1, ext(prow)[1], prow), E = P(...f[2], base), F = P(...rearN(prow), prow), H = P(a0 + 2, f[2][1], base), J = P(a1 + 2, rearN(prow)[1], prow);
    const c = uv('skin', 1, 0, 1, 0);
    // The drawing lies flat on the slanting front, 30 m long and as high as the prow.
    const flat = (x, y) => { const u = 1 - (x - a0) / 30, v = 1 - (y - prow) / (base - prow); return uv('skin', u, u, v, v)[0]; };
    face([D, A, B, C], [flat(a1, prow), flat(a0, base), flat(f[1][0], base), flat(ext(prow)[0], prow)]); face([C, B, E, F], c); face([F, E, H, J], c); face([J, H, A, D], uv('skin', .5, 0, 1, 0)); face([D, C, F, J], uv('soffit'));
    for (const [p, q] of [[A, D], [D, C], [C, B], [C, F], [F, E], [A, B], [J, D]]) beam(p, q, .3, 'trim');
    detail(() => { for (let i = 1; i < 6; i++) beam(mid(D, C, i / 6), mid(A, B, i / 6), .14, 'frame'); beam(mid(A, D, .5), mid(B, C, .5), .14, 'frame'); });
  }

  // ---- base: glass storeys that stand back, the white band on the south half, round columns ----------------------------------------------
  {
    const [a, b, d, e] = site.podium, m = 4, q = (base - ground) / m;
    ring(a, b, d, e).forEach((p, i, r) => {
      const s = strip(p, r[(i + 1) % 4]); s.surface(0, s.length, low, ground, 0, uv('concrete'));
      for (let j = 0; j < m; j++) glassy(s, 0, s.length, ground + j * q, q, { seed: i * 20 + j, rails: 2, sash: 2, room: j ? 'room' : 'lobby', back: 1 });
    });
    const [sa, sb, sd] = site.band, y = base - 4.4, f = wall(sa, sd, sb, sd), g = wall(sb, sd, sb, d), h = wall(sa, d, sa, sd);
    for (const s of [f, g, h]) tiled(s, 0, s.length, y, base, 0, 'stone', 12, 5);
    f.cap(0, f.length, y, 0, sd - d, uv('soffit'));
    for (let t = 1.6, i = 0; t < f.length - 2; t += 3.1, i++) { put(f, t, t + 1.5, y + 1.2, y + 3.1, .03, 'room' + i % 8, .1, .22, .15, .65); detail(() => { f.extrusion(t - .07, t + 1.57, y + 3.1, y + 3.2, 0, .12, uv('frame')); f.extrusion(t - .07, t + 1.57, y + 1.1, y + 1.2, 0, .12, uv('frame')); }); }
    for (const [ca, cd, Y] of site.columns) { const [x, z] = W(ca, cd), g0 = min(ground, G(x, z)); drum(x, z, g0 - 1.5, Y ? prow : base, .6, .6, 'white', '', 12); }
  }

  // ---- roof: plant and racks of solar panels over it --------------------------------------------------------------------------------------
  box(ring(22, 70, 12, 24), top - .1, top + 1.9, 'grey', 'deck');
  detail(() => {
    for (let a = 12; a < 84; a += 6.4) {
      box(ring(a, a + 5.8, 8, 27), top + 2.9, top + 3.02, 'black'); const s = [W(a + 1, 9), W(a + 5, 9), W(a + 1, 26), W(a + 5, 26)];
      for (const [x, z] of s) drum(x, z, top - .1, top + 2.9, .08, .08, 'steel', '', 4);
      const u = wall(a, 8, a + 5.8, 8); u.cap(0, u.length, top + 2.9, 0, -19, uv('eave'));
    }
  });

  // ---- forecourt --------------------------------------------------------------------------------------------------------------------------
  const { paving, flag, pine } = civicYard(k, (x, z) => heightAt(x, z) - site.dem); paving(site.yard.map(p => W(...p)), 'granite');
  site.flags.forEach((p, i) => flag(W(...p), ['white', 'name', 'green'][i], 10, 'steel')); site.pines.forEach(([a, d, t], i) => pine(W(a, d), t, i + 5));
  site.beds.forEach(([a, b, d, e], i) => { const q = ring(a, b, d, e), ys = q.map(p => G(...p)); box(q, min(...ys) - .5, max(...ys) + .3, 'stone', 'leaves'); hedge(q, max(...ys) + .28, .7, i * 5 + 2, i % 2 ? 'flowers' : 'leaves'); });
  const asset = await pack(k, () => png({ colours: 256, dither: .6 })), rect = (a, b, d, e) => [[b, e], [a, e], [a, d], [b, d]].map(p => site.at(...p));
  const half = rings.foot.map((p, i) => mid(p, rings.head[i], .5)), poly = r => [...r].reverse().map(p => site.at(...p));
  return { asset, coll: [{ pts: rect(...site.podium), low, h: base }, { pts: rect(site.band[0], site.band[1], site.band[2], site.podium[2]), low: base - 4.4, h: base },
    { pts: poly(rings.foot), low: base, h: (base + eave) / 2 }, { pts: poly(half), low: (base + eave) / 2, h: eave }, { pts: poly(rings.roof), low: eave, h: top }, { pts: rect(site.wedge[1], rings.foot[1][0] - 2, rings.foot[0][1], rings.foot[2][1]), low: prow, h: base }] };
}
