// Southern Chungnam: Seocheon, Boryeong, Cheongyang, Nonsan. Models of the actual places instead of shared archetypes.
// Run: node scripts/regional-landmarks/chungcheong/south-chungnam.mjs [id ...]
import { createHeritageBuilder, addStoneWall, addPaljakRoof, addMatbaeRoof, addBox, addPolyFrustum, addStrut, addZelkovaTree, addKoreanPine, addStonePodium, mulberry32, latLonToXZ, xzToLatLon } from '../../lib/heritage-park-kit.mjs';
import { WALL, GLASS, LIT, rect, ellipse, inset, outward, flat, prism, parapet, wallFrame, pane, rib, windows, windowsAll, lathe, dome, tube, sheet, stairs, flagpole, letters, toWorld, groundAt, finishSite } from '../../lib/modern-kit.mjs';

const only = process.argv.slice(2), sites = {};
const { sin, cos, PI, abs, min, max, hypot, sqrt, exp, pow, round, floor, sign } = Math;
const g = (x, m, s) => exp(-(((x - m) / s) ** 2));
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => max(a, min(b, v)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// Value of a table [[x, value], ...] at x, smooth between the rows.
const table = (T, x) => { if (x <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (x <= T[i][0]) return lerp(T[i - 1][1], T[i][1], smooth(T[i - 1][0], T[i][0], x)); return T.at(-1)[1]; };
const mix = (a, b, t) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), [x, y] = [p(a), p(b)]; return '#' + x.map((v, i) => round(lerp(v, y[i], clamp(t, 0, 1))).toString(16).padStart(2, '0')).join(''); };
const box = (b, x0, x1, y0, y1, z0, z1, hex, bucket) => addBox(b, x0, x1, y0, y1, z0, z1, hex, bucket);

// ---- Gwanchoksa: the standing stone Maitreya of Nonsan, 18.12 m ------------------------------------------------------
sites['nonsan-gwanchoksa-buddha'] = async () => {
  const b = createHeritageBuilder({ seed: 5, matteOpts: { rough: .9, metal: 0 } });
  const stone = '#a69c89', pale = '#c3b8a3', dark = '#6f675a', noise = (x, y, z) => .5 + .22 * sin(x * 3.1 + 1) * cos(z * 2.7 + y * .5) + .16 * sin(y * 1.7 + 2 * sin(x * 2)) + .12 * sin(x * 9.3 + y * .8) * cos(z * 8.1);
  const Y0 = .9; // top of the rock it stands on
  // Body: a broad square shouldered column in a robe that hangs from both shoulders.
  const W = [[0, 1.55], [1.2, 1.55], [4, 1.62], [6.2, 1.8], [7.6, 1.9], [8.4, 1.92], [8.8, 1.82], [9.02, 1.4], [9.2, .84], [9.5, .8]];
  const D = [[0, 1.25], [1.2, 1.25], [4, 1.3], [6.5, 1.4], [7.8, 1.3], [8.6, 1.12], [9, .9], [9.2, .78], [9.5, .78]];
  const body = (u, v) => {
    const y = v * 9.5, a = -PI / 2 + u * 2 * PI, w = table(W, y), d = table(D, y), c = cos(a), s = sin(a), p = 2.5;
    const r = 1 / pow(pow(abs(c), p) + pow(abs(s), p), 1 / p); let x = c * r * w, z = s * r * d;
    const front = smooth(.1, .7, s), leg = 1 - smooth(3.9, 4.6, y);
    // U folds over the belly, one set over each leg below, long vertical pleats at the sides
    const bowl = y - .5 * x * x, lx = abs(x) - .78, bl = y - 1.2 * lx * lx;
    const f = front * ((1 - leg) * smooth(3.9, 4.6, y) * (1 - smooth(6.1, 6.6, y)) * .075 * sin(bowl * 8.4) + leg * .032 * sin(bl * 6) - leg * .13 * g(x, 0, .16))
      + (1 - front) * .05 * sin(a * 26) * (1 - smooth(6.5, 7.6, y));
    // sleeves falling from the forearms
    const sl = smooth(2.3, 2.9, y) * (1 - smooth(5.9, 6.5, y)) * g(abs(c), .8, .24) * (.3 + .07 * sin(a * 30));
    const neck = front * .07 * g(y, 7.9 - .1 * abs(x) + 1.05 * smooth(.35, 1.2, abs(x)), .09) * smooth(6.9, 7.3, y); // open collar
    return [x + c * (f + sl), Y0 + y, z + s * (f + sl) + neck];
  };
  const tone = (x, y, z, k = 0) => mix(mix(stone, pale, noise(x, y, z)), dark, k + .35 * smooth(.62, .95, noise(x * 2.3 + 4, y * .5, z * 2.1)));
  const joint = y => .5 * g(y, 4.35, .05) + .5 * g(y, 8.95, .06);
  sheet(b, body, 44, 57, (u, v) => { const [x, y, z] = body(u, v); return tone(x, y, z, joint(y - Y0) + .25 * (1 - smooth(0, 1.6, y))); });
  // Head: a long smooth face under a wavy band of hair. q = height above the chin, hairline at 2.8.
  const Q0 = 9.3, HW = [[-.12, .4], [-.02, .5], [.12, .7], [.35, .88], [.8, 1.05], [1.4, 1.15], [2.2, 1.18], [2.8, 1.12], [3.2, 1.02]], HF = [[-.12, .62], [-.02, .78], [.12, .93], [.35, 1.01], [.8, 1.06], [1.4, 1.08], [2.2, 1.08], [2.8, 1.04], [3.2, .96]];
  const headAt = (a, q) => {
    const c = cos(a), s = sin(a), w = table(HW, q), d = table(HF, q), p = 2.2, r = 1 / pow(pow(abs(c), p) + pow(abs(s), p), 1 / p);
    const x = c * r * w, z = s * r * d; let f = .1 * smooth(2.74, 2.82, q) * (1 - smooth(3.1, 3.2, q)) * (.75 + .25 * sin(a * 26 + 9 * q));
    if (s > .15) {
      const ax = abs(x), k = smooth(.15, .4, s);
      f += k * smooth(1.02, 1.12, q) * (1 - smooth(1.75, 2.15, q)) * (.25 - .13 * smooth(1.15, 2, q)) * g(ax, 0, .1 + .13 * (1 - smooth(1.08, 1.45, q)));
      f += k * .045 * g(q, 2.16 - .75 * (ax - .42) ** 2, .06) * smooth(.06, .2, ax) * (1 - smooth(.82, .96, ax));      // thin arched brows
      f -= k * .085 * g(q, 1.93, .13) * g(ax, .48, .32); f += k * .05 * g(q, 1.83, .06) * g(ax, .5, .28);                 // hollow, upper lid
      f += k * (.09 * g(q, .81, .055) * g(ax, 0, .25) + .085 * g(q, .66, .055) * g(ax, 0, .21) - .05 * g(q, .735, .025) * g(ax, 0, .32));
      f += k * (.05 * g(q, 1.05, .32) * g(ax, .58, .28) + .07 * g(q, .28, .17) * g(ax, 0, .32) - .03 * g(q, .95, .06) * g(ax, 0, .07));
    }
    return [x + c * f, Y0 + Q0 + q, z + s * f];
  };
  const uv = u => -PI / 2 + 2 * PI * (u + .62 * sin(2 * PI * u) / (2 * PI));
  const head = (u, v) => headAt(uv(u), -.12 + v * 3.32), skinC = '#cdbd9f';
  sheet(b, head, 58, 58, (u, v) => { const [x, y, z] = head(u, v), q = y - Y0 - Q0, a = uv(u), hair = smooth(2.72, 2.8, q), lip = (g(q, .81, .06) + g(q, .665, .055)) * (1 - smooth(.22, .34, abs(x))) * (z > 0); return mix(mix(mix(tone(x, y, z), skinC, .7), '#9c6b50', .85 * lip), dark, .25 * hair * (.5 + .5 * sin(a * 26 + 9 * q)) + .75 * g(q, .735, .02) * (abs(x) < .32 && z > 0) + .35 * g(q, 2.13 - .75 * (abs(x) - .42) ** 2, .03) * (z > 0 && abs(x) > .1 && abs(x) < .88)); });
  // Eyes laid on the face: narrow, pale, with the dark slate pupil
  const patch = (cx, cy, rx, ry, out, hex, n = 12) => {
    const at = (x, y) => { let a = PI / 2, q; for (let i = 0; i < 9; i++) { q = headAt(a, y); a += clamp((q[0] - x) / 1.12, -.4, .4); } q = headAt(a, y); return [q[0], q[1], q[2] + out]; };
    const C = at(cx, cy), R = Array.from({ length: n }, (_, i) => { const t = i / n * 2 * PI, e = sin(t); return at(cx + rx * cos(t), cy + ry * e * (1 - .45 * cos(t) ** 2)); });
    for (let i = 0; i < n; i++) b.pushTri(WALL, C, R[i], R[(i + 1) % n], hex);
  };
  for (const s of [-1, 1]) {
    patch(s * .5, 1.72, .31, .085, .03, '#5c5145'); patch(s * .5, 1.715, .28, .058, .045, '#c4bba8'); patch(s * .48, 1.72, .095, .062, .06, '#23211f', 10);
    // ears from the hair to the jaw, with long lobes
    const ear = (u, v) => { const t = v, y = lerp(9.3, 11.75, t), th = u * 2 * PI, w = .15 + .17 * smooth(.35, .8, t) * (1 - smooth(.93, 1, t)) + .05 * (1 - smooth(0, .2, t)), end = sqrt(clamp(1 - pow(abs(t - .5) * 2, 8), 0, 1)); return [s * (1.2 + .06 * sin(t * PI)) + cos(th) * .14 * end, Y0 + y, -.05 + sin(th) * w * 1.35 * end + .1 * (1 - t)]; };
    sheet(b, ear, 10, 18, (u, v) => { const [x, y, z] = ear(u, v); return tone(x, y, z, .1 + .35 * g(v, .62, .1) * (cos(u * 2 * PI) * s > .5)); });
    // hair drawn back over the ears
    tube(b, [[s * .92, Y0 + 12.12, .62], [s * 1.16, Y0 + 11.85, .36], [s * 1.3, Y0 + 11.4, .06], [s * 1.36, Y0 + 10.8, -.04]], .09, mix(stone, dark, .35), { sides: 6 });
  }
  patch(0, 2.42, .09, .12, .04, '#a8883f', 10);
  for (const [y, r] of [[9.24, .83]]) lathe(b, 0, 0, [[r - .06, Y0 + y - .05], [r, Y0 + y], [r - .06, Y0 + y + .05]], mix(stone, dark, .2), { sides: 28, sz: .95 });
  // Tall rough drum of the crown, narrowing upwards, then two square canopies with bells
  const drum = (u, v) => { const a = -PI / 2 + u * 2 * PI, y = 12.4 + v * 3.15, r = lerp(.97, .93, smooth(0, .45, v)) - .22 * smooth(.42, .85, v) + .02 * sin(a * 7 + v * 19) * sin(a * 4 - v * 31) - .05 * g(v, .5, .02); return [r * cos(a), Y0 + y, r * sin(a)]; };
  sheet(b, drum, 32, 13, (u, v) => { const [x, y, z] = drum(u, v); return mix(mix('#857d70', '#a1988a', noise(x * 3, y * 2.3, z * 3)), dark, .35 * smooth(.6, .85, noise(x * 7, y * 5, z * 6))); });
  const metal = '#4b5148', canopy = (y, w, h, d) => {
    const lift = .13, n = 6, edge = i => (2 * i / n - 1), Y = t => y + lift * t * t; // corners turn up slightly
    for (let q = 0; q < 4; q++) { const R = (x, z) => [[x, z], [-z, x], [-x, -z], [z, -x]][q];
      for (let i = 0; i < n; i++) { const [t0, t1] = [edge(i), edge(i + 1)], P = (t, k, yy) => { const [x, z] = R(t * w * k, w * k); return [x, Y0 + yy, z]; };
        b.pushQuad(WALL, P(t0, 1, Y(t0)), P(t1, 1, Y(t1)), P(t1, 1, Y(t1) + h), P(t0, 1, Y(t0) + h), i % 2 ? stone : '#b0a693');
        b.pushQuad(WALL, P(t0, 1, Y(t0) + h), P(t1, 1, Y(t1) + h), P(t1, d, y + h + .34 * w / 1.95), P(t0, d, y + h + .34 * w / 1.95), stone);
        b.pushQuad(WALL, P(t1, 1, Y(t1)), P(t0, 1, Y(t0)), P(t0, .3, y - .03), P(t1, .3, y - .03), '#8d8271'); }
      // on every corner a metal bud, under it a bell on a chain
      const [x, z] = R(w * .97, w * .97), k = w > 1.5 ? 1 : .7; tube(b, [[x, Y0 + y + .14, z], [x, Y0 + y - .42 * k, z]], .02, metal, { sides: 4 }); lathe(b, x, z, [[.05, Y0 + y + .1], [.05, Y0 + y + .36 * k], [.11 * k, Y0 + y + .46 * k], [.02, Y0 + y + .66 * k]], metal, { sides: 7 });
      lathe(b, x, z, [[.13 * k, Y0 + y - .8 * k], [.11 * k, Y0 + y - .55 * k], [.03, Y0 + y - .38 * k]], metal, { sides: 7 }); }
  };
  canopy(15.5, 1.95, .13, .24); lathe(b, 0, 0, [[.46, Y0 + 15.9], [.32, Y0 + 16.12], [.32, Y0 + 16.75]], stone, { sides: 14 });
  canopy(16.75, .88, .1, .2); lathe(b, 0, 0, [[.2, Y0 + 17.05], [.12, Y0 + 17.25], [.22, Y0 + 17.36], [.24, Y0 + 17.5], [.12, Y0 + 17.66], [.02, Y0 + 17.8]], metal, { sides: 12 });
  // Hands in front of the chest, the right one with a metal lotus spray
  const hand = (s, x, y, z, up, k) => {
    tube(b, [[s * 1.45, Y0 + 7.9, .25], [s * 1.75, Y0 + 6.7, .55], [s * 1.5, Y0 + 6.15, 1.05], [x + s * .5, Y0 + y - (up ? .75 : .3), z - .22]], .45, mix(stone, pale, .5), { sides: 12 });
    sheet(b, (u, v) => { const a = u * 2 * PI, t = -PI / 2 + v * PI, e = [x + s * .5, Y0 + y - (up ? .75 : .3), z - .22]; return [e[0] + .5 * cos(a) * cos(t), e[1] + .46 * sin(t), e[2] - .46 * sin(a) * cos(t) * -1]; }, 12, 7, mix(stone, pale, .5));
    tube(b, [[x + s * .5, Y0 + y - (up ? .75 : .3), z - .22], [x + s * .06, Y0 + y - .1, z - .06]], .27, pale, { sides: 10 });
    sheet(b, (u, v) => { const a = u * 2 * PI, t = -PI / 2 + v * PI; return [x + .33 * k * cos(a) * cos(t), Y0 + y + .4 * k * sin(t), z - .2 * sin(a) * cos(t) * -1]; }, 12, 8, pale);
    for (let i = 0; i < 4; i++) { const j = (i - 1.5) * .16 * k, e = abs(j) * .4, bend = up && i === (s < 0 ? 2 : 1); const P = up ? [[x + j, Y0 + y + .2 * k, z + .1], [x + j, Y0 + y + .62 * k, z + .13], bend ? [x + j * 1.5, Y0 + y + .62 * k, z + .36] : [x + j * .9, Y0 + y + .95 * k - e, z + .04]]
      : [[x - s * .15 * k, Y0 + y + j, z + .12], [x - s * .6 * k, Y0 + y + j, z + .16], [x - s * .68 * k, Y0 + y + j * .9 + .02, z + .36]]; tube(b, P, .085 * k, pale, { sides: 7 }); }
    tube(b, [[x - s * .24 * k, Y0 + y, z + .12], [x - s * .4 * k, Y0 + y + .32 * k, z + .26], [x - s * .26 * k, Y0 + y + .56 * k, z + .34]], .09 * k, pale, { sides: 7 });
  };
  hand(-1, -.42, 7.45, 1.62, true, 1.2); hand(1, .72, 6.65, 1.68, false, 1.2);
  // thin metal stem with a small flower, held in the raised hand and leaning on the cheek
  tube(b, [[-.2, Y0 + 7.95, 2.02], [-.55, Y0 + 9, 1.72], [-.95, Y0 + 10.3, 1.1]], .025, metal, { sides: 5 }); lathe(b, -.95, 1.1, [[.03, Y0 + 10.2], [.13, Y0 + 10.3], [.1, Y0 + 10.42], [.01, Y0 + 10.46]], metal, { sides: 8 });
  // Feet, natural rock, paving, stone rail
  for (const s of [-1, 1]) { sheet(b, (u, v) => { const a = -PI / 2 + u * 2 * PI, r = cos(v * PI / 2); return [s * .78 + .58 * cos(a) * r, Y0 + .5 * sin(v * PI / 2), 1.35 + .72 * sin(a) * r]; }, 14, 5, pale);
    for (let i = 0; i < 5; i++) sheet(b, (u, v) => { const a = -PI / 2 + u * 2 * PI, r = cos(v * PI / 2); return [s * .78 + (i - 2) * .21 + .11 * cos(a) * r, Y0 + .22 * sin(v * PI / 2), 1.98 - abs(i - 2) * .05 + .2 * sin(a) * r]; }, 6, 2, pale); }
  const rk = mulberry32(3), R = Array.from({ length: 22 }, () => .86 + rk() * .28);
  lathe(b, 0, .2, [[3.15, -4], [3.1, .15], [2.75, .55], [2.45, Y0], [.1, Y0 + .02]], (k, i) => mix('#8d897e', '#6d6a61', R[(i * 3 + k * 5) % 22] * 2 - 1.6), { sides: 22, smooth: false, sx: 1.05 });
  prism(b, rect(-5.2, 5.2, -5.2, 5.2), -5, .16, '#a29e93', { roofHex: '#aaa69a' });
  const post = (x, z) => { box(b, x - .13, x + .13, .1, 1.05, z - .13, z + .13, '#b8b4a8'); addPolyFrustum(b, { cx: x, cz: z, y0: 1.05, y1: 1.25, r0: .13, r1: 0, sides: 6, hex: '#c2beb1' }); };
  for (let q = 0; q < 4; q++) { const T = (x, z) => [[x, z], [-z, x], [-x, -z], [z, -x]][q];
    for (let i = 0; i < 5; i++) { post(...T(-4.9 + i * 1.96, 4.9)); for (const y of [.5, .85]) { const [x0, z0] = T(-4.9 + i * 1.96, 4.9), [x1, z1] = T(-4.9 + (i + 1) * 1.96, 4.9); addStrut(b, [x0, y, z0], [x1, y, z1], .07, '#b0aca0'); } } }
  // Paved terrace in front, two low steps down to the temple yard, and the five storey pagoda on the same line
  prism(b, rect(-7.2, 7.2, 5.3, 10.4), -6, .1, '#b3afa5', { roofHex: '#c2beb4' }); for (let i = 1; i < 6; i++) b.pushQuad(WALL, [-7.2 + i * 2.4 - .03, .115, 10.4], [-7.2 + i * 2.4 + .03, .115, 10.4], [-7.2 + i * 2.4 + .03, .115, 5.3], [-7.2 + i * 2.4 - .03, .115, 5.3], '#98948a');
  for (const [i, y] of [[0, -.55], [1, -1.15]]) prism(b, rect(-6.8, 6.8, 10.4 + i * .7, 11.1 + i * .7), -6, y, '#a8a499', { roofHex: '#bab6ab' });
  { const z = 28, y = -3.5; prism(b, rect(-2.4, 2.4, z - 2.4, z + 2.4), y - 3, y + .15, '#a39f94', { roofHex: '#8f8b72' }); prism(b, rect(-1.15, 1.15, z - 1.15, z + 1.15), y, y + .75, '#a5a195'); let q = y + .75; for (let i = 0; i < 5; i++) { const w = .62 - i * .075, h = i ? .42 : .8, e = w + .38; prism(b, rect(-w, w, z - w, z + w), q, q + h, i % 2 ? '#aaa69a' : '#a09c90'); q += h; prism(b, rect(-e, e, z - e, z + e), q, q + .13, '#b0ac9f', { bottom: true }); const c = [[-e, z - e], [e, z - e], [e, z + e], [-e, z + e]], v = w - .02, d = [[-v, z - v], [v, z - v], [v, z + v], [-v, z + v]]; for (let k = 0; k < 4; k++) { const m = (k + 1) % 4; b.pushQuad(WALL, [c[m][0], q + .13, c[m][1]], [c[k][0], q + .13, c[k][1]], [d[k][0], q + .32, d[k][1]], [d[m][0], q + .32, d[m][1]], '#a7a397'); } q += .32; } lathe(b, 0, z, [[.2, q - .02], [.24, q + .15], [.08, q + .3], [.02, q + .5]], '#a39f94', { sides: 8 }); }
  prism(b, rect(-1, 1, 3.4, 4.3), 0, .75, '#bcb8ab', { roofHex: '#c8c4b7' }); lathe(b, 0, 3.85, [[.2, .75], [.26, 1], [.22, 1.05]], '#5d5648', { sides: 10 });
  await finishSite(b, { id: 'nonsan-gwanchoksa-buddha', name: '논산 관촉사 석조미륵보살입상', en: 'Stone Standing Maitreya of Gwanchoksa Temple, Nonsan', gu: '충남 논산시', enGu: 'Nonsan, Chungnam',
    lat: 36.188264, lon: 127.112694, ry: 1.34, town: false, near: 2200, night: .4, footprint: [[-5.2, -5.2], [5.2, -5.2], [7.4, 5.2], [7.4, 12], [-7.4, 12], [-5.2, 5.2]],
    coll: [[-3.1, 3.1, -3, 3.3, 18.4], [-5.05, 5.05, 4.8, 5, 1.1], [-5.05, 5.05, -5, -4.8, 1.1], [-5.05, -4.85, -5, 5, 1.1], [4.85, 5.05, -5, 5, 1.1]],
    notes: NOTE.buddha });
};

