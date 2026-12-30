// Shore outlines that the online map tiles do not carry, for the terrain of korea-stream.js.
//   Map tiles have natural=beach and natural=sand but no natural=shingle: a pebble beach came out as grass (Hakdong, 2026-12-27).
//   Buildings and roads pull the land 25 to 30 m out into the sea. Right for quays, wrong for what stands on piles over the water.
//   The woods close behind some beaches are pines (coast-pines.js).
// Outlines [longitude, latitude]. Pure data and tests, also used in node.
export { coastPines } from './coast-pines.js';
const X = lon => (lon - 126.978) * 88237.38, Z = lat => (37.5665 - lat) * 110950;
const shape = P => {
  const pts = new Float32Array(P.flatMap(([a, b]) => [X(a), Z(b)])), o = { pts, x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9 };
  for (let i = 0; i < pts.length; i += 2) { o.x0 = Math.min(o.x0, pts[i]); o.x1 = Math.max(o.x1, pts[i]); o.z0 = Math.min(o.z0, pts[i + 1]); o.z1 = Math.max(o.z1, pts[i + 1]); }
  return o;
};
// Beaches. zk 8 as the sand of the map tiles. dry: the sea of the map there is a sand bar
export const BEACHES = [
  // Hakdong, Geoje: OpenStreetMap way 242687250, natural=shingle (ODbL)
  { id: 'hakdong', ...shape([[128.644447, 34.77748], [128.644028, 34.777465], [128.643444, 34.777059], [128.642832, 34.776478], [128.642203, 34.77564], [128.641807, 34.775219], [128.641351, 34.774993], [128.641126, 34.774702], [128.640997, 34.774275], [128.6406, 34.773587], [128.639935, 34.772473], [128.63934, 34.771071], [128.63893, 34.7699], [128.638616, 34.769472], [128.638964, 34.769066], [128.639096, 34.769344], [128.639407, 34.770254], [128.639884, 34.771443], [128.640451, 34.772702], [128.640839, 34.773437], [128.641476, 34.774425], [128.642011, 34.775166], [128.642686, 34.775991], [128.643237, 34.776506]]) },
  // The bar between Jinha beach and Myeongseondo, by eye from aerial imagery (estimated)
  { id: 'jinha-bar', dry: true, ...shape([[129.34835, 35.38613], [129.34883, 35.38598], [129.34928, 35.38593], [129.34975, 35.3858], [129.35, 35.3859], [129.34985, 35.3856], [129.34962, 35.38568], [129.34905, 35.38578], [129.34855, 35.38574]]) },
].map(b => ({ zk: 8, ...b }));
// Over open water [x, z, radius]: the sea stays under it
export const OVER_SEA = [
  ['yeongildae pavilion and its bridge', 129.38283, 36.06166, 82],
  ['Hoeya river mouth under the Myeongseongyo footbridge', 129.346085, 35.38931, 24],
  ['Hakdong tour boat pier', 128.6417, 34.77237, 44],
  ['Hakdong tour boat pier, middle', 128.6412, 34.77252, 44],
  ['Hakdong tour boat pier, foot', 128.64075, 34.77266, 26],
].map(([, lon, lat, r]) => [X(lon), Z(lat), r]);
export const overSea = (x, z) => OVER_SEA.some(([a, b, r]) => (x - a) ** 2 + (z - b) ** 2 < r * r);

// 영덕 장사상륙작전 전승기념관은 바다 위에 놓인다. 선체 안 한 점을 건물과 지형, 보행교에 공유한다.
export const jangsa = {
  hull: [211846, 142724],
  contains(tx, tz, size) {
    return tx === Math.floor(this.hull[0] / size) && tz === Math.floor(this.hull[1] / size);
  },
  async fit(roads, flag) {
    const lane = await import('../coast/jangsa-lane.js').catch(() => null);
    lane?.trimGangway(roads, this.hull, flag);
  }
};
