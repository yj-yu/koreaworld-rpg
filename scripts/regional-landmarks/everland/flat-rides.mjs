// Fixed parts of the four big flat rides: Hurricane, Let's Twist, Championship Rodeo and the twin ships of Columbus Adventure.
// Everything that moves is in movers.mjs. Both read the sizes below.
import { PI, sin, cos, hypot, LIT, builder, levelled, bar, box, prism, lathe } from './kit.mjs';
import { place, circle } from './plan.mjs';

const lampRow = (b, p, q, n, hex = '#ffe0a0', r = .12) => { for (let i = 0; i < n; i++) { const t = (i + .5) / n, c = p.map((v, k) => v + (q[k] - v) * t); bar(b, [c[0], c[1] - r, c[2]], [c[0], c[1] + r, c[2]], r, hex, { bucket: LIT, caps: true }); } };
const disc = (b, r, y0, y1, hex, top, n = 28) => { prism(b, circle(r, n), y0, y1, hex, { roofHex: top }); };
const fence = (b, P, y, hex = '#d9d3c4') => { for (let i = 0; i < P.length; i++) { const a = P[i], c = P[(i + 1) % P.length], n = Math.max(1, Math.round(hypot(c[0] - a[0], c[1] - a[1]) / 2)); for (const h of [.55, 1.05]) bar(b, [a[0], y + h, a[1]], [c[0], y + h, c[1]], .035, hex); for (let k = 0; k < n; k++) { const x = a[0] + (c[0] - a[0]) * k / n, z = a[1] + (c[1] - a[1]) * k / n; bar(b, [x, y - .3, z], [x, y + 1.1, z], .04, hex); } } };
const booth = (b, x, z, y, hex, roof) => { box(b, x - 1.3, x + 1.3, y - 1.4, y + 2.5, z - 1.1, z + 1.1, hex); box(b, x - 1.7, x + 1.7, y + 2.5, y + 2.75, z - 1.5, z + 1.5, roof); b.pushQuad(LIT, [x - .9, y + 1, z + 1.12], [x + .9, y + 1, z + 1.12], [x + .9, y + 2.1, z + 1.12], [x - .9, y + 2.1, z + 1.12], '#e9cf96'); };

// ---- Hurricane: pendulum of 1996 with 40 seats, 19 m to the top of its swing ----
export const HURRICANE = { hub: 13.4, arm: 10.9, axis: [.97, -.243], half: 6.6 };
export const hurricane = {
  build() {
    const b = builder(1996), { hub, axis: [ax, az], half } = HURRICANE, P = (u, y, w) => [ax * u - az * w, y, az * u + ax * w];
    const Q = (u0, u1, w0, w1) => [[u0, w0], [u1, w0], [u1, w1], [u0, w1]].map(([u, w]) => { const p = P(u, 0, w); return [p[0], p[2]]; });
    prism(b, circle(17, 20), -4, .12, '#6d6a66', { roofHex: '#7d7a75' }); disc(b, 7.4, 0, .55, '#4b4d52', '#5b5e63');
    for (const s of [-1, 1]) {
      for (const w of [-8.6, 8.6]) { bar(b, P(s * (half + 1.2), -.6, w), P(s * half, hub + .4, w * .05), .52, '#e9e7e0', { r2: .4 }); prism(b, Q(s * (half + 1.2) - 1.1, s * (half + 1.2) + 1.1, w - 1.1, w + 1.1), -3, .5, '#8d8a84'); }
      for (const t of [.3, .56]) bar(b, P(s * (half + 1.2 - 1.2 * t), hub * t, -8.6 * (1 - t * .95)), P(s * (half + 1.2 - 1.2 * t), hub * t, 8.6 * (1 - t * .95)), .24, '#d9d6cc');
      bar(b, P(s * (half + .8), hub, 0), P(s * (half - .8), hub, 0), 1, '#394a6b', { caps: true });
      for (const w of [-1, 1]) lampRow(b, P(s * (half + 1.5), 1.4, w * 7.6), P(s * (half + .5), hub - 1, w * 1), 11);
    }
    // The long pale gantries of the satellite picture: a walkway behind and one beside the ride.
    for (const [p, q] of [[[-19, -14], [-8.6, 6]], [[-13, -8.4], [10, -13.6]]]) { const l = hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(l / 2.2), y = 4.6; for (const o of [-1, 1]) { const nx = -(q[1] - p[1]) / l * o, nz = (q[0] - p[0]) / l * o; bar(b, [p[0] + nx, y, p[1] + nz], [q[0] + nx, y, q[1] + nz], .14, '#efede6', { r2: .2 }); for (let i = 0; i <= n; i++) { const x = p[0] + (q[0] - p[0]) * i / n, z = p[1] + (q[1] - p[1]) * i / n; if (o > 0) bar(b, [x - nx, y, z - nz], [x + nx, y, z + nz], .09, '#dcd9d0'); if (i % 3 === 0) bar(b, [x + nx, -1, z + nz], [x + nx, y, z + nz], .13, '#c9c6be'); } } }
    fence(b, circle(15.6, 18), .12); booth(b, 12.4, 12, .12, '#394a6b', '#e9e7e0');
    return b;
  },
  site: () => { const at = place(244.5, 202); return { id: 'everland-hurricane', name: '에버랜드 허리케인', en: 'Everland Hurricane', ...at, lines: true, footprint: circle(18.4, 14), pads: levelled(at.lat, at.lon, circle(22)), coll: [{ pts: circle(7.4, 10), h: 2 }, [11.1, 13.7, 10.9, 13.1, 2.6]],
    notes: 'Original procedural model by scripts/regional-landmarks/everland/flat-rides.mjs, moving parts by movers.mjs in the same folder. Frisbee of 1996 for 40 riders as listed at https://coasterpedia.net/wiki/Hurricane_(Everland), 19 m high at https://www.ivisitkorea.com/everland-popular-rides-how-to-use-smart-queue/. Place: OpenStreetMap (ODbL) ways 614543484 and 1216937085, whose round pit under pale gantries in the satellite picture (Esri World Imagery, viewed only) fits this ride; the map gives no name. Estimates: pendulum length, supports, direction of the swing, colours, gantries and lights. No logos or lettering.' }; },
};