// Walkway hung from two cables along local x: deck, wire rail, hangers. deckY(x) and cableY(x) give the heights.
function hungDeck(b, { x0, x1, w, deckY, cableY, cz = w / 2, step = 4, hang = null, deck = '#8b8d8c', edge = '#5b6064', cable = '#d5d8da', rail = '#c9cdcf', wide = () => 0, lit = null, glass = null, cr = .11, bare = null, seg = 48, post = null, rope = cable }) {
  const n = round((x1 - x0) / step), X = i => lerp(x0, x1, i / n), half = x => w / 2 + wide(x);
  for (let i = 0; i < n; i++) {
    const a = X(i), c = X(i + 1), ya = deckY(a), yc = deckY(c), ha = half(a), hc = half(c);
    b.pushQuad(WALL, [a, ya, ha], [c, yc, hc], [c, yc, -hc], [a, ya, -ha], i % 2 ? deck : mix(deck, '#000000', .08));
    b.pushQuad(WALL, [a, ya - .3, -ha], [c, yc - .3, -hc], [c, yc - .3, hc], [a, ya - .3, ha], edge);
    if (glass && glass(X(i + .5))) b.pushQuad(GLASS, [a, ya + .03, .45], [c, yc + .03, .45], [c, yc + .03, -.45], [a, ya + .03, -.45], '#6f8f96');
    for (const s of [-1, 1]) {
      const q = [[a, ya - .3, s * ha], [c, yc - .3, s * hc], [c, yc + .06, s * hc], [a, ya + .06, s * ha]]; if (s < 0) q.reverse();
      b.pushQuad(lit ? LIT : WALL, ...q, lit || edge);
      for (const [h, r] of [[1.25, .045], [.82, .02], [.42, .02]]) addStrut(b, [a, ya + h, s * ha], [c, yc + h, s * hc], r, rail);
      if (!post) addStrut(b, [a, ya, s * ha], [a, ya + 1.25, s * ha], .035, rail);
      else { const z = s * ha, w = .09, h = ya + 1.3; addStrut(b, [a, ya - .25, z], [a, h, z], w, post[0]); for (const Q of [[[a - w, h, z + w], [a + w, h, z + w], [a + w, h, z - w], [a - w, h, z - w]], ...[-1, 1].map(k => { const e = z + k * (w + .01), q = [[a - w, h - .12, e], [a + w, h - .12, e], [a + w, h + .01, e], [a - w, h + .01, e]]; return k > 0 ? q : q.reverse(); })]) b.pushQuad(WALL, ...Q, post[1]); }
    }
  }
  const cab = (s, m = n) => tube(b, Array.from({ length: m + 1 }, (_, i) => { const x = lerp(hang?.[0] ?? x0, hang?.[1] ?? x1, i / m); return [x, cableY(x), s * cz]; }), cr, cable, { sides: 6 });
  for (const s of [-1, 1]) { cab(s, seg); for (let i = 0; i <= n; i++) { const x = X(i); if (bare?.(x)) continue; if (hang && (x < hang[0] + 3 || x > hang[1] - 3)) continue; addStrut(b, [x, deckY(x), s * half(x)], [x, cableY(x), s * cz], .028, rope); } }
}

// ---- Tapjeong Lake: 600 m footbridge -------------------------------------------------------------------------------
sites['sky-nonsan-tapjeong-bridge'] = async () => {
  const b = createHeritageBuilder({ seed: 6, matteOpts: { rough: .5, metal: .15 }, emissive: [.55, .7, .95] });
  const edgeC = '#5b6064', S = 192, top = 46.5, white = '#d9dcdc', conc = '#a5a49d';
  // The cables hang from the pylons to the round platform in mid lake and, on the outer side, down to the two landings
  const deckY = x => 7 + 4.2 * (1 - (x / 288) ** 2), cableY = x => { const a = abs(x); if (a <= S) return 13.4 + (top - 14.6) * (a / S) ** 2; const k = (a - S) / (288 - S); return lerp(top - 1.2, 8.6, k) - 24 * k * (1 - k); };
  const garden = x => 6 * sqrt(clamp(1 - (x / 12.5) ** 2, 0, 1));
  hungDeck(b, { x0: -288, x1: 288, w: 2.2, deckY, cableY, cz: 1.35, step: 4, wide: garden, lit: '#c3ccd0', glass: x => garden(x) > 1.5, cable: '#e3e5e6', bare: x => abs(x) < 14 || abs(abs(x) - S) < 1 || abs(x) > 284, seg: 60 });
  // mid lake platform: two round piers under it, a ring shaped canopy on slim posts above
  { const y = deckY(0); for (const k of [-1, 1]) { lathe(b, 0, k * 4.4, [[1.5, -10], [1.5, y - 1.2], [2.2, y - .35]], conc, { sides: 14 }); lathe(b, 0, k * 4.4, [[2.6, -10], [2.6, .6], [1.5, .9]], conc, { sides: 14 }); } box(b, -1.3, 1.3, y - 1.5, y - .35, -4.4, 4.4, conc, WALL, { bottom: true });
    const ring = (r0, r1, a, c) => lathe(b, 0, 0, [[r0, y + a], [r1, y + a], [r1 + .1, y + c], [r0, y + c + .15], [r0, y + a]], white, { sides: 28, sx: 1.55, smooth: false }); ring(4.2, 6.7, 4.6, 5.1); ring(6.55, 6.85, 4.4, 5.25);
    for (let i = 0; i < 10; i++) { const a = (i + .5) / 10 * 2 * PI; tube(b, [[9.6 * cos(a), y - .1, 6.2 * sin(a)], [9.2 * cos(a), y + 4.7, 5.9 * sin(a)]], .13, white, { sides: 6 }); } }
  for (const s of [-1, 1]) {
    // pylon: two box legs leaning together over the walkway, cross beams, light strips
    const leg = (y, k) => [s * S, y, k * lerp(6.4, 1.35, clamp(y / top, 0, 1))];
    for (const k of [-1, 1]) {
      const W = y => lerp(1.25, .72, clamp(y / top, 0, 1)), n = 8;
      for (let i = 0; i < n; i++) { const y0 = lerp(7.6, top, i / n), y1 = lerp(7.6, top, (i + 1) / n), c = (y, i2, j) => { const p = leg(y, k), w = W(y); return [p[0] + i2 * w, y, p[2] + j * w * .8]; };
        for (const [p, q, r2, t] of [[-1, 1, 1, 1], [1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1]]) b.pushQuad(WALL, c(y0, p, q), c(y0, r2, t), c(y1, r2, t), c(y1, p, q), i % 2 ? white : mix(white, '#aab0b4', .25));
        for (const f of [-1, 1]) { const z0 = leg(y0, k)[2], z1 = leg(y1, k)[2], q = [[s * S + f * (W(y0) + .04), max(y0, 9), z0 - .14], [s * S + f * (W(y0) + .04), max(y0, 9), z0 + .14], [s * S + f * (W(y1) + .04), y1, z1 + .14], [s * S + f * (W(y1) + .04), y1, z1 - .14]]; if (y1 > 9.5) b.pushQuad(LIT, ...(f > 0 ? q.reverse() : q), '#b9c6ce'); } }
      // stout concrete columns out of the water carry the steel legs
      prism(b, ellipse(s * S, k * 5.7, 1.9, 1.9, 10), -10, 7.7, conc); prism(b, ellipse(s * S, k * 5.7, 2.9, 2.9, 10), -10, 1, conc);
    }
    for (const [y, h] of [[6.3, 1.4], [29, .9], [44.6, 1.9]]) { const z = lerp(6.4, 1.35, y / top) + .3; box(b, s * S - .7, s * S + .7, y, y + h, -z, z, white); }
    for (const k of [-1, 1]) {
      prism(b, rect(s * 288 - 5, s * 288 + 5, k * 4 - 1.9, k * 4 + 1.9), -8, 8.4, conc);
    }
    // landing: abutment, gate, ticket kiosk
    prism(b, rect(min(s * 287, s * 293.5), max(s * 287, s * 293.5), -6, 6), -10, 6.95, conc, { roofHex: '#b6b1a6' });
    for (const k of [-1, 1]) box(b, s * 291.6 - .3, s * 291.6 + .3, 6.9, 10.8, k * 2.6 - .3, k * 2.6 + .3, '#4c5a62');
    box(b, s * 291.6 - .4, s * 291.6 + .4, 10.6, 12.1, -3.6, 3.6, '#e2e4e2');
    letters(b, '탑정호 출렁다리', { x: s * 291.6 + s * .4, y: 10.95, z: 0, h: .82, dir: [0, -s], hex: '#35525f', bucket: LIT, depth: .05 });
    for (const k of [-1, 1]) for (let i = 0; i < 5; i++) addStrut(b, [s * (287.3 + i * 1.5), 6.9, k * 5.8], [s * (287.3 + i * 1.5), 8.1, k * 5.8], .05, white);
    for (const k of [-1, 1]) addStrut(b, [s * 287.5, 8.1, k * 5.8], [s * 293.3, 8.1, k * 5.8], .05, white);
  }
  // from the north landing a deck on piers runs on to the lakeside road
  { const A = [-291, -5], d = [-.6, -.8], n = [.8, -.6], L = 21, y = u => lerp(6.93, 7.3, smooth(0, 1, u / L)), P = (u, v, h = 0) => [A[0] + d[0] * u + n[0] * v, y(u) + h, A[1] + d[1] * u + n[1] * v];
    for (let i = 0; i < 7; i++) { const [a, c] = [i * 3, i * 3 + 3]; b.pushQuad(WALL, P(a, -1.7), P(c, -1.7), P(c, 1.7), P(a, 1.7), '#8b8d8c'); b.pushQuad(WALL, P(a, 1.7, -.5), P(c, 1.7, -.5), P(c, -1.7, -.5), P(a, -1.7, -.5), edgeC);
      b.pushQuad(WALL, P(a, 1.7), P(c, 1.7), P(c, 1.7, -.5), P(a, 1.7, -.5), edgeC); b.pushQuad(WALL, P(a, -1.7, -.5), P(c, -1.7, -.5), P(c, -1.7), P(a, -1.7), edgeC);
      for (const v of [-1.65, 1.65]) { for (const h of [.6, 1.2]) addStrut(b, P(a, v, h), P(c, v, h), .045, white); addStrut(b, P(c, v), P(c, v, 1.2), .04, white); if (i % 3 === 1) { const q = P(a, v * .75, -.4); tube(b, [[q[0], -9, q[2]], q], .3, conc, { sides: 8 }); } } } }
  await finishSite(b, { id: 'sky-nonsan-tapjeong-bridge', lines: true, name: '논산 탑정호 출렁다리', en: 'Nonsan Tapjeong Lake Suspension Bridge', gu: '충남 논산시', enGu: 'Nonsan, Chungnam',
    lat: 36.1817, lon: 127.1589, ry: -.899, town: false, near: 2600, night: 1.4, footprint: [[-305, -23], [-294, -9], [294, -9], [294, 9], [-294, 9], [-305, -18]],
    coll: [-1, 1].flatMap(s => [[s * 192 - 2, s * 192 + 2, 3.7, 7.7, 46], [s * 192 - 2, s * 192 + 2, -7.7, -3.7, 46]]),
    notes: NOTE.tapjeong });
};

