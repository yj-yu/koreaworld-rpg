// Cheongju landmarks. Outlines and headings come from the mapped buildings, storeys and dates from the public sources in each note.
// Run: node scripts/regional-landmarks/chungcheong/cheongju.mjs [id ...]
import fs from 'node:fs';
import { createHeritageBuilder, latLonToXZ, addPaljakRoof, addMatbaeRoof, addStonePodium, addDancheongBand, addStoneWall, addKoreanPine, addHongsalmun } from '../../lib/heritage-park-kit.mjs';
import { WALL, GLASS, LIT, rect, inset, flat, prism, parapet, wallFrame, pane, rib, windows, windowsAll, tube, sheet, lathe, letters, stairs, flagpole, toWorld, groundAt, finishSite } from '../../lib/modern-kit.mjs';

const only = process.argv.slice(2), sites = {};
const { min, max, abs, sin, cos, PI, floor, ceil, round, sqrt, hypot } = Math;
const gu = '충북 청주시', enGu = 'Cheongju, Chungbuk';
const builder = (seed, o = {}) => createHeritageBuilder({ seed, emissive: [.72, .6, .38], waterOpts: { rough: .16, metal: .35 }, ...o });
const box = (b, x0, x1, y0, y1, z0, z1, hex, o = {}) => prism(b, rect(x0, x1, z0, z1), y0, y1, hex, { bottom: y0 > .5, ...o });
// Ground heights at local points, relative to the anchor.
const ground = (lat, lon, ry, pts, town) => {
  const [X, Z] = latLonToXZ(lat, lon), H = groundAt([[0, 0], ...pts].map(p => { const [a, c] = toWorld(...p, ry); return [X + a, Z + c]; }), town);
  return H.slice(1).map(h => h - H[0]);
};
// A quad facing the side of n.
const facing = (b, bucket, q, n, hex) => {
  const [a, c, d] = q, u = c.map((v, i) => v - a[i]), w = d.map((v, i) => v - a[i]);
  const k = (u[1] * w[2] - u[2] * w[1]) * n[0] + (u[2] * w[0] - u[0] * w[2]) * n[1] + (u[0] * w[1] - u[1] * w[0]) * n[2];
  b.pushQuad(bucket, ...(k < 0 ? [...q].reverse() : q), hex);
};
// Four roof slopes between an outer and an inner rectangle [x0, x1, z0, z1] with raised tile ribs. The inner one can be a ridge line.
function slopes(b, o, i, y0, y1, { hex = '#5a5751', ribHex = '#6b675f', step = 1.5, fascia = .45, fasciaHex = '#a39d92', soffit = '#8d887e' } = {}) {
  const sides = [
    [[o[0], o[3]], [o[1], o[3]], [i[0], i[3]], [i[1], i[3]], [0, 1]], [[o[1], o[2]], [o[0], o[2]], [i[1], i[2]], [i[0], i[2]], [0, -1]],
    [[o[1], o[3]], [o[1], o[2]], [i[1], i[3]], [i[1], i[2]], [1, 0]], [[o[0], o[2]], [o[0], o[3]], [i[0], i[2]], [i[0], i[3]], [-1, 0]]];
  for (const [a, c, A, C, n] of sides) {
    const L = hypot(c[0] - a[0], c[1] - a[1]), d = [(c[0] - a[0]) / L, (c[1] - a[1]) / L], along = p => (p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1];
    const run = (a[0] - A[0]) * n[0] + (a[1] - A[1]) * n[1], ua = along(A), uc = along(C);
    const at = (u, t, y = 0) => [a[0] + d[0] * u - n[0] * run * t, y0 + (y1 - y0) * t + y, a[1] + d[1] * u - n[1] * run * t];
    facing(b, WALL, [at(0, 0), at(L, 0), at(uc, 1), at(ua, 1)], [0, 1, 0], hex);
    facing(b, WALL, [at(0, 0, -fascia), at(L, 0, -fascia), at(L, 0), at(0, 0)], [n[0], 0, n[1]], fasciaHex);
    const k = max(2, round(L / step));
    for (let j = 1; j < k; j++) {
      const u = L * j / k, t = min(1, ua > .01 ? u / ua : 1, uc < L - .01 ? (L - u) / (L - uc) : 1), w = .13, h = .14;
      facing(b, WALL, [at(u - w, 0, h), at(u + w, 0, h), at(u + w, t, h), at(u - w, t, h)], [0, 1, 0], ribHex);
      facing(b, WALL, [at(u - w, 0), at(u - w, 0, h), at(u - w, t, h), at(u - w, t)], [-d[0], 0, -d[1]], ribHex);
      facing(b, WALL, [at(u + w, 0), at(u + w, 0, h), at(u + w, t, h), at(u + w, t)], [d[0], 0, d[1]], ribHex);
    }
    tube(b, [at(0, 0, .12), at(ua, 1, .12)], .2, ribHex, { sides: 5 });
  }
  if (i[1] - i[0] < .1 || i[3] - i[2] < .1) tube(b, [[i[0], y1 + .15, i[2]], [i[1], y1 + .15, i[3]]], .28, ribHex, { sides: 5 });
  flat(b, rect(o[0], o[1], o[2], o[3]), y0 - fascia, soffit, { up: false });
}
const grow = ([x0, x1, z0, z1], d) => [x0 - d, x1 + d, z0 - d, z1 + d];
const ridge = ([x0, x1, z0, z1]) => { const h = min(x1 - x0, z1 - z0) / 2; return [x0 + h, x1 - h, z0 + h, z1 - h]; };

// Runs fn around its own origin, then turns what it drew by a (as meta.ry) and moves it to (cx, cz).
function turned(b, cx, cz, a, fn) {
  const from = b.buckets.map(k => k.pos.length); fn();
  b.buckets.forEach((k, i) => { for (let j = from[i]; j < k.pos.length; j += 3) {
    const [x, z] = toWorld(k.pos[j], k.pos[j + 2], a), [n, m] = toWorld(k.norm[j], k.norm[j + 2], a);
    k.pos[j] = x + cx; k.pos[j + 2] = z + cz; k.norm[j] = n; k.norm[j + 2] = m; } });
}

// Chungbuk Provincial Office main building, 1937: a long three storey block in orange brown brick tile, separate windows in dark
// frames, a taller centre with five window slots and a pale granite porch.
sites['civic-chungbuk-office'] = async () => {
  const b = builder(21), tile = '#a8733f', granite = '#c3c4c1', shade = '#7f552e', glass = '#3a4f63', dark = '#33302d', panel = '#6d6d70', cope = '#e6e7e4', blue = '#3f74b4', fh = 4.4, top = 14;
  const out = [[-42, 10.4], [-42, -6.4], [-26.2, -6.4], [-26.2, 1.4], [-9.1, 1.4], [-9.1, -6.7], [2.4, -6.7], [2.4, -.2], [32, -.2], [32, -3.4], [39.6, -3.4], [39.6, 10.4]];
  prism(b, out, -4, .5, '#8f867a', { top: false });
  prism(b, inset(out, -.08), .5, top, tile, { roofHex: blue }); parapet(b, inset(out, .1), top, .8, tile, { t: .7, copeHex: cope });
  // One window: reveal, dark frame with a mullion and a transom, thin sill.
  const win = (f, u, y, w = 1.8, h = 2.4, d = 0) => { rib(b, f, u - .1, u + w + .1, y - .14, y, 0, .12, shade, { ends: false, under: false }); pane(b, f, u - .07, u + w + .07, y, y + h, d + .03, dark);
    for (const k of [0, 1]) pane(b, f, u + .05 + k * (w / 2), u + w / 2 - .05 + k * w / 2, y + .08, y + h * .64, d + .07, glass, b.rng() < .3 ? LIT : GLASS), pane(b, f, u + .05 + k * (w / 2), u + w / 2 - .05 + k * w / 2, y + h * .7, y + h - .08, d + .07, glass, GLASS); };
  for (const [p, q, n, m] of [[[39.7, 10.48], [6.6, 10.48], 9, 1], [[-9.6, 10.48], [-42.1, 10.48], 8, 1]]) { const f = wallFrame(p, q), w = (f.L - m) / n; for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) win(f, m / 2 + w * (i + .5) - .9, 1.1 + k * fh); rib(b, f, 0, f.L, top + .5, top + .8, 0, .2, cope, { ends: false }); }
  for (let i = 0; i < out.length - 1; i++) { const p = out[i], q = out[i + 1], s = inset(out, -.08), a = s[i], c = s[i + 1]; if (hypot(p[0] - q[0], p[1] - q[1]) < 5) continue; windows(b, a, c, { y0: 0, floors: 3, fh, bay: 4, sill: 1.1, head: .9, gap: 2.1, margin: .6, glass, frame: dark, sillHex: shade, lit: .3 }); }
  // Stair tower between the rear wings.
  box(b, 26.4, 31.8, -3, 15, -6.6, 0, tile, { roofHex: '#d9dad6' }); windows(b, [31.8, -6.6], [26.4, -6.6], { y0: 1.5, floors: 3, fh, bay: 2.4, glass, frame: dark, sillHex: shade });
  // Centre bay: taller and a little in front, five slots of window and grey panel from the first floor up.
  const c = [-9.4, 6.2, -2, 11.6], cx = -1.6, f = wallFrame([c[1], 11.6], [c[0], 11.6]), U = x => f.L / 2 - x;
  box(b, c[0], c[1], -3, 17.1, c[2], c[3], tile, { roofHex: blue }); parapet(b, rect(...c), 17.1, .8, tile, { t: .6, copeHex: cope }); rib(b, f, -.15, f.L + .15, 17.65, 17.95, 0, .25, cope);
  for (let i = -2; i <= 2; i++) { const u = U(i * 2.8) - .68, w = 1.36;
    rib(b, f, u - .12, u, 5.5, 15.2, 0, .1, shade, { under: false }); rib(b, f, u + w, u + w + .12, 5.5, 15.2, 0, .1, shade, { under: false });
    pane(b, f, u, u + w, 5.5, 15.2, .03, panel); win(f, u + .06, 5.6, w - .12, 2.5, .04); win(f, u + .06, 10.4, w - .12, 2.4, .04);
    if (abs(i) === 2) win(f, u, 1.1, w, 2.8); }
  rib(b, f, -.3, f.L + .3, 5.05, 5.4, 0, .4, cope);
  letters(b, '충청북도', { x: cx - 5.4, y: 15.95, z: 11.62, h: .72, hex: '#f0f1ee', depth: .12 });
  // Granite porch: two broad piers, a deep lintel, steps between them, glazed doors behind.
  const zf = 16.8, px = 5;
  for (const s of [-1, 1]) { const x0 = cx + (s < 0 ? -px : 3.3), x1 = cx + (s < 0 ? -3.3 : px); box(b, x0, x1, -3, 6.2, 11.6, zf, granite, { top: false }); box(b, x0 - .1, x1 + .1, -3, .7, 11.6, zf + .1, '#a9aaa7'); box(b, cx + s * 2.95 - .35, cx + s * 2.95 + .35, .5, 4.4, zf - 1.1, zf - .5, '#b3b4b1', { top: false }); }
  box(b, cx - 3.3, cx + 3.3, 4.4, 6.2, 11.6, zf, granite, { top: false }); box(b, cx - px - .15, cx + px + .15, 6.2, 6.6, 11.6, zf + .15, '#cfd0cd');
  box(b, cx - 2, cx + 2, 5, 5.85, zf, zf + .08, '#54342a'); letters(b, '그림책정원', { x: cx, y: 5.17, z: zf + .1, h: .5, hex: '#efe9da', depth: .04 });
  box(b, cx - 3.3, cx + 3.3, -3, .6, 11.6, zf - .6, '#b3ab9d'); stairs(b, cx - 3.3, cx + 3.3, zf - .6, -.2, .6, '#c2b8a4');
  pane(b, f, U(3.2), U(-3.2), .6, 4.4, .04, '#4b4d4f'); for (const x of [-2.2, 0, 2.2]) { pane(b, f, U(x + .85), U(x - .85), .65, 3.2, .1, x ? '#33414b' : '#cfc09a', x ? GLASS : LIT); pane(b, f, U(x + .85), U(x - .85), 3.35, 4.1, .1, '#33414b', GLASS); }
  // Clipped hedge along the foot.
  for (const [x0, x1] of [[-40, -8], [4.6, 37]]) for (let x = x0; x < x1 - 2; x += 5.4) box(b, x, x + 4.4, -2, .75, 12.2, 13.3, '#4c6b34');
  await finishSite(b, { id: 'civic-chungbuk-office', name: '충청북도청', en: 'Chungbuk Provincial Government', gu, enGu, lat: 36.635484, lon: 127.491482, ry: .0745,
    footprint: [[-42.6, 11.2], [-42.6, -7], [-26.2, -7], [-26.2, .8], [-9.7, .8], [-9.7, -7.3], [3, -7.3], [3, -.8], [25.8, -.8], [25.8, -7.2], [32.4, -7.2], [32.4, -4], [40.2, -4], [40.2, 11.2]],
    coll: [[-42, -26.7, -6.4, 10.4, 14.8], [-26.7, 39.6, -.2, 10.4, 14.8], [-9.4, 6.2, -.2, 11.6, 17.9], [-9.1, 2.4, -6.7, 0, 14.8], [26.4, 39.6, -3.4, 0, 14.8], [26.4, 31.8, -6.6, -3.4, 15]],
    notes: 'Main building of 1937, registered heritage no. 55, long rectangular plan in brick with tile facing (https://hangyo.com/mobile/article.html?no=56106 and https://theme.archives.go.kr/next/place/govLoaclAdmin.do?flag=3). Outline and heading from the mapped building; the three rear wings, blue roof and pale edges compared with satellite imagery, where the roof leans about 5 m west of the mapped foot. Fronts compared with public photographs (https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=cd4aa40a-143f-4f77-9c38-b96aba7ead9a, the building now houses a picture book library): three storeys, orange brown brick, separate dark framed windows, taller centre with five window slots, granite porch with steps, places of the two signs. Heights and bay widths are read off by proportion to the mapped width and stay estimates; back and ends, doors and hedges are estimates. No imagery or logos.' });
};