// ---- Let's Twist: Top Scan of 2008, 30 seats on a star of six arms at the end of a tilted boom ----
export const TWIST = { hub: 10.6, tilt: .86, boom: 6, face: [.35, .94], star: 4.1 };
export const twist = {
  build() {
    const b = builder(2008), { hub, tilt, face: [fx, fz] } = TWIST, g = '#c08a4e';
    prism(b, [[-11, -4], [-6, -10.4], [4, -10.8], [10.6, -8], [12, 1], [9, 11], [2, 12], [-9.6, 7]], -5, .15, '#a99d8b', { roofHex: '#c6b79c' }); disc(b, 7.6, 0, .9, '#5b4a3c', '#6e5a48');
    // Trunk with a leaning head that carries the boom.
    lathe(b, 0, 0, [[2.6, .9], [1.9, 2], [1.2, 5], [1.05, hub - 2]], ['#8f3f2f', '#a94c38', g], { sides: 12 });
    const h = [sin(tilt) * fx * .9, hub, sin(tilt) * fz * .9]; bar(b, [0, hub - 2.4, 0], h, .95, '#8f3f2f', { caps: true });
    for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI; bar(b, [4.6 * cos(a), .8, 4.6 * sin(a)], [1 * cos(a), 5.4, 1 * sin(a)], .2, '#6b3226'); }
    for (let i = 0; i < 20; i++) { const a = i / 20 * 2 * PI; bar(b, [7.4 * cos(a), .95, 7.4 * sin(a)], [7.4 * cos(a), 1.2, 7.4 * sin(a)], .13, '#ffd98a', { bucket: LIT, caps: true }); }
    // Boards of the platform on their beams, and steps at the way in.
    for (let i = 0; i < 24; i++) { const a = (i + .5) / 24 * 2 * PI; bar(b, [2.7 * cos(a), .93, 2.7 * sin(a)], [7.5 * cos(a), .93, 7.5 * sin(a)], .11, i % 2 ? '#7d6652' : '#4c3d31', { caps: true }); }
    for (let k = 0; k < 3; k++) box(b, 5.2 + k * .5, 8.6 + k * .5 - 1, .15, .8 - k * .22, 5.4, 7.2, '#b9a88c');
    // Painted rock wall behind, blue on one side as in the picture.
    for (let i = 0; i < 9; i++) { const t = i / 8, x = -10.4 + 7 * t, z = -3 - 7 * t, r = 1.5 + b.rng(), y = 2.6 + b.rng() * 2.4; lathe(b, x, z, [[r * 1.2, -2], [r, y * .5], [r * .4, y]], [i < 5 ? '#8fb3bd' : '#b98d62', i < 5 ? '#a9c8cf' : '#caa27a'], { sides: 6, smooth: false }); }
    fence(b, circle(10, 16, .4, .6), .15); booth(b, 8.6, 8, .15, '#8f3f2f', '#e6d3ae');
    return b;
  },
  site: () => { const at = place(-31, 54.5); return { id: 'everland-lets-twist', name: '에버랜드 렛츠 트위스트', en: "Everland Let's Twist", ...at, footprint: [[-11.4, -4], [-6, -10.8], [4, -11.2], [11, -8.4], [12.6, 1], [9.4, 11.6], [2, 12.6], [-10, 7.6]], pads: levelled(at.lat, at.lon, circle(11)), coll: [{ pts: circle(3, 8), h: 6 }, [7.3, 9.9, 6.9, 9.1, 2.6]],
    notes: "Original procedural model by scripts/regional-landmarks/everland/flat-rides.mjs, moving parts by movers.mjs in the same folder. Top Scan for 30 riders, open since 2008, as listed at https://coasterpedia.net/wiki/Let's_Twist. Place and outline: OpenStreetMap (ODbL) way 614535260; the satellite picture (Esri World Imagery, viewed only) shows a star of seat arms on a sand coloured deck beside a pale blue wall there. The map gives no name. Estimates: height of the hub, tilt and length of the boom, seats, colours and lights. No logos or lettering." }; },
};