// ---- hanok kit: tiled roofs with real tile rows, timber bodies by the bay ---------------------------------------------
// A view of the builder turned by a (radians, like meta.ry) and moved to x, y, z.
function turned(b, x, z, a = 0, y = 0) {
  const c = cos(a), s = sin(a), P = p => [x + p[0] * c + p[2] * s, p[1] + y, z - p[0] * s + p[2] * c], N = n => n && [n[0] * c + n[2] * s, n[1], -n[0] * s + n[2] * c];
  return { ...b, pushQuad: (k, p, q, r, t, h, n) => b.pushQuad(k, P(p), P(q), P(r), P(t), h, N(n)), pushTri: (k, p, q, r, h, n) => b.pushTri(k, P(p), P(q), P(r), h, N(n)),
    pushIndexedMesh: (k, v, n, col, i) => b.pushIndexedMesh(k, v.map(P), n.map(N), col, i) };
}
// Tiled roof, ridge along x. hx, hz = half size at the eaves, rx = half ridge (rx = hx gives a plain gable roof),
// y = eave height in the middle, h = rise. wx, wz = half size of the walls below, for the soffit.
function tileRoof(b, { cx = 0, cz = 0, hx, hz, rx = hx, y, h, lift = .5, gs = .42, wx = hx - 1, wz = hz - 1, rib = .62, segs = 3, tiles = ['#4a4e53', '#575b60'], ridge = '#3b3f44', timber = '#6b4d36', gable = '#c9bfae', rafter = .62, ceil = true, under = '#77604a' }) {
  const hip = rx < hx - .01, G = hip ? gs : 1, prof = t => h * pow(1 - t, 1.32), sOf = ax => (hip ? G + (1 - G) * (ax - rx) / (hx - rx) : 1);
  const yF = (x, z) => { const t = abs(z) / hz; return y + prof(t) + lift * t * t * (abs(x) / hx) ** 4 + (hip ? 0 : lift * .5 * (abs(x) / hx) ** 4); };
  const yS = (x, z) => { const t = max(1e-4, sOf(abs(x))); return y + prof(t) + lift * t * t * (abs(x) / hx) ** 4 * min(1, abs(z) / (hz * t)) ** 4; };
  const V = (x, yy, z) => [cx + x, yy, cz + z], q = (a, c, d, e, hex) => b.pushQuad(WALL, a, c, d, e, hex);
  // one tile row from (u, t0) to t1 on a face; f(u, t) gives the point, side = which way the face looks
  const rows = (W, f, start) => { const n = max(2, round(2 * W / rib)), w = 2 * W / n;
    for (let i = 0; i < n; i++) { const u0 = -W + i * w, u1 = u0 + w, um = u0 + w * .5, uk = u0 + w * .78;
      for (let k = 0; k < segs; k++) { const T = u => lerp(min(.995, start(u)), 1, k / segs), T1 = u => lerp(min(.995, start(u)), 1, (k + 1) / segs), up = (p, d) => [p[0], p[1] + d, p[2]];
        const a = f(u0, T1(u0)), c = f(um, T1(um)), d = f(um, T(um)), e = f(u0, T(u0)), r0 = up(f(uk, T(uk)), .09), r1 = up(f(uk, T1(uk)), .09), g0 = f(u1, T(u1)), g1 = f(u1, T1(u1));
        q(a, c, d, e, tiles[0]); q(c, r1, r0, d, tiles[1]); q(r1, g1, g0, r0, tiles[0]); } } };
  const F = x => (abs(x) <= rx ? 0 : sOf(abs(x))), S = z => max(G, abs(z) / hz);
  rows(hx, (x, t) => V(x, yF(x, t * hz), t * hz), F); rows(hx, (x, t) => V(-x, yF(x, t * hz), -t * hz), F);
  if (hip) for (const s of [1, -1]) rows(hz, (z, t) => { const x = rx + (t - G) / (1 - G) * (hx - rx); return V(s * x, yS(x, z), -s * z); }, S);
  const R = (p0, p1, r = .16) => addStrut(b, p0, p1, r, ridge), yG = y + prof(G);
  for (const s of [1, -1]) {
    const gx = hip ? rx - .12 : hx - .35, n = 6, zz = i => lerp(-G * hz, G * hz, i / n), top = z => yF(gx, z) - .04, foot = hip ? yG - .05 : y - .25;
    for (let i = 0; i < n; i++) { const [z0, z1] = [zz(i), zz(i + 1)], p = [V(s * gx, foot, z1), V(s * gx, foot, z0), V(s * gx, top(z0), z0), V(s * gx, top(z1), z1)]; q(...(s > 0 ? p : p.reverse()), gable);
      const o = s * (hip ? rx + .1 : hx), e = [V(o, yF(rx, z1) - .34, z1), V(o, yF(rx, z0) - .34, z0), V(o, yF(rx, z0), z0), V(o, yF(rx, z1), z1)]; q(...(s > 0 ? e : e.reverse()), timber);
      R(V(s * (rx - .2), yF(rx, z0) + .1, z0), V(s * (rx - .2), yF(rx, z1) + .1, z1), .13); }
    if (hip) for (const k of [1, -1]) for (let i = 0; i < 3; i++) { const P = t => { const T = lerp(G, 1, t); return V(s * (rx + t * (hx - rx)), yF(rx + t * (hx - rx), T * hz) + .12, k * T * hz); }; R(P(i / 3), P((i + 1) / 3), .14); }
  }
  // main ridge, its light mortar line, raised ends
  const nr = 6; for (let i = 0; i < nr; i++) { const x0 = lerp(-rx, rx, i / nr), x1 = lerp(-rx, rx, (i + 1) / nr), Y = x => yF(x, 0) + .28 * (abs(x) / rx) ** 3; for (const k of [1, -1]) { const p = (x, d, z) => V(x, Y(x) + d, k * z), e = (a, c) => { const m = [p(x0, a[0], a[1]), p(x1, a[0], a[1]), p(x1, c[0], c[1]), p(x0, c[0], c[1])]; q(...(k > 0 ? m : m.reverse()), a[2]); }; e([-.1, .2, ridge], [.16, .2]); e([.16, .2, '#a7a397'], [.22, .2]); e([.22, .2, ridge], [.46, .16]); e([.46, .16, ridge], [.52, 0]); } }
  for (const s of [1, -1]) box(b, cx + s * (rx - .02) - .1, cx + s * (rx - .02) + .1, yF(rx, 0) + .1, yF(rx, 0) + .98, cz - .22, cz + .22, ridge);
  // eaves: tile ends, soffit up to the walls, rafters
  const edge = (P0, Pi, L) => { const n = max(4, round(L / 1.6)); for (let i = 0; i < n; i++) { const a = P0(i / n), c = P0((i + 1) / n), d = Pi((i + 1) / n), e = Pi(i / n), dn = (p, v) => [p[0], p[1] - v, p[2]]; q(dn(a, .13), dn(c, .13), c, a, ridge); q(dn(a, .3), dn(c, .3), dn(c, .13), dn(a, .13), timber); q(dn(c, .3), dn(a, .3), e, d, under); }
    if (rafter) { const m = round(L / rafter); for (let i = 0; i <= m; i++) { const a = P0(i / m), c = Pi(i / m); addStrut(b, [lerp(a[0], c[0], .06), a[1] - .36, lerp(a[2], c[2], .06)], [c[0], c[1] - .07, c[2]], .06, timber); } } };
  const inner = y + min(.55, prof(1 - 1 / hz) * .6);
  for (const s of [1, -1]) { edge(t => { const x = lerp(-hx, hx, t) * s; return V(x, yF(x, hz), s * hz); }, t => V(lerp(-wx, wx, t) * s, inner, s * wz), 2 * hx);
    if (hip) edge(t => { const z = lerp(hz, -hz, t) * s; return V(s * hx, yS(hx, z), z); }, t => V(s * wx, inner, lerp(wz, -wz, t) * s), 2 * hz); }
  if (ceil) b.pushQuad(WALL, V(-wx, inner, -wz), V(wx, inner, -wz), V(wx, inner, wz), V(-wx, inner, wz), under);
  return inner;
}
// Timber body: posts, beams and one filling a bay on each side. Codes: d paper doors, w window over plaster, p plaster, k planks, o open, r open with a railing, s stone wall under a small window.
function timberHall(b, { cx = 0, cz = 0, X, Z, y, h, f = '', r = '', bk = '', l = '', wood = '#75563d', plaster = '#e3dccd', round = false, post = .13, paper = '#e6dfcb', beam = wood, lit = .5 }) {
  const x0 = X[0], x1 = X.at(-1), z0 = Z[0], z1 = Z.at(-1), V = (x, z) => [cx + x, cz + z];
  const side = (A, code) => { for (let i = 0; i + 1 < A.length; i++) {
    const F = wallFrame(A[i], A[i + 1]), c = code[i] || 'p', L = F.L, k = b.rng() < lit ? LIT : WALL, bar = (u0, u1, a, e, d = .03, hx = wood) => pane(b, F, u0, u1, a, e, d, hx);
    if (c === 'o') continue;
    if (c === 'r') { rib(b, F, 0, L, y + .62, y + .72, -.05, .05, wood); rib(b, F, 0, L, y, y + .14, -.05, .05, wood); for (let j = 1; j < 5; j++) rib(b, F, L * j / 5 - .035, L * j / 5 + .035, y + .14, y + .62, -.03, .03, wood, { under: false }); continue; }
    pane(b, F, 0, L, y, y + h, -.02, c === 'k' ? '#7d6046' : plaster);
    if (c === 'k') { for (let j = 1; j < 6; j++) bar(L * j / 6 - .015, L * j / 6 + .015, y, y + h, 0, '#5b4331'); bar(0, L, y + h * .45, y + h * .45 + .12); }
    if (c === 's') { pane(b, F, 0, L, y - .1, y + h * .5, .05, '#a29b8c'); bar(0, L, y + h * .5, y + h * .5 + .1, .06); bar(L * .3 - .06, L * .7 + .06, y + h * .56, y + h * .86, .02); pane(b, F, L * .3, L * .7, y + h * .58, y + h * .84, .04, paper, k); }
    if (c === 'p') { bar(0, L, y + h * .42, y + h * .42 + .11); bar(0, L, y, y + .13); }
    if (c === 'w' || c === 'd') { const a = c === 'd' ? y + .3 : y + .75, e = y + h - .42, m = L * (c === 'd' ? .1 : .24), n = c === 'd' ? 4 : 2, w = (L - 2 * m) / n; bar(m - .08, L - m + .08, a - .08, e + .08, .02); if (c === 'w') bar(0, L, a - .2, a - .08);
      for (let j = 0; j < n; j++) { const u = m + j * w; pane(b, F, u + .05, u + w - .05, a + .03, e - .03, .045, paper, k); for (const t of [.25, .5, .75]) bar(u + .05, u + w - .05, lerp(a, e, t) - .015, lerp(a, e, t) + .015, .06); bar(u + w / 2 - .015, u + w / 2 + .015, a, e, .06); } }
  } };
  const row = (P, Q, A) => A.map(P);
  side([...X].map(x => V(x, z1)).reverse(), [...f].reverse().join('')); side(X.map(x => V(x, z0)), bk);
  side(Z.map(z => V(x1, z)), [...r].reverse().join('')); side([...Z].reverse().map(z => V(x0, z)), [...l].reverse().join(''));
  const P = new Map(); for (const x of X) for (const z of [z0, z1]) P.set(x + ',' + z, [x, z]); for (const z of Z) for (const x of [x0, x1]) P.set(x + ',' + z, [x, z]);
  for (const [x, z] of P.values()) round ? lathe(b, cx + x, cz + z, [[post, y - .3], [post * .92, y + h]], wood, { sides: 8 }) : box(b, cx + x - post, cx + x + post, y - .3, y + h, cz + z - post, cz + z + post, wood);
  for (const z of [z0, z1]) box(b, cx + x0 - post, cx + x1 + post, y + h - .26, y + h + .04, cz + z - post - .02, cz + z + post + .02, beam); for (const x of [x0, x1]) box(b, cx + x - post - .02, cx + x + post + .02, y + h - .26, y + h + .04, cz + z0, cz + z1, beam);
}
const span = (a, c, n) => Array.from({ length: n + 1 }, (_, i) => lerp(a, c, i / n));