// Cheongju National Museum, Kim Swoo-geun: long gabled concrete halls in parallel rows down the slope, big ribs across the roofs.
sites['cheongju-national-museum'] = async () => {
  const b = builder(22), lat = 36.6493, lon = 127.51195, ry = -.3227, wall = '#aaa397', groove = '#8a8479', rail = '#cfcac0', tile = '#85827e', pave = '#b9b5ab', coll = [];
  // [x, z, roof width, roof length, wall height, turn]
  const halls = [[-26.4, -59.4, 28.5, 27.7, 5.6], [-31.9, -80, 16, 15, 4.6], [5, -86.6, 17, 21, 4.8], [2.5, -66, 16, 22, 5.2], [32.8, -55.1, 17.3, 30.6, 5.4, -.07], [23.5, -19.7, 15, 13.5, 4.4, -.07], [-6.9, -24, 13, 28, 5],
    [-34.4, -21.5, 16, 34.5, 5.2], [-32.2, 14.8, 11, 23.7, 4.4], [-37.6, 73.9, 17.3, 47.6, 5.6], [-12.9, 55.5, 13.3, 23.7, 4.8], [-13.4, 87.9, 17.6, 38, 5.6], [16.1, 32.6, 14.4, 38.5, 5]];
  const H = ground(lat, lon, ry, halls.flatMap(([x, z, w, l]) => [[x, z], [x - w / 3, z - l / 3], [x + w / 3, z + l / 3]]), false);
  halls.forEach(([cx, cz, w, l, h, a = 0], k) => {
    const g = H[k * 3] * .6 + max(H[k * 3 + 1], H[k * 3 + 2]) * .4 + .3, top = g + h, W = w / 2, L = l / 2, X = W - 1.7, Z = L - 1.3, rise = w * .235, slope = rise / W, y = x => top + rise - abs(x) * slope;
    turned(b, cx, cz, a, () => {
      const P = rect(-X, X, -Z, Z); prism(b, P, g - 9, top - .2, wall, { top: false });
      for (const s of [-1, 1]) facing(b, WALL, [[-X, top - .3, s * Z], [X, top - .3, s * Z], [X, y(X) - .1, s * Z], [0, y(0) - .1, s * Z]], [0, 0, s], wall), facing(b, WALL, [[-X, top - .3, s * Z], [0, y(0) - .1, s * Z], [-X, y(X) - .1, s * Z], [-X, y(X) - .1, s * Z]], [0, 0, s], wall);
      // Horizontal joints, a window band under the eaves between concrete fins, tall slots in the gable ends.
      for (const [p, q] of [[[X, Z], [-X, Z]], [[-X, -Z], [X, -Z]], [[X, -Z], [X, Z]], [[-X, Z], [-X, -Z]]]) { const f = wallFrame(p, q), end = p[1] === q[1];
        for (let u = g + .5; u < top - 1.6; u += .95) pane(b, f, 0, f.L, u, u + .08, .02, groove);
        if (end) { const m = f.L / 2; for (const u of [m - 2.6, m - .6, m + 1.4]) pane(b, f, u, u + 1.2, g + .3, top - .2, .06, '#3c4a50', u === m - .6 ? LIT : GLASS); for (const u of [m - 3, m - 1, m + 1, m + 3]) rib(b, f, u - .2, u + .2, g - .5, top + .3, 0, .45, wall); rib(b, f, 0, f.L, top - .15, top + .2, 0, .25, rail); }
        else { pane(b, f, 0, f.L, top - 1.25, top - .3, .05, '#59646a', b.rng() < .5 ? LIT : GLASS); const n = round(f.L / 2.6); for (let i = 0; i <= n; i++) rib(b, f, max(0, f.L * i / n - .18), min(f.L, f.L * i / n + .18), top - 3, top, 0, .5, wall); } }
      // Gable roof: tile ribs down the slope, wide concrete ribs every five metres, ridge beam.
      for (const s of [-1, 1]) {
        const at = (u, z, d = 0) => [s * u, y(u) + .25 + d, z], N = [s * slope, 1, 0];
        facing(b, WALL, [at(0, -L), at(W, -L), at(W, L), at(0, L)], N, tile); facing(b, WALL, [at(0, -L, -.4), at(W, -L, -.4), at(W, L, -.4), at(0, L, -.4)], [-N[0], -1, 0], '#8d887e'); facing(b, WALL, [at(W, -L, -.4), at(W, L, -.4), at(W, L), at(W, -L)], [s, 0, 0], rail);
        for (const e of [-1, 1]) facing(b, WALL, [at(0, e * L, -.4), at(W, e * L, -.4), at(W, e * L), at(0, e * L)], [0, 0, e], rail);
        const strip = (z, hw, d, hex, wd) => { facing(b, WALL, [at(0, z - hw, d), at(wd, z - hw, d), at(wd, z + hw, d), at(0, z + hw, d)], N, hex); for (const e of [-1, 1]) facing(b, WALL, [at(0, z + e * hw), at(wd, z + e * hw), at(wd, z + e * hw, d), at(0, z + e * hw, d)], [0, 0, e], hex); };
        const n = max(2, round(l / 5)); for (let i = 0; i <= n; i++) { const z = -L + .25 + (l - .5) * i / n; strip(z, .22, .32, rail, W + .25); if (i < n) for (const t of [.25, .5, .75]) strip(z + (l - .5) / n * t, .09, .12, '#9b9792', W); }
      }
      box(b, -.42, .42, top + rise, top + rise + .75, -L - .15, L + .15, rail);
    });
    const q = [[-X, -Z], [X, -Z], [X, Z], [-X, Z]].map(p => { const t = toWorld(...p, a); return [t[0] + cx, t[1] + cz]; }); coll.push(a ? { pts: q, h: top + rise * .6 } : [cx - X, cx + X, cz - Z, cz + Z, top + rise * .6]);
  });
  // Flat roofed links and paved courts between the halls.
  const g = p => ground(lat, lon, ry, [p], false)[0], link = (x0, x1, z0, z1, h) => { const y = g([(x0 + x1) / 2, (z0 + z1) / 2]) + .4, P = rect(x0, x1, z0, z1); prism(b, P, y - 8, y, wall, { top: false }); prism(b, P, y, y + h, '#43555c', { bucket: GLASS, top: false }); windowsAll(b, P, { y0: y, floors: 1, fh: h, bay: 2, style: 'curtain', glass: '#4a5d63', frame: '#6a665d', lit: .4, margin: .1, minEdge: 3 }); prism(b, rect(x0 - .5, x1 + .5, z0 - .5, z1 + .5), y + h, y + h + .6, '#a9a59b', { bottom: true }); coll.push([x0, x1, z0, z1, y + h]); };
  link(-36, -28, -96.5, -86.5, 3.4); link(-12, -5.5, -51, -44, 3.4); link(-33, -26, -46, -38, 3.4); link(-29.5, -19.5, 50, 83, 4); link(-36.5, -28.5, -5.5, 4, 3.2);
  const court = P => { const y = max(...ground(lat, lon, ry, P, false)) * .55 + ground(lat, lon, ry, [[P.reduce((s, p) => s + p[0], 0) / P.length, P.reduce((s, p) => s + p[1], 0) / P.length]], false)[0] * .45; prism(b, P, y - 7, y + .1, wall, { roofHex: pave }); return y + .1; };
  court([[-5.5, -51], [10.5, -53.5], [23, -49], [23, -39], [8, -38], [-5.5, -38.5]]); 
  // Entrance hall: a flat roofed granite front set across the corner between three halls, recessed glass, a canopy with cut corners, wide steps.
  { const A = [-26.4, 9.3], B = [-8, -8.2], a = .76, m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], n = [sin(a), cos(a)], white = '#c9cbc8', joint = '#a3a5a2', Y = ground(lat, lon, ry, [[m[0] + 5 * n[0], m[1] + 5 * n[1]], A, B], false), y0 = max(Y[0], (Y[1] + Y[2]) / 2) + .1, F = y0 + .96, top = F + 6.1;
    const back = [[-26.6, -16.9], [-13, -16.9]], low = [...back, [B[0] - 2.4 * n[0] - 1, B[1] - 2.4 * n[1]], [A[0] - 2.4 * n[0], A[1] - 2.4 * n[1]]];
    prism(b, [...back, B, A], y0 - 8, F, '#b4b5b1', { roofHex: '#bdbeba' }); prism(b, low, F, F + 3.7, '#4a4843', { top: false }); prism(b, [...back, B, A], F + 3.7, top, white, { bottom: true, roofHex: '#d3d7d8' }); coll.push({ pts: low, h: top });
    turned(b, ...m, a, () => { const f = wallFrame([12.7, 0], [-12.7, 0]), g = wallFrame([11.6, -2.3], [-11.6, -2.3]), L = f.L;
      for (let i = 1; i < 17; i++) pane(b, f, L * i / 17 - .03, L * i / 17 + .03, F + 3.9, top - .45, .03, joint); rib(b, f, 0, L, top - .42, top - .32, 0, .05, joint, { ends: false }); rib(b, f, 0, L, top - .1, top + .25, 0, .18, '#d5d7d4');
      pane(b, g, 0, g.L, F, F + 3.7, .03, '#2f3f49', GLASS); for (let i = 0; i <= 11; i++) { const u = g.L * i / 11; rib(b, g, u - .05, u + .05, F, F + 3.7, .03, .16, '#b9bcbc', { under: false }); } for (const y of [0, 1, 2.75]) pane(b, g, 0, g.L, F + y, F + y + .08, .14, '#b9bcbc');
      for (const x of [-3, 0, 3]) pane(b, g, g.L / 2 - x - .95, g.L / 2 - x + .95, F + .1, F + 2.7, .1, x ? '#40525c' : '#cbbf9c', x ? GLASS : LIT); for (const x of [-7.4, 7.4]) pane(b, g, g.L / 2 - x - 1.6, g.L / 2 - x + 1.6, F + .1, F + 2.7, .1, '#80583f');
      const C = [[-7.4, -2.3], [7.4, -2.3], [7.4, 1.2], [6, 2.8], [-6, 2.8], [-7.4, 1.2]]; prism(b, C, F + 2.95, F + 3.65, white, { roofHex: '#b9bbb8' }); flat(b, C, F + 2.95, '#6d6c66', { up: false }); box(b, -5, 5, F + 2.9, F + 2.94, -.6, 0, '#efe6c8', { bucket: LIT });
      letters(b, '국립청주박물관', { x: -1.2, y: F + 3.08, z: 2.82, h: .44, hex: '#4d4a45', depth: .04 });
      stairs(b, -10.6, 10.6, 1.2, y0 - .05, F, '#c4c4bf', { n: 6, tread: .36 }); prism(b, rect(-10.6, 10.6, -.1, 1.2), y0 - 6, F, '#c4c4bf'); for (const x of [-11.3, 11.3]) box(b, x - .7, x + .7, y0 - 6, F + .75, -.2, 3.4, white);
      for (const x of [-5.2, 5.2]) lathe(b, x, .6, [[.35, F], [.68, F + .25], [.72, F + .5], [.55, F + .5], [.01, F + .42]], '#5d4a40', { sides: 12 });
      prism(b, rect(-12.5, 12.5, 0, 11), y0 - 6, y0, '#a99383', { roofHex: '#b0714f' }); for (let i = -4; i <= 4; i++) flat(b, rect(i * 2.8 - .15, i * 2.8 + .15, 3.4, 11), y0 + .02, '#7d8580'); for (const z of [5, 8]) flat(b, rect(-12.5, 12.5, z, z + .3), y0 + .02, '#7d8580'); }); }
  { const y = court([[23.6, -38.6], [33, -38.2], [32.5, -29], [23.6, -29]]); stairs(b, 25, 31, -29, y - 1.8, y, pave); }
  // Name wall beside the way up.
  { const y = g([8, 58]); box(b, 2, 14, y - 5, y + 2.2, 56.6, 57.3, wall); letters(b, '국립청주박물관', { x: 8, y: y + .7, z: 57.32, h: .95, hex: '#4d483f', depth: .08 }); }
  const T = [[-20, -32], [-22, 20], [12, -8], [20, -27.5], [40, -28], [-2, 14], [28, 58], [-24, 34], [14, -36]].map(p => (p[0] === -2 && p[1] === 14 ? [3, 21] : p)), Y = ground(lat, lon, ry, T, false);
  T.forEach(([x, z], k) => addKoreanPine(b, { x, z, y: Y[k], scale: .85 + k % 3 * .12, seed: k + 3, detail: 'low' }));
  await finishSite(b, { id: 'cheongju-national-museum', name: '국립청주박물관', en: 'Cheongju National Museum', gu, enGu, lat, lon, ry, town: false,
    footprint: [[-41, -98], [16, -98], [17, -74], [43, -74], [43, -38], [35, -9], [16, -8], [14, 11], [25, 12], [25, 53], [16, 60], [-2, 62], [-3, 108], [-24, 108], [-26, 99], [-48, 99], [-48, 48], [-40, 28], [-45, -40], [-42, -74]], coll,
    notes: 'Kim Swoo-geun building on the foot of Uamsan: separate halls that follow the slope and are linked by passages, roof ribs, horizontal joints in the long walls (https://www.segye.com/newsView/20231120512746). Position, number, size and direction of the thirteen gabled halls, the ribs across the roofs and the paved courts compared with satellite imagery; the mapped outline of the upper group is only a rough hull. Entrance front compared with public photographs (https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=ee2ed063-ec93-40c8-9e63-b659d32df637): pale granite panels over recessed glass, canopy with cut corners and the name, six steps, bronze coloured bowls, brick paving; its place on the paved court is read from the flat white roof in the imagery. Heights, roof pitch, windows and wall colours of the gabled halls, links, name wall and trees are estimates. No imagery or logos.' });
};

