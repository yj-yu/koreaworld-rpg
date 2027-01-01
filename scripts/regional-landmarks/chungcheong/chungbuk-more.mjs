// More places in Chungbuk, laid out over satellite imagery and compared with photographs: two covered markets, the observatory with the
// Sun globe, the zoo aviary and the university hospital.
// Run: node scripts/regional-landmarks/chungcheong/chungbuk-more.mjs [id ...]
import { createHeritageBuilder, latLonToXZ, addPaljakRoof, addKoreanPine } from '../../lib/heritage-park-kit.mjs';
import { WALL, GLASS, LIT, rect, inset, flat, prism, parapet, wallFrame, pane, rib, windows, windowsAll, tube, lathe, dome, letters, stairs, toWorld, groundAt, finishSite, outward, ellipse } from '../../lib/modern-kit.mjs';

const only = process.argv.slice(2), sites = {};
const { min, max, abs, sin, cos, PI, round, hypot } = Math;
const cheongju = { gu: '충북 청주시', enGu: 'Cheongju, Chungbuk' };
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
// Ellipsoid, for simple figures.
const ball = (b, x, y, z, rx, ry, rz, hex, sides = 10, n = 6) => lathe(b, x, z, Array.from({ length: n + 1 }, (_, i) => { const t = -PI / 2 + PI * i / n; return [max(.001, cos(t)), y + ry * sin(t)]; }), hex, { sides, sx: rx, sz: rz });
// Arcade roof: a translucent barrel on side gutters, steel arches and posts. axis 'x' or 'z', from s0 to s1, centre line c(s), floor y(s).
function arcade(b, { axis, s0, s1, c, y, w, skirt = 0, spring, rise, skin, under, steel, post, bay = 4.2, posts = 2, seg = 7, endHex = null, beam = steel }) {
  const P = (s, u, h) => (axis === 'x' ? [s, h, c(s) + u] : [c(s) + u, h, s]), N = (u, v) => (axis === 'x' ? [0, v, u] : [u, v, 0]);
  const n = max(1, round((s1 - s0) / bay)), at = i => s0 + (s1 - s0) * i / n, r = w / 2;
  const arc = (k, d = 0) => { const a = PI * k / seg; return [-(r + d) * cos(a), spring + (rise + d) * sin(a)]; };
  for (let i = 0; i < n; i++) {
    const p = at(i), q = at(i + 1), yp = y(p), yq = y(q);
    for (let k = 0; k < seg; k++) {
      const [u0, h0] = arc(k), [u1, h1] = arc(k + 1), m = N((u0 + u1) / 2, (h0 + h1) / 2 - spring), Q = [P(p, u0, yp + h0), P(q, u0, yq + h0), P(q, u1, yq + h1), P(p, u1, yp + h1)];
      facing(b, WALL, Q, m, skin(i, k)); facing(b, LIT, Q.map(v => [v[0], v[1] - .06, v[2]]), m.map(v => -v), under);
    }
    if (skirt) for (const s of [-1, 1]) {
      const Q = [P(p, s * r, yp + spring), P(q, s * r, yq + spring), P(q, s * (r + skirt), yq + spring - .25), P(p, s * (r + skirt), yp + spring - .25)];
      facing(b, WALL, Q, [0, 1, 0], '#8f9698'); facing(b, WALL, Q.map(v => [v[0], v[1] - .3, v[2]]), [0, -1, 0], beam);
      const e = s * (r + skirt); facing(b, WALL, [P(p, e, yp + spring - .6), P(q, e, yq + spring - .6), P(q, e, yq + spring - .1), P(p, e, yp + spring - .1)], N(s, 0), steel);
    }
  }
  for (let i = 0; i <= n; i++) {
    const s = at(i), h = y(s);
    // Arch rib standing a little above the skin, and its twin below.
    for (let k = 0; k < seg; k++) {
      const [u0, h0] = arc(k, .12), [u1, h1] = arc(k + 1, .12), [v0, g0] = arc(k, -.25), [v1, g1] = arc(k + 1, -.25), m = N((u0 + u1) / 2, (h0 + h1) / 2 - spring);
      facing(b, WALL, [P(s - .1, u0, h + h0), P(s + .1, u0, h + h0), P(s + .1, u1, h + h1), P(s - .1, u1, h + h1)], m, steel);
      facing(b, WALL, [P(s - .09, v0, h + g0), P(s + .09, v0, h + g0), P(s + .09, v1, h + g1), P(s - .09, v1, h + g1)], m.map(v => -v), steel);
      if (i === 0 || i === n) for (const o of [-1, 1]) facing(b, WALL, [P(s + o * .1, u0, h + h0), P(s + o * .1, u1, h + h1), P(s + o * .1, v1, h + g1), P(s + o * .1, v0, h + g0)], axis === 'x' ? [o, 0, 0] : [0, 0, o], steel);
    }
    tube(b, [P(s, -r, h + spring), P(s, r, h + spring)], .09, steel, { sides: 4 });
    if (i % posts === 0) for (const o of [-1, 1]) tube(b, [P(s, o * (r + skirt * .5), h - 1.6), P(s, o * (r + skirt * .5), h + spring)], .17, post, { sides: 6 });
  }
  for (const o of [-1, 1]) for (let i = 0; i < n; i++) facing(b, WALL, [P(at(i), o * r, y(at(i)) + spring - .35), P(at(i + 1), o * r, y(at(i + 1)) + spring - .35), P(at(i + 1), o * r, y(at(i + 1)) + spring + .1), P(at(i), o * r, y(at(i)) + spring + .1)], N(-o, 0), beam);
  if (endHex) for (const [s, o] of [[s0, -1], [s1, 1]]) for (let k = 0; k < seg; k++) { const [u0, h0] = arc(k), [u1, h1] = arc(k + 1), h = y(s);
    facing(b, WALL, [P(s, u0, h + spring), P(s, u1, h + spring), P(s, u1, h + h1), P(s, u0, h + h0)].map(v => v), axis === 'x' ? [o, 0, 0] : [0, 0, o], endHex); }
}
// Pyramid roof on an n-sided outline.
const pyramid = (b, P, y0, y1, hex, eave = .5) => {
  const Q = outward(P), c = Q.reduce((s, p) => [s[0] + p[0] / Q.length, s[1] + p[1] / Q.length], [0, 0]);
  prism(b, Q, y0 - eave, y0, '#8d9296', { top: false, bottom: true });
  Q.forEach((p, i) => { const q = Q[(i + 1) % Q.length]; b.pushTri(WALL, [q[0], y0, q[1]], [p[0], y0, p[1]], [c[0], y1, c[1]], i % 2 ? hex : shade(hex, .9)); tube(b, [[p[0], y0 + .05, p[1]], [c[0], y1 + .05, c[1]]], .09, '#d5d8da', { sides: 4 }); });
};
const shade = (hex, k) => '#' + [1, 3, 5].map(i => min(255, round(parseInt(hex.slice(i, i + 2), 16) * k)).toString(16).padStart(2, '0')).join('');
// Stall goods in front of shops.
const goods = (b, x, y, z, w, d, hex) => { box(b, x - w / 2, x + w / 2, y - .6, y + .7, z - d / 2, z + d / 2, '#8a7a66'); const n = 2; for (let i = 0; i < n; i++) ball(b, x - w / 2 + w * (i + .5) / n, y + .75, z, w / n * .42, .22, d * .36, hex[i % hex.length], 6, 3); };