// ---- Championship Rodeo: break dance of 1991 for 48 riders under a round roof ----
export const RODEO = { floor: .9, hub: 6.1, car: 2.75, r: 10 };
export const rodeo = {
  build() {
    const b = builder(1991), R = 14.6; prism(b, circle(R, 24), -4, .3, '#8d8478', { roofHex: '#9d9384' }); disc(b, 10.6, .3, RODEO.floor - .22, '#54463a', '#3f4248');
    for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * 2 * PI; bar(b, [13.6 * cos(a), -.5, 13.6 * sin(a)], [13.6 * cos(a), 6.4, 13.6 * sin(a)], .2, '#6d4a36'); bar(b, [13.6 * cos(a), 5, 13.6 * sin(a)], [11.6 * cos(a), 6.9, 11.6 * sin(a)], .12, '#6d4a36'); }
    lathe(b, 0, 0, [[R + .4, 6.2], [R + .4, 6.9], [R - .6, 7.1]], ['#f1eee6', '#e4dfd2'], { sides: 36, smooth: false });
    lathe(b, 0, 0, [[R - .5, 7.05], [7, 9.4], [2, 11]], (_, i) => (i % 3 ? '#7d4a3e' : '#6c3e34'), { sides: 36, smooth: false }); lathe(b, 0, 0, [[2, 10.9], [2, 12], [1.2, 12.4], [0, 13.2]], ['#efe9da', '#8f3f2f', '#a94c38'], { sides: 14, smooth: false });
    lathe(b, 0, 0, [[2, 10.8], [7, 9.2], [R + .3, 6.3]], '#cbbfa9', { sides: 24 });
    for (let i = 0; i < 36; i++) { const a = i / 36 * 2 * PI; bar(b, [(R + .45) * cos(a), 6.2, (R + .45) * sin(a)], [(R + .45) * cos(a), 6.5, (R + .45) * sin(a)], .13, i % 2 ? '#ffd071' : '#ff9f6b', { bucket: LIT, caps: true }); }
    fence(b, circle(12.4, 20), .3, '#b98d5c'); booth(b, 11, 15.2, .3, '#7d4a3e', '#e4dfd2');
    return b;
  },
  site: () => { const at = place(-48, -108); return { id: 'everland-rodeo', name: '에버랜드 챔피언쉽 로데오', en: 'Everland Championship Rodeo', ...at, footprint: circle(16.4, 16), pads: levelled(at.lat, at.lon, circle(20)), coll: [{ pts: circle(2, 8), h: 3 }, [9.7, 12.3, 14.1, 16.3, 2.8]],
    notes: 'Original procedural model by scripts/regional-landmarks/everland/flat-rides.mjs, moving parts by movers.mjs in the same folder. Break dance for 48 riders with its position from https://coasterpedia.net/wiki/Championship_Rodeo, which falls on a round red brown roof with a white rim in the satellite picture (Esri World Imagery, viewed only). Estimates: heights, posts, cars, colours below the roof and lights. No logos or lettering.' }; },
};