// Cheongju airport terminal: two square halls side by side, each under a roof of four folded square bays, a lower hall and a
// glazed pier towards the apron, boarding bridges. The airport layer (public/airports/render.js) draws side wings from 64 m on,
// the door at x 81 and one stand at x 71, so the anchor and heading stay and x 60 to 95 is left free on the apron side.
sites['cheongju-airport-terminal'] = async () => {
  const b = builder(23), white = '#dfe3e4', steel = '#aeb8bd', glass = '#41687c', stone = '#c3c4c0', roofA = '#9ba6aa', roofB = '#8d999e', roofC = '#a8b2b5', teal = '#4d827b', pv = '#2c3444';
  const wx0 = -67, wx1 = 56, wz0 = -2.5, wz1 = 63, E = 15.4;
  box(b, wx0, wx1, -5, .35, wz0, wz1, stone); box(b, wx0 - 1, wx1 + 1, -5, .16, wz1, wz1 + 7, '#b9bab5');
  // Two groups of two by two bays. Corners lie low, edge middles higher, each bay rises to its centre: eight facets a bay.
  const bay = (x0, x1, z0, z1, out) => {
    const m = [(x0 + x1) / 2, (z0 + z1) / 2], P = [[x0, z0], [m[0], z0], [x1, z0], [x1, m[1]], [x1, z1], [m[0], z1], [x0, z1], [x0, m[1]]], y = i => (i % 2 ? 18 : 16.8);
    for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; b.pushTri(WALL, [P[j][0], y(j), P[j][1]], [P[i][0], y(i), P[i][1]], [m[0], 20.2, m[1]], [roofA, roofC, roofC, roofA, roofB, roofA, roofA, roofB][i]);
      if (out.includes(i >> 1)) { const f = wallFrame(P[j], P[i]), n = [f.at(0, 0, 1)[0] - f.at(0, 0, 0)[0], 0, f.at(0, 0, 1)[2] - f.at(0, 0, 0)[2]], s = n[0] * (P[i][0] - m[0]) + n[2] * (P[i][1] - m[1]) > 0 ? 1 : -1;
        facing(b, WALL, [[P[i][0], E, P[i][1]], [P[j][0], E, P[j][1]], [P[j][0], y(j), P[j][1]], [P[i][0], y(i), P[i][1]]], [n[0] * s, 0, n[2] * s], white); } }
  };
  for (const [x0, x1] of [[-1, 59.5], [-71, -10]]) { const xm = (x0 + x1) / 2;
    bay(x0, xm, -5.8, 32, [0, 3]); bay(xm, x1, -5.8, 32, [0, 1]); bay(x0, xm, 32, 69.5, [2, 3]); bay(xm, x1, 32, 69.5, [1, 2]);
    flat(b, rect(x0, x1, -5.8, 69.5), E, '#c9cecf', { up: false });
    for (let i = 1; i < 6; i++) { const x = x0 + (x1 - x0) * i / 6; box(b, x - .15, x + .15, E - .5, E, 63, 69.3, steel, { top: false }); }
    // Rooflight on the valley between the bays towards the apron.
    box(b, xm - 4, xm + 4, 17.4, 20.9, 15.5, 24, '#6f97a5', { bucket: GLASS, roofHex: '#86aab4' }); for (const z of [17, 18.7, 20.4, 22.1]) box(b, xm - 4.1, xm + 4.1, 17.4, 21.05, z - .1, z + .1, white); }
  // Strip that joins the two halls, stepping back to a glazed court on the apron side.
  box(b, -10, -1, E - .2, 16.6, 19, 69.5, white, { roofHex: roofB }); { const f = wallFrame([-10, 19.2], [-1, 19.2]); pane(b, f, 0, f.L, 8, E, 0, glass, GLASS); }
  // Walls: glass front in tall bays with slender columns, half solid sides.
  const wall = (p, q, step, solid) => { const f = wallFrame(p, q), n = round(f.L / step), w = f.L / n;
    pane(b, f, 0, f.L, .3, E, 0, solid ? '#c4c9c9' : '#37586a', solid ? WALL : GLASS);
    for (let i = 0; i < n; i++) { const u = i * w;
      for (const [a, c] of solid ? [[1, 4.2], [6, 9.4]] : [[.6, 4.5], [6, 10], [10.3, 14.8]]) pane(b, f, u + .18, u + w - .18, a, c, .06, glass, b.rng() < .5 ? LIT : GLASS);
      rib(b, f, u - .16, u + .16, .3, E, 0, i % 2 ? .3 : .6, white, { under: false }); if (!solid) pane(b, f, u + w / 2 - .05, u + w / 2 + .05, .3, E, .1, steel); }
    rib(b, f, 0, f.L, 4.8, 5.7, 0, .35, white, { ends: false }); };
  wall([wx1, wz1], [wx0, wz1], 4.4); wall([wx0, wz1], [wx0, wz0], 5.4, true); wall([wx1, wz0], [wx1, wz1], 5.4, true); wall([wx0, wz0], [wx1, wz0], 5, true);
  // Eave columns with forked heads, kerb canopy, doors, sign on the eave.
  for (let i = 0; i < 9; i++) { const x = -64 + i * 14.7; lathe(b, x, 67, [[.4, -5], [.36, 9]], white, { sides: 8 }); for (const d of [-3.2, 3.2]) tube(b, [[x, 9, 67], [x + d, E, 67.6]], .2, white, { sides: 5 }); tube(b, [[x, 9, 67], [x, E, 63]], .2, white, { sides: 5 }); }
  box(b, -60, 50, 4.9, 5.4, 63, 68.8, white); box(b, -59.6, 49.6, 4.83, 4.9, 66.4, 67, '#e6dfc9', { bucket: LIT });
  for (const x of [-47, -20, 10, 37]) { const f = wallFrame([x + 5, 63.1], [x - 5, 63.1]); lathe(b, x, 64, [[1.7, .3], [1.7, 3.1]], '#4f7385', { sides: 12, bucket: GLASS }); lathe(b, x, 64, [[1.8, 3.1], [1.8, 3.5], [.01, 3.5]], steel, { sides: 12 }); pane(b, f, .3, 9.7, .35, 3.4, .08, '#d9cfae', LIT); }
  letters(b, '청주국제공항', { x: 29, y: 18.1, z: 69.6, h: 3, bucket: LIT, hex: '#2f5f8c', depth: .35 }); for (let i = 0; i < 9; i++) tube(b, [[19 + i * 2.5, 17, 69.4], [19 + i * 2.5, 19.4, 69.4]], .07, steel, { sides: 3 });
  // Lower hall behind and beside, green roof with solar panels, grey roof towards the north-east.
  box(b, wx1 - .2, 64.2, -5, 11.9, -18.6, 18.6, '#c6cbca', { roofHex: teal }); box(b, -20, 60, -5, 9.6, -27, wz0 + .1, '#c6cbca', { roofHex: teal }); box(b, -63.9, -20, -5, 9.6, -27, wz0 + .1, '#c6cbca', { roofHex: '#a4abad' });
  for (let i = 0; i < 3; i++) for (const [x0, x1] of [[4, 28], [31, 57]]) { const z = -24.5 + i * 3.4; b.pushQuad(GLASS, [x0, 9.9, z + 2.6], [x1, 9.9, z + 2.6], [x1, 10.7, z], [x0, 10.7, z], pv); facing(b, WALL, [[x0, 9.6, z], [x1, 9.6, z], [x1, 10.7, z], [x0, 10.7, z]], [0, 0, -1], '#9aa1a3'); }
  box(b, -19, -4, 9.6, 12.4, -26, -18, '#59636b', { roofHex: '#434b55' });
  box(b, -104, -63.9, -5, 7.4, -27, -18.8, '#c6cbca', { roofHex: '#a4abad' });
  // Pier for the gates along the whole apron side.
  const P = rect(-104, 60, -32.6, -27); prism(b, P, -5, 8.6, '#d5d9d8', { roofHex: '#eceeec' }); parapet(b, P, 8.6, .35, white);
  windows(b, [-104, -32.6], [60, -32.6], { y0: 4.2, floors: 1, fh: 4, bay: 4.1, style: 'curtain', glass, frame: white, lit: .5 }); windows(b, [-104, -32.6], [60, -32.6], { y0: .2, floors: 1, fh: 3.7, bay: 6.5, sill: .8, glass, frame: steel, lit: .2 });
  windows(b, [60, -32.6], [60, -19], { y0: 4.2, floors: 1, fh: 4, bay: 4, style: 'curtain', glass, frame: white }); windows(b, [-104, -19], [-104, -32.6], { y0: .4, floors: 2, fh: 3.8, bay: 4, style: 'curtain', glass, frame: white });
  box(b, -20, -9, 8.6, 11.6, -33.6, -26.5, white, { roofHex: '#e5e7e4' });
  // Boarding bridges: a fixed leg to a round head, a telescopic leg to the cab.
  const coll = [[wx0, 64, wz0, wz1, 17], [-63.9, 60, -27, wz0, 9.6], [-104, 60, -32.6, -27, 8.6], [-104, -64, -27, -18.8, 7.4]];
  const leg = (p, q, w, y, h, hex) => { const L = hypot(q[0] - p[0], q[1] - p[1]), n = [-(q[1] - p[1]) / L * w / 2, (q[0] - p[0]) / L * w / 2]; prism(b, [[p[0] - n[0], p[1] - n[1]], [q[0] - n[0], q[1] - n[1]], [q[0] + n[0], q[1] + n[1]], [p[0] + n[0], p[1] + n[1]]], y, y + h, hex, { bottom: true, roofHex: '#f0f1ef' });
    for (const s of [-1, 1]) { const o = [n[0] * s * 1.03, n[1] * s * 1.03]; facing(b, GLASS, [[p[0] + o[0], y + 1.1, p[1] + o[1]], [q[0] + o[0], y + 1.1, q[1] + o[1]], [q[0] + o[0], y + 2.1, q[1] + o[1]], [p[0] + o[0], y + 2.1, p[1] + o[1]]], [o[0], 0, o[1]], '#5b7683'); } };
  for (const [a, m, c] of [[[-74, -32], [-77, -52], [-91, -61]], [[19.5, -32], [22, -51], [7.5, -65]]]) {
    leg(a, m, 2.8, 4.6, 2.8, '#e2e5e4'); leg(m, [(m[0] + c[0]) / 2, (m[1] + c[1]) / 2], 3.3, 4.3, 3.1, '#e2e5e4'); leg([(m[0] + c[0]) / 2, (m[1] + c[1]) / 2], c, 2.7, 4.5, 2.7, '#d2d7d7');
    lathe(b, ...m, [[2.4, 4.2], [2.4, 7.7], [.01, 8]], white, { sides: 12 }); lathe(b, ...m, [[.7, -4], [.7, 4.2]], steel, { sides: 8 }); lathe(b, ...c, [[2.3, 4.1], [2.3, 7.5], [.01, 7.8]], '#c2c9ca', { sides: 10 });
    const k = [(m[0] + 2 * c[0]) / 3, (m[1] + 2 * c[1]) / 3]; for (const s of [-1, 1]) lathe(b, k[0] + s * 1.1, k[1], [[.25, -3], [.25, 4.4]], '#e0b23c', { sides: 6 }); coll.push([m[0] - .7, m[0] + .7, m[1] - .7, m[1] + .7, 4.2]); }
  // Footbridges from the upper floor across the kerb.
  for (const x of [25.6, -40.5]) { box(b, x - 2.4, x + 2.4, 5.7, 9, 63, 86, '#7f9aa3', { bucket: GLASS, roofHex: '#dfe4e2' }); box(b, x - 2.6, x + 2.6, 5.4, 5.9, 63, 86, white); box(b, x - 2.6, x + 2.6, 8.8, 9.2, 68, 86, white); box(b, x - 2.6, x + 2.6, -5, 9.4, 82.4, 86, '#c9cdca'); coll.push([x - 2.6, x + 2.6, 82.4, 86, 9.4]); }
  await finishSite(b, { id: 'cheongju-airport-terminal', name: '청주국제공항 여객터미널', en: 'Cheongju International Airport Terminal', gu, enGu, lat: 36.72188, lon: 127.496, ry: -2.46905, near: 1600,
    footprint: [[-105, -33], [106, -33], [106, -21.8], [96.5, -21.8], [96.5, -2], [90, -2], [90, 52.5], [58, 52.5], [58, 70], [28.5, 70], [28.5, 86.5], [22.5, 86.5], [22.5, 70], [-37.5, 70], [-37.5, 86], [-43.5, 86], [-43.5, 70], [-71, 70], [-71, -4.5], [-105, -4.5]], coll,
    notes: 'Passenger terminal completed in 1996 with 22,406 m2 of floor (https://koreascience.or.kr/article/JAKO201425560113118.pdf). Position, outline and roof (two groups of four folded square bays with rooflights, lower rear hall with solar panels, white pier, footbridges, boarding bridges) compared with satellite imagery. The side wings, kerb and one gate stand come from the airport layer; the third bridge is left out where that stand is. Heights, fold depth, facade division, colours of walls, columns, canopy and sign are estimates. No imagery or logos.' });
};

// Express bus terminal rebuilt as a mixed-use block: a shopping and terminal podium with a 49 storey tower and a second tower at the ring road.
sites['terminal-cheongju'] = async () => {
  const b = builder(24), stone = '#c9c5bc', dark = '#59626a', glass = '#4a6474', white = '#dcdcd7', gx = 53.5, gz = 110;
  const pod = (P, y1, floors, bay) => { prism(b, P, -8, y1, '#6d7a82', { roofHex: '#8c9088' }); windowsAll(b, P, { y0: .2, floors, fh: (y1 - .4) / floors, bay, style: 'curtain', glass, frame: white, fin: .22, finDepth: .5, lit: .5, margin: .5 }); parapet(b, P, y1, 1.6, stone); };
  // Terminal block on the mapped outline, seven storeys with a stone frame round the ring road front.
  const A = rect(-27.7, 27.7, -36.8, 36.8); pod(A, 35, 7, 4.2);
  { const f = wallFrame([27.7, 36.8], [-27.7, 36.8]); for (const [u0, u1] of [[0, 1.6], [f.L - 1.6, f.L]]) rib(b, f, u0, u1, -8, 36.6, 0, 1.1, stone); rib(b, f, 0, f.L, 29.6, 31.2, 0, 1.1, stone); rib(b, f, 0, f.L, 9.8, 10.6, 0, 1.1, stone);
    rib(b, f, 10, f.L - 10, 5.6, 9.2, 0, .8, '#3a444b'); letters(b, '청주고속버스터미널', { y: 6.3, z: 37.65, h: 2.2, bucket: LIT, hex: '#f0f1ee', depth: .3 });
    for (const x of [-18, 0, 18]) { pane(b, f, 27.7 - x - 5, 27.7 - x + 5, .3, 4.2, .3, '#c7b98f', LIT); for (let i = 0; i <= 5; i++) rib(b, f, 22.7 - x + i * 2 - .08, 22.7 - x + i * 2 + .08, .2, 4.3, 0, .5, dark); }
    box(b, -22, 22, 4.6, 5.2, 36.8, 42.5, white); for (const x of [-20, -7, 7, 20]) lathe(b, x, 41.6, [[.32, -8], [.32, 4.6]], '#b7b9b6', { sides: 8 }); }
  // Coach bays under a canopy on the side of the inner court.
  box(b, 27.7, 38, 5.2, 5.9, -33, 33, white); for (const z of [-32, -16, 0, 16, 32]) lathe(b, 37, z, [[.3, -8], [.3, 5.2]], '#aab0b1', { sides: 8 });
  { const f = wallFrame([27.7, -34], [27.7, 34]); for (let u = 1.5; u + 4 < f.L; u += 5) { pane(b, f, u, u + 4, .4, 4.4, .55, '#cfc39b', LIT); rib(b, f, u - .4, u - .1, .2, 4.8, 0, .7, dark); } }
  // Garden on the sixth floor roof edge and plant rooms.
  box(b, -26, 26, 35, 35.4, 0, 35, '#7a8a5a'); for (const [x0, x1, z0, z1] of [[-24, -14, 4, 16], [-6, 4, 20, 32], [12, 24, 6, 14]]) box(b, x0, x1, 35.4, 35.9, z0, z1, '#b8a98c'); box(b, 14, 24, 35, 39, 18, 32, '#9ea3a2');
  const tower = (x0, x1, z0, z1, y0, top, n) => {
    const c = 3.2, P = [[x0 + c, z0], [x1 - c, z0], [x1 - c, z0 + c], [x1, z0 + c], [x1, z1 - c], [x1 - c, z1 - c], [x1 - c, z1], [x0 + c, z1], [x0 + c, z1 - c], [x0, z1 - c], [x0, z0 + c], [x0 + c, z0 + c]], Y = y0 + 5, fh = (top - 9 - Y) / n, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    prism(b, inset(P, -1.2), y0, Y, '#4b5a63', { top: false }); prism(b, P, Y, top - 9, white, { bottom: true, roofHex: '#8b8f90' });
    windowsAll(b, P, { y0: Y, floors: n, fh, bay: 5.6, style: 'ribbon', sill: .75, head: .35, margin: 1.1, glass, frame: '#b9bebf', lit: .3 });
    for (const [p, q] of [[[x1 - c, z1], [x0 + c, z1]], [[x0 + c, z0], [x1 - c, z0]], [[x1, z0 + c], [x1, z1 - c]], [[x0, z1 - c], [x0, z0 + c]]]) { const f = wallFrame(p, q); for (const t of [1 / 3, 2 / 3]) rib(b, f, f.L * t - .8, f.L * t + .8, Y, top - 7, 0, .45, dark, { under: false }); }
    const C = inset(P, -1); prism(b, C, top - 9, top - 2.5, '#56636b', { roofHex: '#7d8486' }); windowsAll(b, C, { y0: top - 8.6, floors: 1, fh: 5.6, bay: 3, style: 'curtain', glass: '#7e8f94', frame: dark, lit: .9, minEdge: 6 });
    parapet(b, P, top - 9, 1.1, white); prism(b, inset(P, -.4), top - 2.5, top - 1.4, dark, { bottom: true }); box(b, cx - 6, cx + 6, top - 1.4, top, cz - 5, cz + 5, dark);
  };
  tower(-22, 14, -34, -8, 35, 185, 41);
  // Second block at the ring road, three storeys of shops under the flats.
  const B = rect(gx - 17.4, gx + 17.4, gz - 18, gz + 18); pod(B, 15, 3, 4.4); tower(gx - 16, gx + 16, gz - 15, gz + 13, 15, 173, 45);
  await finishSite(b, { id: 'terminal-cheongju', name: '청주 고속버스터미널', en: 'Cheongju Express Bus Terminal', gu, enGu, lat: 36.627609, lon: 127.431356, ry: -1.0162, near: 3000,
    footprint: [[-28.2, -37.3], [38.4, -37.3], [38.4, 91], [71.4, 91], [71.4, 128.6], [35.6, 128.6], [35.6, 43], [-28.2, 43]], coll: [[-27.7, 27.7, -36.8, 36.8, 35], [gx - 17.4, gx + 17.4, gz - 18, gz + 18, 15]],
    notes: 'The old express terminal in Gagyeong-dong 1416 (2sunhwan-ro 1229) closed for a mixed-use rebuilding with a temporary terminal from 2021: two blocks of 49 storeys, 185 m with the terminal and seven floors of shops and 173 m with flats over three floors of shops in the published listing (https://wiki.onul.works/w/%ED%9E%90%EC%8A%A4%ED%85%8C%EC%9D%B4%ED%8A%B8_%EC%B2%AD%EC%A3%BC_%EC%84%BC%ED%8A%B8%EB%9F%B4, https://view.asiae.co.kr/article/2022062915510755827, https://www.dailian.co.kr/news/view/1010602/). Position compared with satellite imagery, which shows the building site with two rising blocks that agree with two mapped outlines; the finished building south of it is a neighbour. Shown as the finished project; whether it has opened was not confirmed. Which outline holds which block, tower plans, podium heights, facades, colours, garden, sign and coach bays are estimates. No imagery, brands or logos.' });
};