// Danyang Gugyeong Market: four long shop blocks under three parallel arcades, one across, one to the main road with its gate.
// Local x runs south along the lanes, +z west to the main road.
sites['county-danyang-farm-market'] = async () => {
  const b = builder(41), lat = 36.98250, lon = 128.36983, ry = -1.6505, blue = '#6f93a8';
  const g = (x, z) => ground(lat, lon, ry, [[x, z]], true)[0];
  const blocks = [[-92.4, -36.4, 3.4, 13.4], [-92.4, -36.4, -17.2, -5], [-28.8, 28.2, 2.6, 14.1], [-28.7, 29.2, -15, -3]], coll = [];
  const signs = ['#c9473c', '#e9e5d8', '#d9a92c', '#3f77a8', '#f0ede2', '#4f8a57', '#e07b35'];
  blocks.forEach(([x0, x1, z0, z1], k) => {
    const y = g((x0 + x1) / 2, (z0 + z1) / 2), P = rect(x0, x1, z0, z1);
    prism(b, P, y - 4, y + 7.3, '#d3d1ca', { roofHex: '#6f9a84' }); parapet(b, P, y + 7.3, .7, '#c9c7c0');
    for (const [p, q] of [[[x1, z1], [x0, z1]], [[x0, z0], [x1, z0]]]) {
      const f = wallFrame(p, q), n = round(f.L / 5.1), w = f.L / n;
      for (let i = 0; i < n; i++) {
        pane(b, f, i * w + .3, (i + 1) * w - .3, y + .1, y + 2.7, .06, i % 3 ? '#54504a' : '#7a6f5f', i % 3 ? LIT : WALL);
        rib(b, f, i * w + .1, (i + 1) * w - .1, y + 3, y + 4.1, 0, .22, signs[(i * 3 + k * 2) % 7], { ends: false });
        pane(b, f, i * w + .9, (i + 1) * w - .9, y + 5, y + 6.5, .05, '#3f5058', GLASS); pane(b, f, i * w + w / 2 - .05, i * w + w / 2 + .05, y + 5, y + 6.5, .08, '#e4e6e5');
        if (i % 2 === k % 2) { const m = f.at(i * w + w / 2, 0, 1); goods(b, m[0], y, m[2], 2.6, 1.1, [['#e9e2cf', '#ddd3b8'], ['#b5402f', '#7fa14a'], ['#d8a04a', '#e9e2cf']][i % 3]); }
      }
    }
    for (let i = 0; i < 4; i++) box(b, x0 + 6 + i * 13, x0 + 8 + i * 13, y + 7.3, y + 8.3, (z0 + z1) / 2 - .8, (z0 + z1) / 2 + .8, '#b9bdbb');
    coll.push([x0, x1, z0, z1, y + 8]);
  });
  const silver = (i, k) => (i % 3 === 2 ? '#a9a5ad' : k < 2 || k > 5 ? '#b3aeb6' : '#c2bdc4'), o = { skin: silver, under: '#dbe6ea', steel: blue, post: '#b9bdc0', beam: blue };
  const gs = Array.from({ length: 9 }, (_, i) => -96 + i * 22), lane = z => { const H = gs.map(x => g(x, z)); return x => { const t = max(0, min(7.999, (x + 96) / 22)), i = Math.floor(t); return H[i] + (H[i + 1] - H[i]) * (t - i); }; };
  const yw = lane(17.6), ym = lane(-1), ye = lane(-20.8), F = 32.6;
  // North to south: west lane, wide middle hall, east lane, then the short pieces south of the crossing.
  arcade(b, { axis: 'x', s0: -93, s1: F - 5.6, c: () => 17.6, y: yw, w: 5.6, spring: 7.4, rise: 2.3, posts: 3, bay: 6, ...o });
  arcade(b, { axis: 'x', s0: -93, s1: -37, c: () => -.8, y: ym, w: 8.6, spring: 8.2, rise: 3.2, posts: 3, bay: 5.6, endHex: '#c8d4d8', ...o });
  arcade(b, { axis: 'x', s0: -28, s1: F - 3.4, c: () => -.2, y: ym, w: 8.6, spring: 8.2, rise: 3.2, posts: 3, bay: 5.6, endHex: '#c8d4d8', ...o });
  arcade(b, { axis: 'x', s0: -93, s1: F - 5.6, c: () => -20.8, y: ye, w: 5, spring: 7.4, rise: 2.1, posts: 3, bay: 6, ...o });
  arcade(b, { axis: 'x', s0: F + 5.6, s1: 70, c: () => 17.8, y: yw, w: 5.2, spring: 7, rise: 2.1, posts: 3, bay: 6, ...o });
  arcade(b, { axis: 'x', s0: F + 5.6, s1: 48, c: () => -20.8, y: ye, w: 4.6, spring: 6.8, rise: 1.9, posts: 2, bay: 5, ...o });
  // Cross hall between the blocks with a square glass lantern.
  const yc = z => (z > 0 ? yw(-32.6) : ym(-32.6));
  arcade(b, { axis: 'z', s0: 4, s1: 14.6, c: () => -32.6, y: () => ym(-32.6), w: 6.4, spring: 7.9, rise: 2.5, posts: 3, bay: 5.3, ...o });
  arcade(b, { axis: 'z', s0: -18, s1: -5.4, c: () => -32.6, y: () => ym(-32.6), w: 6.4, spring: 7.9, rise: 2.5, posts: 3, bay: 5.3, ...o });
  { const y = yc(-1), P = rect(-37.6, -27.6, -5.8, 4.2); prism(b, P, y + 8, y + 10.8, '#9fb6c0', { bucket: LIT, top: false }); pyramid(b, inset(P, .5), y + 11.1, y + 14, '#a9adb2'); for (const [x, z] of P) tube(b, [[x, y - 2, z], [x, y + 11, z]], .24, '#b9bdc0', { sides: 6 }); }
  // Lane to the main road, following the rising ground, with two octagonal lanterns.
  const zs = [-26, -20.8, 0, 17.6, 30, 40, 50], Y = zs.map(z => g(F, z)), yz = z => { let i = 0; while (i < 5 && z > zs[i + 1]) i++; return Y[i] + (Y[i + 1] - Y[i]) * (z - zs[i]) / (zs[i + 1] - zs[i]); };
  arcade(b, { axis: 'z', s0: -15.2, s1: 12, c: () => F, y: yz, w: 6, spring: 7.3, rise: 2.4, posts: 2, bay: 5.4, ...o });
  arcade(b, { axis: 'z', s0: 23.2, s1: 47.4, c: () => F, y: yz, w: 6, spring: 7.1, rise: 2.4, posts: 2, bay: 5, ...o });
  for (const z of [-20.8, 17.6]) { const y = yz(z), P = ellipse(F, z, 6.6, 6.6, 8, PI / 8, PI / 8 + 2 * PI); prism(b, P, y + 7.2, y + 10.2, '#a9c0c9', { bucket: LIT, top: false }); for (const [x, q] of P) tube(b, [[x, y - 2, q], [x, y + 10.4, q]], .2, '#b9bdc0', { sides: 5 }); pyramid(b, inset(P, .7), y + 10.5, y + 14.2, '#c4bfbd'); prism(b, inset(P, .1), y + 7, y + 7.3, blue, { top: false }); }
  // West gate: timber board under a rising green edge, a yellow sun behind it, a dark screen, orange name pillars.
  const y = g(F, 49), z = 49.4, green = '#5fa58a', wood = '#6d4f3b';
  for (const s of [-1, 1]) { tube(b, [[F + s * 3.1, y - 2, z - .4], [F + s * 3.1, y + 7.4, z - .4]], .24, '#aeb4b8', { sides: 8 }); tube(b, [[F + s * 3.1, y - 2, z - 2.4], [F + s * 3.1, y + 7.4, z - 2.4]], .2, '#aeb4b8', { sides: 6 }); }
  box(b, F - 4.4, F + 4.4, y + 7.25, y + 7.65, z - 2.8, z + .9, green);
  const top = x => y + 9 + .02 * (x - F + 4.2) + .021 * (x - F + 4.2) ** 2, X = Array.from({ length: 9 }, (_, i) => F - 4.2 + 8.4 * i / 8);
  for (let i = 0; i < 8; i++) {
    const [p, q] = [X[i], X[i + 1]], a = top(p), c = top(q);
    facing(b, WALL, [[p, y + 7.6, z], [q, y + 7.6, z], [q, c, z], [p, a, z]], [0, 0, 1], i % 2 ? wood : shade(wood, 1.12)); facing(b, WALL, [[p, y + 7.6, z - 2], [q, y + 7.6, z - 2], [q, c, z - 2], [p, a, z - 2]], [0, 0, -1], wood);
    const ex = p === X[0] ? 1 : 0, ey = i === 7 ? 1 : 0, p1 = p - ex * .9, q1 = q + ey * .9, A = top(p1), C = top(q1);
    for (const [d, n] of [[0, -1], [.42, 1]]) facing(b, WALL, [[p1, A + d, z + .7], [q1, C + d, z + .7], [q1, C + d, z - 2.4], [p1, A + d, z - 2.4]], [0, n, 0], green);
    facing(b, WALL, [[p1, A, z + .7], [q1, C, z + .7], [q1, C + .42, z + .7], [p1, A + .42, z + .7]], [0, 0, 1], green); facing(b, WALL, [[p1, A, z - 2.4], [q1, C, z - 2.4], [q1, C + .42, z - 2.4], [p1, A + .42, z - 2.4]], [0, 0, -1], green);
  }
  for (const x of [F - 4.2, F + 4.2]) facing(b, WALL, [[x, y + 7.6, z], [x, y + 7.6, z - 2], [x, top(x), z - 2], [x, top(x), z]], [x - F, 0, 0], wood);
  const R = 2.75, cy = y + 9.3, fan = (r, i, n) => { const a = PI * i / n; return [F - r * cos(a), cy + r * sin(a)]; };
  for (let k = 0; k < 9; k++) { const h0 = R * k / 9, h1 = R * (k + 1) / 9 - .06, w0 = Math.sqrt(R * R - h0 * h0), w1 = Math.sqrt(max(0, R * R - h1 * h1)); for (const [zz, n] of [[z - .7, 1], [z - 1.1, -1]]) facing(b, WALL, [[F - w0, cy + h0, zz], [F + w0, cy + h0, zz], [F + w1, cy + h1, zz], [F - w1, cy + h1, zz]], [0, 0, n], k % 2 ? '#e8b62d' : '#dba41f'); }
  tube(b, Array.from({ length: 15 }, (_, i) => [...fan(3.45, i, 14), z - .8]), .11, '#8c7391', { sides: 5 }); for (let i = 1; i < 10; i++) { const [p, q] = fan(R, i, 10), [r, s] = fan(3.45, i, 10); tube(b, [[p, q, z - .8], [r, s, z - .8]], .06, '#8c7391', { sides: 4 }); }
  for (let i = 4; i < 10; i++) { const [p, q] = fan(3.3, i, 14), [r, s] = fan(3.3, i + 1, 14); facing(b, WALL, [[p, q, z - .2], [r, s, z - .2], [r, s, z - 1.8], [p, q, z - 1.8]], [0, 1, 0], '#6e7d72'); }
  const L = (t, x, h, hex, yy) => letters(b, t, { x, y: yy, z: z + .02, h, hex, depth: .14, weight: .14 });
  L('단양', F - 1.95, .72, '#f1efe8', y + 8.05); L('구경', F - .1, .95, '#8fd0dc', y + 7.95); L('시장', F + 1.8, .72, '#f1efe8', y + 8.05);
  box(b, F - 2.3, F + 2.3, y + 6.35, y + 6.95, z - .6, z - .2, '#3a3d3b'); letters(b, '녹색쉼표 단양', { x: F, y: y + 6.48, z: z - .2, h: .36, hex: '#e9e7df', depth: .05 });
  box(b, F - 3.3, F + 3.3, y + 4.2, y + 6.15, z - .7, z - .2, '#2b2f33'); box(b, F - 3.3, F + 3.3, y + 3.85, y + 4.2, z - .7, z - .15, '#d5e3df'); 
  for (const s of [-1, 1]) {
    const x = F + s * 5.6, zz = z + 1.4; box(b, x - .75, x + .75, y - 2, y + 1.5, zz - .75, zz + .75, '#6f7274'); box(b, x - .65, x + .65, y + 1.5, y + 7.4, zz - .65, zz + .65, '#d9773a');
    [...'단양구경시장'].forEach((c, i) => letters(b, c, { x, y: y + 6.35 - i * .86, z: zz + .65, h: .64, hex: i === 2 || i === 3 ? '#7fd0d6' : '#f4efe2', depth: .07, weight: .15 }));
    for (const q of [-.62, .62]) box(b, x + q - .06, x + q + .06, y + 1.5, y + 7.5, zz + .6, zz + .72, '#e9b18a');
    coll.push([x - .75, x + .75, zz - .75, zz + .75, y + 7.4]);
  }
  await finishSite(b, { id: 'county-danyang-farm-market', name: '단양 구경 농산물 직거래장터', en: 'Danyang Gugyeong Market', gu: '충북 단양군', enGu: 'Danyang, Chungbuk', lat, lon, ry, coll, maxTris: 18000,
    footprint: [[-94, -24], [50, -24], [50, -17], [37, -17], [37, 14.6], [71, 14.6], [71, 21], [37, 21], [37, 47], [41, 47], [41, 51.6], [24.6, 51.6], [24.6, 47], [28.6, 47], [28.6, 21], [-94, 21]],
    notes: 'Danyang Gugyeong Market, moved about 200 m to the real site (coordinates as listed at https://info.koreacharts.com/tour/en/3416323/contents.html). Position and outline of the four shop blocks from mapped outlines; the course of the covered lanes, the square lantern, the two octagonal lanterns and the green flat roofs compared with satellite imagery. The west gate (timber board with a rising green edge, yellow half disc with a steel hoop, dark screen, orange name pillars) and the blue steel arches were modelled after looking at photographs. All heights, bay widths, shop signs and stalls are estimates. The mascot on the gate is left out. No imagery or logos.' });
};