// ---- Columbus Adventure: two ships side by side, 33 m high with their masts, swinging up to 75 degrees ----
export const SHIPS = { hub: 17, dir: [.53, .848], at: [[8, -8.6], [-3.4, -1.4]], half: 6.6 };
export const ships = {
  build() {
    const b = builder(1998), { hub, dir: [dx, dz] } = SHIPS, n = [dz, -dx], C = [2.3, -5], P = (u, y, w) => [C[0] + dx * u + n[0] * w, y, C[1] + dz * u + n[1] * w];
    const deck = [[-20, -7], [-15, -20], [-2, -28], [5, -27], [24, 3], [18, 9], [-4, 20.5], [-10, 12]]; prism(b, deck, -6, .2, '#a59a89', { roofHex: '#b9ad99' });
    for (const w of [-13.4, 0, 13.4]) {
      for (const s of [-1, 1]) { bar(b, P(s * 12.4, -1, w), P(s * .5, hub + .6, w), .5, '#5d4a3a', { r2: .4 }); lampRow(b, P(s * 11.2, 2, w), P(s * 1.4, hub - 1, w), 9); }
      for (const t of [.28, .55, .78]) bar(b, P(-12.4 * (1 - t), hub * t, w), P(12.4 * (1 - t), hub * t, w), .2, '#6f5a47');
      lathe(b, P(0, 0, w)[0], P(0, 0, w)[2], [[.9, hub - .6], [1.2, hub], [.9, hub + .9], [.1, hub + 2.4]], ['#c9a24c', '#8f3f2f', '#c9a24c'], { sides: 8 });
    }
    bar(b, P(0, hub, -13.8), P(0, hub, 13.8), .36, '#8b8f93', { caps: true });
    // Boarding steps on both sides, ropes and barrels on the quay, the curved ramp of the queue.
    for (const w of [-6.7, 6.7]) for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const p = [[-6, 3.4 + k * .8], [6, 3.4 + k * .8], [6, 4.2 + k * .8], [-6, 4.2 + k * .8]].map(([u, v]) => { const q = P(u, 0, w + s * v * .98); return [q[0], q[2]]; }); if (Math.abs(w + s * (4.2 + k * .8)) < 13 && Math.abs(w + s * (4.2 + k * .8)) > .6) prism(b, p, -.4, .2 + (4 - k) * .36, '#8a6a4c'); }
    for (let i = 0; i < 12; i++) { const a = b.rng() * 5 - 17, z = -16 + b.rng() * 6; lathe(b, a, z, [[.34, .2], [.46, .7], [.34, 1.2], [0, 1.2]], ['#7b5638', '#8d6543', '#6a4a30'], { sides: 8 }); }
    const S = [[-18, 2], [-20.5, 7], [-17, 11.4], [-11.6, 12.6], [-9, 16], [-11.4, 20.6], [-15, 22.4]]; for (let i = 0; i + 1 < S.length; i++) { const p = S[i], q = S[i + 1], l = hypot(q[0] - p[0], q[1] - p[1]), x = -(q[1] - p[1]) / l * 1.6, z = (q[0] - p[0]) / l * 1.6; prism(b, [[p[0] - x, p[1] - z], [q[0] - x, q[1] - z], [q[0] + x, q[1] + z], [p[0] + x, p[1] + z]], -6, .24, '#b5695a'); }
    booth(b, 11.4, 15, .2, '#6f5a47', '#c96a4e'); fence(b, deck.slice(3, 8).concat(deck.slice(0, 1)).slice(0, 5), .2);
    return b;
  },
  site: () => { const at = place(-178, -148), { dir: [dx, dz] } = SHIPS; return { id: 'everland-columbus', name: '에버랜드 콜럼버스 대탐험', en: 'Everland Columbus Adventure', ...at, lines: true, footprint: [[-22, -7], [-16, -21.6], [-2, -30], [6, -29], [26, 3], [19, 11], [-3, 22], [-14, 25], [-22.6, 9]], pads: levelled(at.lat, at.lon, [[-24, -8], [-16, -24], [6, -31], [28, 4], [-4, 25], [-22, 14]]), coll: [[10.1, 12.7, 13.9, 16.1, 2.6]],
    notes: 'Original procedural model by scripts/regional-landmarks/everland/flat-rides.mjs, moving parts by movers.mjs in the same folder. Two ships of 1998, height 33 m, 120 riders each: https://coasterpedia.net/wiki/Columbus_Adventure_(Everland); swing up to 75 degrees: https://coaster.cloud/en/attractions/f13e76a2-columbus-adventure. The three trestles, their direction, the red quay and the winding ramp follow the satellite picture (Esri World Imagery, viewed only). Estimates: height of the axle, hulls, masts, rows of seats drawn, colours and lights. No logos or lettering.' }; },
};
