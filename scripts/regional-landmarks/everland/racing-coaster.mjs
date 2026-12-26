// Junior coaster of Aesop's Village (2005): one winding circuit that the train takes forwards and then backwards.
import { PI, LIT, builder, groundOf, smooth, frames, banked, steelTrack, posts, bar, gabled, lathe } from './kit.mjs';
import { place } from './plan.mjs';

const at = place(-50, -75), g = groundOf(at.lat, at.lon);
export const STEP = 1.2;
const K = [[-20, 13, 1.9], [-20, 4, 1.9], [-19.4, -4.6, 2.5], [-15.4, -9.6, 3.7], [-6, -6.8, 5.8], [6, -3.4, 7.8], [15, -1, 9.2], [20.2, 1.8, 9.4], [20.4, 6.2, 8.6], [15, 8.4, 7.2], [6, 6, 6.2], [-3, 2, 6], [-10.4, 1, 6.2], [-14.4, 5.6, 5.8], [-11.8, 11, 5], [-4, 12.4, 4], [4, 12, 3.4], [7.4, 14.2, 3], [4.4, 17.2, 2.7], [-4, 20.6, 2.4], [-13, 23.6, 2.1], [-18.6, 21.4, 2]];
export function route() {
  const P = smooth(K.map(([x, z, y]) => [x, g(x, z) > y - 1 ? g(x, z) + 1 : y, z]), STEP, true);
  return { P, ups: banked(P, { lean: 5, most: .6 }) };
}
export const racing = {
  build() {
    const b = builder(2005), { P, ups } = route(), F = frames(P, ups);
    steelTrack(b, F, { gauge: .9, rail: .07, spine: .15, drop: .34, hex: '#4f9a63', spineHex: '#3f8453', tieEvery: 1 });
    posts(b, P, g, { gap: 4.4, r: .12, hex: '#efe6cf', drop: .35, spread: 1, skip: (x, y, z) => x < -17 && z > -3 && z < 16 });
    gabled(b, -20, 6, 16, 8, .6, 4.4, { turn: PI / 2, roofHex: '#c96a4e', wallHex: '#f0dfb8', rise: 2.4, skirt: 7, door: false, open: true });
    // Hedges, toadstools and flower beds between the bends.
    for (let i = 0; i < 26; i++) { const x = -14 + b.rng() * 32, z = -4 + b.rng() * 20, y = g(x, z); if (x * .55 + z > 17 || P.some(p => Math.hypot(p[0] - x, p[2] - z) < 1.7 && p[1] < y + 3)) continue; const r = .6 + b.rng() * .7; if (i % 4) lathe(b, x, z, [[r * .8, y - .5], [r, y + r * .6], [.1, y + r * 1.3]], ['#5f8f45', '#76a552'], { sides: 7 }); else { lathe(b, x, z, [[.18, y - .5], [.22, y + 1.1]], '#f4ead2', { sides: 7 }); lathe(b, x, z, [[.95, y + 1], [.8, y + 1.45], [.05, y + 1.8]], '#cf4b3c', { sides: 10 }); } }
    for (let i = 0; i < F.length; i += 6) if (P[i][1] > 3) bar(b, F[i].at(.7, .1), F[i].at(.7, .34), .1, '#ffe2a0', { bucket: LIT, caps: true });
    return b;
  },
  site: () => ({ id: 'everland-racing-coaster', name: '에버랜드 레이싱 코스터', en: 'Everland Racing Coaster', ...at, lines: true, footprint: [[-26, 24], [-26, -10], [-16, -14.6], [8, -8.4], [24.4, -2], [24.6, 8.4], [10, 19], [-14, 28]], coll: [[-24.2, -15.8, -2, 14, 5]],
    notes: "Original procedural model by scripts/regional-landmarks/everland/racing-coaster.mjs, train by movers.mjs in the same folder. Outline and station: OpenStreetMap (ODbL) ways 614535279 and 614535280. Steel junior coaster of 2005, the first in the country to run backwards, 1030 ft for a whole ride: https://en.wikipedia.org/wiki/Herky_and_Timmy%27s_Racing_Coaster. Trees hide most of the track in the satellite picture (Esri World Imagery, viewed only), so the layout inside the outline, all heights, colours and planting are estimates; one circuit is half of the published length. No characters, logos or lettering." }),
};