// Cheongju main stadium, opened 1965: an oval of low open terraces round a running track, one roofed main stand, four light masts.
sites['cheongju-athletic-stadium'] = async () => {
  const b = builder(25), conc = '#c3c0b7', wall = '#c4bfb2', dark = '#7f7b72', F = 5.2, cx = -4, cz = 2.5, R = 47, S = 42.2;
  // Points on the oval: base line (outer edge of the track) and its outward normal.
  const ring = [];
  for (let i = 0; i < 10; i++) ring.push([S - 2 * S * i / 10, R, 0, 1]);
  for (let i = 0; i < 14; i++) { const a = PI / 2 + PI * i / 14; ring.push([-S + R * cos(a), R * sin(a), cos(a), sin(a)]); }
  for (let i = 0; i < 10; i++) ring.push([-S + 2 * S * i / 10, -R, 0, -1]);
  for (let i = 0; i < 14; i++) { const a = -PI / 2 + PI * i / 14; ring.push([S + R * cos(a), R * sin(a), cos(a), sin(a)]); }
  const n = ring.length, at = (i, off, y) => { const p = ring[(i + n) % n]; return [cx + p[0] + p[2] * off, y, cz + p[1] + p[3] * off]; }, xz = p => [p[0], p[2]];
  const depth = i => { const p = ring[(i + n) % n]; return (p[2] < 0 ? 20.5 : 16.5) + (p[2] < 0 ? 5 : 9) * p[3] ** 2; }, high = i => 7 + 3.6 * ring[(i + n) % n][3] ** 2, rows = 9;
  const step = (i, k) => [2 + (depth(i) - 4.2) * k / rows, F + 1.5 + (high(i) - 1.5) * k / rows];
  for (let i = 0; i < n; i++) {
    const j = i + 1, side = abs(ring[i][3]) > .97, nn = ring[i], inw = [-nn[2], .001, -nn[3]], sec = floor(i / 2);
    // Seat colours by side: main stand rose, opposite side green, west bend lavender, east bend salmon.
    const seat = nn[3] > .55 ? '#c98d92' : nn[3] < -.45 ? ['#6f9d95', '#7ba79f'][sec % 2] : nn[2] < 0 ? '#8e9bcb' : '#d79a7e';
    facing(b, WALL, [at(i, 2, F - .1), at(j, 2, F - .1), at(j, 2, F + 1.5), at(i, 2, F + 1.5)], inw, '#8e8a80');
    for (let k = 0; k < rows; k++) {
      const [o0, y0] = step(i, k), [O0, Y0] = step(j, k), [o1, y1] = step(i, k + 1), [O1, Y1] = step(j, k + 1);
      facing(b, WALL, [at(i, o0, y0), at(j, O0, Y0), at(j, O1, Y0), at(i, o1, y0)], [0, 1, 0], seat);
      facing(b, WALL, [at(i, o1, y0), at(j, O1, Y0), at(j, O1, Y1), at(i, o1, y1)], inw, seat);
    }
    if (i % 2 === 0) { const p = at(i, 2.4, F + 1.9), [o, y] = step(i, rows), q = at(i, o, y + .3), t = [-nn[3] * .55, nn[2] * .55]; facing(b, WALL, [[p[0] - t[0], p[1], p[2] - t[1]], [p[0] + t[0], p[1], p[2] + t[1]], [q[0] + t[0], q[1], q[2] + t[1]], [q[0] - t[0], q[1], q[2] - t[1]]], [0, 1, 0], '#d8d6cf'); }
    const [a, ya] = step(i, rows), [c, yc] = step(j, rows), da = depth(i), dc = depth(j), out = [nn[2], 0, nn[3]];
    facing(b, WALL, [at(i, a, ya), at(j, c, yc), at(j, dc, yc), at(i, da, ya)], [0, 1, 0], '#dcdcd6');
    facing(b, WALL, [at(i, da, -7), at(j, dc, -7), at(j, dc, yc + 1.1), at(i, da, ya + 1.1)], out, wall);
    facing(b, WALL, [at(i, da - .3, ya), at(j, dc - .3, yc), at(j, dc - .3, yc + 1.1), at(i, da - .3, ya + 1.1)], inw, wall);
    facing(b, WALL, [at(i, da - .3, ya + 1.1), at(j, dc - .3, yc + 1.1), at(j, dc, yc + 1.1), at(i, da, ya + 1.1)], [0, 1, 0], dark);
    // Frame of columns outside, a row of windows and dark gates between them.
    let f = wallFrame(xz(at(j, dc, 0)), xz(at(i, da, 0))); const m = f.at(f.L / 2, 0, 1), mid = at(i, da, 0); if ((m[0] - mid[0]) * out[0] + (m[2] - mid[2]) * out[2] < 0) f = wallFrame(xz(at(i, da, 0)), xz(at(j, dc, 0)));
    const t = min(ya, yc); rib(b, f, -.35, .35, -7, t + .6, 0, .9, conc, { under: false }); rib(b, f, 0, f.L, t - .5, t + .1, 0, .5, conc, { ends: false });
    pane(b, f, 1, f.L - 1, t - 3.6, t - 1.5, .06, '#48575f', b.rng() < .4 ? LIT : GLASS); if (i % 3 === 0) pane(b, f, 1.4, f.L - 1.4, F - 5, F + 1, .06, '#4c4a45');
  }
  // Track, lanes, grass in mown stripes, goals.
  const loop = off => ring.map((_, i) => xz(at(i, off, 0)));
  prism(b, loop(2), -6, F - .12, '#8c8778', { roofHex: '#35594b' }); flat(b, loop(-1.2), F, '#a93c30', { holes: [loop(-11)] });
  for (let k = 1; k < 8; k++) flat(b, loop(-1.2 - k * 1.22), F + .03, '#d9cfc6', { holes: [loop(-1.32 - k * 1.22)] });
  flat(b, loop(-11), F, '#a93c30');
  for (let i = 0; i < 12; i++) flat(b, rect(cx - 52 + i * 104 / 12, cx - 52 + (i + 1) * 104 / 12, cz - 33.5, cz + 33.5), F + .04, i % 2 ? '#2f5a2c' : '#3d6b34');
  const line = (x0, x1, z0, z1) => flat(b, rect(cx + x0, cx + x1, cz + z0, cz + z1), F + .08, '#e4e7de');
  for (const s of [-1, 1]) { line(-52, 52, s * 33.4 - .08, s * 33.4 + .08); line(min(s * 52, s * 35.5), max(s * 52, s * 35.5), -20.2, -20); line(min(s * 52, s * 35.5), max(s * 52, s * 35.5), 20, 20.2); line(s * 35.5 - .08, s * 35.5 + .08, -20, 20); line(s * 52 - .08, s * 52 + .08, -33.4, 33.4);
    tube(b, [[cx + s * 52, F, cz - 3.66], [cx + s * 52, F + 2.44, cz - 3.66], [cx + s * 52, F + 2.44, cz + 3.66], [cx + s * 52, F, cz + 3.66]], .07, '#eef0ee', { sides: 4 }); }
  line(-.08, .08, -33.4, 33.4); flat(b, Array.from({ length: 28 }, (_, i) => [cx + 9.15 * cos(i / 14 * PI), cz + 9.15 * sin(i / 14 * PI)]), F + .08, '#e4e7de', { holes: [Array.from({ length: 28 }, (_, i) => [cx + 9 * cos(i / 14 * PI), cz + 9 * sin(i / 14 * PI)])] });
  // Main stand: a flat white roof 51 m wide on raking steel, a narrow one along the back of the opposite side, press boxes, entrance block outside.
  const zB = cz + R + 25.5, zF = cz + R + 5.5, top = F + 10.6, xr = cx - 3;
  sheet(b, (u, v) => [xr - 25.5 + 51 * u, top + 8.2 - 2.6 * sin(v * PI / 2) + 1.2 * v * v, zF + (zB + .6 - zF) * v], 6, 4, '#eceeed', { thick: .5, underHex: '#c3c8c8' });
  for (let i = 0; i <= 6; i++) { const x = xr - 24 + 8 * i; tube(b, [[x, top, zB - 2], [x, top + 6, zB - 1]], .3, '#c3c8c8', { sides: 6 }); tube(b, [[x, top + 1, zB - 2], [x, top + 6.2, zF + 9]], .2, '#c3c8c8', { sides: 5 }); tube(b, [[x, top + 7.5, zF + .5], [x, top + 5, zB - 2]], .16, '#c3c8c8', { sides: 5 }); }
  { const zb = cz - R - 28.5, x0 = cx - 31.5; sheet(b, (u, v) => [x0 + 50 * (1 - u), top + 4.6 + 1.6 * v, zb + 11 * v].map((q, k) => (k === 0 ? x0 + 50 * u : q)), 4, 1, '#dcdedb', { thick: .5, underHex: '#b5babb' }); for (let i = 0; i < 6; i++) { const x = x0 + 2 + 9.2 * i; tube(b, [[x, top - 1, zb + 3], [x, top + 5, zb + 2]], .28, '#c3c8c8', { sides: 6 }); tube(b, [[x, top + 1, zb + 3], [x, top + 5.6, zb + 9]], .18, '#c3c8c8', { sides: 5 }); } }
  box(b, cx - 16, cx + 16, top, top + 3.4, zB - 5.5, zB - 2.6, wall); windows(b, [cx + 16, zB - 5.5].map((v, i) => i ? v : cx - 16), [cx + 16, zB - 5.5], { y0: top, floors: 1, fh: 3.4, bay: 4, style: 'ribbon', sill: 1, lit: .7 });
  box(b, cx - 21, cx + 21, -7, 12.5, zB - .5, zB + 4, wall, { roofHex: '#98948a' });
  windows(b, [cx + 21, zB + 4], [cx - 21, zB + 4], { y0: 6.9, floors: 2, fh: 2.7, bay: 3.5, style: 'curtain', glass: '#4b6572', frame: '#d5d3cb', lit: .5 });
  { const f = wallFrame([cx + 21, zB + 4], [cx - 21, zB + 4]); pane(b, f, 12, 30, 3.2, 6, .08, '#cdbf97', LIT); for (let u = 12; u <= 30; u += 3) rib(b, f, u - .15, u + .15, 2, 6.1, 0, .3, '#6a665d'); }
  box(b, cx - 11, cx + 11, 6.2, 6.8, zB + 4, zB + 8, '#d3d0c6'); for (const x of [-10, -3.5, 3.5, 10]) lathe(b, cx + x, zB + 7.3, [[.3, -7], [.3, 6.2]], conc, { sides: 8 });
  box(b, cx - 11, cx + 11, 12.5, 15.2, zB + 3.2, zB + 3.85, '#e3e0d6');
  letters(b, '청주종합운동장', { x: cx, y: 12.7, z: zB + 3.9, h: 2.1, hex: '#3f5f86', depth: .3 });
  // Scoreboard over the bend, light masts at the four corners.
  { const x = cx - S - R - 23.6; for (const z of [-11, 0, 11]) box(b, x - .5, x + .5, -6, F + 9, cz + z - .5, cz + z + .5, '#8d9396'); box(b, x - .8, x + .8, F + 8.6, F + 16.5, cz - 14, cz + 14, '#3c4347'); pane(b, wallFrame([x + .8, cz - 14], [x + .8, cz + 14]), .8, 27.2, F + 9.3, F + 15.8, .05, '#59676c', LIT); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const x = cx + sx * 66, z = cz + sz * 61, w = [x - sx * 1.2, z - sz * 1.2];
    lathe(b, x, z, [[.7, -7], [.38, F + 34]], '#b4babb', { sides: 8 }); const d = [sz * .74, -sx * .67]; // panel across the view to the pitch
    const A = [w[0] + d[0] * 4.2, w[1] + d[1] * 4.2], B = [w[0] - d[0] * 4.2, w[1] - d[1] * 4.2];
    facing(b, LIT, [[A[0], F + 30, A[1]], [B[0], F + 30, B[1]], [B[0] , F + 36, B[1]], [A[0], F + 36, A[1]]], [-sx, 0, -sz], '#dfe3e0'); const K = [sx * .35, sz * .35]; facing(b, WALL, [[A[0] + K[0], F + 30, A[1] + K[1]], [B[0] + K[0], F + 30, B[1] + K[1]], [B[0] + K[0], F + 36, B[1] + K[1]], [A[0] + K[0], F + 36, A[1] + K[1]]], [sx, 0, sz], '#7d8486'); }
  const coll = [{ pts: loop(2).flat().map(v => round(v * 10) / 10), h: F }];
  for (let i = 0; i < n; i += 2) coll.push({ pts: [...xz(at(i, 2, 0)), ...xz(at(i + 2, 2, 0)), ...xz(at(i + 2, depth(i + 2), 0)), ...xz(at(i, depth(i), 0))].map(v => round(v * 10) / 10), h: round(high(i) + F) });
  coll.push([cx - 21, cx + 21, zB, zB + 4, 12.5]);
  await finishSite(b, { id: 'cheongju-athletic-stadium', name: '청주 종합운동장', en: 'Cheongju Sports Complex Stadium', gu, enGu, lat: 36.637924, lon: 127.472399, ry: .2809,
    footprint: ring.filter((_, i) => i % 2 === 0).map((p, i) => xz(at(i * 2, depth(i * 2) + 1.6, 0))), coll,
    notes: 'Multi-use stadium opened in 1965 with 16,280 seats, home of a professional football club (https://www.wikiwand.com/en/articles/Cheongju_Stadium). Position, size (217 by 146 m) and heading from the mapped outline, the track is a standard 400 m oval. The field sits 5.2 m above the anchor because the elevation data rises towards the sides. The side and size of the white main roof, the narrow roof opposite, seat colours by side, red track and the scoreboard outside the west bend compared with satellite imagery. Terrace heights, facade,  light masts and entrance block are estimates. No imagery or logos.' });
};