// ---- Chungcheong naval headquarters, Ocheon: Yeongbojeong pavilion on the harbour bluff ------------------------------
sites['boryeong-chungcheong-suyeongseong'] = async () => {
  const b = createHeritageBuilder({ seed: 8, matteOpts: { rough: .8, metal: 0 } });
  const X = span(-7.35, 7.35, 6), Z = span(-4.7, 4.7, 4), red = '#7d3a2b', green = '#3f6a58', fl = 1.55;
  addStonePodium(b, { halfX: 8.4, halfZ: 5.7, height: .8, skirtDepth: 9, stairs: [{ side: 'S', offset: 0, width: 3, steps: 5, run: 1.6 }, { side: 'N', offset: 0, width: 3, steps: 5, run: 1.6 }] });
  // raised plank floor on short posts, railing all round, open in the middle bays front and back
  box(b, -8, 8, fl - .2, fl, -5.35, 5.35, '#86684b', WALL); b.pushQuad(WALL, [-8, fl - .2, -5.35], [8, fl - .2, -5.35], [8, fl - .2, 5.35], [-8, fl - .2, 5.35], '#4c3a2b');
  for (const x of X) for (const z of Z) { box(b, x - .2, x + .2, .75, fl - .2, z - .2, z + .2, '#a9a397'); if (abs(x) > 7 || abs(z) > 4.5 || (abs(z) > 2 && abs(x) > 4.5)) lathe(b, x, z, [[.21, fl - .1], [.2, fl + 1.5], [.17, fl + 3.3]], red, { sides: 10 }); }
  const rail = (x0, z0, x1, z1) => { const F = wallFrame([x0, z0], [x1, z1]), n = round(F.L / .6); for (const [a, c, d] of [[.02, .16, .06], [.4, .46, .05], [.8, .9, .07]]) { rib(b, F, 0, F.L, fl + a, fl + c, -d, d, red); pane(b, wallFrame([x1, z1], [x0, z0]), 0, F.L, fl + a, fl + c, d, red); } for (let i = 0; i <= n; i++) { const u = F.L * i / n; addStrut(b, F.at(u, fl, 0), F.at(u, fl + .84, .12), .04, i % 2 ? green : red); } };
  for (const s of [-1, 1]) { rail(-1.4 * s, s * -5.2, -7.9 * s * -1, s * -5.2); rail(7.9 * s, s * 5.2, 1.4 * s, s * 5.2); rail(s * 7.9, -s * 5.2, s * 7.9, s * 5.2); }
  for (const s of [-1, 1]) box(b, s > 0 ? 5 : -7.9, s > 0 ? 7.9 : -5, fl, fl, 0, 0, red);
  // painted lintels and bracket band
  const yb = fl + 3.1; for (const [a, c, o, hex] of [[0, .32, .14, green], [.32, .44, .22, red], [.44, .8, .1, '#5a4a3a'], [.8, .95, .24, '#b98f4b']]) for (const s of [-1, 1]) { box(b, -7.35 - o, 7.35 + o, yb + a, yb + c, s * 4.7 - o, s * 4.7 + o, hex, WALL, { bottom: true }); box(b, s * 7.35 - o, s * 7.35 + o, yb + a, yb + c, -4.7, 4.7, hex); b.pushQuad(WALL, [-7.35 - o, yb + a, s * 4.7 - o], [7.35 + o, yb + a, s * 4.7 - o], [7.35 + o, yb + a, s * 4.7 + o], [-7.35 - o, yb + a, s * 4.7 + o], hex); }
  for (let i = 0; i <= 12; i++) for (const s of [-1, 1]) box(b, -7.35 + i * 1.225 - .13, -7.35 + i * 1.225 + .13, yb + .44, yb + .8, min(s * 4.75, s * 5.15), max(s * 4.75, s * 5.15), i % 2 ? '#8f4636' : '#4d7a66');
  for (let i = 0; i <= 8; i++) for (const s of [-1, 1]) box(b, min(s * 7.4, s * 7.8), max(s * 7.4, s * 7.8), yb + .44, yb + .8, -4.7 + i * 1.175 - .13, -4.7 + i * 1.175 + .13, i % 2 ? '#8f4636' : '#4d7a66');
  tileRoof(b, { hx: 8.9, hz: 6.9, rx: 6.1, y: yb + .95, h: 3.5, lift: .85, wx: 7.5, wz: 4.85, timber: '#5e7a68', under: '#6e5a45', gable: '#9d4b3a' });
  box(b, -1.5, 1.5, yb - .25, yb + .65, 5.2, 5.32, '#262421'); letters(b, '영보정', { y: yb - .1, z: 5.32, h: .6, hex: '#e6e0cc', depth: .03 });
  b.pushQuad(LIT, [-6.8, yb - .03, -.3], [6.8, yb - .03, -.3], [6.8, yb - .03, .3], [-6.8, yb - .03, .3], '#d9c79a');
  // Paved yard on the harbour side and the restored fortress wall along the edge of the bluff, laid on the slope
  const lat = 36.439855, lon = 126.523025, ry = -PI / 2, G = slopeOf(lat, lon, ry), W = P => P.map(([x, y]) => [(y - 550) * .0727 - 1.2, -(x - 550) * .0727]), rs = mulberry32(17), pave = ['#b7aa93', '#b1a48d', '#bcb09a'];
  // a quad turned so that it looks along d
  const facing = (d, q, hex) => { const u = q[1].map((v, k) => v - q[0][k]), w = q[2].map((v, k) => v - q[0][k]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; if (n[0] * d[0] + n[1] * d[1] + n[2] * d[2] < 0) q.reverse(); b.pushQuad(WALL, ...q, hex); };
  const band = (A, B, n, m, edge = 0) => { const L = A.length - 1, at = (P, u) => { const i = min(L - 1, floor(u * L)), k = u * L - i; return [lerp(P[i][0], P[i + 1][0], k), lerp(P[i][1], P[i + 1][1], k)]; }, V = (i, j) => { const p = at(A, i / n), q = at(B, i / n), x = lerp(p[0], q[0], j / m), z = lerp(p[1], q[1], j / m); return [x, (edge ? max(G(...p), G(...q)) - .1 : G(x, z)) + .14, z]; };
    for (let i = 0; i < n; i++) { for (let j = 0; j < m; j++) facing([0, 1, 0], [V(i, j), V(i + 1, j), V(i + 1, j + 1), V(i, j + 1)], pave[floor(rs() * 3)]);
      const a = V(i, 0), c = V(i + 1, 0), e = V(i, m), f = V(i + 1, m), H = 7, o = [a[0] - e[0], 0, a[2] - e[2]], io = o.map(v => -v), dn = (p, h) => [p[0], p[1] - h, p[2]];
      if (!edge) { facing(o, [dn(a, 1.5), dn(c, 1.5), c, a], '#8f887a'); facing(io, [dn(f, 1.5), dn(e, 1.5), e, f], '#8f887a'); }
      else { facing(io, [dn(f, 1.5), dn(e, 1.5), e, f], '#8f887a'); for (let k = 0; k < 9; k++) for (let s = 0; s < 2; s++) { const h0 = k * H / 9, h1 = (k + 1) * H / 9, M = (u, h) => [lerp(a[0], c[0], u), lerp(a[1], c[1], u) - h, lerp(a[2], c[2], u)]; facing(o, [M(s / 2, h1), M(s / 2 + .5, h1), M(s / 2 + .5, h0), M(s / 2, h0)], mix('#7d766a', '#a39b8b', rs())); } } } };
  band(W([[395, 268], [408, 400], [412, 480], [415, 660]]), W([[300, 262], [240, 390], [205, 500], [165, 632]]), 9, 3); band(W([[684, 465], [684, 700]]), W([[650, 440], [650, 700]]), 6, 1);
  band(W([[930, 645], [860, 545], [810, 500], [750, 425], [680, 385], [605, 350]]).reverse(), W([[910, 700], [840, 590], [780, 540], [720, 480], [650, 430], [600, 378]]).reverse(), 14, 1, 1);
  band(W([[1100, 865], [1010, 800], [930, 645]]).reverse(), W([[1085, 885], [990, 835], [910, 700]]).reverse(), 8, 1, 1);
  band(W([[450, 285], [390, 262], [345, 235], [315, 180], [285, 95], [220, 62], [120, 66], [0, 66]]).reverse(), W([[445, 298], [380, 275], [300, 262], [285, 180], [250, 120], [210, 98], [120, 104], [0, 104]]).reverse(), 20, 1, 1);
  await finishSite(b, { id: 'boryeong-chungcheong-suyeongseong', name: '보령 충청수영성 영보정', en: 'Yeongbojeong Pavilion, Chungcheong Naval Fortress, Boryeong', gu: '충남 보령시', enGu: 'Boryeong, Chungnam',
    lat, lon, ry, town: false, near: 2000, night: 1.1, footprint: rect(-9.4, 9.4, -7.2, 7.2), yOff: 0,
    coll: [[-8.4, 8.4, -5.7, 5.7, .8], ...[-1, 1].map(s => [s * 7.9 - .1, s * 7.9 + .1, -5.3, 5.3, 2.5]), ...[-1, 1].flatMap(s => [[-7.9, -1.4, s * 5.2 - .1, s * 5.2 + .1, 2.5], [1.4, 7.9, s * 5.2 - .1, s * 5.2 + .1, 2.5]])],
    notes: NOTE.yeongbo });
};

// ---- Cheonjang Lake, Cheongyang: 207 m footbridge that starts through a 16 m chilli pepper pylon ----------------------
sites['sky-cheongyang-cheonjang-bridge'] = async () => {
  const b = createHeritageBuilder({ seed: 9, matteOpts: { rough: .45, metal: .08 }, emissive: [.8, .5, .34] });
  const E = 84, W0 = -84, PX = 80, WX = -79.5, hW = 13, hE = -2.5, deckY = x => lerp(hW, hE, (x - W0) / (E - W0)) - 1.2 * sin(PI * (x - W0) / (E - W0));
  const top = deckY(PX) + 11, wTop = deckY(WX) + 8, cableY = x => { const t = (x - WX) / (PX - WX); return lerp(wTop, top, t) - 9 * 4 * t * (1 - t); };
  hungDeck(b, { x0: W0, x1: E, w: 1.5, deckY, cableY: x => max(cableY(x), deckY(x) + 1.5), cz: 1.05, step: 3, hang: [WX, PX], deck: '#8c6248', cable: '#54413a', edge: '#5a4536', rail: '#b7a287', cr: .09, lit: '#8a6a55', post: ['#2f66b4', '#a04a36'], rope: '#bfab92' });
  const conc = '#a3a198', red = '#d42d20', deep = '#ad2018', green = '#3f7a35', dark = '#54504b';
  // Two upright peppers grown together. Below, their inner sides part into a pointed opening for the walkway.
  const y0 = deckY(PX);
  for (const k of [-1, 1]) {
    const open = y => .98 * (1 - smooth(y0 + 2.2, y0 + 5.6, y)), outer = y => 3.35 - .25 * (1 - smooth(y0 - 3, y0 + 7, y)), end = v => (v > .88 ? sqrt(max(0, 1 - ((v - .88) / .13) ** 2)) : 1);
    const at = v => { const y = lerp(y0 - 3.6, y0 + 12.3, v), a = open(y) - .06 * smooth(y0 + 5, y0 + 6, y), o = outer(y); return [y, (a + o) / 2, (o - a) / 2 * end(v), 1.62 * end(v) * (.86 + .14 * smooth(y0 - 3, y0 + 8, y))]; };
    sheet(b, (u, v) => { const a = -u * 2 * PI, [y, z, rz, rx] = at(v), w = 1 + .025 * cos(a * 3 + v * 4); return [PX - rx * w * cos(a), y, k * z - rz * w * sin(a)]; }, 20, 24, (u, v) => mix(red, deep, .3 + .3 * cos(u * 2 * PI * 3 + v * 4)));
    const T = [PX, y0 + 12.3, k * 1.66]; lathe(b, T[0], T[2], [[1.4, T[1] - .75], [1.45, T[1] - .35], [1.05, T[1] + .12], [.45, T[1] + .38], [.26, T[1] + .6]], green, { sides: 14 });
    tube(b, [[T[0], T[1] + .3, T[2]], [T[0], T[1] + 1, T[2] - k * .1], [T[0], T[1] + 1.5, T[2] + k * .25], [T[0], T[1] + 1.75, T[2] + k * .95]], .24, green, { sides: 8 });
    prism(b, rect(PX - 2.1, PX + 2.1, k * 2.4 - 1.55, k * 2.4 + 1.55), -11, y0 - 1.2, dark, { roofHex: '#6a655f' });
    addStrut(b, [PX, top - .4, k * 1.05], [E + 5, hE - .6, k * 2.2], .1, '#54413a');
  }
  box(b, PX - .5, PX + .5, y0 - 1.1, y0 - .35, -2.4, 2.4, dark);
  box(b, PX + 1.62, PX + 1.8, y0 + 5.2, y0 + 6.1, -2.2, 2.2, '#e6e1d3'); letters(b, '천장호 출렁다리', { x: PX + 1.8, y: y0 + 5.44, z: 0, h: .42, dir: [0, -1], hex: '#8e1b17', bucket: LIT, depth: .04 });
  // far pylon: plain steel portal, anchor block
  const yw = deckY(WX); for (const k of [-1, 1]) { box(b, WX - .3, WX + .3, yw - 12, yw + 8.2, k * 1.45 - .28, k * 1.45 + .28, red); prism(b, rect(WX - 1.2, WX + 1.2, k * 1.9 - .9, k * 1.9 + .9), -10, yw - 1, conc); addStrut(b, [WX, wTop, k * 1.05], [W0 - 6, hW - .4, k * 2], .09, '#c9ccce'); }
  for (const y of [4.2, 7.6]) box(b, WX - .28, WX + .28, yw + y, yw + y + .5, -1.6, 1.6, red);
  prism(b, [[W0 - 14, -6], [W0 - 6, -4.4], [W0, -2.6], [W0, 2.6], [W0 - 7, 2], [W0 - 14, -1.4]], -12, hW - .02, conc, { roofHex: '#b3ad9f' });
  for (const P of [[[W0, -2.4], [W0 - 6, -4.2], [W0 - 14, -5.8]], [[W0, 2.4], [W0 - 7, 1.8], [W0 - 14, -1.6]]]) for (let i = 0; i < 2; i++) { const [p, q] = [P[i], P[i + 1]]; for (const h of [.5, 1.2]) addStrut(b, [p[0], hW + h, p[1]], [q[0], hW + h, q[1]], .05, '#b9bdbf'); for (let j = 0; j < 4; j++) addStrut(b, [lerp(p[0], q[0], j / 4), hW - .1, lerp(p[1], q[1], j / 4)], [lerp(p[0], q[0], j / 4), hW + 1.2, lerp(p[1], q[1], j / 4)], .04, '#b9bdbf'); }
  // near landing: abutment between two anchor blocks, steps down to the causeway
  prism(b, rect(E, E + 4, -3.2, 3.2), -16, hE - .02, conc, { roofHex: '#b3ad9f' }); for (const k of [-1, 1]) prism(b, rect(E - 4, E + 2.5, k * 4.6 - 1.4, k * 4.6 + 1.4), -16, hE - .9, conc, { roofHex: '#bdb9ad' });
  const yF = -7.6, nS = 32, xS = E + 4 + nS * .3; stairs(turned(b, E + 4, 0, PI / 2), -2.2, 2.2, 0, yF, hE - .02, '#aaa69b', { n: nS, tread: .3 });
  for (const k of [-1, 1]) { prism(b, rect(E + 4, xS, k * 2.4 - .2, k * 2.4 + .2), -16, (x, z) => lerp(hE + .9, yF + .9, (x - E - 4) / (xS - E - 4)), conc); b.pushQuad(WALL, [E + 4, hE + .9, k * 2.4 + .2], [xS, yF + .9, k * 2.4 + .2], [xS, yF + .9, k * 2.4 - .2], [E + 4, hE + .9, k * 2.4 - .2], '#bdb9ad');
    addStrut(b, [E, hE + 1.2, k * 3], [E + 4, hE + 1.2, k * 3], .05, '#b9bdbf'); for (let i = 0; i < 3; i++) addStrut(b, [E + i * 2, hE - .1, k * 3], [E + i * 2, hE + 1.2, k * 3], .04, '#b9bdbf'); }
  prism(b, rect(E + 4, xS, -2.2, 2.2), -16, yF - .02, conc);
  await finishSite(b, { id: 'sky-cheongyang-cheonjang-bridge', lines: true, name: '청양 천장호 출렁다리', en: 'Cheongyang Cheonjang Lake Suspension Bridge', gu: '충남 청양군', enGu: 'Cheongyang, Chungnam',
    lat: 36.414885, lon: 126.915692, ry: -.6364, town: false, near: 2200, night: .9, footprint: rect(-99, 99, -6.4, 6.4), coll: [[78.4, 81.6, 2.4, 3.3, 10.8], [78.4, 81.6, -3.3, -2.4, 10.8], [-80.7, -78.3, 1, 2.8, 20.5], [-80.7, -78.3, -2.8, -1, 20.5]], notes: NOTE.cheonjang });
};

// Raw ground at local x, z relative to the origin of a site, for parts that stand on a slope.
function slopeOf(lat, lon, ry) { const [X, Z] = latLonToXZ(lat, lon), h0 = groundAt([[X, Z]], false)[0]; return (x, z) => { const [a, c] = toWorld(x, z, ry); return groundAt([[X + a, Z + c]], false)[0] - h0; }; }

// ---- Myeongjae old house, Nonsan -----------------------------------------------------------------------------------
sites['folk-nonsan-myeongjae-gotaek'] = async () => {
  const b = createHeritageBuilder({ seed: 10, matteOpts: { rough: .88, metal: 0 }, emissive: [.8, .55, .28] }), lat = 36.282198, lon = 127.131195, ry = -.1227, G = slopeOf(lat, lon, ry);
  const stone = '#a59f92', cap = '#b8b2a5', R = { rib: 1.15, segs: 2, rafter: 3.2 };
  const plinth = (B, x0, x1, z0, z1, y, d = 5) => { prism(B, rect(x0, x1, z0, z1), y - d, y - .16, stone, { top: false }); prism(B, rect(x0 - .08, x1 + .08, z0 - .08, z1 + .08), y - .16, y, cap); };
  // Inner house: deep wings round a court, closed in front by the gate wing
  plinth(b, -10.6, 10, -7.6, -1.2, .7); plinth(b, -10.4, -4.3, -1.2, 5.8, .55); plinth(b, 5.5, 10, -1.2, 5.8, .55); plinth(b, -9.9, 9.9, 7.5, 11.3, .35);
  timberHall(b, { X: span(-10, 9.4, 8), Z: span(-7, -1.8, 2), y: .75, h: 2.65, f: 'dpoooopd', bk: 'swkkkkws', l: 'pw', r: 'wp' });
  tileRoof(b, { cx: -.3, cz: -4.4, hx: 11, hz: 3.75, rx: 9, y: 3.35, h: 2.55, lift: .3, wx: 9.7, wz: 2.6, ...R });
  for (const [s, cx, wz, hz] of [[-1, -7.3, 2.6, 3.8], [1, 7.7, 1.9, 2.95]]) { const B = turned(b, cx, 2.2, PI / 2); timberHall(B, { X: span(-3.5, 3.4, 3), Z: [-wz, wz], y: .6, h: 2.3, f: s > 0 ? 'pwd' : 'ddw', bk: s > 0 ? 'ddw' : 'wpw', l: 'p', r: 'p' }); tileRoof(B, { hx: 4.3, hz, y: 2.95, h: 1.95, lift: .15, wx: 3.45, wz, ...R }); }
  // Gate wing: the gate stands one bay in from the west end, raised on coursed stone. Its neighbours have pebbles and tile
  // courses set in the lower wall, clay plaster above; the bays to the east are whitewashed below.
  const clay = '#d9bd8b', lime = '#ece6d9', GX = [-9.4, -7.4, -5.1, -2.7, -.2, 2.2, 4.6, 6.9, 9.3], rs = mulberry32(31), tan = ['#c3b092', '#b3a084', '#cdbd9f', '#a89880'];
  timberHall(b, { X: GX, Z: [8, 10.9], y: .4, h: 2.3, f: 'popppwpp', bk: 'popppppp', plaster: clay, wood: '#5b4332' });
  for (const [k, m] of [[0, 1], [2, 1], [3, 0], [4, 0], [6, 0], [7, 0]]) { const F = wallFrame([GX[k + 1], 10.9], [GX[k], 10.9]), L = F.L; pane(b, F, .13, L - .13, .5, 1.48, .015, m ? '#d8cdb8' : lime); if (!m) continue;
    for (let j = 0; j < 4; j++) pane(b, F, .13, L - .13, 1.03 + j * .12, 1.08 + j * .12, .03, '#9d9076');
    for (let j = 0; j < 24; j++) { const u = .2 + (j % 8) * (L - .4) / 8 + rs() * .06, y = .54 + floor(j / 8) * .155, w = .13 + rs() * .1; pane(b, F, u, u + w, y, y + .11, .035, tan[floor(rs() * 4)]); } }
  // the gate: heavy frame, two plank leaves folded back, screen wall inside that hides the court
  { const x0 = GX[1], x1 = GX[2], w = '#5b4332'; for (const x of [x0 + .28, x1 - .28]) box(b, x - .09, x + .09, .4, 2.35, 10.8, 11.05, w); box(b, x0, x1, 2.3, 2.45, 10.78, 11.05, w); box(b, x0 + .1, x1 - .1, .4, .62, 10.8, 11.05, w); b.pushQuad(WALL, [x0, 2.45, 10.9], [x1, 2.45, 10.9], [x1, 2.7, 10.9], [x0, 2.7, 10.9], clay);
    for (const s of [-1, 1]) { const x = (x0 + x1) / 2 + s * .82; box(b, x - .04, x + .04, .5, 2.3, 9.95, 10.8, '#6e5340'); }
    box(b, x0 + .1, x1 - .1, .4, 1.45, 8.72, 8.8, '#54402f'); box(b, x0 + .1, x1 - .1, 1.45, 2.7, 8.72, 8.8, clay); }
  // coursed stone of the terrace in front, steps, flagged path
  for (const [z, x0, x1, y] of [[11.33, -9.9, -7.3, .35], [11.33, -5.2, 5, .35]]) for (let c = 0; c < 4; c++) for (let u = x0 + (c % 2) * .3; u < x1 - .2;) { const w = min(x1 - u, .5 + rs() * .45), h = .37; b.pushQuad(WALL, [u + .02, y - (c + 1) * h + .02, z], [u + w - .02, y - (c + 1) * h + .02, z], [u + w - .02, y - c * h - .02, z], [u + .02, y - c * h - .02, z], tan[floor(rs() * 4)]); u += w; }
  stairs(b, -7.25, -5.25, 11.3, -1.3, .35, '#b9aa90', { n: 7, tread: .34 }); for (let i = 0; i < 6; i++) { const z = 14.3 + i * 1.25, y = G(-6.2, z) + .06; prism(b, [[-7.2 + rs() * .3, z], [-5.4 + rs() * .3, z + .05], [-5.4 + rs() * .3, z + 1.1], [-7.1 + rs() * .3, z + 1.15]], y - 1.2, y, '#a89f8e', { roofHex: '#b5ac9b' }); }
  tileRoof(b, { cz: 9.4, hx: 10, hz: 2.75, y: 2.75, h: 1.7, lift: .18, wx: 9.4, wz: 1.5, ...R });
  // round white tile ends along the front eave
  for (let i = 0; i < 46; i++) { const x = lerp(-9.8, 9.8, i / 45), y = 2.75 + .27 * (abs(x) / 10) ** 4 - .02; b.pushQuad(WALL, [x - .1, y - .16, 12.17], [x + .1, y - .16, 12.17], [x + .1, y + .04, 12.17], [x - .1, y + .04, 12.17], '#e4e0d6'); }

  // Men's hall on its own high base, corner to corner with the gate wing, raised open room at its west end
  const B = turned(b, 10.2, 14.8), gy = -.3; plinth(B, -6.4, 6.2, -3.3, 3.2, gy + .55, 6); plinth(B, -5.9, 5.8, -2.9, 2.75, gy + 1.15);
  stairs(B, -.6, 1.4, 3.2, gy - .5, gy + 1.15, cap, { n: 7, tread: .3 });
  const X = [-5.3, -2.7, -.5, 1.7, 3.9, 5.2];
  timberHall(B, { X, Z: [-2.3, .1, 2.2], y: gy + 1.4, h: 2.65, f: 'dodop', bk: 'wdkkp', l: 'dd', r: 'wo', wood: '#6d5039' });
  for (const [x0, x1] of [[-2.7, -.5], [1.7, 3.9]]) { box(B, x0, x1, gy + 1.2, gy + 1.42, 0, 2.2, '#8b6a4b'); }
  box(B, -5.6, -2.7, gy + 1.15, gy + 1.4, 2.2, 3.1, '#8b6a4b'); { const f = wallFrame([-2.7, 3.1], [-5.6, 3.1]); rib(B, f, 0, 2.9, gy + 1.95, gy + 2.05, -.06, .06, '#6d5039'); for (let i = 0; i < 6; i++) rib(B, f, i * .57, i * .57 + .06, gy + 1.4, gy + 1.95, -.04, .04, '#6d5039'); }
  tileRoof(B, { hx: 6.8, hz: 3.85, rx: 4.5, y: gy + 4.1, h: 2.35, lift: .55, wx: 5.3, wz: 2.25, segs: 2, rib: .8, rafter: 1.7 });
  box(B, -.45, 1.65, gy + 3.62, gy + 4.05, 2.36, 2.44, '#2b2825');
  // Store house along the west side, not quite parallel, eaves almost touching the inner house
  { const C = turned(b, -15.4, 1.3, PI / 2 - .073); plinth(C, -7.2, 7.2, -2.5, 2.5, .3); timberHall(C, { X: span(-6.8, 6.8, 5), Z: [-2.1, 2.1], y: .35, h: 2.2, f: 'ppppp', bk: 'kkkks', l: 's', r: 's' }); tileRoof(C, { hx: 7.8, hz: 3.15, y: 2.65, h: 1.85, lift: .18, wx: 6.8, wz: 2.1, ...R }); }
  // Two small tiled sheds up the north-west path
  for (const [x, z, w, d] of [[-26, -11.6, 3.1, 3.3], [-22.8, -27, 2.8, 3]]) { const C = turned(b, x, z, PI / 2, G(x, z) + .1); plinth(C, -d + .7, d - .7, -w + .8, w - .8, .25, 6); timberHall(C, { X: [-d + .9, d - .9], Z: [-w + 1, w - 1], y: .25, h: 2.1, f: 'k', bk: 'p', l: 'p', r: 's' }); tileRoof(C, { hx: d, hz: w, y: 2.45, h: 1.6, lift: .15, wx: d - .9, wz: w - 1, ...R, segs: 1, rafter: 0 }); }
  // Family shrine on the higher ground behind, inside a wide walled lawn; the same wall runs along the back of the house
  { const x = 23.6, z = -17.6, y = max(G(20, -16), G(27, -16)) + .15, C = turned(b, x, z, .05, y); plinth(C, -4.1, 4.1, -2.4, 2.4, .6, 7); timberHall(C, { X: span(-3.6, 3.6, 3), Z: [-1.8, .6, 1.8], y: .6, h: 2.4, f: 'ddd', bk: 'ppp', l: 'pp', r: 'pp', wood: '#6e3b2b' }); tileRoof(C, { hx: 4.75, hz: 2.8, y: 3.05, h: 1.85, lift: .2, wx: 3.6, wz: 1.8, ...R });
    const W = [[17.6, 10.4], [17.3, -2], [17.3, -8.8], [14.6, -17], [13.7, -26], [23, -26.8], [32.5, -27], [34, -20], [34.2, -13.3], [27, -11]], wall = P => { for (let i = 0; i + 1 < P.length; i++) { const [a, c] = [P[i], P[i + 1]], g0 = max(G(...a), G(...c)); addStoneWall(turned(b, 0, 0, 0, g0), { x0: a[0], z0: a[1], x1: c[0], z1: c[1], height: 1.35, thick: .45, skirtDepth: 5 }); } };
    wall(W); wall([[21.3, -9.6], [17.3, -8.8]]); wall([[-17.6, -7.4], [-16.9, -14], [-16.2, -21], [-6, -22.6], [4, -24.3], [13.7, -26]]);
    const D = turned(b, 24.1, -10.3, .3, G(24.1, -10.3)); tileRoof(D, { hx: 1.9, hz: 1, y: 2.35, h: .75, lift: .12, wx: 1.1, wz: .3, rib: .9, segs: 1, rafter: 0 }); for (const s of [-1, 1]) box(D, s * 1.1 - .13, s * 1.1 + .13, -3, 2.45, -.15, .15, '#6e3b2b'); }
  // Hundreds of sauce jars in rows: a square plot beside the house and a fan of terraces beyond the path
  const rj = mulberry32(12), tones = ['#4a372d', '#553d30', '#5d4537', '#43352f'];
  const row = (x0, x1, z, two = 0, w = 2.3) => { const m = round((x1 - x0) / 1.16), y = max(G(x0, z), G((x0 + x1) / 2, z), G(x1, z)) + .12; prism(b, rect(x0 - .6, x1 + .6, z - w / 2, z + w / 2 + two), y - 5, y, '#968f80', { roofHex: '#aa9684' });
    for (let k = 0; k <= (two ? 1 : 0); k++) for (let j = 0; j <= m; j++) { const s = .8 + .34 * rj(), r = .42 * s, h = .88 * s, x = lerp(x0, x1, j / m), t = tones[floor(rj() * 4)]; lathe(b, x, z + k * two, [[r * .62, y], [r * 1.05, y + h * .62], [r * .74, y + h], [.04, y + h + .16]], [t, t, '#5f4a3c'], { sides: 5 }); } };
  for (const [z, two] of [[1.4, 1.1], [4.4, 1.1], [8.6, 0], [11.4, 0], [15.4, 0]]) row(18.8, 30.2, z, two);
  for (const [x0, x1, z] of [[37.4, 40.6, 4], [37.4, 44, 7.3], [37.6, 46.6, 10.6], [37.8, 48.6, 13.9], [38, 50, 17.2], [37.4, 50, 20.5], [36.2, 49.6, 23.8], [35.2, 48.8, 27.1], [34, 47.6, 30.4], [33, 46, 33.7], [32.6, 44, 37]]) row(x0, x1, z);
  for (const [x, z, s, k] of [[30.5, -6.6, 1.6, 4], [13.4, -22.6, 1.5, 7], [25.4, 23.4, 1.3, 9]]) addZelkovaTree(b, { x, z, y: G(x, z) - .3, scale: s, seed: k, detail: 'low' });
  await finishSite(b, { id: 'folk-nonsan-myeongjae-gotaek', name: '논산 명재고택', en: 'Nonsan Myeongjae Historic House', gu: '충남 논산시', enGu: 'Nonsan, Chungnam', lat, lon, ry, town: false, near: 1800, night: 1,
    footprint: [[-19.6, -7.2], [-29.6, -7.6], [-29.6, -15.6], [-26, -30.6], [-19.4, -30.6], [-17, -21.8], [13.2, -26.8], [33.2, -27.8], [35, -12.6], [35.5, 1], [43, 2.4], [51.5, 14], [51.5, 22], [46, 38.6], [31.4, 38.6], [31.4, 17], [18, 19.4], [3, 19.4], [2.6, 13.2], [-11, 12.4], [-19.6, 10]],
    coll: [[-10.6, 10, -7.6, -1.2, 5.9], [-10.4, -4.3, -1.2, 5.8, 4.9], [5.5, 10, -1.2, 5.8, 4.9], [-9.9, -7.3, 7.8, 11.2, 4.4], [-5.2, 9.9, 7.8, 11.2, 4.4], [4.3, 16, 11.9, 17.6, 6.3], { pts: [-18, 8.2, -13.8, 8.5, -12.8, -5.4, -17, -5.8], h: 4.4 }, [19.4, 27.8, -20, -15.2, 8], [18.2, 30.8, .6, 6.3, 1.2], [18.2, 30.8, 7.9, 12.2, 1.2], [18.2, 30.8, 14.6, 16.2, 1]], notes: NOTE.myeongjae });
};

// ---- The arched west gate of the same fortress: rubble wall with a dressed granite arch, no gatehouse on top ----------
sites['boryeong-suyeongseong-west-gate'] = async () => {
  const b = createHeritageBuilder({ seed: 14, matteOpts: { rough: .95, metal: 0 } }), lat = 36.439138, lon = 126.522358, ry = -PI / 2 + .3, G = slopeOf(lat, lon, ry);
  const r0 = mulberry32(21), L = 13, T = 1.9, aw = 1.5, spring = 1.75, D0 = -3.3, D1 = 6.9, ht = (x, m = x) => (m > D0 && m < D1 ? 5 : 4.25 - .8 * smooth(6, 13, abs(x))), y0 = -7, tones = ['#6d6f6c', '#85847c', '#5b5f5f', '#938c7b', '#75797a', '#7f7767'], cut = ['#b5a48d', '#a99781', '#c0b19b', '#ad9c88', '#bba993'];
  const arch = x => (abs(x) >= aw ? 0 : spring + sqrt(aw * aw - x * x)), in2 = (x, y, m = 0) => abs(x) < aw + m && y < spring + sqrt(max(0, (aw + m) ** 2 - x * x));
  for (const s of [1, -1]) {
    // backing wall with the opening cut out
    const X = [...span(-L, D0, 6), ...span(D0, -aw, 2).slice(1), ...span(-aw, aw, 14).slice(1), ...span(aw, D1, 3).slice(1), ...span(D1, L, 4).slice(1)];
    for (let i = 0; i + 1 < X.length; i++) { const [a, c] = [X[i], X[i + 1]], hole = abs((a + c) / 2) < aw, bt = y => T + .32 * (1 - clamp(y / 4.7, 0, 1)), q = [[a, hole ? arch(a) : y0, 0], [c, hole ? arch(c) : y0, 0], [c, ht(c, (a + c) / 2), 0], [a, ht(a, (a + c) / 2), 0]].map(([x, y]) => [x, y, s * bt(y)]), m = (a + c) / 2; b.pushQuad(WALL, ...(s > 0 ? q : q.reverse()), m > D0 && m < D1 ? '#96866f' : '#4f504c'); }
    // fitted stones, bigger below
    // large dressed granite blocks in level courses beside and above the arch, dark flat rubble further out
    const near = (x, y) => { const k = abs(x), e = y < spring ? aw + .6 : sqrt(max(0, (aw + .58) ** 2 - (y - spring) ** 2)); return k < e; };
    for (let j = 0; j < 9; j++) { const ya = -1 + j * .667, yb = ya + .667, d = T + .32 * (1 - clamp(ya / 4.7, 0, 1)) + .1; let x = D0; while (x < D1 - .05) { let w = min(D1 - x, .75 + .7 * r0()); if (D1 - x - w < .4) w = D1 - x; let xa = x, xb = x + w; x += w; const ym = (ya + yb) / 2; if (near(xa, ym) && near(xb, ym) || (xa < 0 && xb > 0 && near(0, ym))) continue; const e = ym < spring ? aw + .6 : sqrt(max(0, (aw + .58) ** 2 - (ym - spring) ** 2)); if (near(xa, ym)) xa = e; if (near(xb, ym)) xb = -e; if (xb - xa < .12) continue;
      const q = [[xa + .02, ya + .02, s * d], [xb - .02, ya + .02, s * d], [xb - .02, min(yb, 5) - .02, s * (d - .02)], [xa + .02, min(yb, 5) - .02, s * (d - .02)]]; b.pushQuad(WALL, ...(s > 0 ? q : q.reverse()), cut[floor(r0() * 5)]); } }
    let y = -2.2; while (y < 4.2) { const hh = lerp(.46, .28, clamp((y + 1) / 5, 0, 1)) * (.9 + .2 * r0()); let x = -L; while (x < L - .15) { if (x > D0 - .2 && x < D1) x = D1; let w = min(L - x, hh * (1.5 + 1.6 * r0())); if (x < D0 && x + w > D0 - .15) w = D0 - x; const c = x + w / 2, top = min(y + hh, ht(c) - .08); if (top > y + .1 && !in2(c, y + hh * .3, .42 + w * .3) && !in2(c, y, .42 + w * .4)) { const d = T + .32 * (1 - clamp(y / 4.7, 0, 1)) + .05 + .07 * r0(), j = () => (r0() - .5) * .07, g0 = .035, q = [[x + g0 + j(), y + g0, s * d], [x + w - g0 + j(), y + g0 + j(), s * d], [x + w - g0 + j(), top - g0 + j(), s * (d - .03)], [x + g0, top - g0, s * (d - .03)]], hx = tones[floor(r0() * 6)]; b.pushQuad(WALL, ...(s > 0 ? q : q.reverse()), hx); const lip = [q[3], q[2], [q[2][0], q[2][1], s * (d - .14)], [q[3][0], q[3][1], s * (d - .14)]]; b.pushQuad(WALL, ...(s > 0 ? lip : lip.reverse()), hx); } x += w; } y += hh; }
    // dressed jambs and voussoirs
    const zf = s * (T + .42), zb = s * (T - .1), st = (p, i) => { const h = i % 2 ? '#a58d74' : '#927b65', q = p.map(([x, y]) => [x, y, zf]); b.pushQuad(WALL, ...(s > 0 ? q : [...q].reverse()), h); p.forEach((a, k) => { const c = p[(k + 1) % 4], e = [[a[0], a[1], zf], [a[0], a[1], zb], [c[0], c[1], zb], [c[0], c[1], zf]]; b.pushQuad(WALL, ...(s > 0 ? e : e.reverse()), mix(h, '#6c665b', .25)); }); };
    for (const k of [-1, 1]) for (let i = 0; i < 3; i++) { const x0 = k * aw, x1 = k * (aw + (i % 2 ? .75 : .52)), ya = i ? spring * i / 3 + .01 : -1.5, yb = spring * (i + 1) / 3 - .01; st(k > 0 ? [[x0, ya], [x1, ya], [x1, yb], [x0, yb]] : [[x1, ya], [x0, ya], [x0, yb], [x1, yb]], i); }
    for (let i = 0; i < 9; i++) { const a0 = PI * i / 9 + .012, a1 = PI * (i + 1) / 9 - .012, R = aw + (i === 4 ? .72 : .56); st([[aw * cos(a0), spring + aw * sin(a0)], [R * cos(a0), spring + R * sin(a0)], [R * cos(a1), spring + R * sin(a1)], [aw * cos(a1), spring + aw * sin(a1)]], i); }
  }
  // barrel, passage floor, grassy top, ends
  for (let i = 0; i < 12; i++) { const a = PI * i / 12, c = PI * (i + 1) / 12, P = t => [aw * cos(t), spring + aw * sin(t)], [p, q] = [P(a), P(c)]; for (let k = 0; k < 4; k++) { const z = [lerp(-T - .3, T + .3, k / 4), lerp(-T - .3, T + .3, (k + 1) / 4)]; b.pushQuad(WALL, [p[0], p[1], z[0]], [p[0], p[1], z[1]], [q[0], q[1], z[1]], [q[0], q[1], z[0]], (i + k) % 2 ? '#8d8678' : '#9b9485'); } }
  for (const k of [-1, 1]) for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) { const z = [lerp(-T - .3, T + .3, j / 4), lerp(-T - .3, T + .3, (j + 1) / 4)], y1 = i ? spring * i / 3 : -2, y2 = spring * (i + 1) / 3, q = [[k * aw, y1, z[1]], [k * aw, y1, z[0]], [k * aw, y2, z[0]], [k * aw, y2, z[1]]]; b.pushQuad(WALL, ...(k > 0 ? q.reverse() : q), (i + j) % 2 ? '#8d8678' : '#a09989'); }
  const top = [...span(-L, D0, 6), D1, ...span(D1, L, 5).slice(1)]; for (let i = 0; i + 1 < top.length; i++) { const [a, c] = [top[i], top[i + 1]], m = (a + c) / 2, ya = ht(a, m), yc = ht(c, m), up = m > D0 && m < D1 ? .06 : .35, [f, g1] = up < .1 ? ['#a89a84', '#a89a84'] : ['#6d7550', '#626b48']; b.pushQuad(WALL, [a, ya, T + .1], [c, yc, T + .1], [c, yc + up, 0], [a, ya + up, 0], f); b.pushQuad(WALL, [c, yc, -T - .1], [a, ya, -T - .1], [a, ya + up, 0], [c, yc + up, 0], g1); }
  for (const [x, k] of [[D0, -1], [D1, 1]]) { const q = [[x, 3, T + .1], [x, 3, -T - .1], [x, 5, -T - .1], [x, 5, T + .1]]; b.pushQuad(WALL, ...(k > 0 ? q : q.reverse()), '#a3937d'); }
  for (const k of [-1, 1]) { const q = [[k * L, y0, T + .3], [k * L, y0, -T - .3], [k * L, ht(L), -T], [k * L, ht(L) + .35, 0], [k * L, ht(L), T]]; for (let i = 1; i < 4; i++) k > 0 ? b.pushTri(WALL, q[0], q[i], q[i + 1], '#7f796d') : b.pushTri(WALL, q[0], q[i + 1], q[i], '#7f796d'); }
  prism(b, rect(-aw, aw, -T - .4, T + .4), -6, .02, '#a59f90'); prism(b, rect(-2.2, 2.2, T + .3, T + 1.6), -6, .02, '#a59f90'); stairs(b, -2, 2, T + 1.6, -2.4, .02, '#a59f90', { n: 14, tread: .34 }); prism(b, rect(-2, 2, T + 1.6, T + 6.2), -7, -2.42, '#8d8678', { top: false });
  await finishSite(b, { id: 'boryeong-suyeongseong-west-gate', name: '보령 충청수영성 서문', en: 'West Gate of Chungcheong Naval Fortress, Boryeong', gu: '충남 보령시', enGu: 'Boryeong, Chungnam', lat, lon, ry, town: false, near: 1200, night: .3,
    footprint: rect(-13, 13, -2.3, 4), coll: [[-13, -1.5, -2.1, 2.1, 4.8], [1.5, 13, -2.1, 2.1, 4.8]], notes: NOTE.westgate });
};