// Yukgeori Market: the long covered main lane from the six-way junction north to the violet-roofed crossing.
sites['cheongju-yukgeori-market'] = async () => {
  const b = builder(42), lat = 36.6276, lon = 127.4896, ry = .053, cream = '#d8cfba', X = -2.6;
  const zs = Array.from({ length: 14 }, (_, i) => -126 + i * 20), Hz = ground(lat, lon, ry, zs.map(z => [X, z]), true), y = z => { const t = max(0, min(12.999, (z + 126) / 20)), i = Math.floor(t); return Hz[i] + (Hz[i + 1] - Hz[i]) * (t - i); };
  const skin = (i, k) => (i % 6 === 5 ? '#c9bfa8' : k < 1 || k > 6 ? '#cfc5ae' : k % 2 ? '#e0d8c4' : '#dcd3be'), G = { skin, under: '#e6eee9', steel: '#6fa695', post: '#cfc3a6', beam: '#7f9a86' }, Rr = { ...G, steel: '#b8434a', beam: '#a83a43' };
  // South half red steel, north half green, as photographs of the two ends show.
  arcade(b, { axis: 'z', s0: 69, s1: 125, c: () => X, y, w: 7, skirt: 1.9, spring: 8.4, rise: 2.6, bay: 5.1, posts: 2, ...Rr });
  arcade(b, { axis: 'z', s0: -10, s1: 58, c: () => X, y, w: 7, skirt: 1.6, spring: 8.2, rise: 2.4, bay: 5.7, posts: 2, ...Rr });
  arcade(b, { axis: 'z', s0: -65, s1: -18, c: () => X, y, w: 6, skirt: 1.5, spring: 8.2, rise: 2.2, bay: 5.9, posts: 2, ...G });
  arcade(b, { axis: 'z', s0: -121, s1: -79, c: () => X, y, w: 7.6, skirt: 1.2, spring: 8.2, rise: 2.5, bay: 6, posts: 2, ...G });
  // South cross lane in cream.
  const yx = ground(lat, lon, ry, [[-70, 63.5], [0, 63.5], [50, 63.5]], true), cr = s => { const t = s < 0 ? (s + 70) / 70 : 0; return s < 0 ? yx[0] + (yx[1] - yx[0]) * t : yx[1] + (yx[2] - yx[1]) * s / 50; };
  arcade(b, { axis: 'x', s0: -76, s1: X - 5.6, c: s => 63.5 + .017 * s, y: cr, w: 6.4, skirt: .9, spring: 7.2, rise: 2.2, bay: 6.3, posts: 2, ...G });
  arcade(b, { axis: 'x', s0: X + 5.6, s1: 54, c: s => 63.5 + .017 * s, y: cr, w: 6.4, skirt: .9, spring: 7.2, rise: 2.2, bay: 6.1, posts: 2, ...G });
  // North cross lane, violet with a pale line along the crown, and the rectangular lantern on the crossing.
  const yn = ground(lat, lon, ry, [[-110, -74], [0, -72], [110, -70]], true), cn = s => (s < 0 ? yn[1] + (yn[0] - yn[1]) * -s / 110 : yn[1] + (yn[2] - yn[1]) * s / 110);
  const V = { skin: (i, k) => (k === 3 || k === 4 ? '#c9c3d6' : k % 2 ? '#655a80' : '#5b5176'), under: '#d9dceb', steel: '#8f86a8', post: '#c9ccd2', beam: '#8f86a8' };
  arcade(b, { axis: 'x', s0: -112, s1: X - 9.2, c: s => -72 + .02 * s, y: cn, w: 7, skirt: .6, spring: 8, rise: 2.5, bay: 6.4, posts: 2, ...V });
  arcade(b, { axis: 'x', s0: X + 9.2, s1: 112, c: s => -72 + .02 * s, y: cn, w: 7, skirt: .6, spring: 8, rise: 2.5, bay: 6.4, posts: 2, ...V });
  { const h = y(-72), P = rect(X - 9.3, X + 9.3, -77, -67); prism(b, inset(P, -.3), h + 8, h + 11, '#bcc4d4', { bucket: LIT, top: false }); pyramid(b, P, h + 11.4, h + 14, '#6a6180'); for (const x of [X - 6, X + 6]) for (const z of [-76.4, -67.6]) tube(b, [[x, h - 2, z], [x, h + 11, z]], .26, '#c9ccd2', { sides: 6 }); prism(b, inset(P, -.1), h + 7.7, h + 8.1, '#8f86a8', { top: false }); }
  { const h = y(63.5), P = rect(X - 6, X + 6, 57.8, 69.4); flat(b, P, h + 11.5, '#d9d0bb'); flat(b, P, h + 11.2, '#a83a43', { up: false }); prism(b, P, h + 10.9, h + 11.5, '#b8434a', { top: false }); prism(b, inset(P, -.4), h + 8.3, h + 11, '#dfe6e2', { bucket: LIT, top: false }); for (const x of [X - 5.6, X + 5.6]) for (const z of [58.4, 68.8]) tube(b, [[x, h - 2, z], [x, h + 11, z]], .24, '#cfc3a6', { sides: 6 }); }
  // Hanging lane signs.
  const col = ['#b5372f', '#2e4f8f', '#e0b02c', '#2f7d58', '#c9562c'];
  for (let i = 0; i < 26; i++) { const z = 121 - i * 9.4; if (abs(z - 63.5) < 9 || abs(z + 72) < 9 || abs(z + 14) < 6) continue; for (const s of [-1, 1]) { const x = X + s * 3.9, h = y(z); box(b, x - .55, x + .55, h + 4.4 + i % 2 * .3, h + 6.6, z - .1, z + .1, col[(i + (s > 0 ? 2 : 0)) % 5]); box(b, x - .4, x + .4, h + 4.7, h + 6.3, z - .12, z + .12, i % 3 ? '#f0ebdd' : '#e8d25a'); } }
  // Low hanok eaves of the food lane near the gate, dark slats and stalls below.
  const coll = [];
  // Gate at the six-way junction: one wide hipped tile roof on timber posts wrapped in red and blue cloth, lattice at both sides.
  const z = 130.6, h = y(z), wood = '#8a5f3f', W = 7.6, G0 = -1.2;
  for (const x of [-6.2, -3.4, 3.4, 6.2]) for (const q of [-1.7, 1.7]) {
    lathe(b, G0 + x, z + q, [[.4, h - 3], [.4, h + .5], [.24, h + .55], [.24, h + 3.2]], (k) => (k < 2 ? '#9a978f' : '#5a4334'), { sides: 8 }); lathe(b, G0 + x, z + q, [[.34, h + 3.2], [.34, h + 4.4]], '#2f4f86', { sides: 8 }); lathe(b, G0 + x, z + q, [[.34, h + 4.4], [.34, h + 5.6]], '#b5433c', { sides: 8 });
    if (abs(x) > 5) coll.push([G0 + x - .4, G0 + x + .4, z + q - .4, z + q + .4, h + 5.6]);
  }
  for (const s of [-1, 1]) { const x0 = G0 + s * 4.8 - 1.2, x1 = x0 + 2.4; for (let i = 0; i <= 4; i++) box(b, x0 + i * .6 - .05, x0 + i * .6 + .05, h + 3, h + 5.5, z + 1.6, z + 1.72, '#4d3b2f'); for (let i = 0; i <= 4; i++) box(b, x0, x1, h + 3 + i * .62 - .05, h + 3 + i * .62 + .05, z + 1.6, z + 1.72, '#4d3b2f'); }
  box(b, G0 - 6.9, G0 + 6.9, h + 5.5, h + 6, z - 2.2, z + 2.2, wood); for (let i = 0; i <= 26; i++) { const x = G0 - 7.6 + i * 15.2 / 26; box(b, x - .1, x + .1, h + 5.95, h + 6.15, z - 3.6, z + 3.6, '#b07a4a'); }
  addPaljakRoof(b, { cx: G0, cz: z, eaveX: W + .8, eaveZ: 4, ridgeX: 6.9, eaveH: h + 6.2, ridgeH: h + 9.3, eaveLift: .7, ridgeLift: .35, xSegs: 12, zSegs: 4, gableSplit: .3, addGlow: false, tileHexA: '#4b4e50', tileHexB: '#55585a' });
  // Rows of round tiles on the front and back slope.
  for (const s of [-1, 1]) for (let i = -14; i <= 14; i++) { const x = i * .5, t = [0, .33, .66, 1], uy = (v) => { const e = h + 6.2 + .7 * (x / 8.4) ** 2, r = h + 9.3 + .35 * (x / 6.9) ** 2; return e + (r - e) * (1 - v) ** 1.44; }; tube(b, t.map(v => [G0 + x, uy(v) + .05, z + s * 4 * v]), .07, '#626567', { sides: 4 }); }
  box(b, G0 - 5.4, G0 + 5.4, h + 7.15, h + 7.5, z + 2.45, z + 3, '#2b2d2f'); letters(b, '육거리종합시장', { x: G0 + .5, y: h + 7.55, z: z + 2.75, h: 1.25, hex: '#e4e2da', depth: .16, weight: .13 }); letters(b, 'YUKGEORI MARKET', { x: G0, y: h + 7.22, z: z + 3, h: .22, hex: '#e4e2da', depth: .03 });
  await finishSite(b, { id: 'cheongju-yukgeori-market', name: '청주 육거리종합시장', en: 'Cheongju Yukgeori Market', ...cheongju, lat, lon, ry, coll, maxTris: 18000,
    footprint: [[-10, 135], [7.6, 135], [7.6, 126], [X + 5.6, 126], [X + 5.6, 68], [55, 68], [55, 59.5], [X + 5.6, 59.5], [X + 5.6, -67], [113, -65.6], [113, -74.4], [X + 5.2, -76.8], [X + 5.2, -122], [X - 5.2, -122], [X - 5.2, -76.8], [-113, -78.6], [-113, -69.8], [X - 5.6, -67], [X - 5.6, 59.5], [-77, 59.5], [-77, 68], [X - 5.6, 68], [X - 5.6, 126], [-10, 126]],
    notes: 'Covered lanes of Yukgeori Market, moved about 350 m to the real site. Course and width of the main north to south lane (about 250 m), the cream southern and the violet northern cross lane and the rectangular lantern on their crossing compared with satellite imagery and with the mapped lanes. The shops beside the lanes stay the mapped buildings; the cross lanes really go on further than modelled. The tiled gate with cloth-wrapped posts and lattice at the six-way junction, the arched translucent roofs and the red and green steel were modelled after looking at photographs; the gate is newer than the satellite picture, so its exact place at the south end of the lane, all heights, bays and hanging signs are estimates. No imagery or logos.' });
};