// Osong station: ten elevated high-speed tracks under two long white vaults and lower strips, 345 m long. On each side stands
// a pointed hall whose roof sweeps up in one curve over the platforms. The island platforms keep to the gaps between the tracks.
sites['station-ktx-osong'] = async () => {
  const b = builder(26), lat = 36.619903, lon = 127.327866, ry = -.8603, white = '#e6e5df', steel = '#a3adb2', glass = '#48697a', stone = '#c2c1ba', grey = '#8d979b', tilt = -.0214;
  // Canopies. y of the platforms follows the ground, smoothed, as the viaduct does.
  const X = Array.from({ length: 18 }, (_, i) => -206 + 340 * i / 17), raw = ground(lat, lon, ry, X.map(x => [x, 10 + tilt * x]), true);
  const Y = raw.map((_, i) => { const w = raw.slice(max(0, i - 2), i + 3); return w.reduce((s, v) => s + v, 0) / w.length + 8.4; });
  const lvl = x => { const t = min(16.999, max(0, (x + 206) / 20)), i = floor(t); return Y[i] + (Y[i + 1] - Y[i]) * (t - i); };
  const strip = (x0, x1, z0, z1, h, rise, hex, nu, nv, round_, thick = .3) => sheet(b, (u, v) => { const x = x0 + (x1 - x0) * u, e = min(x - x0, x1 - x), k = round_ && e < 13 ? sqrt(max(.02, 1 - ((13 - e) / 13) ** 2)) : 1, m = (z0 + z1) / 2, w = v * 2 - 1; return [x, lvl(x) + h + rise * (1 - w * w) - (1 - k) * .8, m + tilt * x + w * (z1 - z0) / 2 * k]; }, nu, nv, hex, { thick, underHex: '#bdc3c4' });
  const vaults = [[14.5, 40.5], [-20.5, 4.5]];
  for (const [z0, z1] of vaults) { const m = (z0 + z1) / 2;
    for (const [p, q, end] of [[z0, m - .6], [m + .6, z1]]) strip(-212, 137, p, q, 7.6, 1.5, white, 34, 6, false);
    // Spine beam with the pairs of short struts seen on top, rounded ends.
    sheet(b, (u, v) => { const x = -212 + 349 * u; return [x, lvl(x) + 7.9 + .2 * (1 - (2 * v - 1) ** 2), m + tilt * x + (v - .5) * 1.7]; }, 17, 1, '#aeb3b1', { thick: .7, underHex: steel });
    for (const [x, s] of [[-212, -1], [137, 1]]) for (let i = 0; i < 8; i++) { const a = i / 8 * PI, c = (i + 1) / 8 * PI, r = (z1 - z0) / 2, y = lvl(x) + 7.6, p = t => [x + s * 9 * sin(t), y, m + tilt * x + r * cos(t)]; facing(b, WALL, [[x, y + .5, m + tilt * x], p(a), p(c), p(c)], [0, 1, 0], white); facing(b, WALL, [[x, y - .3, m + tilt * x], p(a), p(c), p(c)], [0, -1, 0], '#bdc3c4'); }
    for (let i = 0; i < 15; i++) { const x = -196 + i * 22.6, y = lvl(x) + 8, z = m + tilt * x; for (const s of [-1, 1]) facing(b, WALL, [[x - .25, y + .9, z], [x + .25, y + .9, z], [x + .15, y + 1.2, z + s * 5.2], [x - .15, y + 1.2, z + s * 5.2]], [0, 1, 0], '#77807f'); box(b, x - .3, x + .3, y, y + 2, z - .3, z + .3, '#8c9493'); }
  }
  // Outer strips of white sheet with an upper sheet along the middle, open steel over the gap between the vaults.
  strip(-208, 133, 40.7, 55.3, 6.9, .3, '#e7dee4', 17, 1); strip(-206, 134, -32, -20.7, 6.9, .3, '#e7dee4', 17, 1); strip(-108, 80, 40.7, 47.5, 7.6, .25, white, 9, 1); strip(-105, 65, -27, -20.7, 7.6, .25, white, 9, 1);
  for (let i = 0; i < 28; i++) { const x = -204 + i * 12.4, y = lvl(x) + 7.5; tube(b, [[x, y, 4.3 + tilt * x], [x, y, 14.7 + tilt * x]], .13, steel, { sides: 4 }); }
  // Edge girders on masts outside the outer tracks.
  for (const [z, s] of [[55.6, 1], [-32.3, -1]]) for (let i = 0; i + 1 < X.length; i++) { const p = X[i], q = X[i + 1]; tube(b, [[p, Y[i] + 6.7, z + tilt * p], [q, Y[i + 1] + 6.7, z + tilt * q]], .25, steel, { sides: 5 }); 
    if (abs(p + 10) < 34) continue; // the halls stand here
    const c = (x, y, dz, k) => [x, Y[k] + y, z + s * dz + tilt * x], arc = [[7, 0], [6, 1.7], [3.6, 2.6], [.7, 2.4]];
    for (const x of [p, p + 10]) { const k = x === p ? i : i + .5, j = floor(k), y = Y[j] + (Y[j + 1] - Y[j]) * (k - j); tube(b, arc.map(([h, d]) => [x, y + h, z + s * d + tilt * x]), .17, '#c9cecd', { sides: 3 }); }
    for (const [A, C, hex, k] of [[[3.6, 2.55], [.7, 2.35], '#7d929b', GLASS], [[.7, 2.35], [-2.2, .9], '#a4a9a8', WALL]]) for (const d of [1, -1]) facing(b, k, [c(p, A[0], A[1], i), c(q, A[0], A[1], i + 1), c(q, C[0], C[1], i + 1), c(p, C[0], C[1], i)], [0, 0, s * d], hex);
    if (abs(p - 81) > 9) box(b, p - .6, p + .6, -8, Y[i] - 1.6, z + tilt * p - .6 - (s > 0 ? 0 : .3), z + tilt * p + .6 + (s > 0 ? .3 : 0), '#aeb0ab', { top: false }); }
  // Island platforms between the tracks.
  for (const [zc, hw] of [[-21.3, 4.6], [-6.4, 4.6], [24.6, 4.9], [38.6, 4]]) {
    const Z = x => zc - .0137 * x;
    for (let i = 0; i + 1 < X.length; i++) {
      const p = X[i], q = X[i + 1], a = Y[i], c = Y[i + 1], za = Z(p), zq = Z(q);
      facing(b, WALL, [[p, a, za - hw], [q, c, zq - hw], [q, c, zq + hw], [p, a, za + hw]], [0, 1, 0], '#b9b7af'); facing(b, WALL, [[p, a - .5, za - hw], [q, c - .5, zq - hw], [q, c - .5, zq + hw], [p, a - .5, za + hw]], [0, -1, 0], '#8f8f8a');
      for (const s of [-1, 1]) { facing(b, WALL, [[p, a - .5, za + s * hw], [q, c - .5, zq + s * hw], [q, c, zq + s * hw], [p, a, za + s * hw]], [0, 0, s], '#9b9b95'); facing(b, WALL, [[p, a + .02, za + s * (hw - .8)], [q, c + .02, zq + s * (hw - .8)], [q, c + .02, zq + s * (hw - 1.15)], [p, a + .02, za + s * (hw - 1.15)]], [0, 1, 0], '#cfae3c'); }
      tube(b, [[p, a, za], [p, a + 5.4, za]], .26, white, { sides: 6 }); for (const s of [-1, 1]) tube(b, [[p, a + 5.2, za], [p, a + 7.6, za + s * hw * .9]], .15, white, { sides: 4 });
      if (i % 4 === 1) { const m = (p + q) / 2, k = (a + c) / 2, z = (za + zq) / 2; box(b, m - 3, m + 3, k, k + 2.7, z - 1.2, z + 1.2, '#55707d', { bucket: GLASS, roofHex: '#8e999d' }); }
    }
    for (const x of [-30, 24]) { const z = Z(x); box(b, x - 5, x + 5, -4, lvl(x) + .02, z - 1.6, z + 1.6, '#aeb0ab', { top: false }); }
  }
  // Halls. line is the straight front from tip to tip, C the curve of the high roof edge over the platforms.
  const hall = (T0, T1, curve, zb, s, annex, door) => {
    const n = 24, cat = t => { const P = [T0, ...curve, T1], m = P.length - 1, k = min(m - 1e-6, t * m), i = floor(k), f = k - i, g = j => P[max(0, min(m, j))]; return [0, 1].map(c => .5 * (2 * g(i)[c] + (g(i + 1)[c] - g(i - 1)[c]) * f + (2 * g(i - 1)[c] - 5 * g(i)[c] + 4 * g(i + 1)[c] - g(i + 2)[c]) * f * f + (3 * g(i)[c] - g(i - 1)[c] - 3 * g(i + 1)[c] + g(i + 2)[c]) * f ** 3)); };
    const hi = t => .6 + 25 * sin(PI * t) ** .72, lo = t => min(10.6, hi(t) * .86), front = t => { const c = cat(t), u = (c[0] - T0[0]) / (T1[0] - T0[0]), k = max(0, min(1, u)); return [T0[0] + (T1[0] - T0[0]) * k, T0[1] + (T1[1] - T0[1]) * k]; };
    const at = (t, v, d = 0) => { const a = front(t), c = cat(t); return [a[0] + (c[0] - a[0]) * v, lo(t) + (hi(t) - lo(t)) * v + 2.2 * sin(PI * v) * sin(PI * t) + d, a[1] + (c[1] - a[1]) * v]; };
    const sh = (v0, v1, nv, hex, o = {}) => { const g = (u, v) => at(s > 0 ? u : 1 - u, v1 + (v0 - v1) * v); sheet(b, g, n, nv, hex, o); };
    sh(0, .52, 4, grey, { thick: .6, underHex: '#b3b9ba' });
    // Glass over the inner half, carried by an open grid.
    sh(.52, .97, 3, '#57697a', { bucket: GLASS, thick: .08, underHex: '#57697a' });
    for (let i = 2; i < n - 1; i++) tube(b, [.5, .66, .82, .98].map(v => at(i / n, v, .35)), 0.27, '#a9b0b1', { sides: 4 }); for (const v of [.52, .67, .82]) tube(b, Array.from({ length: 19 }, (_, i) => at(.05 + .9 * i / 18, v, .35)), .24, '#a9b0b1', { sides: 4 });
    for (let i = 3; i < n - 2; i += 2) tube(b, [0, .25, .5].map(v => at(i / n, v, .06)), .1, '#747e82', { sides: 3 });
    // Dark ventilation slots in the closed part of the roof.
    for (const [t0, t1] of [[.24, .38], [.62, .76]]) sheet(b, (u, v) => { const t = t0 + (t1 - t0) * (s > 0 ? u : 1 - u); return at(t, .2 - .09 * v, .14); }, 4, 1, '#3b454b');
    // Rim: a deep silver box girder that springs from the ground at both tips, with striped glass under it.
    const N = 36, foot = s > 0 ? 1 : -1; for (let i = 0; i < N; i++) { const a = at(i / N, 1), c = at((i + 1) / N, 1), A = at(i / N, .9), Cc = at((i + 1) / N, .9), up = (p, d) => [p[0], p[1] + d, p[2]], hx = i % 2 ? '#b9bfc0' : '#b3b9ba';
      facing(b, WALL, [up(a, 1.1), up(c, 1.1), up(Cc, .9), up(A, .9)], [0, 1, 0], '#c9cdcc'); facing(b, WALL, [up(a, -1.3), up(c, -1.3), up(c, 1.1), up(a, 1.1)], [a[0] + c[0], 0, -s * 20], hx); facing(b, WALL, [up(a, -1.3), up(c, -1.3), up(Cc, -1.1), up(A, -1.1)], [0, -1, 0], '#a9b0b0'); facing(b, WALL, [up(A, -1.1), up(Cc, -1.1), up(Cc, .9), up(A, .9)], [0, 0, s], hx);
      if ((a[2] - zb) * s < 0 || (c[2] - zb) * s < 0) continue; const q = [-(c[2] - a[2]) * foot, 0, (c[0] - a[0]) * foot], o = q[0] * (a[0] + c[0]) > 0 ? 1 : -1, n0 = [q[0] * o, 0, q[2] * o], I = p => [p[0] * .985, p[2]], pa = I(a), pc = I(c), h = min(a[1], c[1]) - 1;
      if (h < .3) continue; const w = (y0, y1, y2, d, hex, k = WALL) => { const L = hypot(...n0), x = n0[0] / L * d, zz = n0[2] / L * d, Q = [[pa[0] + x, y0, pa[1] + zz], [pc[0] + x, y0, pc[1] + zz], [pc[0] + x, y2, pc[1] + zz], [pa[0] + x, y1, pa[1] + zz]]; facing(b, k, Q, n0, hex); };
      w(-7, a[1] - 1, c[1] - 1, 0, '#5d7480', GLASS); for (let y = 1.4; y < h; y += 2.1) w(y, y + .7, y + .7, .06, '#c3c9c9'); }
    // Front of tall glass between fins, leaning blades at the tips.
    const F = t => T0.map((v, i) => v + (T1[i] - v) * t), m = 26, yf = u => { let a = 0, c = 1; for (let i = 0; i < 24; i++) { const q = (a + c) / 2; if (front(q)[0] * Math.sign(T1[0] - T0[0]) < F(u)[0] * Math.sign(T1[0] - T0[0])) a = q; else c = q; } return lo(a) - .4; };
    for (let i = 0; i < m; i++) { const u = .05 + .9 * i / m, U = .05 + .9 * (i + 1) / m, p = F(u), q = F(U), y = yf(u), y2 = yf(U), z = s * -1.6;
      facing(b, GLASS, [[p[0], -.2, p[1] + z], [q[0], -.2, q[1] + z], [q[0], y2, q[1] + z], [p[0], y, p[1] + z]], [0, 0, s], glass); facing(b, WALL, [[p[0], -7, p[1] + z], [q[0], -7, q[1] + z], [q[0], .3, q[1] + z], [p[0], .3, p[1] + z]], [0, 0, s], stone);
      for (const k of [4.4, 8.6]) if (k < min(y, y2) - .8) facing(b, WALL, [[p[0], k, p[1] + z + s * .1], [q[0], k, q[1] + z + s * .1], [q[0], k + .45, q[1] + z + s * .1], [p[0], k + .45, p[1] + z + s * .1]], [0, 0, s], '#cdd2d2');
      if (i % 3 === 1) facing(b, LIT, [[p[0], .5, p[1] + z + s * .06], [q[0], .5, q[1] + z + s * .06], [q[0], 4.2, q[1] + z + s * .06], [p[0], 4.2, p[1] + z + s * .06]], [0, 0, s], '#cfc4a0');
      const o = p[1] + z; box(b, p[0] - .12, p[0] + .12, 0, y, min(o, o + s * .7), max(o, o + s * .7), '#d6dada', { top: false }); }
    // Back wall at the outer track.
    { const g = Array.from({ length: 60 }, (_, i) => cat((i + .5) / 60)).filter(c => (c[1] - zb) * s < 0), x0 = min(...g.map(c => c[0])), x1 = max(...g.map(c => c[0])); facing(b, WALL, [[x0, -7, zb], [x1, -7, zb], [x1, 13, zb], [x0, 13, zb]], [0, 0, -s], '#b9bcb8'); }
    // Lower building in front of the glass and the entrance.
    const [x0, x1, z0, z1] = annex; box(b, x0, x1, -7, 7.6, z0, z1, stone, { roofHex: '#7f8b90' }); parapet(b, rect(x0, x1, z0, z1), 7.6, .8, '#cfd3d2'); windowsAll(b, rect(x0, x1, z0, z1), { y0: .4, floors: 2, fh: 3.6, bay: 3.8, style: 'ribbon', glass, frame: white, lit: .4 });
    const zf = F(.5)[1] - s * 1.6, fz = [zf, zf + s * 7]; box(b, door - 9, door + 9, 4.4, 5, min(...fz), max(...fz), white); for (const x of [-8, 0, 8]) lathe(b, door + x, zf + s * 6.2, [[.26, -7], [.26, 4.4]], steel, { sides: 8 });
    box(b, door - 9, door + 9, 5.6, 9.4, min(zf, zf + s * .5), max(zf, zf + s * .5), '#48565d'); letters(b, '오송역', { x: door, y: 6.1, z: zf + s * .52, h: 2.8, bucket: LIT, hex: '#eef1f1', depth: .2, dir: [s, 0] });
  };
  hall([-61.1, 100.1], [61.1, 95.8], [[-43.2, 74], [-28.7, 48.2], [-3.6, 33.6], [22.3, 42.9], [47.1, 72.4]], 57.5, 1, [-37, 9, 86, 97.6], 34);
  hall([-63.2, -85.4], [56.2, -83.8], [[-51, -66], [-28.4, -25.3], [-5.2, -10.4], [28.7, -25.4], [44, -55]], -36, -1, [-50, 8, -95.5, -78], 30);
  await finishSite(b, { id: 'station-ktx-osong', name: '오송역 KTX 역사', en: 'Osong KTX Station', gu, enGu, lat, lon, ry, near: 2200,
    footprint: [[-63, 102], [62, 98], [50, 56], [146, 55], [146, -37], [48, -34], [58, -85], [9, -97], [-52, -97], [-65, -86], [-50, -30], [-222, -29], [-222, 62], [-50, 58]],
    coll: [[-48, 48, 57.5, 94, 13], [-37, 9, 94, 97.6, 8], [-48, 44, -82, -36, 13], [-50, 8, -95.5, -82, 8]],
    notes: 'Junction of the Gyeongbu and Honam high-speed lines and the Chungbuk line, ten tracks (https://en.wikipedia.org/wiki/Osong_station). Position, length and width of the platform roof (two white vaults with rounded ends, lower outer strips), and the outline of the two pointed halls with their curved roof edge and glass grid compared with satellite imagery. Island platforms and shafts keep to the gaps between the ten mapped tracks, so trains pass freely. The rail layer draws the viaduct at an estimated 7 m. Fronts compared with public photographs (https://commons.wikimedia.org/wiki/Category:Osong_Station): the silver girder that springs from the ground at both tips and arches up over the platforms, the closed roof falling from it to the square with an open grid at the top, striped glass under the girder, ribbed and glazed sides of the platforms on concrete piers. All heights, wall division, annexes and signs are estimates. No imagery or operator marks.' });
};

// A stone face made of separate blocks. at(u, y) gives the point, bot(u) and top(u) cut the courses.
function masonry(b, u0, u1, y0, y1, at, n, { bot = () => -1e9, top = () => 1e9, w = .95, h = .55, hexes = ['#9b948a', '#8b857c', '#a59f94', '#928c80', '#7f7a72'], fine } = {}) {
  const us = [u0]; while (us.at(-1) < u1 - .01) { const u = us.at(-1); us.push(min(u1, u + (fine?.(u) ? .3 : w))); }
  for (let y = y0; y < y1 - .01; y += h) for (let i = 0; i + 1 < us.length; i++) {
    const a = us[i], c = us[i + 1], lo = u => max(y, bot(u)), hi = u => max(lo(u), min(y + h, y1, top(u)));
    if (hi(a) - lo(a) < .02 && hi(c) - lo(c) < .02) continue;
    facing(b, WALL, [at(a, lo(a)), at(c, lo(c)), at(c, hi(c)), at(a, hi(a))], n, hexes[floor(b.rng() * hexes.length)]);
  }
}

