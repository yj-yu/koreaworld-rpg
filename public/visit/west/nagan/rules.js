// New thatch at Naganeupseong: when, which house, how far the work is, and the weaving itself. Pure. Test: tests/visit-west-nagan.mjs
//   Every year the old straw comes off and new mats (이엉) go on, from October to December when the rice is in; 301 thatched houses, people still live in them
//   (Herald, 15 October 2026, biz.heraldcorp.com/article/10904202). Craftsmen of the preservation society weave the mats and the ridge cover, 용마름
//   (view.asiae.co.kr/en/article/2025090416590339296). A mat is counted in 마름 (khan.co.kr 200101041653241). Straw craft is taught all year (metroseoul.co.kr
//   20250120500416). Open 9:00 to 17:30 in November, December and January, to 18:00 in February to April and October, 8:30 to 18:30 from May to September;
//   4,000 won (telltrip.com and the festival page of the ministry, mcst.go.kr, 2026).
//   Estimates: one house a day of the six below, rows on a roof, handfuls in a mat, working hours 9 to 17.
export const WORK = [9, 17], ROWS = 6, HANDFULS = 12, FEE = 4000;
export const inSeason = month => month >= 10;
export function openHours(month) { return month >= 5 && month <= 9 ? [8.5, 18.5] : month === 11 || month === 12 || month === 1 ? [9, 17.5] : [9, 18]; }

/** corners of six houses near the south gate: footprints of the map (Overture Maps and OpenStreetMap contributors, ODbL) */
export const HOUSES = [
  [[31890, 295147.8], [31902.9, 295156.4], [31898.2, 295163.4], [31885.3, 295154.8]],
  [[31942.2, 295168.7], [31954.8, 295179.4], [31949.4, 295185.9], [31936.8, 295175.2]],
  [[31901.1, 295093.6], [31912.2, 295101.2], [31908.5, 295106.6], [31897.4, 295099]],
  [[31881.6, 295157.5], [31890.2, 295169.1], [31883.8, 295173.9], [31875.2, 295162.3]],
  [[31944.1, 295102.5], [31933.4, 295107.8], [31930.1, 295101.1], [31940.8, 295095.8]],
  [[31954.8, 295102.7], [31961.1, 295107.7], [31951.6, 295119.9], [31945.3, 295114.9]],
];
export const houseOf = kst => Math.floor(kst.getTime() / 864e5) % HOUSES.length;
/** rows of new straw that lie on the worked side at this hour, 0 to ROWS. On a finished day all of them */
export const rowsAt = h => (h < WORK[0] ? 0 : h >= WORK[1] ? ROWS : Math.floor((h - WORK[0]) / (WORK[1] - WORK[0]) * ROWS));

/** the hipped roof public/props/hanok-roofs.js draws on this footprint: half sizes with the eaves, rise, turn. side 1 or -1: the worked long side */
export function roofOf(P) {
  const x = P.reduce((s, p) => s + p[0], 0) / 4, z = P.reduce((s, p) => s + p[1], 0) / 4, a = Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]), b = Math.hypot(P[2][0] - P[1][0], P[2][1] - P[1][1]), [e, L, B] = a >= b ? [[P[0], P[1]], a / 2, b / 2] : [[P[1], P[2]], b / 2, a / 2];
  return { x, z, yaw: Math.atan2(e[0][1] - e[1][1], e[1][0] - e[0][0]), long: L, deep: B, A: L + .75, B: B + .75, rise: Math.min(2.7, Math.max(1.3, .7 * B)) };
}
/** a point over the house: u along the ridge, v across, both in metres from the middle */
export const over = (r, u, v) => [r.x + u * Math.cos(r.yaw) + v * Math.sin(r.yaw), r.z - u * Math.sin(r.yaw) + v * Math.cos(r.yaw)];
/** height of the straw over the eaves at u, v */
export const roofHeight = (r, u, v) => r.rise * Math.max(0, Math.min((r.B - Math.abs(v)) / r.B, (r.A - Math.abs(u)) / r.B, 1));

// ---- weaving: handful after handful, each twisted into the straw rope. Even hands make a tight mat
export function createMat() {
  const at = []; let tight = 1;
  return {
    get n() { return at.length; }, get tight() { return tight; },
    /** t seconds. 'soon': the last handful is not tied yet; 'ok'; 'done' */
    add(t) {
      const gap = at.length ? t - at.at(-1) : null; if (gap != null && gap < .35) return 'soon'; at.push(t);
      if (at.length > 2) { const mean = (at.at(-1) - at[0]) / (at.length - 1); tight = Math.max(0, tight - Math.max(0, Math.abs(gap - mean) / mean - .22) * .22); }
      return at.length >= HANDFULS ? 'done' : 'ok';
    },
  };
}
export const grade = tight => (tight > .8 ? 2 : tight > .5 ? 1 : 0);
