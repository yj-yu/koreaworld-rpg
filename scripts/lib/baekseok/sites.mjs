// Points in metres parallel to the long garden, from the middle of
// the detached shopping arcade. See audit/regional-landmarks/ilsan-ochang.md.
import { ringArea } from '../leveled-kit.mjs';

const angle = Math.atan2(.686, .728), c = Math.cos(angle), s = Math.sin(angle);
const metre = n => +n.toFixed(2);
export const position = (a, b) => [-16434 + metre(a * c - b * s), -8402 + metre(a * s + b * c)];
const counter = pts => ringArea(pts) < 0 ? [...pts].reverse() : pts;

// The green and the cross passages are outside both colliders. Leave
// the two tower footprints open all the way up, including the porches.
export const shops = counter([
  [48, 123], [48, 62], [58, 48], [65, 49], [99, 5], [70, 5],
  [68, -16], [50, -16], [50, -42], [67, -43], [73, -50], [68, -58],
  [89, -95], [43, -116], [36, -103], [52, -97], [42, -72], [29, -77],
  [21, -73], [17, -61], [-9, -70], [-5, -87], [-23, -93],
  [-24, -63], [-15, -58], [38, -26], [38, 26],
  [25, 33], [18, 39], [11, 45], [6, 52], [3, 58], [-2, 68],
  [-6, 82], [-5, 123],
]);
export const terrace = counter([
  [4, 68], [9, 57], [14, 49], [21, 42], [30, 34], [43, 29],
  [47, 36], [35, 43], [25, 56], [19, 68], [15, 81], [8, 81], [8, 73],
]);
export const tower = counter([[9, 84], [46, 84], [46, 120], [-3, 120], [-3, 106], [9, 106]]);
export const detached = counter([
  [-7, -34], [-7, 40], [-1, 40], [-1, 17], [8, 17], [8, -37], [-1, -43],
]);
// Two office wings share an entrance hall. Keep the void in the northeast
// corner open. The encoded rectangle in the tile also includes this court.
export const office = counter([[-98, -14], [-98, -71], [-72, -71], [-72, -41], [-35, -41], [-35, -12]]);
export const wings = [
  counter([[-98, -14], [-98, -71], [-73, -71], [-73, -13.3]]),
  counter([[-72, -13.1], [-72, -41], [-35, -41], [-35, -12]]),
];

export function locate(def) {
  const { uv, number, site, front, top } = def;
  const [x, z] = position(...uv);
  const point = ([u, v]) => position(u, v).map((a, i) => metre(a - (i ? z : x)));
  const ring = pts => pts.map(point);
  const groundOffset = point(front);
  const farBox = (u, v, w, depth, y, h, hex, turn = 0) => {
    const [a, b] = point([u, v]);
    return ['b', a, y, b, w, h, depth, metre(-angle + turn), hex];
  };
  const plan = ring(site), radius = Math.ceil(Math.max(...plan.map(p => Math.hypot(...p)))) + 3;
  const coll = (pts, h) => ({ pts: ring(pts), h });
  const walls = number === 1 ? [coll(site, 13), coll(terrace, 27), coll(tower, top - 2)] :
    number === 2 ? [coll(site, top - 1)] :
      [coll(site, 11), coll(wings[0], top - 4), coll(wings[1], 65)];
  return { ...def, id: 'goyang-' + def.slug, gu: '경기 고양시', x, z,
    groundOffset, plan, radius, point, ring, farBox, coll: walls };
}

export const district = [
  { slug: 'bellacitta', number: 1, name: '일산 벨라시타 본동과 테라스앤타워',
    title: 'Bella Citta Main Building and Terrace and Tower, Ilsan',
    assetName: 'Shopping arcade and residential tower at Gangsong-ro 33, Goyang',
    site: shops, uv: [47, 14], front: [38, 0], top: 72, dem: 13.42 },
  { slug: 'bellacitta-annex', number: 2, name: '일산 벨라시타 별동',
    title: 'Bella Citta Annex, Ilsan',
    assetName: 'Brick shopping gallery at Gangsong-ro 33, Goyang',
    site: detached, uv: [0, 0], front: [8, -10], top: 15.6, dem: 13.84 },
  { slug: 'baekseok-annex', number: 3, name: '고양시청 백석별관',
    title: 'Goyang City Hall Baekseok Annex',
    assetName: 'Public office building in Baekseok, Goyang',
    site: office, uv: [-67, -42], front: [-54, -12.6], top: 95, dem: 13.51 },
].map(locate);