// Gongnammun, the south gate of Sangdangsanseong: an arched gateway in a high stone base under a three bay pavilion, with the wall climbing away on both sides.
sites['fort-cheongju-sangdang'] = async () => {
  const b = builder(27, { emissive: [.72, .56, .28] }), lat = 36.661505, lon = 127.540321, ry = -.06, W = 9.6, D = 4.6, T = 6, r = 1.9, spring = 1.9;
  const hexes = ['#a89d86', '#978c77', '#b3a78e', '#8f8674', '#a3967b', '#bcb39e'], arch = u => (abs(u) < r ? spring + sqrt(max(0, r * r - u * u)) : -1e9), near = u => abs(u) < r + .7;
  for (const s of [1, -1]) masonry(b, -W, W, -4, T, (u, y) => [u, y, s * D], [0, 0, s], { bot: u => (abs(u) < r - .001 ? arch(u) : -4), fine: near, hexes });
  for (const s of [1, -1]) masonry(b, -D, D, -4, T, (u, y) => [s * W, y, u], [s, 0, 0], { hexes });
  // Passage: side walls, barrel vault, voussoirs, floor, plank leaves standing open.
  for (const s of [1, -1]) masonry(b, -D, D, -1, spring, (u, y) => [s * r, y, u], [-s, 0, 0], { h: .6 });
  for (let i = 0; i < 12; i++) { const p = a => [r * cos(a), spring + r * sin(a)], [x, y] = p(i * PI / 12), [X, Y] = p((i + 1) * PI / 12), m = p((i + .5) * PI / 12);
    facing(b, WALL, [[x, y, -D], [X, Y, -D], [X, Y, D], [x, y, D]], [-m[0], spring - m[1], 0], i % 2 ? '#8b857c' : '#989186');
    for (const s of [1, -1]) { const k = 1.3, q = (a, f) => [r * f * cos(a), spring + r * f * sin(a), s * (D + .07)]; facing(b, WALL, [q(i * PI / 12 + .02, 1), q((i + 1) * PI / 12 - .02, 1), q((i + 1) * PI / 12 - .02, k), q(i * PI / 12 + .02, k)], [0, 0, s], i % 2 ? '#b3aca0' : '#a59e92'); } }
  flat(b, rect(-r, r, -D, D), .06, '#8f897d');
  for (const s of [1, -1]) { box(b, s > 0 ? r - .16 : -r, s > 0 ? r : -r + .16, .1, 3.4, .4, 2.2, '#5a3a2a'); for (const y of [.8, 1.7, 2.6]) box(b, s > 0 ? r - .2 : -r - .0, s > 0 ? r : -r + .2, y, y + .14, .4, 2.2, '#2f2c2a'); }
  flat(b, rect(-W, W, -D, D), T, '#a39c8f');
  // Parapet of dark brick with pale joints between granite end posts, front and back.
  for (const [x0, z0, x1, z1] of [[-W + .3, D - .3, W - .3, D - .3], [-W + .3, -D + .3, W - .3, -D + .3]]) {
    box(b, x0, x1, T, T + .22, z0 - .3, z0 + .3, '#b5a98f'); box(b, x0, x1, T + .22, T + 1.2, z0 - .22, z0 + .22, '#55585a'); box(b, x0, x1, T + 1.2, T + 1.3, z0 - .3, z0 + .3, '#6a6c6b');
    for (const x of [x0 - .02, x1 - .43]) box(b, x, x + .45, T + .2, T + 1.32, z0 - .3, z0 + .3, '#a59a83');
    const s = z0 > 0 ? 1 : -1, f = wallFrame([s * x1, z0 + s * .22], [s * x0, z0 + s * .22]); // brick courses in pale mortar
    for (let k = 0; k < 6; k++) { pane(b, f, .45, f.L - .45, T + .25 + k * .16, T + .285 + k * .16, .015, '#c9c6bb'); if (k < 5) for (let u = .75 + k % 2 * .35; u < f.L - .5; u += .9) pane(b, f, u, u + .04, T + .28 + k * .16, T + .41 + k * .16, .015, '#c9c6bb'); } }
  // Pavilion of three bays by two: red columns, open below, painted brackets, half-hipped tiled roof.
  const X = [-5.7, -2, 2, 5.7], Z = [-2.7, 0, 2.7], fy = T + .35;
  box(b, -6.5, 6.5, T, fy, -3.4, 3.4, '#aaa397');
  for (const x of X) for (const z of Z) if (z || abs(x) > 2) { lathe(b, x, z, [[.27, fy], [.27, fy + .25]], '#b5aea2', { sides: 8 }); lathe(b, x, z, [[.19, fy + .25], [.17, fy + 2.9]], '#7f3427', { sides: 8 }); }
  for (const z of [-2.7, 2.7]) for (let i = 0; i < 3; i++) { for (const y of [.45, .95]) box(b, X[i], X[i + 1], fy + y, fy + y + .1, z - .05, z + .05, '#7f3427'); for (let x = X[i] + .5; x < X[i + 1] - .2; x += .5) box(b, x - .03, x + .03, fy + .45, fy + 1, z - .03, z + .03, '#7f3427', { top: false }); }
  for (const x of [-5.7, 5.7]) for (const y of [.45, .95]) box(b, x - .05, x + .05, fy + y, fy + y + .1, -2.7, 2.7, '#7f3427');
  addDancheongBand(b, { halfX: 5.8, halfZ: 2.8, y0: fy + 2.8, height: .8, dapoCountX: 7, dapoCountZ: 4 });
  addPaljakRoof(b, { eaveX: 8, eaveZ: 4.75, ridgeX: 4.5, eaveH: fy + 3.65, ridgeH: fy + 6.4, topH: fy + 6.8, eaveLift: .6, xSegs: 6, zSegs: 3 });
  // Plastered ridge, gable edges and hips on top of the tiles, dark ornaments at the ridge ends.
  { const e = fy + 3.65, R = fy + 6.4, rh = R + .24, sh = e + .19 + (rh - e - .19) * .434, lime = '#a9a599';
    tube(b, [[-4.6, rh + .2, 0], [0, R + .2, 0], [4.6, rh + .2, 0]], .3, lime, { sides: 5 }); for (const x of [-4.2, 4.2]) { box(b, x - .3, x + .3, rh + .4, rh + .62, -.13, .13, '#30343a'); box(b, x + (x < 0 ? -.3 : .1), x + (x < 0 ? -.1 : .3), rh + .6, rh + .85, -.1, .1, '#30343a'); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) tube(b, [[sx * 4.55, rh + .1, 0], [sx * 4.55, sh + .16, sz * 2.09], [sx * 7.9, e + .72, sz * 4.68]], .2, lime, { sides: 5 }); }
  { const y = fy + 2.75, z = 3.15; box(b, -1.25, 1.25, y, y + .85, z, z + .12, '#23282a'); letters(b, '공남문', { y: y + .16, z: z + .13, h: .54, hex: '#e6e0cf', depth: .03 }); }
  // Curtain walls that follow the ridge, stepped back from the gate, with an earth walk behind.
  const coll = [[-W, -r, -D, D, T], [r, W, -D, D, T]], ends = [[-1, 44], [1, 33.6]];
  for (const [s, len] of ends) {
    const n = round((len - W) / 3), U = Array.from({ length: n + 1 }, (_, i) => W + (len - W) * i / n), bend = u => .8 + (s < 0 ? 7.6 : 3.6) * ((u - W) / (len - W)) ** 1.3;
    const g = ground(lat, lon, ry, U.map(u => [s * u, bend(u) + 1]), false), top = u => { const t = min(n - 1e-6, (u - W) / (len - W) * n), i = floor(t), k = t - i; return max(3.7, g[i] * (1 - k) + g[i + 1] * k + 4) + .9 * max(0, 1 - (u - W) / 5); };
    masonry(b, W, len, -5, 9, (u, y) => [s * u, y, bend(u) + 2 - max(0, y) * .06], [0, 0, 1], { top, w: 1.1, h: .6, hexes });
    for (let i = 0; i < n; i++) { const p = U[i], q = U[i + 1], y = top(p), Y = top(q), z = bend(p), Zq = bend(q);
      facing(b, WALL, [[s * p, y, z + 1.75], [s * q, Y, Zq + 1.75], [s * q, Y, Zq - 1.2], [s * p, y, z - 1.2]], [0, 1, 0], '#8f8b78');
      facing(b, WALL, [[s * p, y, z - 1.2], [s * q, Y, Zq - 1.2], [s * q, -5, Zq - 7], [s * p, -5, z - 7]], [0, .6, -1], '#6f7a4c');
      coll.push([min(s * p, s * q), max(s * p, s * q), min(z, Zq) - 1.2, max(z, Zq) + 1.9, round(max(y, Y) * 10) / 10]); }
    masonry(b, -1.2, 2, -5, 9, (u, y) => [s * len, y, bend(len) + u], [s, 0, 0], { top: () => top(len) });
    facing(b, WALL, [[s * len, top(len), bend(len) - 1.2], [s * len, -5, bend(len) - 7], [s * len, -5, bend(len) - 1.2]].concat([[s * len, top(len), bend(len) - 1.2]]), [s, 0, 0], '#6f7a4c');
  }
  // Paved ramp up to the gate.
  { const y = ground(lat, lon, ry, [[0, 14]], false)[0]; facing(b, WALL, [[-2.6, .06, D], [2.6, .06, D], [3, y + .08, 14], [-3, y + .08, 14]], [0, 1, 0], '#a09a8d'); }
  await finishSite(b, { id: 'fort-cheongju-sangdang', name: '청주 상당산성', en: 'Cheongju Sangdangsanseong Mountain Fortress', gu, enGu, lat, lon, ry, town: false, near: 1700, night: 1.1,
    footprint: [[-44.6, 11.5], [-27, 7], [-10, 5.5], [-3, 14], [3, 14], [10, 5.5], [34, 8], [34, -3], [10, -6.5], [-10, -6.5], [-28, -5], [-44.6, 1]], coll,
    notes: 'Gongnammun, the south and main gate of the fortress: a round arch, unlike the square east and west gates, with a gate pavilion; walls 3 to 4 m high on a circuit of about 4.2 km (https://historylibrary.net/entry/Gongnammun-the-South-Gate-to-Sangdansanseong-Fortress-Cheongju). The map has no outline of the gate. Position, heading to the south, size of the hipped and gabled roof and the course of the walls beside it compared with satellite imagery, where the gate stands at the top of the large lawn. No public photograph of this gate was found; the other gate of the fortress in public photographs (https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=967820c7-0969-41c4-b1ae-0d515f054458) gave the warm squared stone, the dark brick parapet with pale joints and the plastered ridges, taken over here as an assumption. Heights of base and arch, the three by two bay pavilion, its paintwork and the length of wall shown are estimates. No imagery.' });
};