// ---- Ecorium, National Institute of Ecology, Seocheon: greenhouses under one white steel ribbon -------------------------
sites['eco-seocheon-ecorium'] = async () => {
  const b = createHeritageBuilder({ seed: 21, matteOpts: { rough: .55, metal: .05 }, emissive: [.95, .8, .55] });
  // Plan points were read off by eye in three grids laid over the site: a = whole site, n = north half, s = south half (three times finer).
  const K = .23636, a = P => P.map(([x, y]) => [(y - 550) * K, -(x - 550) * K]), n = P => a(P.map(([x, y]) => [280 + x / 3, 40 + y / 3])), s = P => a(P.map(([x, y]) => [340 + x / 3, 560 + y / 3]));
  const white = '#e2e5e3', steel = '#c9ced0', conc = '#b3b0a7', rr = mulberry32(8);
  // Round spline through plan points, by length. at(u) with u 0 to 1.
  const along = P => { const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const at = i => P[clamp(i, 0, P.length - 1)];
    return u => { const d = clamp(u, 0, 1) * L.at(-1); let i = 0; while (i < L.length - 2 && L[i + 1] < d) i++; const t = (d - L[i]) / (L[i + 1] - L[i] || 1), [p, q, r, w] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
      return p.map((_, k) => .5 * (2 * q[k] + (r[k] - p[k]) * t + (2 * p[k] - 5 * q[k] + 4 * r[k] - w[k]) * t * t + (3 * q[k] - p[k] - 3 * r[k] + w[k]) * t ** 3)); }; };
  const pts = (P, m) => { const f = along(P); return Array.from({ length: m + 1 }, (_, i) => f(i / m)); };
  // The ribbon: east edge, west edge, height of the crest line. It climbs over every house and comes down between them.
  const rN = [[45, 410, 120, 470, 1.5], [95, 300, 160, 370, 7], [200, 205, 240, 270, 13.5], [330, 165, 350, 222, 18.5], [440, 170, 450, 215, 21.8], [540, 215, 540, 255, 23.6], [640, 295, 610, 315, 24], [710, 385, 670, 400, 23], [770, 490, 715, 510, 20.6], [820, 600, 738, 620, 17.4], [855, 730, 735, 740, 13.6], [870, 860, 745, 870, 11], [880, 960, 755, 970, 10], [890, 1060, 745, 1060, 10.4], [820, 1110, 728, 1140, 13], [785, 1190, 728, 1200, 16], [780, 1270, 738, 1285, 18], [800, 1350, 765, 1365, 18.6], [850, 1430, 810, 1450, 17.6], [930, 1505, 880, 1540, 14.6], [1020, 1560, 950, 1620, 11.4], [1120, 1590, 1030, 1700, 9.4]];
  const rS = [[1000, 130, 910, 200, 10.2], [1080, 220, 985, 265, 13], [1130, 310, 1060, 330, 15.6], [1148, 400, 1105, 410, 17], [1145, 490, 1108, 500, 17], [1110, 580, 1075, 575, 15.4], [1050, 665, 1010, 650, 12.8], [975, 740, 920, 715, 10], [890, 840, 825, 765, 8.4], [800, 920, 740, 810, 8], [690, 1015, 650, 865, 9], [600, 982, 560, 890, 11.4], [510, 985, 480, 920, 13.8], [430, 1015, 395, 965, 15.4], [365, 1070, 330, 1025, 16.4], [320, 1130, 275, 1100, 16.8], [290, 1200, 237, 1180, 16.4], [275, 1270, 218, 1260, 15], [275, 1340, 212, 1350, 12.6], [290, 1410, 215, 1430, 9.6], [325, 1480, 230, 1510, 6], [375, 1550, 275, 1590, 1.4]];
  const conv = (f, R) => R.map(([x, y, u, v, h]) => [...f([[x, y]])[0], ...f([[u, v]])[0], h]), RB = [...conv(n, rN), ...conv(s, rS)];
  // Spline over the point number, so a house can name the stretch of ribbon it hangs from.
  const rib_ = i => { const k = clamp(floor(i), 0, RB.length - 2), t = i - k, q = j => RB[clamp(j, 0, RB.length - 1)], [p, c, d, e] = [q(k - 1), q(k), q(k + 1), q(k + 2)]; return p.map((_, m) => .5 * (2 * c[m] + (d[m] - p[m]) * t + (2 * p[m] - 5 * c[m] + 4 * d[m] - e[m]) * t * t + (3 * c[m] - p[m] - 3 * d[m] + e[m]) * t ** 3)); };
  const edge = (i, side) => { const q = rib_(i); return side ? [q[2], q[4], q[3]] : [q[0], q[4], q[1]]; }, last = RB.length - 1;
  sheet(b, (u, v) => { const i = u * last, p = edge(i, 0), q = edge(i, 1), w = 4 * v * (1 - v); return [lerp(p[0], q[0], v), p[1] + .35 + .55 * w, lerp(p[2], q[2], v)]; }, 118, 4, (u, v) => mix(white, '#cfd5d4', .5 * abs(v - .5)), { thick: .75, underHex: '#c3c9c9' });
  // Strip of flat steel lying on a glass surface
  const strip = (p, q, side, w, hex = white) => { const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], c = [d[1] * side[2] - d[2] * side[1], d[2] * side[0] - d[0] * side[2], d[0] * side[1] - d[1] * side[0]], l = hypot(...c); if (l < .02) return; const o = c.map(v => v / l * w / 2), P = (t, k) => t.map((v, i) => v + side[i] * .1 + o[i] * k);
    b.pushQuad(WALL, P(p, -1), P(q, -1), P(q, 1), P(p, 1), hex); };
  // Glass between the ribbon (stretch i0 to i1, east or west edge) and its foot on the ground, bulging out by k
  const skin = (i0, i1, side, foot, y0, nu, nv, k) => {
    const g0 = along(foot), G = Array.from({ length: nu + 1 }, (_, i) => { const u = i / nu, t = edge(lerp(i0, i1, u), side), f = g0(u); return Array.from({ length: nv + 1 }, (_, j) => { const v = j / nv, q = lerp(v, sin(v * PI / 2), k), y = lerp(v, 1 - cos(v * PI / 2), k); return [lerp(t[0], f[0], q), lerp(max(t[1], y0 + .3), y0, y), lerp(t[2], f[1], q)]; }); });
    const sub = (p, q) => p.map((v, i) => v - q[i]), N = (i, j) => { const S = sub(G[min(nu, i + 1)][j], G[max(0, i - 1)][j]), T = sub(G[i][min(nv, j + 1)], G[i][max(0, j - 1)]), m = [T[1] * S[2] - T[2] * S[1], T[2] * S[0] - T[0] * S[2], T[0] * S[1] - T[1] * S[0]], l = hypot(...m) || 1; return m.map(v => v / l); };
    let up = 0; for (let i = 1; i < nu; i++) up += N(i, nv >> 1)[1]; const f = up < 0 ? -1 : 1, M = (i, j) => N(i, j).map(v => v * f);
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const q = [G[i][j], G[i][j + 1], G[i + 1][j + 1], G[i + 1][j]]; if (f > 0) q.reverse(); const lit = j === nv - 1 && rr() < .3, hex = mix(mix('#7d99a0', '#49655f', (j + 1) / nv), rr() < .5 ? '#8fa7ab' : '#3d555a', rr() * .3); b.pushQuad(lit ? LIT : GLASS, ...q.reverse(), hex); }
    for (let i = 0; i <= nu; i++) for (let j = 0; j < nv; j++) { if (i % 2 === 0) strip(G[i][j], G[i][j + 1], M(i, j), .24); else strip(G[i][j], G[i][j + 1], M(i, j), .1, steel); if (i < nu && j) strip(G[i][j], G[i + 1][j], M(i, j), .1, steel); }
    const r = foot.length > 2 ? pts(foot, nu) : foot; for (let i = 0; i < nu; i++) curb(r[i], r[i + 1], y0); };
  // Low wall under a glass foot, both faces and its top
  const curb = (p, q, y, h = .35, t = .45, hex = white, y1 = -10) => { const l = hypot(q[0] - p[0], q[1] - p[1]); if (l < .05) return; const o = [(q[1] - p[1]) / l * t / 2, -(q[0] - p[0]) / l * t / 2], P = (r, k, yy) => [r[0] + o[0] * k, yy, r[1] + o[1] * k];
    b.pushQuad(WALL, P(q, 1, y1), P(p, 1, y1), P(p, 1, y + h), P(q, 1, y + h), hex); b.pushQuad(WALL, P(p, -1, y1), P(q, -1, y1), P(q, -1, y + h), P(p, -1, y + h), hex); b.pushQuad(WALL, P(p, 1, y + h), P(p, -1, y + h), P(q, -1, y + h), P(q, 1, y + h), hex); };
  const wall = (P, m, y, h, t, hex) => { const Q = pts(P, m); for (let i = 0; i < m; i++) curb(Q[i], Q[i + 1], y, h, t, hex); };
  const fD = -2.4, fC = .5, fB = 1.2, fA = 0;
  // Tropical house in the north
  const Dr = n([[43, 412], [108, 283], [200, 192], [320, 138], [450, 110], [590, 105], [700, 130], [800, 200], [880, 300], [925, 420], [930, 540], [915, 650], [895, 760], [878, 870]]), Dk = n([[120, 480], [200, 500], [300, 545], [420, 620], [530, 710], [640, 800], [745, 868]]);
  skin(0, 11, 0, Dr, fD, 28, 8, .75); skin(0, 11, 1, Dk, fD, 24, 7, .25);
  // Desert and Mediterranean house, a full circle
  const Cr = n([[745, 1062], [690, 1110], [645, 1170], [615, 1250], [607, 1340], [620, 1430], [655, 1520], [710, 1600], [790, 1665], [890, 1700], [980, 1710], [1030, 1702]]), Ck = n([[892, 1064], [922, 1180], [955, 1270], [1000, 1370], [1060, 1480], [1122, 1592]]);
  skin(13, 21, 1, Cr, fC, 22, 6, .55); skin(13, 21, 0, Ck, fC, 18, 6, .25);
  // Temperate house with a round garden court on its west side
  const Br = s([[942, 28], [1010, 95], [1100, 170], [1190, 245], [1260, 330], [1305, 420], [1320, 520], [1305, 620], [1250, 720], [1160, 800], [1050, 850], [950, 862], [892, 842]]), Bk = s([[988, 268], [988, 340], [982, 420], [960, 510], [910, 620], [850, 710], [822, 763]]);
  skin(21, 30, 0, Br, fB, 22, 6, .6); skin(23, 30, 1, Bk, fB, 14, 5, .25);
  // Polar house in the south
  const Ar = s([[738, 812], [650, 850], [560, 842], [470, 838], [380, 850], [280, 885], [190, 950], [120, 1040], [85, 1140], [80, 1250], [95, 1350], [135, 1440], [190, 1510], [272, 1594]]), Ak = s([[692, 1017], [640, 1075], [560, 1170], [490, 1270], [430, 1390], [395, 1480], [377, 1552]]);
  skin(31, last, 1, Ar, fA, 26, 6, .55); skin(32, last, 0, Ak, fA, 20, 6, .25);
  // Under the ribbon between the houses: glazed links standing on the ground
  const link = (i0, i1, side, y0) => { const m = max(2, round((i1 - i0) * 3)); for (let i = 0; i < m; i++) { const p = edge(lerp(i0, i1, i / m), side), q = edge(lerp(i0, i1, (i + 1) / m), side), A = [p[0], y0, p[2]], B = [q[0], y0, q[2]], Q = [A, B, q, p]; if (!side) Q.reverse(); b.pushQuad(GLASS, ...Q, i % 2 ? '#48626a' : '#546f76'); strip(A, p, side ? [0, 0, 1] : [0, 0, -1], .2); curb([p[0], p[2]], [q[0], q[2]], y0, .3); } };
  link(11, 13, 0, -.8); link(11, 13, 1, -.8); link(21, 23, 1, .8); link(30, 32, 0, .8); link(30, 31, 1, .8);
  // Planted roofs: crescents closed by a white wall
  const green = (K1, R, y, base, t) => { const A = pts(K1, 20), B = pts(R, 20); for (let i = 0; i < 20; i++) for (let j = 0; j < 3; j++) { const P = (k, m) => { const f = m / 3; return [lerp(A[k][0], B[k][0], f), y + .5 * sin(PI * f) * sin(PI * k / 20), lerp(A[k][1], B[k][1], f)]; }, q = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], w = (q[1][0] - q[0][0]) * (q[2][2] - q[0][2]) - (q[1][2] - q[0][2]) * (q[2][0] - q[0][0]); if (w > 0) q.reverse(); b.pushQuad(WALL, ...q, mix('#68703f', '#8a7c50', .25 + .5 * rr())); }
    for (const L of [A, B]) for (let i = 0; i < 20; i++) curb(L[i], L[i + 1], y - .35, .75, L === B ? t : .35, white);
    for (let i = 0; i < 16; i++) { const k = 2 + floor(rr() * 16), f = .2 + rr() * .6; lathe(b, lerp(A[k][0], B[k][0], f), lerp(A[k][1], B[k][1], f), [[.55, y + .1], [.8, y + .8], [.1, y + 1.5]], mix('#4f5d34', '#6a7040', rr()), { sides: 5 }); } };
  const Dg = n([[62, 490], [200, 525], [330, 585], [450, 660], [560, 750], [650, 830], [712, 887]]), Dw = n([[50, 500], [55, 620], [95, 730], [160, 825], [250, 900], [350, 945], [470, 962], [590, 950], [715, 890]]);
  green(Dg, Dw, 2.6, fD, 1.8);
  const Cg = n([[897, 1064], [925, 1165], [962, 1265], [1006, 1365], [1066, 1475], [1130, 1588]]), Cw = a([[580, 385], [610, 373], [645, 371], [685, 385], [712, 415], [727, 455], [728, 490], [715, 530], [690, 560], [660, 578]]);
  green(Cg, Cw, 6.4, fC, .5);
  const Bw = s([[988, 262], [880, 290], [790, 350], [730, 430], [703, 530], [715, 630], [760, 720], [820, 772]]); wall(Bw, 22, fB, 6.2, .5, white);
  { const P = [...pts(Bw, 14), ...pts(Bk, 10).reverse().slice(1, -1)]; prism(b, P, -8, .8, conc, { roofHex: '#6f7446' }); for (const [x, y] of [[880, 480], [850, 560], [900, 400], [865, 640]]) { const [p] = s([[x, y]]); addKoreanPine(b, { x: p[0], z: p[1], y: .7, height: 5, seed: x }); } }
  // Floors
  for (const [P, y] of [[[...pts(Dr, 20), ...pts(Dk, 10).reverse()], fD], [[...pts(Cr, 16), ...pts(Ck, 10).reverse()], fC], [[...pts(Br, 16), ...pts(Bk, 10).reverse()], fB], [[...pts(Ar, 18), ...pts(Ak, 10).reverse()], fA]]) flat(b, P, y + .02, '#59654c');
  // Long lobby building in front: a terrace roof that is a ramp down to the path at both ends, dark ribbed wall along its back
  const E = a([[264, -70], [262, 0], [275, 60], [283, 120], [285, 190], [300, 250], [340, 310], [385, 365], [402, 420], [403, 490], [418, 550], [460, 585], [495, 625], [511, 670], [502, 710], [470, 750], [430, 795], [390, 845], [362, 890], [350, 950], [358, 1000], [375, 1060], [393, 1100], [420, 1160]]);
  const W = a([[235, -70], [236, 0], [250, 60], [268, 120], [275, 190], [288, 255], [311, 305], [313, 380], [320, 430], [345, 480], [372, 540], [384, 600], [376, 645], [362, 700], [350, 760], [344, 820], [340, 870], [338, 920], [343, 970], [352, 1020], [364, 1065], [378, 1105], [404, 1163]]);
  const nL = 96, LE = pts(E, nL), LW = pts(W, nL), roofY = x => lerp(lerp(-5.2, -4.4, smooth(-146, -90, x)), 2.2, smooth(-88, -22, x)) + (-7.4) * smooth(78, 134, x), floorY = -4.2, ex = 34, eh = 17;
  // The front edge of the roof is a ribbed copper coloured wave that swings up over the deep entrance; far = where it runs flat
  const wave = x => roofY(x) + 5.6 * g(x, ex, 17) + 3 * g(x, 74, 13) + 1.6 * g(x, -14, 12), hem = x => lerp(wave(x) - 1.7, floorY + 1.7 + 1.5 * cos((x - ex) / 7.5), smooth(eh - 3, eh + 6, abs(x - ex))), inDoor = x => abs(x - ex) < eh, copper = ['#c4957a', '#bd8d72', '#c99c82'];
  for (let i = 0; i < nL; i++) { const [p, q, r, t] = [LW[i], LW[i + 1], LE[i + 1], LE[i]], yp = roofY(p[0]), yq = roofY(q[0]), mid = (v, w, k) => [lerp(v[0], w[0], k), lerp(v[1], w[1], k)], c0 = mid(p, t, .22), c1 = mid(q, r, .22), H = (v, y) => [v[0], y, v[1]], tp = yp - floorY > 4.6 ? wave(p[0]) : yp, tq = yp - floorY > 4.6 ? wave(q[0]) : yq;
    b.pushQuad(WALL, H(p, tp), H(q, tq), H(c1, yq), H(c0, yp), '#c9ab94'); b.pushQuad(WALL, H(c0, yp), H(c1, yq), H(r, yq), H(t, yp), i % 6 ? '#cdb19b' : '#c3a48e');
    // back wall: bronze ribs over glass, front wall: glass under a deep white lip where the roof stands high
    curb(t, r, yp, 1, .3, '#5f4436'); const h = yp - floorY, tall = h > 4.6, l = hypot(r[0] - t[0], r[1] - t[1]) || 1, o = [(r[1] - t[1]) / l, -(r[0] - t[0]) / l];
    for (const k of [.2, .7]) { const v = mid(t, r, k), z = [v[0] - o[0] * .45, v[1] - o[1] * .45], u = [v[0] + (r[0] - t[0]) / l * .14, v[1] + (r[1] - t[1]) / l * .14], y0 = -8, f = [H([v[0] - o[0] * .16, v[1] - o[1] * .16], y0), H(z, y0), H(z, yp + .8), H([v[0] - o[0] * .16, v[1] - o[1] * .16], yp + .8)]; b.pushQuad(WALL, ...f, '#8a6a55'); b.pushQuad(WALL, ...f.reverse(), '#8a6a55'); }
    if (!tall) { curb(p, q, yp, .5, .35, '#c4957a'); continue; }
    { const lp = hypot(q[0] - p[0], q[1] - p[1]) || 1, n2 = [-(q[1] - p[1]) / lp, (q[0] - p[0]) / lp], F = (k, d) => { const v = mid(p, q, k); return [v[0] + n2[0] * d, v[1] + n2[1] * d]; }, Tk = k => wave(lerp(p[0], q[0], k)), Hk = k => hem(lerp(p[0], q[0], k));
      b.pushQuad(WALL, H(F(0, .5), Hk(0)), H(F(1, .5), Hk(1)), H(F(1, .5), Tk(1) + .25), H(F(0, .5), Tk(0) + .25), copper[i % 3]); b.pushQuad(WALL, H(F(0, .5), Tk(0) + .25), H(F(1, .5), Tk(1) + .25), H(q, tq), H(p, tp), '#d3ab93');
      for (const k of [.12, .37, .62, .87]) b.pushQuad(WALL, H(F(k - .025, .54), Hk(k)), H(F(k + .025, .54), Hk(k)), H(F(k + .025, .54), Tk(k) + .2), H(F(k - .025, .54), Tk(k) + .2), '#94674f');
      if (inDoor((p[0] + q[0]) / 2)) { // recess: slatted soffit sloping back to the doors, paving, glass wall behind
        for (let m = 0; m < 4; m++) { const A = k => lerp(F(0, .5)[0], c0[0], k), y0 = k => lerp(Hk(0), yp - .35, k), y1 = k => lerp(Hk(1), yq - .35, k), P = k => [A(k), lerp(F(0, .5)[1], c0[1], k)], Q = k => [lerp(F(1, .5)[0], c1[0], k), lerp(F(1, .5)[1], c1[1], k)], u = m / 4, v = (m + 1) / 4; b.pushQuad(WALL, H(P(v), y0(v)), H(Q(v), y1(v)), H(Q(u), y1(u)), H(P(u), y0(u)), i % 2 ? '#c69a72' : '#b98c65'); }
        b.pushQuad(WALL, H(p, floorY + .04), H(q, floorY + .04), H(c1, floorY + .04), H(c0, floorY + .04), '#aaa79f'); const w = [c0[0], c0[1] + .1], w1 = [c1[0], c1[1] + .1];
        b.pushQuad(i % 2 ? LIT : GLASS, H(w, floorY), H(w1, floorY), H(w1, floorY + 4), H(w, floorY + 4), i % 2 ? '#5f7f85' : '#4b666c'); b.pushQuad(WALL, H(w, floorY + 4), H(w1, floorY + 4), H(w1, yq - .3), H(w, yp - .3), '#7d5a44');
        b.pushQuad(WALL, H([w[0] - .07, w[1] + .05], floorY), H([w[0] + .07, w[1] + .05], floorY), H([w[0] + .07, w[1] + .05], floorY + 4), H([w[0] - .07, w[1] + .05], floorY + 4), '#d5d9da');
      } else { b.pushQuad(i % 3 === 1 ? LIT : GLASS, H(F(0, .1), -8), H(F(1, .1), -8), H(F(1, .1), Hk(1) + .1), H(F(0, .1), Hk(0) + .1), i % 2 ? '#4f7276' : '#5c8286'); for (const k of [0, .5]) b.pushQuad(WALL, H(F(k - .02, .16), floorY - 1), H(F(k + .02, .16), floorY - 1), H(F(k + .02, .16), Hk(k)), H(F(k - .02, .16), Hk(k)), '#8fa7a8'); }
      // cheeks of the recess
      for (const [v, c, s] of [[p, c0, 1], [q, c1, -1]]) if (inDoor((p[0] + q[0]) / 2) && !inDoor((p[0] + q[0]) / 2 - s * abs(q[0] - p[0]))) { const Q = [H(v, -8), H(c, -8), H(c, yp), H(v, hem(v[0]) + .3)]; b.pushQuad(WALL, ...(s > 0 ? Q : Q.reverse()), '#a5785d'); }
    }
  }
  // Eight rows of dark skylights
  for (let i = 0; i < 8; i++) { const P = s([[218 - i * 12.3, 320 + i * 33], [405 - i * 12.3, 328 + i * 33], [401 - i * 12.3, 352 + i * 33], [212 - i * 12.3, 344 + i * 33]]); prism(b, outward(P), 2, 2.75, '#4b4f52', { roofHex: '#3d474c' }); }
  // Slanting silver columns under the canopy, forecourt paving
  { const near = x => LW.reduce((m, v) => (abs(v[0] - x) < abs(m[0] - x) ? v : m)), P = [-11, -6, 6, 11].map(d => near(ex + d)); P.forEach((v, i) => { const k = i < 2 ? -1 : 1; tube(b, [[v[0], floorY - 1, v[1] - 2.2], [v[0] + k * 1.6, hem(v[0] + k * 1.6) + .2, v[1] - .4]], .22, '#c5cbcd', { sides: 8 }); });
    const z0 = near(ex)[1]; prism(b, rect(ex - 15, ex + 15, z0 - 2, z0 + 9), -9, floorY, conc, { roofHex: '#aaa79f' }); }
  // White footbridges from the terrace to the houses
  for (const [p, q] of [[[410, 524], [483, 492]], [[513, 671], [578, 677]], [[430, 822], [441, 842]]]) { const [A, B] = a([p, q]), y0 = 2.2, y1 = 2.6; addStrut(b, [A[0], y0 - .1, A[1]], [B[0], y1 - .1, B[1]], .95, white); for (const k of [-1, 1]) { const l = hypot(B[0] - A[0], B[1] - A[1]), o = [-(B[1] - A[1]) / l * k * .85, (B[0] - A[0]) / l * k * .85]; addStrut(b, [A[0] + o[0], y0 + 1.7, A[1] + o[1]], [B[0] + o[0], y1 + 1.7, B[1] + o[1]], .05, steel); } }
  const cp = (P, h, m = 14) => ({ pts: pts(P, m).flat().map(v => round(v * 10) / 10), h }), body = (R0, K0, h) => ({ pts: [...pts(R0, 14), ...pts(K0, 6).reverse().slice(1, -1)].flat().map(v => round(v * 10) / 10), h });
  const lob = [...LE.filter((_, i) => i % 5 === 0 && LE[i][0] > -45 && LE[i][0] < 88), ...LW.map((v, i) => (abs(v[0] - ex) < eh ? [lerp(v[0], LE[i][0], .22), lerp(v[1], LE[i][1], .22)] : v)).filter((_, i) => i % 5 === 0 && LW[i][0] > -45 && LW[i][0] < 88).reverse()];
  await finishSite(b, { id: 'eco-seocheon-ecorium', lines: true, name: '서천 국립생태원 에코리움', en: 'National Institute of Ecology Ecorium, Seocheon', gu: '충남 서천군', enGu: 'Seocheon, Chungnam',
    ...ECO, ry: -PI / 2, near: 2600, night: .8, footprint: ECOFP,
    coll: [body(Dr, Dk, 22), body(Dw, Dg, 3), body(Cr, Cw, 14), body(Br, Bk, 14), body(Ar, Ak, 13), { pts: pts(Bw, 8).flat().map(v => round(v * 10) / 10), h: 7 }, { pts: lob.flat().map(v => round(v * 10) / 10), h: 2.2 }],
    notes: NOTE.ecorium });
};
const ECO = (() => { const [X, Z] = latLonToXZ(36.037, 126.7201), [lat, lon] = xzToLatLon(X, Z - 30); return { lat, lon }; })();
const ECOFP = [[-147, 77], [-147, 66], [-95, 60], [-103, 40], [-115, 20], [-115, -5], [-104, -16], [-80, -21], [-52, -9], [-44, -22], [-40, -34], [-22, -44], [0, -44], [12, -35], [20, -44], [42, -57], [62, -52], [72, -30], [78, -8], [90, -7], [108, 8], [128, 26], [144, 30], [145, 36], [110, 50], [85, 53], [60, 55], [40, 55], [15, 42], [-20, 56], [-60, 59], [-90, 72]];