// Jwagusan Observatory: a globe painted as the Sun with its layers cut open, a metal dome and a white building. Front (+z) looks west-south-west.
sites['astro-jeungpyeong-jwagusan'] = async () => {
  const b = builder(43), lat = 36.703754, lon = 127.653040, ry = -1.041, white = '#dfe0dd', trim = '#c9c08d', glass = '#46606c';
  const g = (x, z) => ground(lat, lon, ry, [[x, z]], false)[0];
  // Building: rear block, long main block, front wing with the observing deck.
  const wall = (P, h, o = {}) => { prism(b, P, -11, h, white, { roofHex: '#c3c5c4' }); parapet(b, P, h, .8, o.cope ? trim : '#d2d3cf', { copeHex: '#e9e9e4' }); };
  const main = [[1.2, -21.4], [11.8, -21.4], [11.8, 5.4], [1.2, 5.4]], rear = rect(-10.4, 1.2, -17, -7), front = rect(-3.6, 12, 5.4, 10.8);
  wall(main, 9.6, { cope: 1 }); wall(rear, 8.4); wall(front, 7.4); box(b, -3.4, 1.2, -9, 6.6, -7, 5.4, '#cfd2d1', { roofHex: '#7f9086' });
  windowsAll(b, main, { y0: .5, floors: 2, fh: 4.2, bay: 3.2, style: 'ribbon', glass, frame: '#eceded', sill: 1.1, head: .8, lit: .4, minEdge: 9 });
  windowsAll(b, rear, { y0: -1.6, floors: 2, fh: 4.4, bay: 3, glass, frame: '#eceded', lit: .3, minEdge: 9 });
  // Observing deck with blue and green inner walls and an arched end.
  { const d = 7.4; box(b, -3.2, 11.6, d, d + .1, 5.8, 10.4, '#4c4741'); for (const [x0, x1, z0, z1, c] of [[-3.3, 11.7, 10.15, 10.45, '#3f9fc4'], [-3.3, 11.7, 5.6, 5.85, '#3f9fc4'], [-3.3, -3, 5.6, 10.4, '#a8c452'], [11.4, 11.7, 5.6, 10.4, '#a8c452']]) box(b, x0, x1, d, d + 1.5, z0, z1, c, { roofHex: '#d5d8d6' });
    for (let i = 0; i < 6; i++) { const a = PI * i / 6, c = PI * (i + 1) / 6; for (const [x, n] of [[11.38, -1], [11.72, 1]]) facing(b, WALL, [[x, d + 1.5, 8 - 2.2 * cos(a)], [x, d + 1.5, 8 - 2.2 * cos(c)], [x, d + 1.5 + 1.2 * sin(c), 8 - 2.2 * cos(c)], [x, d + 1.5 + 1.2 * sin(a), 8 - 2.2 * cos(a)]], [n, 0, 0], '#8cc7dc'); }
    for (const x of [0, 3.4, 6.8]) { tube(b, [[x, d, 8.1], [x, d + 1.3, 8.1]], .13, '#e6e8e6', { sides: 7 }); tube(b, [[x - .5, d + 1.2, 8.4], [x + .5, d + 1.9, 7.8]], .17, '#eceeec', { sides: 8 }); } }
  // Barrel vault on the main roof.
  for (let i = 0; i < 8; i++) { const a = PI * i / 8, c = PI * (i + 1) / 8, p = [7.4 - 1.6 * cos(a), 9.6 + .5 + 1.4 * sin(a)], q = [7.4 - 1.6 * cos(c), 9.6 + .5 + 1.4 * sin(c)]; facing(b, WALL, [[...p, -11], [...q, -11], [...q, -2], [...p, -2]], [-(cos(a) + cos(c)), 1.5, 0], '#e9ebea'); for (const [z, n] of [[-11, -1], [-2, 1]]) facing(b, WALL, [[p[0], 9.6, z], [q[0], 9.6, z], [...q, z], [...p, z]], [0, 0, n], '#d3d7d7'); }
  for (const x of [5.8, 9]) facing(b, WALL, [[x, 9.6, -11], [x, 9.6, -2], [x, 10.1, -2], [x, 10.1, -11]], [x - 7.4, 0, 0], white);
  // Yellow parapet beam along the south-east side, low terrace below it, round glass stair at the far end.
  box(b, 11.8, 12.7, 6.4, 7, -21.4, 5.4, trim); box(b, 12, 17.4, -9, .9, -10.6, 5.4, '#c2bfb5', { roofHex: '#a39c92' }); { const P = rect(12.2, 17.2, -10.4, 5.2); parapet(b, P, .9, 1, '#d8d6cc', { t: .15 }); box(b, 12, 16, .9, 3.6, -5, 1.4, '#8d9fb0', { bucket: GLASS, roofHex: '#a7b0ba' }); }
  windows(b, [11.8, -20.5], [11.8, -11], { y0: 1, floors: 1, fh: 3.4, bay: 2.4, glass, frame: '#eceded' });
  lathe(b, 12.4, -23, [[2.6, -11], [2.6, 6.4]], (k, i) => (i % 2 ? '#4f6772' : '#5b7480'), { sides: 12, bucket: GLASS, smooth: false }); lathe(b, 12.4, -23, [[2.8, 6.4], [2.8, 6.9], [.01, 7.2]], '#d5d7d5', { sides: 12 });
  // Telescope dome on a drum at the north corner.
  { const x = -9.6, z = 1, r = 5.4; lathe(b, x, z, [[r - .3, -11], [r - .3, 5.6], [r, 5.6], [r, 6.6]], (k) => (k < 1 ? '#d6d6d1' : '#a7a49f'), { sides: 24 }); const D = dome(r, r, 6.6, 7); lathe(b, x, z, D, (k, i) => (i % 2 ? '#a39d98' : '#aea8a2'), { sides: 24 });
    for (let k = 0; k < 7; k++) { const f = (t, w, o) => { const a = PI / 2 * t; return [x + (r + o) * cos(a), 6.6 + (r + o) * sin(a), z + w]; }; const t0 = k / 7, t1 = (k + 1) / 7; facing(b, WALL, [f(t0, -.75, .1), f(t0, .75, .1), f(t1, .75, .1), f(t1, -.75, .1)], [cos(t0), 1, 0], '#8b8681'); for (const w of [-.85, .85]) tube(b, [f(t0, w, .1), f(t1, w, .1)], .12, '#c9c6c1', { sides: 4 }); } }
  // Entrance hall: two storey white round columns under a slab, coloured doors.
  box(b, -4, 6.4, 6.4, 7, 10.8, 14.2, '#e4e4df'); for (const x of [-3.2, 0, 3.2]) lathe(b, x, 13.4, [[.42, -4], [.42, 6.4]], '#e8e4d8', { sides: 12 });
  { const f = wallFrame([4.6, 10.8], [-3.6, 10.8]); pane(b, f, .6, 7.6, .2, 3.2, .06, '#5b6f7a', LIT); pane(b, f, .6, 2.2, .2, 4.8, .1, '#274a86'); pane(b, f, 6.2, 7.6, .2, 4.8, .1, '#d8a63a'); for (let i = 0; i < 5; i++) rib(b, f, 2.2 + i, 2.28 + i, .2, 3.2, 0, .14, '#e9eaea'); pane(b, f, .6, 7.6, 4, 6, .06, glass, GLASS); }
  letters(b, '좌구산천문대', { x: -.4, y: 7.05, z: 14.1, h: .8, hex: '#4a5560', depth: .16 });
  box(b, -5.5, 6.6, -5, .18, 10.8, 17.6, '#b7b1a5');
  // The Sun: 13 m globe in painted panels, quarter cut open to show core, radiation zone and convection zone.
  { const c = [9.4, 6.2, 17.6], R = 6.8, nu = 52, nv = 26, mix = (p, q, t) => '#' + [1, 3, 5].map(i => round(parseInt(p.slice(i, i + 2), 16) * (1 - t) + parseInt(q.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
    const n3 = (x, y, z) => .5 + .5 * sin(x * 5.1 + 2 * sin(z * 4.3 + y * 2)) * cos(y * 6.3 + 1.7 * sin(x * 3.7)) * .9;
    const paint = (d, r) => {
      const u = d[0], v = d[1];
      if (d[2] > 0 && u < .34 && v < .36) {
        if (u > .24 || v > .26) return '#b32a1c';
        const q = hypot(u - .24, v - .26);
        return q < .42 ? '#f0e6cf' : q < .5 ? '#f3d374' : q < .82 ? mix('#f0c53a', '#eba62b', (q - .5) / .32) : q < 1.12 ? mix('#e98f24', '#d85a1c', (q - .82) / .3) : '#b9301b';
      }
      const t = n3(...d) * .7 + r * .3; return t < .3 ? mix('#a8331c', '#c9481f', t / .3) : t < .65 ? mix('#d0561f', '#e2812c', (t - .3) / .35) : mix('#e58d35', '#edb765', (t - .65) / .35);
    };
    const at = (i, j) => { const a = 2 * PI * i / nu, t = -PI / 2 + PI * j / nv; return [cos(t) * sin(a), sin(t), cos(t) * cos(a)]; };
    for (let j = 1; j < nv; j++) for (let i = 0; i < nu; i++) { const m = at(i + .5, j + .5), q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)].map(d => d.map((v, k) => c[k] + v * R)); if (j === nv - 1) facing(b, WALL, [q[0], q[1], [c[0], c[1] + R, c[2]], [c[0], c[1] + R, c[2]]].slice(0, 3).concat([[c[0] + .01, c[1] + R, c[2]]]), m, paint(m, b.rng())); else facing(b, WALL, q, m, paint(m, b.rng())); }
    lathe(b, c[0], c[2], [[3.4, -5], [3.4, .6], [2.6, .75]], '#8f8a7e', { sides: 20 }); }
  // Planets on posts and two small space figures beside the way in.
  { const y = g(-4, 22); tube(b, [[-6, y - 2, 21], [-6, y + 3.4, 21]], .09, '#3c3f42'); ball(b, -6, y + 4, 21, .75, .7, .75, (k) => ['#a5814f', '#c09a63', '#b58c55'][k % 3], 14, 9);
    for (let i = 0; i < 20; i++) { const a = 2 * PI * i / 20, c = 2 * PI * (i + 1) / 20, p = (r, t) => [-6 + r * cos(t), y + 4 + r * .22 * sin(t), 21 + r * sin(t)]; for (const n of [1, -1]) facing(b, WALL, [p(1, a), p(1.6, a), p(1.6, c), p(1, c)], [0, n, 0], '#a08a5c'); }
    tube(b, [[2.4, y - 2, 23.4], [2.4, y + 3, 23.4]], .08, '#3c3f42'); ball(b, 2.4, y + 3.5, 23.4, .55, .55, .55, (k) => ['#c9a77e', '#e0d0b4', '#a9764c'][k % 3], 12, 9);
    for (const [x, z, s] of [[-2.6, 19.6, 1], [-.6, 20.4, .72]]) { const h = g(x, z) + .1; box(b, x - 1, x + 1, h - 2, h, z - 1, z + 1, '#a59f94'); for (const q of [-.2, .2]) ball(b, x + q * s, h + .42 * s, z, .17 * s, .45 * s, .19 * s, '#e3e4e2', 8, 5); ball(b, x, h + 1.15 * s, z, .38 * s, .48 * s, .3 * s, '#ebecea', 9, 6); ball(b, x, h + 1.82 * s, z, .3 * s, .3 * s, .3 * s, '#eeefed', 9, 6); ball(b, x, h + 1.82 * s, z + .1 * s, .22 * s, .2 * s, .23 * s, '#39424c', 8, 5); for (const q of [-1, 1]) tube(b, [[x + q * .33 * s, h + 1.4 * s, z], [x + q * .62 * s, h + (q > 0 ? 1.85 : 1) * s, z + .1]], .1 * s, '#e3e4e2', { sides: 5 }); } }
  await finishSite(b, { id: 'astro-jeungpyeong-jwagusan', name: '증평 좌구산천문대', en: 'Jeungpyeong Jwagusan Observatory', gu: '충북 증평군', enGu: 'Jeungpyeong, Chungbuk', lat, lon, ry, town: false,
    footprint: [[-15, -6], [-11, -18], [1, -22], [9, -26.5], [15.5, -25], [18, -11], [21.5, 10], [21.5, 21.5], [9, 25], [-7.5, 23.5], [-8, 7]],
    coll: [[1.2, 11.8, -21.4, 5.4, 10.4], [-10.4, 1.2, -17, -7, 9.2], [-3.6, 12, 5.4, 10.8, 8.9], [-3.4, 1.2, -7, 5.4, 6.6], [-15, -4.4, -4.2, 6.2, 12], [12, 17.4, -10.6, 5.4, 2], { pts: ellipse(9.4, 17.4, 6, 6, 8), h: 12.4 }],
    notes: 'Moved about 960 m to the real observatory at 187 Sotjeommal-gil (https://www.ktriptips.com/kor/tourspot/1943255, which also gives the 356 mm refractor and the planetarium). Outline from the mapped building, shifted about 7 m to where satellite imagery and the mapped road place it. Compared with satellite imagery: the globe, the telescope dome, the building blocks, the roof vault, the lower terrace and the round stair. The globe painted as the Sun with its layers cut open, the white columns at the entrance, the planets on posts, the space figures and the deck with blue and green walls were modelled after looking at photographs. Fronts compared with public photographs, https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=61bcb4db-7d49-409a-9671-09649ed59a1b (cut open quarter with pale core, yellow and orange zones in a dark red frame, ringed planet, second planet and space figures confirmed). Globe about 13 m and dome about 11 m wide are read off the outline; floor heights, windows, doors, lettering and the building sides no photograph shows are estimates. No imagery or logos.' });
};

// Cheongju Zoo: the large domed aviary on its brick plaza, with the painted letters and the bear figures known from the entrance.
sites['zoo-cheongju-park'] = async () => {
  const b = builder(44), lat = 36.653065, lon = 127.523281, ry = 1.2, steel = '#c9cbc6', R = [12, 13.4], H = 9.6, W0 = 1.1;
  const g = (x, z) => ground(lat, lon, ry, [[x, z]], false)[0], cx = -.6, cz = 0;
  const pave = ellipse(cx, cz, 16.5, 17.5, 28), base = 1;
  // Plaza that steps with the slope: a disc cut into the hill.
  prism(b, pave, -8, base, '#b48a72', { roofHex: '#b8917a' });
  for (let i = 0; i < 28; i += 2) { const [p, q] = [pave[i], pave[(i + 1) % 28]]; prism(b, [p, q, [q[0] * .82, q[1] * .82], [p[0] * .82, p[1] * .82]], base, base + .03, '#a87c66', { bottom: false }); }
  const P = (i, t, o = 0) => { const a = 2 * PI * i, e = PI / 2 * t; return [cx + (R[0] + o) * cos(a) * cos(e) ** .8, base + W0 + (H - W0 + o) * sin(e), cz + (R[1] + o) * sin(a) * cos(e) ** .8]; };
  lathe(b, cx, cz, [[1, base - .1], [1, base + W0]], (k, i) => (i % 2 ? '#8f8a7d' : '#999486'), { sides: 32, sx: R[0], sz: R[1] });
  // Net seen from outside as a grey-brown skin, brighter towards the crown, with a grid of steel tubes over it.
  const nu = 32, nv = 9; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const m = P((i + .5) / nu, (j + .5) / nv), n = [m[0] - cx, m[1] - base, m[2] - cz], k = .78 + .035 * j + ((i + j) % 2) * .05, q = [P(i / nu, j / nv), P((i + 1) / nu, j / nv), P((i + 1) / nu, (j + 1) / nv), P(i / nu, (j + 1) / nv)]; if (j === nv - 1) q[3] = q[3].map((v, a) => v + (a === 0 ? .001 : 0)); facing(b, WALL, j < 1 ? q : q, n, shade('#8b857a', k)); }
  for (let i = 0; i < 16; i++) tube(b, Array.from({ length: 9 }, (_, j) => P(i / 16, j / 8 * .97, .08)), .085, steel, { sides: 4 });
  for (const t of [.12, .3, .48, .66, .82]) tube(b, Array.from({ length: 33 }, (_, i) => P(i / 32, t, .07)), .06, steel, { sides: 4 });
  { const y = base + H; lathe(b, cx, cz, [[1.6, y - .25], [1.6, y + .15], [.3, y + .5], [.01, y + .5]], '#d8dad6', { sides: 12 }); }
  // Double door cage on the plaza side.
  { const z = cz + R[1] - 1; box(b, cx - 2.2, cx + 2.2, base, base + 3.1, z, z + 3, '#6d4f3a', { roofHex: '#5d4433' }); const f = wallFrame([cx + 2.2, z + 3], [cx - 2.2, z + 3]); pane(b, f, .5, 2.1, base + .05, base + 2.4, .05, '#3f4a45', GLASS); pane(b, f, 2.3, 3.9, base + .05, base + 2.4, .05, '#3f4a45', GLASS); for (let i = 0; i <= 10; i++) rib(b, f, i * .44 - .05, i * .44 + .05, base + 2.5, base + 3.1, 0, .08, '#7d5c45'); }
  // The painted letters: small blue ZOO over white and sky blue Korean, on a low white plinth.
  { const z = 20.6, x = -5.4, y = max(base, g(x, z)) + .02; box(b, x - 3.4, x + 3.4, y - 6, y + .02, z - 1.6, z + 1.8, '#a08c78'); box(b, x - 2.5, x + 2.5, y, y + .22, z - .5, z + .5, '#f0f1ef');
    const big = (t, X, Y, h, hex, weight = .135) => letters(b, t, { x: x + X, y: y + Y, z: z - .22, h, hex, depth: .5, weight }); big('청', -1.75, 2.12, 1.4, '#eef0ee'); big('ZOO', .85, 2.35, 1.45, '#1f56b0', .24); big('동', -1.6, .25, 1.45, '#3f9fd0'); big('물', 0, .25, 1.6, '#4fb3da'); big('원', 1.65, .25, 1.75, '#eef0ee');
    for (const [X, hex] of [[-3, '#2f6fc0'], [3, '#3fb0c8']]) box(b, x + X - .4, x + X + .4, y, y + .8, z + .6, z + 1.4, hex); }
  // Black bear figures, a sitting mother and a standing cub, and a bench.
  { const x = 7.2, z = 17.6, y = max(base, g(x, z)) + .05, k = '#26272a'; box(b, x - 2, x + 3.2, y - 6, y, z - 1.6, z + 1.6, '#a59a8c'); ball(b, x, y + .85, z, .62, .85, .55, k, 12, 8); ball(b, x, y + 1.85, z + .1, .42, .4, .42, k, 12, 7); ball(b, x, y + 1.76, z + .46, .19, .16, .24, '#8a6a4c', 8, 5); for (const s of [-1, 1]) { ball(b, x + s * .3, y + 2.2, z + .05, .14, .15, .08, k, 7, 5); ball(b, x + s * .5, y + .25, z + .55, .22, .22, .55, k, 8, 5); tube(b, [[x + s * .5, y + 1.4, z + .1], [x + s * .62, y + .8, z + .5]], .17, k); } for (const s of [-1, 1]) tube(b, [[x, y + 1.2, z + .56], [x + s * .3, y + 1.38, z + .46]], .06, '#e8dcc6', { sides: 5 });
    const u = x + 1.7; ball(b, u, y + .85, z, .3, .5, .28, k, 10, 6); ball(b, u, y + 1.5, z + .05, .25, .24, .26, k, 10, 6); for (const s of [-1, 1]) { ball(b, u + s * .17, y + 1.72, z, .08, .09, .05, k, 6, 4); ball(b, u + s * .14, y + .22, z, .12, .25, .14, k, 7, 4); tube(b, [[u + s * .2, y + 1.2, z + .1], [u + s * .3, y + 1.05, z + .5]], .09, k, { sides: 5 }); } }
  const T = [[-17, -9], [-19, 5], [16.5, -9], [-6, -18], [17.5, 7]]; T.forEach(([x, z], i) => addKoreanPine(b, { x, z, y: g(x, z), scale: .85 + i % 3 * .12, seed: i + 5, detail: 'low' }));
  await finishSite(b, { id: 'zoo-cheongju-park', name: '청주 동물원', en: 'Cheongju Zoo', ...cheongju, lat, lon, ry, town: false,
    footprint: ellipse(-.4, 1.8, 19, 21.2, 16), coll: [{ pts: ellipse(cx, cz, 11.8, 13.2, 12), h: base + 7 }, [-8, -2.8, 20.1, 21.1, base + 4], [6.4, 9.4, 17, 18.4, base + 2.2]],
    notes: 'Cheongju Zoo opened in 1997 (https://www.ktriptips.com/kor/tourspot/753414). The oval dome of about 26 by 24 m on its round brick plaza was placed and sized from satellite imagery and a mapped outline; that it is the walk-in aviary is inferred from its look from above, and its height, wall base, door and frame pattern are estimates. The coloured letters and the bear figures were modelled after looking at photographs; they stand elsewhere near the entrance and are gathered here on the plaza. No imagery or logos.' });
};