// Cheongju Hyanggyo on one axis up the slope: outer gate, teaching hall, inner gate, court with two side halls, shrine hall.
sites['hyanggyo-cheongju'] = async () => {
  const b = builder(28, { emissive: [.72, .56, .28] }), lat = 36.637293, lon = 127.49795, ry = -1.17, red = '#7a3526', plaster = '#d9d2c3', wood = '#6b4632';
  const g = (x, z) => ground(lat, lon, ry, [[x, z]], false)[0], coll = [];
  // Timber hall; along true runs the ridge in z. front 'open' leaves the middle bays as a floor without doors.
  const hall = ({ cx, cz, w, d, bays, y, pod, col, over, rise, along, hip, open = 0, paint, fine }) => {
    const red = fine ? '#b03322' : '#7a3526', green = fine ? '#2f7f62' : '#3f6b5a', P = (u, v) => (along ? [cx + v, cz + u] : [cx + u, cz + v]), bx = (u0, u1, y0, y1, v0, v1, hex, o) => { const p = P(u0, v0), q = P(u1, v1); box(b, min(p[0], q[0]), max(p[0], q[0]), y0, y1, min(p[1], q[1]), max(p[1], q[1]), hex, o); };
    const [hx, hz] = along ? [d / 2 + 1, w / 2 + 1] : [w / 2 + 1, d / 2 + 1], f = y + pod;
    addStonePodium(b, { cx, cz, halfX: hx, halfZ: hz, y0: y, height: pod, skirtDepth: 6, stairs: along ? [] : [{ side: 'S', offset: 0, width: 2.4, steps: max(3, round(pod / .2)), run: max(1, pod * 1.5) }] });
    const U = Array.from({ length: bays + 1 }, (_, i) => -w / 2 + w * i / bays), mid = (bays - open) / 2;
    for (const u of U) for (const v of [-d / 2, d / 2]) { const p = P(u, v); lathe(b, ...p, [[.3, f], [.24, f + .22]], '#aea79b', { sides: 8 }); lathe(b, ...p, [[.2, f + .22], [.17, f + col]], paint ? red : wood, { sides: 8 }); }
    const k = .12, iv = d / 2 - (paint ? 1.5 : .1);
    bx(-w / 2 + k, w / 2 - k, f, f + col, -d / 2 + .1, iv, plaster, { top: false });
    for (let i = 0; i < bays; i++) { const u0 = U[i] + .25, u1 = U[i + 1] - .25, isOpen = open && i >= mid && i < mid + open, V = iv + .01;
      bx(u0, u1, f + col - .5, f + col - .3, V, V + .08, paint ? green : wood);
      if (isOpen) { bx(u0, u1, f + .3, f + col - .6, V, V + .03, '#3a2f28'); bx(u0 - .2, u1 + .2, f + .15, f + .35, V, V + .9, '#8d6844'); continue; }
      // Pale lattice leaves over green panels, a transom above, all in a red frame.
      if (fine) { for (const [a, c] of [[u0 - .25, u0], [u1, u1 + .25]]) bx(a, c, f, f + col, V, V + .11, red); bx(u0, u1, f + col - .28, f + col, V, V + .11, red); bx(u0 - .2, u1 + .2, f, f + .4, V, V + .14, red); bx(u0 - .1, u1 + .1, f + col - .95, f + col - .8, V, V + .12, red); for (const [a, c] of [[u0, (u0 + u1) / 2 - .05], [(u0 + u1) / 2 + .05, u1]]) bx(a, c, f + col - .76, f + col - .54, V + .02, V + .07, '#bcd2c6'); bx(u0, u1, f + .95, f + 1.02, V + .04, V + .09, green); bx(u0, u1, f + .42, f + .95, V + .03, V + .07, '#4fa184'); for (let j = 1; j < 14; j++) { const u = u0 + (u1 - u0) * j / 14; bx(u - .02, u + .02, f + 1.02, f + col - .97, V + .05, V + .07, '#8fb5a4', { top: false }); } for (let y = f + 1.3; y < f + col - 1; y += .3) bx(u0, u1, y - .02, y + .02, V + .05, V + .07, '#8fb5a4', { top: false }); }
      for (let j = 0; j < 4; j++) { const a = u0 + (u1 - u0) * j / 4, c = a + (u1 - u0) / 4 - .06; bx(a, c, f + .35, f + col - .65, V, V + .05, paint ? (fine ? '#bcd2c6' : '#4b6b5b') : '#c9b48c', { bucket: paint ? WALL : b.rng() < .4 ? LIT : WALL }); if (!paint) for (const t of [.33, .66]) bx(a, c, f + .35 + (col - 1) * t, f + .41 + (col - 1) * t, V + .05, V + .08, wood); bx(c, c + .06, f + .3, f + col - .6, V, V + .09, paint ? red : wood); } }
    // Timber frame on the plaster at the back and the ends.
    for (const u of U) bx(u - .09, u + .09, f, f + col, -d / 2 + .02, -d / 2 + .1, paint ? red : wood, { top: false });
    for (const s of [-1, 1]) for (const v of [-d / 6, d / 6]) bx(s * (w / 2 - k) - .06, s * (w / 2 - k) + .06, f, f + col, v - .09, v + .09, paint ? red : wood, { top: false });
    const e = f + col, [ax, az] = along ? [d / 2, w / 2] : [w / 2, d / 2];
    if (paint) addDancheongBand(b, { cx, cz, halfX: ax, halfZ: az, y0: e, height: .7, dapoCountX: fine ? 9 : bays, dapoCountZ: 3 }); else bx(-w / 2 - .1, w / 2 + .1, e, e + .35, -d / 2 - .1, d / 2 + .1, wood);
    const eh = e + (paint ? .75 : .35);
    if (hip) addPaljakRoof(b, { cx, cz, eaveX: w / 2 + over, eaveZ: d / 2 + over, ridgeX: w / 2 - .6, eaveH: eh, ridgeH: eh + rise, topH: eh + rise + .4, eaveLift: .5, xSegs: 6, zSegs: 3 });
    else addMatbaeRoof(b, { cx, cz, ridgeHalf: w / 2 + 1.1, slopeHalf: d / 2 + over, eaveH: eh, ridgeH: eh + rise, topH: eh + rise + .4, axis: along ? 'z' : 'x', rSegs: 6 });
    coll.push([cx - hx, cx + hx, cz - hz, cz + hz, round((eh + rise) * 10) / 10]);
    return f;
  };
  // Teaching hall Myeongnyundang (6 bays), side halls of the shrine court, shrine hall Daeseongjeon (3 bays) at the top.
  const yM = g(.1, 30) - .2;
  turned(b, .1, 34.3, -.26, () => { hall({ cx: 0, cz: 0, w: 18, d: 6.6, bays: 6, y: yM, pod: 1.5, col: 3, over: 1.8, rise: 2.8, open: 4 }); letters(b, '명륜당', { x: 0, y: yM + 4.6, z: 4.3, h: .5, hex: '#e8e2d2', depth: .04 }); });
  coll.pop(); { const q = [[-10, -4.3], [10, -4.3], [10, 4.3], [-10, 4.3]].map(p => { const t = toWorld(...p, -.26); return [t[0] + .1, t[1] + 34.3]; }); coll.push({ pts: q, h: yM + 7.6 }); }
  const yS = [g(-11.5, -21) - .3, g(12, -20.5) - .3];
  hall({ cx: -11.5, cz: -17.6, w: 15.2, d: 4.4, bays: 5, y: yS[0], pod: .7, col: 2.4, over: 1.3, rise: 1.7, along: true, paint: true });
  turned(b, 12, -17.2, PI, () => hall({ cx: 0, cz: 0, w: 14.2, d: 4.4, bays: 5, y: yS[1], pod: .7, col: 2.4, over: 1.3, rise: 1.7, along: true, paint: true })); coll.pop(); coll.push([8.8, 15.2, -25.3, -9.1, yS[1] + 5.4]);
  const yD = g(1.5, -38);
  hall({ cx: 1.5, cz: -36.8, w: 13.4, d: 8.6, bays: 3, y: yD, pod: .6, col: 3.7, over: 1.9, rise: 3.3, paint: true, fine: true });
  box(b, .3, 2.7, yD + 3.85, yD + 4.55, -31.75, -31.6, '#23282a'); letters(b, '대성전', { x: 1.5, y: yD + 3.97, z: -31.59, h: .46, hex: '#e8e2d2', depth: .04 });
  { const low = g(1.5, -27); box(b, -9.5, 12.5, low - 6, yD + .05, -43, -30, '#a09a8e', { roofHex: '#8f9470' }); masonry(b, -9.5, 12.5, low - 2, yD, (u, y) => [u, y, -29.95], [0, 0, 1], { w: 1.1, h: .5 }); for (const s of [-1, 1]) masonry(b, -43, -30, low - 2, yD, (u, y) => [1.5 + s * 11.05, y, u], [s, 0, 0], { w: 1.2, h: .55 });
    for (const x of [-3.4, 1.5, 6.4]) stairs(b, x - 1.1, x + 1.1, -30, low - .4, yD, '#aaa396', { n: max(4, round((yD - low + .4) / .2)), tread: .34 }); coll.push([-9.5, 12.5, -43, -30, yD]); }
  const gate = (cx, cz, y, w, h) => {
    for (const u of [-w / 2, -w / 6, w / 6, w / 2]) for (const v of [-.9, .9]) box(b, cx + u - .14, cx + u + .14, y - 3, y + h, cz + v - .14, cz + v + .14, red, { top: false });
    for (const s of [-1, 0, 1]) { const x = cx + s * w / 3, k = w / 6 - .16; if (s) box(b, x - k, x + k, y + .2, y + h - .35, cz - .06, cz + .06, '#70402e'); else for (const t of [-1, 1]) box(b, x + t * k - .06, x + t * k + .06, y + .2, y + h - .35, cz - 1, cz, '#70402e'); }
    box(b, cx - w / 2 - .2, cx + w / 2 + .2, y + h - .3, y + h, cz - 1.05, cz + 1.05, '#3f6b5a');
    addMatbaeRoof(b, { cx, cz, ridgeHalf: w / 2 + .9, slopeHalf: 2.1, eaveH: y + h, ridgeH: y + h + 1.35, topH: y + h + 1.6, rSegs: 5 });
    coll.push([cx - w / 2 - .2, cx - w / 6, cz - .9, cz + .9, y + h], [cx + w / 6, cx + w / 2 + .2, cz - .9, cz + .9, y + h]);
  };
  // Inner gate with long plastered ends, outer gate, small store, tiled walls that step down with the slope.
  const y0 = g(0, -1.5) - .1; gate(0, 0, y0, 8.4, 2.8); for (const s of [-1, 1]) { box(b, s > 0 ? 4.5 : -7.4, s > 0 ? 7.4 : -4.5, y0 - 5, y0 + 2.6, -1, 1, plaster); box(b, s > 0 ? 4.5 : -7.4, s > 0 ? 7.4 : -4.5, y0 + .9, y0 + 1.1, -1.05, 1.05, red); addMatbaeRoof(b, { cx: s * 6, cz: 0, ridgeHalf: 2.4, slopeHalf: 2, eaveH: y0 + 2.6, ridgeH: y0 + 3.7, topH: y0 + 3.95, rSegs: 3 }); coll.push([s > 0 ? 4.5 : -7.4, s > 0 ? 7.4 : -4.5, -1, 1, y0 + 3]); }
  box(b, -8.4, 8.4, y0 - 6, y0 + .05, -1.8, 1.8, '#a8a194'); stairs(b, -4, 4, 1.8, g(0, 5) - .4, y0 + .05, '#aaa396');
  const yo = g(-2, 53.5); box(b, -7, 3, yo - 5, yo + .1, 52.4, 56, '#a8a194'); gate(-2, 54.2, yo + .1, 8, 2.9); stairs(b, -5, 1, 56, yo - 1, yo + .1, '#aaa396');
  hall({ cx: 21, cz: 42.6, w: 4, d: 3.4, bays: 2, y: g(21, 41), pod: .4, col: 2.3, over: .8, rise: 1.2 });
  const run = (x0, z0, x1, z1) => { const L = hypot(x1 - x0, z1 - z0), n = max(1, round(L / 7)); for (let i = 0; i < n; i++) { const p = [x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n], q = [x0 + (x1 - x0) * (i + 1) / n, z0 + (z1 - z0) * (i + 1) / n], a = g(...p), c = g(...q), y = max(a, c) - .4; addStoneWall(b, { x0: p[0], z0: p[1], x1: q[0], z1: q[1], y, height: 1.7, thick: .5, style: 'hanok', skirtDepth: 5 });
    // Rubble facing in earth mortar over both sides.
    { const f = wallFrame(p, q), k = max(1, round(f.L / 1.5)); for (const d of [-1, 1]) for (let j = 0; j < k; j++) for (let e = 0; e < 2; e++) { const t = [f.at(f.L * j / k, 0, d * .27), f.at(f.L * (j + 1) / k, 0, d * .27)], Y = [y + .46 + e * .47, y + .93 + e * .47], c = ['#8d7f6b', '#9b8f7d', '#837a6d', '#a2937b'][floor(b.rng() * 4)]; facing(b, WALL, [[t[0][0], Y[0], t[0][2]], [t[1][0], Y[0], t[1][2]], [t[1][0], Y[1], t[1][2]], [t[0][0], Y[1], t[0][2]]], [f.at(0, 0, d)[0] - f.at(0, 0, 0)[0], 0, f.at(0, 0, d)[2] - f.at(0, 0, 0)[2]], c); } }
    coll.push([min(p[0], q[0]) - .25, max(p[0], q[0]) + .25, min(p[1], q[1]) - .25, max(p[1], q[1]) + .25, y + 1.9]); } };
  run(-17, -46, -17, 0); run(17.5, -46, 17.5, 0); run(-17, -46, 17.5, -46); run(-17, 0, -8, 0); run(8, 0, 17.5, 0);
  await finishSite(b, { id: 'hyanggyo-cheongju', name: '청주향교', en: 'Cheongju Hyanggyo Confucian School', gu, enGu, lat, lon, ry, town: false, near: 1400, night: 1.1,
    footprint: [[-8, 58], [4, 58], [6, 48], [24, 46], [24, 39], [13, 36], [11, 6], [18.5, 1], [18.5, -47], [-18, -47], [-18, 1], [-9, 6], [-13, 30], [-10, 42]], coll,
    notes: 'Teaching hall Myeongnyundang of six bays in front and shrine hall Daeseongjeon behind, flanked by two side halls (https://dh.aks.ac.kr/~heritage/wiki/index.php/%EC%B2%AD%EC%A3%BC%ED%96%A5%EA%B5%90, https://encykorea.aks.ac.kr/Article/E0056766). Place from the address Daeseong-ro 122beon-gil 81 and its published coordinates (https://www.koreatriptips.com/tourist-attractions/125909.html); an earlier version stood on another group of buildings 480 m further north. Position, size and direction of the outer gate, teaching hall, inner gate, side halls and shrine hall compared with satellite imagery and the mapped outlines. Which building is which is read from the usual order of such schools. Front of the shrine hall compared with public photographs (https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=3d2ad40b-6366-4dfc-823c-eba43da4e479): three wide bays behind an open row of four red columns, pale lattice doors over green panels, low stone base, three flights of steps from a paved court, rubble walls with tiles behind. The other fronts were not in the photographs; heights, roof pitch, their doors, stairs, walls and colours are estimates. No imagery.' });
};

// Municipal library in Yongam-dong: a tall narrow bar and a wide lower block on the mapped outline, a free wall beside the way in.
sites['lib-cheongju-municipal'] = async () => {
  const b = builder(5031), white = '#d9d8d2', pale = '#c6c5be', dark = '#4b5358', glass = '#45606e';
  const bar = [[-17.1, 29], [-9.1, 30], [-5.6, 28], [-5.6, -36], [-17.1, -36]], low = [[-5.6, 11], [2, 11], [1.5, 20.8], [8.9, 24.4], [21, 3], [19.8, -31], [-2.6, -26], [-5.6, -26]], H = 16.4, B = 12.4;
  prism(b, bar, -6, H, white, { roofHex: '#cfcfca' }); parapet(b, bar, H, .9, white, { t: .35 }); prism(b, low, -6, B, pale, { roofHex: '#d3d2cc' }); parapet(b, low, B, .9, white, { t: .35 });
  windowsAll(b, bar, { y0: .4, floors: 4, fh: 4, bay: 3.2, style: 'ribbon', sill: 1, head: .8, glass, frame: '#b9bdbd', lit: .3, minEdge: 9 });
  windowsAll(b, low, { y0: .4, floors: 3, fh: 4, bay: 3, style: 'punched', gap: 1, sill: 1, head: .8, glass, frame: '#b9bdbd', lit: .3, minEdge: 7 });
  // long shading blade along the south-east eaves
  for (const y of [H + .6, H - 3.4]) box(b, -19, -17.1, y, y + .35, -36, 29.5, white); for (let z = -35; z < 30; z += 6.4) box(b, -19, -18.6, -4, H + .6, z - .2, z + .2, pale);
  // raised middle roof, plant rooms, round dome and tank on the lower block
  box(b, -15.5, -4.5, H, H + 2.6, -29, 4, '#cdccc6'); box(b, -14, -8, H, H + 3.4, 9, 17, '#aeb1b0'); for (let k = 0; k < 6; k++) box(b, -13.6 + k * .9, -13.1 + k * .9, H + 3.4, H + 3.9, 9.6, 16.4, dark);
  { const p = []; for (let k = 0; k <= 7; k++) p.push([3.3 * cos(k / 7 * PI / 2), B + .8 + 3.3 * sin(k / 7 * PI / 2)]); lathe(b, 9, 12, [[3.4, B], [3.4, B + .8], ...p], '#4c6286', { sides: 20 }); } box(b, 7, 12, B, B + 1.8, 2.5, 6.5, '#566a8c');
  for (const [x, z] of [[4, -10], [12, -18], [15, -6]]) box(b, x - 1.3, x + 1.3, B, B + 1.2, z - .9, z + .9, '#a9adac');
  // free wall that leads visitors in from the crossing, glazed hall between the two blocks
  box(b, -5.5, -4.9, -5, 9.6, 28, 45, white); box(b, -4.9, 1.6, -5, .3, 11, 24, '#b1ada3'); box(b, -4.9, 1.8, 4.6, 5, 11, 19, '#e4e3de');
  { const f = wallFrame([-5.4, 11], [2, 11]); pane(b, f, .1, f.L - .1, .3, 11.4, .1, '#6f8b96', LIT); for (let k = 0; k <= 5; k++) rib(b, f, max(0, k * f.L / 5 - .08), min(f.L, k * f.L / 5 + .08), .3, 11.4, .1, .3, '#dfe1df', { under: false }); for (const y of [3.6, 7.6]) rib(b, f, 0, f.L, y, y + .25, .1, .28, '#dfe1df'); }
  stairs(b, -4.9, 1.6, 24, 0, .3, '#b8b4aa'); letters(b, '청주시립도서관', { x: -12.6, y: H - 2.2, z: 30.05, h: .85, hex: '#3f4a52', depth: .15, dir: [1, 0] });
  await finishSite(b, { id: 'lib-cheongju-municipal', name: '청주시립도서관', en: 'Cheongju Municipal Library', gu, enGu, lat: 36.612435, lon: 127.505839, ry: 2.527, near: 1800, footprint: [[-19.2, -36.4], [-2, -36.6], [20, -31.4], [21.6, 3], [9, 25], [2, 25], [-4.5, 46], [-6, 46], [-9, 31], [-19.2, 30]],
    coll: [{ pts: bar.flat(), h: H }, { pts: low.flat(), h: B }, [-5.6, -4.8, 28, 45, 9.6]],
    notes: 'Moved about 2.5 km from a road junction to the published address, Yongam-ro 55 (https://wiki.onul.works/w/%EC%B2%AD%EC%A3%BC%EC%8B%9C%EB%A6%BD%EB%8F%84%EC%84%9C%EA%B4%80), which agrees with the library point in Overture Maps. Documented: opened in September 2003. Walls follow the mapped outline; the raised roof, the round dome, the free wall to the north-east and the white colour were compared with satellite imagery. Estimated: storeys, heights, windows, entrance and sign, no photo of the fronts was found.' });
};