const NOTE = {
  ecorium: 'Own hand-made model of the Ecorium greenhouses. Position, outlines and the course of the white ribbon compared with satellite imagery: one S shaped white steel band over four glasshouses, planted crescent roofs on two of them, a round open garden court, and the long lobby terrace with its skylights and end ramps. Documented: climate zones from tropical to polar on a linear podium, steel arches along the ridge of every house, sloped curtain walls (https://e-architect.com/korea/ecorium-national-ecological-institute). Estimated: all heights (crests 17 to 24 m above the pivot), bulge of the glass, pane pattern, wall of the garden court, facades of the lobby away from the entrance. Fronts compared with public photographs, which confirm the ribbed copper coloured front of the lobby swinging up as a wave over a deep entrance, its slatted timber soffit, slanting silver columns, the green glass below the wave and the white arch with its glass dome behind; the exact heights and curve of that wave are read by eye.',
  westgate: 'Own hand-made model. Documented: only the stonework of the west gate stands, no gatehouse (https://m.seoul.co.kr/news/2026/02/26/20260226025001). Front compared with a public photograph, which confirms the arch of brownish dressed stone, a block of pale coursed granite beside it that stands a little higher than the wall, dark flat rubble in the rest of the wall and stone steps up the grass slope. Position and heading compared with satellite imagery: the break in the restored wall above the parking lot, where the curved ramp arrives. Estimated: that this break is the gate, wall height and length, arch 3 m wide and 3.25 m high, length of the dressed block, stone pattern. The slope, its lower retaining wall and the rope fence are not part of the model.',
  myeongjae: 'Own hand-made model of the 18th century scholar house. Position, outlines and roofs compared with satellite imagery: inner house of deep wings round a small court, gate wing, separate men\'s hall (sarangchae) joined to it at the corner, store house on the west, shrine in its own walled lawn, two sheds, five rows of jars beside the house and the fan of eleven jar terraces to the east. Front of the gate wing compared with a public photograph, which confirms the gate one bay in from the west end, the terrace of coursed stone with steps and a flagged path, clay plaster over pebbles and tile courses beside the gate, whitewashed bays to the east, the screen wall inside and white tile ends. Estimated: other bays, heights, doors, number and size of the jars, walls and trees. The buildings of the farm to the west and the pond are not part of the model.',
  cheonjang: 'Own hand-made model at full length. Documented: 207 m long, 1.5 m wide, 2009, place 36.4146, 126.9161, position, heading and the 161 m between the two supports compared with satellite imagery (the published length includes the ends). 16 m pylon shaped after goji berries and red chilli peppers (https://www.ktriptips.com/kor/tourspot/1937712), visitors walk through the pepper tower to reach the bridge (https://lib.cheongyang.go.kr/eng/sub02_01_03.do). Front compared with a public photograph, which confirms two upright red peppers grown together with a pointed opening for the walkway, green caps and curled stems, a brown plank deck, blue posts with red caps, rope rails and dark main cables on rope hangers. Estimated: which end carries the pepper pylon, far pylon, name board, cables, landings, deck height (the elevation data under the lake is sloping). The dragon and tiger statues on the far bank are left out.',
  yeongbo: 'Own hand-made model. Documented: pavilion on the hill above Ocheon harbour, rebuilt in 2015 (https://m.seoul.co.kr/news/2026/02/26/20260226025001), fortress place (https://www.ktriptips.com/kor/tourspot/125923). Position, heading and roof size (about 17.8 x 13.8 m) compared with satellite imagery, as are the paved yard and the course of the restored fortress wall along the bluff. Estimated: 6 by 4 bays read from that size, heights, floor, railing, painted colours, brackets, name board. The heading of the front to the harbour is an estimate. Wall height is an estimate.',
  tapjeong: 'Own hand-made model at full length. Fronts compared with a public photograph, which confirms two slim A shaped pylons on paired concrete columns in the water, well inside the shores (about 190 m either side of the middle, read from the perspective), cables that also carry the outer spans, and one platform with a canopy on its own two piers in mid lake. Documented: 600 m lake footbridge, midpoint 36.1817, 127.1589, media facade lights (https://www.ktriptips.com/kor/tourspot/2714510), glass floor parts (https://www.telltrip.com/domestic-travel/nonsan-tapjeongho-suspension-bridge/). The heading joins the mapped north shore road at Sinpung-ri and the tip of the south peninsula, 600 m apart on either side of that midpoint. Estimated: pylon height 46.5 m, 2.2 m width, size and canopy of the platform, cable sag, landings. The south landing agrees with the headland in satellite imagery; the imagery is older than the bridge, so the line itself stays an estimate. The short deck on piers from the north landing to the slope below the road is an estimate; the path from there to the road is not part of the model.',
  buddha: 'Own hand-made model of the national treasure statue. Documented (https://encykorea.aks.ac.kr/Article/E0005026): body of stacked stones, 17.8 to 18.2 m tall, crown 8 cheok, canopies 11 and 6.5 cheok wide, ears about 9 cheok, thick lips, double chin, hair over the ears, large hands that probably held a lotus. Front compared with a public photograph, which confirms the long pale face with narrow dark eyes under a braided band of hair, the tall rough crown narrowing upwards, two thin wide canopies with metal buds and bells on the corners, square shoulders, the raised and the lower hand and the thin metal stem; the canopies follow its proportions and are a little wider than the documented cheok. Place and heading compared with satellite imagery: west end of the temple yard, on the line of the paved terrace, stone lantern, pagoda and hall. Estimated: exact foot (its shadow is seen, not the foot), fall of the folds, the exact sizes of face and hands, plinth, rail, offering table and the simplified five storey pagoda.',
};

for (const [id, f] of Object.entries(sites)) if (!only.length || only.includes(id)) await f();
