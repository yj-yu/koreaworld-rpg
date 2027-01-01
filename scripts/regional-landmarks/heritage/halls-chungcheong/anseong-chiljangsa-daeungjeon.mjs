// Daeungjeon of Chiljangsa in Anseong: bare weathered timber, raw plank gables, and stonework far older than the hall.
// Run: node scripts/regional-landmarks/heritage/halls-chungcheong/anseong-chiljangsa-daeungjeon.mjs
import { finishSite } from '../../../lib/modern-kit.mjs';
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { signboard, pillarBoard } from './parts-doors.mjs';
import { BARE, timberHall } from './parts-hall.mjs';
import { SOURCE, groundOf, terrace, block, flight, bannerPosts, shrub } from './parts-yard.mjs';

const { sin, cos, PI } = Math;
const lat = 37.026584, lon = 127.397541, ry = PI - 1.8899, G = groundOf(lat, lon, ry), k = new Kit({ seed: 53 });
// The slope rises steeply behind, so the body stands .9 m in front of the middle of the outline.
const Y = 1.05, z0 = .9, p = { ...BARE };
// The front columns are turned. The others are crooked logs of uneven girth, only roughly dressed.
const log = (x, z, t) => { if (z > 3) return [0, 0, 1.05 - .1 * t]; const s = x * 2.3 + z * 1.1; return [sin(t * PI) * .13 * sin(s), sin(t * PI) * .12 * cos(s), 1.05 + .16 * sin(s * 2.1) - .22 * t]; };
const front = { t: 'door', leaves: 4, lattice: 'slat', foot: .2, head: .1, swing: 1.6 }, white = { t: 'wall', rails: [.42], posts: [0] }, sideDoor = { t: 'door', leaves: 1, lattice: 'slat', foot: .24 };
const hall = timberHall(k.at(0, z0, 0, Y), {
  bx: [3.25, 3.6, 3.25], bz: [1.75, 3.1, 1.75], colH: 2.95, over: [1.75, 2.1], rise: 3.35, r: .22, p, bend: log, lift: .3,
  set: { steps: 2, out: .31, h: .29, tongues: ['up', 'bud', 'up'], half: .42 }, between: { s: [2, 2, 2], n: [2, 2, 2] },
  faces: { s: [{ ...front, open: [2] }, { ...front, open: [1, 3], swing: 2.2 }, { ...front, open: [1] }], n: [white, { ...front, leaves: 2 }, white], w: [white, white, sideDoor], e: [sideDoor, white, white] },
});
const f = k.at(0, z0, 0, Y);
signboard(f, hall.y1 + .2, hall.Z + .85, 2.35, .86, { bg: '#9a8d79', ink: '#e9e3d5', rim: '#7e5a45', lean: .24 });
for (const x of [-5.05, -1.8, 1.8, 5.05]) { pillarBoard(f, x, .5, 2.5, hall.Z + .28, { bg: '#4d3f34', ink: '#c9bda6', n: 6 }); f.cyl(x, hall.Z, -.02, .1, .42, .4, 10, '#aca69a', { cap: true }); f.cyl(x, hall.Z, .1, .19, .34, .32, 10, '#b8b2a6', { cap: true }); }

// Terrace of large squared blocks. Nine steps in the axis between cheeks that end in a scroll, like stonework of a much earlier temple.
const zf = 5.25, w = 6.6, yf = G(0, zf + 2.9), n = 9, tread = .32;
terrace(k, block(w, zf, -3.2), Y, G, { kind: 'ashlar', w: 1.15, h: .44, floorHex: '#b3aa9a', skip: [2] });
flight(k, 0, zf, 1.75, Y, yf, { rise: (Y - yf) / n, tread, hex: '#a8a297' });
for (const s of [-1, 1]) {
  const c = k.at(s * 1.05, zf), run = n * tread, up = .3, N = 7, P = Array.from({ length: N }, (_, i) => { const t = i / (N - 1); return [run * t, Y + .12 - (Y - yf - up) * (t + .16 * sin(t * PI * 2) * -.7)]; });
  for (let i = 0; i + 1 < N; i++) {
    const [[a, h], [b, g]] = [P[i], P[i + 1]], col = k.v('#9e988c', .08), side = [[.15, yf - 1, a], [.15, yf - 1, b], [.15, g, b], [.15, h, a]];
    c.poly([[-.15, h, a], [-.15, g, b], [.15, g, b], [.15, h, a]], '#b4aea2'); c.poly([...side].reverse(), col); c.poly(side.map(([x, y, z]) => [-x, y, z]), col);
  }
  const d = c.at(0, run + .05, PI / 2, yf + .3), R = Array.from({ length: 10 }, (_, i) => [cos(i / 10 * 2 * PI) * .3, sin(i / 10 * 2 * PI) * .3]);
  for (const e of [-1, 1]) for (const [q, o, hex] of [[1, .2, '#aaa498'], [.62, .215, '#87817a'], [.36, .23, '#b9b3a7']]) { const v = R.map(([x, y]) => [x * q, y * q, e * o]); d.poly(e > 0 ? v : v.reverse(), hex); }
  R.forEach((a, i) => { const b = R[(i + 1) % 10]; d.poly([[a[0], a[1], .2], [a[0], a[1], -.2], [b[0], b[1], -.2], [b[0], b[1], .2]], k.v('#a19b8f', .08)); });
  c.box(-.24, .24, yf - .6, yf + .04, run - .35, run + .45, '#8f897d');
  // A pair of tall banner stones on each side of the steps, on a rough slab.
  const x = s * 2.55, z = zf + 2.6, y = G(x, z); bannerPosts(k, x, z, y, { h: 1.85, gap: .2, w: .34, t: .42 }); k.box(x - .95, x + .95, y - .6, y + .1, z - .5, z + .5, '#878176');
}
for (const [x, z, r] of [[-5.8, 6, .4], [-4.6, 6.1, .32], [4.7, 6, .36], [5.9, 6.2, .44]]) shrub(k, x, z, G(x, z), r, '#6d7a4a');

await finishSite(k.b, {
  id: 'anseong-chiljangsa-daeungjeon', name: '안성 칠장사 대웅전', en: 'Daeungjeon Hall of Chiljangsa Temple, Anseong', gu: '경기 안성시', enGu: 'Anseong, Gyeonggi', lat, lon, ry, town: false,
  footprint: block(7, 8.9, -3.6), coll: [[-w, w, -3.2, zf, Y], [-hall.X, hall.X, z0 - hall.Z, z0 + hall.Z, Y + 6], [-3.4, -1.7, 7.3, 8.4, 1], [1.7, 3.4, 7.3, 8.4, 1]],
  notes: `Documented: rebuilt in 1790, moved in 1828, three bays by three, bracket sets on front and rear only, gable roof on five purlins, natural logs for the inner and corner columns, old stonework of terrace, steps and column bases (${SOURCE('12|0020360000000|31')}); nine steps in the middle, doors in all front bays, the front bay of each side and the middle of the rear, turned bases with two round steps under the front columns (https://encykorea.aks.ac.kr/Article/E0058526). Place and heading follow the mapped outline of 12 x 5 m at the official point; the ground falls away to the east by south-east, which is taken as the front although the literature says south. That outline is too shallow for three bays, so the depth of 6.6 m is an estimate and the body is moved .9 m forward. From the official photographs by eye: bare grey timber, white plaster, raw plank gables, scroll ended cheeks, two pairs of banner stones. Estimated: bay widths, heights, bend of the logs, stone sizes. The strokes on the boards are not the real letters.`,
});