// Post office in the north of the city: a long building with solar roofs and a sports court on its lower rear part.
sites['civic-cheongju-central-post'] = async () => {
  const b = builder(5032), wall = '#cfc8ba', base = '#a39a8b', glass = '#47616d', H = 12.6, D = 8.4;
  const main = [[-38, 29.3], [55, 29.3], [55, 1.6], [11.5, 1.6], [11.5, -7.4], [-28.3, -7.4], [-28.3, 1.6], [-38, 1.6]], rear = rect(11.5, 54.8, -23.7, 1.6);
  prism(b, main, -6, H, wall, { roofHex: '#b9b39f' }); parapet(b, main, H, .9, wall, { t: .35 }); prism(b, inset(main, .06), -6, .7, base, { top: false }); prism(b, rear, -6, D, wall, { roofHex: '#a94f38' }); parapet(b, rear, D, .6, wall, { t: .3 });
  windowsAll(b, main, { y0: .5, floors: 3, fh: 4, bay: 3, style: 'ribbon', sill: 1, head: .9, glass, frame: '#b5b8b6', lit: .3, minEdge: 9 }); windowsAll(b, rear, { y0: .5, floors: 2, fh: 3.9, bay: 3.6, style: 'punched', gap: 1.4, sill: 1.2, head: .9, glass, frame: '#b5b8b6', lit: .25, minEdge: 9 });
  // sports court with its fence, roof garden beds, solar roofs on posts, glazed stair head
  box(b, 20, 46, D, D + .06, -20.5, -5.5, '#4f7a56'); for (const x of [20.4, 33, 45.6]) box(b, x - .06, x + .06, D + .06, D + .1, -20.3, -5.7, '#e6e6e0'); for (const z of [-20.3, -5.7]) box(b, 20.4, 45.6, D + .06, D + .1, z - .06, z + .06, '#e6e6e0');
  for (let x = 13; x <= 54; x += 8.2) for (const z of [-23.2, 1]) box(b, x - .06, x + .06, D, D + 4, z - .06, z + .06, '#7c8583'); for (const y of [D + 2, D + 4]) for (const z of [-23.2, 1]) box(b, 13, 54, y - .05, y + .05, z - .04, z + .04, '#7c8583');
  for (const [x0, x1, z0, z1] of [[-34.8, -6.7, 5.5, 14.5], [19.5, 46, 14, 23]]) {
    box(b, x0, x1, H + 3, H + 3.25, z0, z1, '#27303f'); for (let k = 1; k * 2 < x1 - x0; k++) box(b, x0 + k * 2 - .04, x0 + k * 2 + .04, H + 3.25, H + 3.29, z0, z1, '#56606e');
    for (const x of [x0 + 1, (x0 + x1) / 2, x1 - 1]) for (const z of [z0 + .6, z1 - .6]) box(b, x - .13, x + .13, H, H + 3, z - .13, z + .13, '#8b9290');
  }
  for (const [x, z, w, d] of [[-24, 20, 11, 3], [-20, -3.5, 7, 2], [24, 7, 9, 2.4], [8, 25, 4, 2], [44, 7, 4, 2]]) box(b, x - w, x + w, H, H + .4, z - d, z + d, '#77794c'); box(b, -4, 11, H, H + 3.2, -1, 4.6, '#b4c2c4'); lathe(b, 3, 14, [[3.6, H + .05], [3.6, H + .1], [0, H + .1]], '#c9bd9e', { sides: 20 });
  // front to the main road: glazed hall, canopy, red-brown band, sign. Loading canopy behind.
  { const f = wallFrame([14, 29.3], [-2, 29.3]); pane(b, f, .2, 15.8, .5, 8.6, .16, '#6c8894', LIT); for (let k = 0; k <= 8; k++) rib(b, f, max(0, k * 2 - .08), min(16, k * 2 + .08), .5, 8.6, .16, .36, '#e0e1dd', { under: false }); rib(b, f, 0, 16, 4.3, 4.6, .16, .34, '#e0e1dd'); }
  box(b, -3, 15, 4.7, 5.1, 29.2, 33.6, '#dcdad2'); for (const x of [-2.4, 14.4]) box(b, x - .2, x + .2, -4, 4.7, 32.8, 33.2, '#8f9596'); box(b, -3, 15, -5, .3, 29.2, 34, '#b1ada3'); stairs(b, -3, 15, 34, 0, .3, '#b8b4aa');
  box(b, -26, 10, 4.2, 4.7, -12.5, -7.4, '#a8aeae'); for (let x = -25; x < 11; x += 8.5) box(b, x - .15, x + .15, -4, 4.2, -12.2, -11.9, '#8b9290');
  letters(b, '청주우체국', { x: 6, y: H - 1.9, z: 29.5, h: 1.4, hex: '#a3382c', depth: .18, track: .24 }); for (let k = 0; k < 3; k++) flagpole(b, 20 + k * 2.4, 32, 10);
  await finishSite(b, { id: 'civic-cheongju-central-post', name: '청주우체국', en: 'Cheongju Post Office', gu, enGu, lat: 36.663549, lon: 127.504963, ry: -.395, near: 1700, footprint: [[-38.4, 1.2], [-28.7, 1.2], [-28.7, -12.8], [11, -12.8], [11, -24.1], [55.4, -24.1], [55.4, 34.6], [-38.4, 34.6]],
    coll: [{ pts: main.flat(), h: H }, [11.5, 54.8, -23.7, 1.6, D]],
    notes: 'Moved about 3 km from a street in the old centre to the point named Cheongju Post Office in Overture Maps, beside the bus stops named after the tax office and the post office (OpenStreetMap, ODbL). An older listing still gives the central address, where the map now shows a branch office. Walls follow the mapped outline; the two solar roofs, the roof garden and the sports court on the rear part were compared with satellite imagery. Estimated: storeys, heights, fronts, entrance, canopies, colours and sign, no photo was found. The sign is plain lettering without the postal emblem.' });
};

// ---- Myeongam lake: the boat landing on the water with its foot bridge, pedal boats, the lakeside deck and the long hall on the bank ------
// y 0 is the water of the lake in the game (4 m over the bed). The origin lies on the water, so the height is taken at a dry spot behind the hall.
sites['lake-myeongam-cheongju'] = async () => {
  const b = builder(3127), deck = '#a89a82', wood = '#9a5f45', rail = '#d8dad6', white = '#e9ecea', blue = '#2f7f9c', pale = '#b9d3da', teal = '#4f9ea3', post = '#8d9291';
  const railing = (pts, hex, step = 2, h = 1.05) => pts.slice(1).forEach((q, i) => {
    const p = pts[i], L = hypot(q[0] - p[0], q[2] - p[2]), n = max(1, round(L / step));
    for (const k of [h, h * .55]) tube(b, [[p[0], p[1] + k, p[2]], [q[0], q[1] + k, q[2]]], .035, hex, { sides: 4 });
    for (let k = 0; k <= n; k++) { const [x, y, z] = p.map((v, j) => v + (q[j] - v) * k / n); box(b, x - .04, x + .04, y, y + h, z - .04, z + .04, hex); }
  });
  // sloping strip of planks between two edges, on posts down to the bed
  const strip = (L, R, hex) => { for (let i = 0; i + 1 < L.length; i++) {
    const [a, c, d, e] = [L[i], R[i], R[i + 1], L[i + 1]], lo = p => [p[0], p[1] - .3, p[2]];
    facing(b, WALL, [a, c, d, e], [0, 1, 0], hex); const mx = (a[0] + c[0]) / 2, mz = (a[2] + c[2]) / 2;
    for (const [p, q] of [[a, e], [c, d]]) facing(b, WALL, [p, q, lo(q), lo(p)], [(p[0] + q[0]) / 2 - mx, 0, (p[2] + q[2]) / 2 - mz], '#6f5a4c');
    for (const p of [a, c]) box(b, p[0] - .14, p[0] + .14, -5, p[1] - .1, p[2] - .14, p[2] + .14, post);
  } };
  // landing: pontoon, planks, rail on the open sides
  const y = .7; box(b, -40, -17, -.7, y, -11, 25, '#77797a', { roofHex: deck }); for (const x of [-39, -28.5, -18]) for (const z of [-10, 7, 24]) box(b, x - .2, x + .2, -5.8, 1.5, z - .2, z + .2, post);
  for (let z = -10; z < 25; z += 2.5) box(b, -39.9, -17.1, y, y + .012, z, z + .05, '#857a68');
  railing([[-39.8, y, 3], [-39.8, y, -10.8], [-19, y, -10.8]], rail); railing([[-39.8, y, 20], [-39.8, y, 24.8], [-30, y, 24.8]], rail);
  // sheds: a gable roof of coloured sheeting on posts, walls where the room is closed
  const shed = (x0, x1, z0, z1, e, hex, room) => {
    const m = (x0 + x1) / 2, r = e + (x1 - x0) * .16, o = .35;
    facing(b, WALL, [[x0 - o, e - .1, z0 - o], [m, r, z0 - o], [m, r, z1 + o], [x0 - o, e - .1, z1 + o]], [-1, 3, 0], hex); facing(b, WALL, [[x1 + o, e - .1, z0 - o], [m, r, z0 - o], [m, r, z1 + o], [x1 + o, e - .1, z1 + o]], [1, 3, 0], hex);
    facing(b, WALL, [[x0 - o, e - .16, z0 - o], [m, r - .06, z0 - o], [m, r - .06, z1 + o], [x0 - o, e - .16, z1 + o]], [1, -3, 0], '#8e9694'); facing(b, WALL, [[x1 + o, e - .16, z0 - o], [m, r - .06, z0 - o], [m, r - .06, z1 + o], [x1 + o, e - .16, z1 + o]], [-1, -3, 0], '#8e9694');
    for (const [z, s] of [[z0, -1], [z1, 1]]) b.pushTri ? b.pushTri(WALL, ...(s > 0 ? [[x0, e - .1, z], [x1, e - .1, z], [m, r - .05, z]] : [[x1, e - .1, z], [x0, e - .1, z], [m, r - .05, z]]), white) : facing(b, WALL, [[x0, e - .1, z], [x1, e - .1, z], [m, r - .05, z], [m, r - .05, z]], [0, 0, s], white);
    if (room) { const P = rect(x0, x1, z0, z1); prism(b, P, y, e, white, { top: false }); windowsAll(b, P, { y0: y, floors: 1, fh: e - y, bay: 2.2, style: 'punched', gap: .5, sill: .9, head: .5, glass: '#3e5a66', frame: '#c9cecd', lit: .5 }); }
    else for (let z = z0; z <= z1 + .1; z += (z1 - z0) / 3) for (const x of [x0, x1]) box(b, x - .07, x + .07, y, e, z - .07, z + .07, white);
  };
  shed(-33, -25.6, -5, 5, 3.6, pale, true); shed(-33, -25.6, 5.4, 15, 3.5, blue, true); shed(-24.6, -20.4, -3.4, 14, 3.3, '#d9c3bd', false); shed(-39, -34, -6, 2.6, 3.2, pale, false);
  // pedal boats along both sides: hull, seats, canopy, the neck and head of a swan
  const boat = (cx, cz, a, hex) => {
    const c = cos(a), s = sin(a), T = ([x, h, z]) => [cx + x * c - z * s, h, cz + x * s + z * c], q = (p, n, k) => facing(b, WALL, p.map(T), [n[0] * c - n[2] * s, n[1], n[0] * s + n[2] * c], k);
    const lo = [[-.5, -.15, -1], [.5, -.15, -1], [.5, -.15, .9], [-.5, -.15, .9]], up = [[-.78, .5, -1.25], [.78, .5, -1.25], [.6, .62, 1.35], [-.6, .62, 1.35]], N = [[0, 0, -1], [1, 0, 0], [0, 0, 1], [-1, 0, 0]];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; q([lo[i], lo[j], up[j], up[i]], N[i], hex); } q(up, [0, 1, 0], '#7f8f96');
    q([[-.6, .55, -.7], [.6, .55, -.7], [.6, 1.1, -.95], [-.6, 1.1, -.95]], [0, 0, 1], '#5f7f94');
    const R = [[-.72, 1.75, -1.1], [.72, 1.75, -1.1], [.66, 1.7, .6], [-.66, 1.7, .6]]; q(R, [0, 1, 0], hex); q(R.map(([x, h, z]) => [x, h - .04, z]), [0, -1, 0], '#b9bfbf');
    for (const [x, z] of [[-.66, -1], [.66, -1], [.6, .5], [-.6, .5]]) tube(b, [T([x, .5, z]), T([x, 1.72, z])], .03, '#c4c9c8', { sides: 3 });
    tube(b, [[0, .5, 1.1], [0, 1.1, 1.45], [0, 1.65, 1.3], [0, 1.95, 1.4]].map(T), .13, hex, { sides: 5 }); tube(b, [[0, 1.93, 1.28], [0, 1.95, 1.62]].map(T), .17, hex, { sides: 5 }); tube(b, [[0, 1.9, 1.6], [0, 1.86, 1.86]].map(T), .07, '#d9932f', { sides: 4 });
  };
  for (let k = 0; k < 10; k++) boat(-15.2, -4.4 + k * 2.3, -PI / 2, white); for (let k = 0; k < 7; k++) boat(-41.8, 4.6 + k * 2.2, PI / 2, white); for (let k = 0; k < 3; k++) boat(-22.6 + k * 2, 27, k * .12, white);
  for (const [z0, z1, x] of [[-6, 18, -17], [3, 20, -40]]) box(b, x - .12, x + .12, y - .35, y + .05, z0, z1, '#4b4e50');
  // foot bridge to the bank
  const bx = [-17, -8, 1, 10, 17.5], by = [.7, 1, 1.4, 1.9, 2.3], bz = x => -11.2 - (x + 17) * .055; strip(bx.map((x, i) => [x, by[i], bz(x) - 1.3]), bx.map((x, i) => [x, by[i], bz(x) + 1.3]), '#b7b8b2');
  for (const s of [-1.25, 1.25]) railing(bx.map((x, i) => [x, by[i], bz(x) + s]), rail, 1.8);
  // deck path along the water
  const W = [[8.6, 4.6, -52], [9.8, 3.9, -43], [11.6, 3, -30], [13.6, 2.35, -18], [15, 2.3, -10], [18, 2.3, -1], [22.5, 2.5, 8]]; strip(W.map(([x, h, z]) => [x - 1.6, h, z]), W.map(([x, h, z]) => [x + 1.6, h, z]), wood);
  railing(W.slice(0, 4).map(([x, h, z]) => [x - 1.5, h, z]), '#7a4a37'); railing(W.slice(4).map(([x, h, z]) => [x - 1.5, h, z]), '#7a4a37');
  // long hall with the blue green roof, bending with the shore; a lower part at the south end
  const H = [[17.4, -43], [27.6, -43.6], [28.6, -17.6], [21.8, -16.4]], S = [[21.8, -16.2], [28.7, -17.2], [31.4, -5.2], [25, -3.2]], f = 4.6;
  for (const [P, h] of [[H, 3.3], [S, 2.9]]) {
    prism(b, inset(P, .15), -4.5, f, '#8f8d86', { roofHex: '#a19d93' }); prism(b, P, f, f + h, '#d3d4cc', { top: false });
    windowsAll(b, P, { y0: f, floors: 1, fh: h, bay: 2.6, style: 'ribbon', sill: .8, head: .6, glass: '#3d5b60', frame: '#aeb4b1', sillHex: '#b4b6ae', lit: .4 });
    const O = inset(P, .6), n = 8, mix = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t), A = [O[0], O[3]], B = [O[1], O[2]], at = (t, u) => { const q = mix(mix(A[0], A[1], u), mix(B[0], B[1], u), t); return [q[0], f + h + .1 + sin(t * PI) * 1.15, q[1]]; };
    for (let i = 0; i < n; i++) { const t = i / n, v = (i + 1) / n; facing(b, WALL, [at(t, 0), at(v, 0), at(v, 1), at(t, 1)], [t < .5 ? -.3 : .3, 1, 0], i % 2 ? teal : '#58a8ab'); for (const u of [0, 1]) { const g = p => [p[0], f + h - .1, p[2]]; facing(b, WALL, [at(t, u), at(v, u), g(at(v, u)), g(at(t, u))], [0, 0, u ? 1 : -1], '#c6cbc6'); } }
    for (let k = 0; k <= 10; k++) { const u = k / 10; for (let i = 0; i < n; i++) { const p = at(i / n, u), q = at((i + 1) / n, u), d = .05; facing(b, WALL, [[p[0], p[1] + .04, p[2] - d], [q[0], q[1] + .04, q[2] - d], [q[0], q[1] + .04, q[2] + d], [p[0], p[1] + .04, p[2] + d]], [0, 1, 0], '#3f878c'); } }
  }
  box(b, 14.6, 21.4, 1.9, 2.35, -13.6, -9.6, wood);
  await finishSite(b, { id: 'lake-myeongam-cheongju', name: '청주 명암유원지 호수공원', en: 'Cheongju Myeongam Lake Park', gu, enGu, lat: 36.64228, lon: 127.51188, town: false, near: 1100,
    footprint: [[-43.5, -13], [7, -15], [6, -53], [30, -53], [33, -4], [26, 10], [18, 10], [12, -8], [-13, -9], [-13, 29], [-43.5, 29]],
    coll: [[-40, -17, -11, 25, .7], [-33, -25.6, -5, 15, 4.8], { pts: H, h: f + 4.4 }, { pts: S, h: f + 4 }],
    notes: 'The earlier pin stood about 1.1 km north east in the hills. Myeongam reservoir (OpenStreetMap, ODbL): boat landing, foot bridge, rows of pedal boats, lakeside deck and the hall with a blue green roof follow satellite imagery. Estimated: heights, walls, windows, the shape of the boats. The observation tower at the south east shore (62.1 m, 13 floors, 2003) is not modelled, because no usable picture of its form was found.' });
  // The origin lies on the water: the height comes from the bank 28 m east and 20 m north, 4 m over the water in the game.
  const file = new URL('../bespoke/lake-myeongam-cheongju.json', import.meta.url), entry = JSON.parse(fs.readFileSync(file)); entry.meta.groundOffset = [28, -20, 4];
  fs.writeFileSync(file, JSON.stringify(entry, null, 1) + '\n');
};

for (const [id, f] of Object.entries(sites)) if (!only.length || only.includes(id)) await f();