// Chungbuk National University Hospital: brown brick ward blocks over a low base, a glazed corridor south to the helipad block and the glass block.
sites['hospital-cbnuh-cheongju'] = async () => {
  const b = builder(45), lat = 36.623894, lon = 127.461447, ry = -.235, brick = '#b7aa9a', brick2 = '#aa9c8b', pale = '#d3d1c8', green = '#4d8f68', glass = '#3c4f5a';
  // Plan rectangles are written round the centre of the old blocks and moved to the anchor here.
  const R = (x0, x1, z0, z1) => rect(x0 - 12, x1 - 12, z0 - 32, z1 - 32), coll = [], add = (x0, x1, z0, z1, h) => coll.push([x0 - 12, x1 - 12, z0 - 32, z1 - 32, h]);
  const low = (x0, x1, z0, z1, h, roof, hex = pale, o = {}) => { const P = R(x0, x1, z0, z1); prism(b, P, -8, h, hex, { roofHex: roof }); parapet(b, P, h, .8, hex, { copeHex: '#e2e1da' }); windowsAll(b, P, { y0: .2, floors: round(h / 4.1), fh: h / round(h / 4.1), bay: 5.2, style: 'ribbon', sill: 1.1, head: .8, glass, frame: '#dcdcd6', lit: .5, minEdge: 9, ...o }); add(x0, x1, z0, z1, h + .8); };
  low(-34, -4, -40, -21, 8.2, '#3f9a63'); low(-4, 46, -48, -29, 8.2, green); low(-44, -26, -20, 3, 12.3, '#c9ccc9', brick); low(18, 54, -6, 21, 12.3, '#b9bcba'); low(58, 72, -13, 13, 12.3, '#dfe1df', brick);
  low(-28, 12, 20.5, 49, 8.2, green); low(-46, -30, 30, 54, 8.2, '#d9dbd8', brick); low(54, 58, -4, 4, 8.2, '#c9ccc9');
  prism(b, R(-26, 18, -29, 5), -8, 8.2, pale, { roofHex: '#b3b6b2' });
  // Round green terrace on the north side.
  { const P = ellipse(6.6 - 12, -51 - 32, 12, 12, 28); prism(b, P, -8, 4.4, '#c9c4b6', { roofHex: green }); parapet(b, P, 4.4, .9, '#d6d2c5'); windowsAll(b, P, { y0: .2, floors: 1, fh: 4, bay: 2.6, style: 'ribbon', sill: .6, glass, lit: .6, minEdge: 1, margin: .12 }); coll.push({ pts: P.filter((_, i) => i % 3 === 0), h: 5.3 }); }
  // Brick ward blocks with rows of small windows and a pale top edge.
  const ward = (x0, x1, z0, z1, y0, n, hex, sign) => {
    const P = R(x0, x1, z0, z1), h = y0 + n * 3.75; prism(b, P, y0 - 1, h, hex, { roofHex: '#dcdcd6' });
    outward(P).forEach((p, i, Q) => { const q = Q[(i + 1) % 4], f = wallFrame(p, q); for (let k = 0; k < n; k++) pane(b, f, 1, f.L - 1, y0 + k * 3.75 + .95, y0 + k * 3.75 + 2.95, .02, '#9b988f'); windows(b, p, q, { y0, floors: n, fh: 3.75, bay: 3.9, gap: 1.5, sill: 1, head: .85, margin: 1.4, glass, frame: '#e6e6e0', sillHex: '#d5cbbd', lit: .35 }); for (const u of [0, f.L - 1]) rib(b, f, u, u + 1, y0, h, 0, .3, shade(hex, .9), { under: false }); });
    parapet(b, P, h, 1.1, hex, { copeHex: '#e6e4db' }); add(x0, x1, z0, z1, h + 1.1); return h;
  };
  const hC = ward(-26, 12, 4.5, 20.5, 8.2, 6, brick), hD = ward(.5, 15.5, -17, 4.4, 8.2, 7, brick2), hE = ward(18.5, 53.5, -29, -6, 12.3, 6, brick);
  // Roof plant, white tanks, solar rows.
  { const o = (x, z) => [x - 12, z - 32]; for (const [x, z, r] of [[-4, 9, 3], [3, 11, 1.7], [-14, 10, 1.8]]) { const [u, v] = o(x, z); lathe(b, u, v, [[r, hC], [r, hC + 2.4], [r * .3, hC + 3.2], [.01, hC + 3.2]], '#eceeec', { sides: 14 }); } prism(b, R(-24, -17, 8, 17), hC, hC + 3, '#cfcac0'); prism(b, R(2.5, 11, -14, -6), hD, hD + 3.4, '#e3e3de');
    for (let i = 0; i < 2; i++) for (let k = 0; k < 9; k++) { const [u, v] = o(21.5 + k * 3.2, -26.5 + i * 11); facing(b, GLASS, [[u, hE + .5, v + 7.4], [u + 2.8, hE + .5, v + 7.4], [u + 2.8, hE + 1.5, v], [u, hE + 1.5, v]], [0, 1, .1], '#26344a'); } }
  // Name in blue letters under the roof edge of the old main block, roof garden frame of pale beams on its south-east corner
  letters(b, '충북대학교병원', { x: 53.5 - 12 + .32, y: hE - .75, z: -17.5 - 32, h: 1.6, hex: '#2f4f86', depth: .2, dir: [0, -1] });
  for (const z of [-15, -6.4]) prism(b, R(38, 53.2, z, z + .6), hE + 4, hE + 4.8, '#cfc7ba', { bottom: true }); for (const x of [38, 45.3, 52.6]) { prism(b, R(x, x + .6, -15, -5.8), hE + 4, hE + 4.8, '#cfc7ba', { bottom: true }); for (const z of [-15, -6.4]) prism(b, R(x, x + .6, z, z + .6), hE, hE + 4, '#cfc7ba'); }
  // Corridor building that links north and south.
  low(12.2, 24, 21.2, 98, 8.2, '#b4bab9', '#c6c9c6', { style: 'curtain', bay: 5.6, fin: 0 });
  // South-west block: grey bands, green roof with the helipad.
  { const x0 = -36, x1 = 13, z0 = 96, z1 = 122, h = 48, P = R(x0, x1, z0, z1); prism(b, P, -8, h, '#aaa79f', { roofHex: '#3c8d5c' }); windowsAll(b, P, { y0: .4, floors: 12, fh: 3.95, bay: 4.6, style: 'ribbon', sill: 1.45, head: .75, glass: '#4a5961', frame: '#c9c7bf', sillHex: '#d2d0c8', lit: .4, margin: 1.2 });
    parapet(b, P, h, 1.2, '#cfcdc5'); add(x0, x1, z0, z1, h + 1.2);
    const f = wallFrame([x0 - 12, z1 - 32], [x1 - 12, z1 - 32]), w = wallFrame([x1 - 12, z1 - 32], [x0 - 12, z1 - 32]); void f; rib(b, w, 40, 48.8, -4, h + 1.2, 0, 1.1, '#c4cbd0');
    // Dark plant screen along the south edge, stair head, raised pad with a white cross.
    prism(b, R(-22, 11, 113.5, 120), h, h + 1.6, '#2f3c44', { roofHex: '#34424b' }); prism(b, R(0, 8, 98, 107), h, h + 4.6, '#dfe2dc', { roofHex: '#3c8d5c' });
    const pad = R(-32, -16.5, 97, 112.5); prism(b, pad, h + 2.2, h + 2.9, '#e4e6e2', { bottom: true, roofHex: '#2f8557' }); for (const [x, z] of inset(pad, -1)) tube(b, [[x, h, z], [x, h + 2.4, z]], .3, '#c5c9c6'); for (const [x, z] of [[-24.25 - 12, 104.75 - 32]]) { flat(b, rect(x - 1.5, x + 1.5, z - 4.6, z + 4.6), h + 2.95, '#f4f5f2'); flat(b, rect(x - 4.6, x + 4.6, z - 1.5, z + 1.5), h + 2.96, '#f4f5f2'); }
    pad.forEach((p, i) => { const q = pad[(i + 1) % 4]; tube(b, [[p[0], h + 3, p[1]], [q[0], h + 3, q[1]]], .22, '#f0f1ee', { sides: 4 }); });
    letters(b, '충북대학교병원', { x: x0 + 27 - 12, y: h - 1.9, z: z1 - 32 + .12, h: 2.3, hex: '#2f5f8f', bucket: LIT, depth: .25 }); }
  // South-east block: dark glass over a pale stone frame.
  { const x0 = 16, x1 = 66, z0 = 98.6, z1 = 119, h = 44, P = R(x0, x1, z0, z1); prism(b, P, -8, h, '#5b6b72', { roofHex: '#ddd6cb' }); windowsAll(b, P, { y0: 4.6, floors: 10, fh: 3.94, bay: 3.6, style: 'curtain', glass: '#37505a', frame: '#71818a', fin: .14, finDepth: .2, lit: .35, margin: .4 }); parapet(b, P, h, 1.3, '#dcd7cc'); add(x0, x1, z0, z1, h + 1.3);
    const w = wallFrame([x1 - 12, z1 - 32], [x0 - 12, z1 - 32]); rib(b, w, 44.5, 50, -6, h + 1.3, 0, .9, '#cfcfca'); rib(b, w, 0, 44.5, 4, 5.2, 0, 1.2, '#dcd7cc'); prism(b, R(34, 62, 100.5, 114), h, h + 4.2, '#ddd6cb', { roofHex: '#cfc7bb' }); prism(b, R(42, 50, 104, 109), h + 4.2, h + 5, '#a9693f'); 
    prism(b, R(30, 46, 119, 125), 4.2, 4.9, '#dcd7cc', { bottom: true }); for (const x of [31, 45]) { lathe(b, x - 12, 124 - 32, [[.4, -6], [.4, 4.3]], '#c9c9c4', { sides: 10 }); } }
  await finishSite(b, { id: 'hospital-cbnuh-cheongju', name: '충북대학교병원', en: 'Chungbuk National University Hospital', ...cheongju, lat, lon, ry, coll, near: 2400,
    footprint: [[-47, -73], [-18, -73], [-18, -96], [8, -96], [8, -81], [35, -81], [35, -62], [43, -62], [43, -46], [61, -46], [61, -17], [43, -11], [43, -8], [13, -8], [13, 66], [55, 66], [55, 94], [-49, 94], [-49, 63], [-2, 63], [-2, 24], [-59, 24], [-59, -4], [-39, -4], [-39, -28], [-57, -28], [-57, -53], [-47, -53]],
    notes: 'Opened in 1991, about 800 beds (https://www.medieus.com/sub_detail/hospital_detail.asp?hos_num=36). Position, heading, plan, roof forms and the brown, grey and glass wall colours were read from satellite imagery, with the lean of the tall blocks taken out; the mapped outline is one simplified hull and the southern blocks are not mapped yet. The relative heights of the blocks follow from that lean; storeys (7 to 12), absolute heights, window rhythm, entrance canopy, sign and everything at street level are estimates. The old blocks were compared with an older public photograph, https://commons.wikimedia.org/wiki/File:Chungbuk_National_University_Hospital.JPG : pale beige grey walls, grey window bands with white framed windows, blue name under the roof edge and a beam frame round a roof garden; which old block carries the name and the frame is an estimate. The building pit east of the corridor is left empty. No imagery or logos.' });
};

for (const [id, f] of Object.entries(sites)) if (!only.length || only.includes(id)) await f();
