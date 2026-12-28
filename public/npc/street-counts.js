// Streets where somebody counted the people walking by. The crowd model works from who lives, works and visits a 500 m square and spreads
// them over its pavements, which leaves the best known streets far too empty: Gangnam-daero got a third of what passes there.
// Counted by the city of Seoul from 7 to 21 h at one point of the pavement: 2014 (as reported by Asia Economy, 4 Nov 2015) and 2009
// (E-Today, 15 Jul 2010). Newer counts of single pavements were not found, so today's numbers may differ. How far along the street a
// count holds is an estimate.
// [lat, lon, lat, lon of the stretch, metres to either side, people a day]
export const COUNTS = [
  [37.56362, 126.98225, 37.56362, 126.98345, 16, 99635],    // Myeongdong-gil by the cinema (2014)
  [37.56362, 126.98345, 37.56385, 126.98560, 16, 60969],    // Myeongdong-gil by UNESCO House (2014)
  [37.56362, 126.98420, 37.56090, 126.98610, 16, 47929],    // Myeongdong 8-gil by M Plaza (2009)
  [37.56560, 126.98190, 37.56390, 126.98200, 40, 49172],    // Namdaemun-ro by the department store (2009)
  [37.49850, 127.02750, 37.50380, 127.02440, 40, 71842],    // Gangnam-daero (2014; 113,606 at its north end in 2009)
  [37.57010, 126.98330, 37.57035, 126.98760, 32, 50197],    // Jongno 2-ga (2014)
  [37.57150, 126.98680, 37.57430, 126.98480, 14, 38941],    // Insadong-gil (2009)
  [37.51610, 126.90560, 37.51680, 126.90900, 40, 37059],    // Yeongdeungpo Station (2009)
  [37.51330, 126.94100, 37.51370, 126.94400, 32, 48106],    // Noryangjin (2014)
];
const PACE = 1.2, HOURS = 14, SIDE = .75, MOST = 1.7; // m/s; hours of a count; what the pavement across a carriageway has of the counted one; a busy hour against the mean (estimated)

// People per metre of this chain in a mean hour, 0 where nobody counted. Only pavements of streets and pedestrian streets that run along the stretch.
export function countedPerM(c, toX, toZ) {
  if (c.plaza || c.yd || c.trail || !(c.ped || c.c <= 3)) return 0;
  const p = c.p, dx = p.at(-2) - p[0], dz = p.at(-1) - p[1], L = Math.sqrt(dx * dx + dz * dz) || 1; let best = 0;
  for (const [la0, lo0, la1, lo1, m, day] of COUNTS) {
    const ax = toX(lo0), az = toZ(la0), bx = toX(lo1) - ax, bz = toZ(la1) - az, l2 = bx * bx + bz * bz, t = ((c.x - ax) * bx + (c.z - az) * bz) / l2;
    if (t < 0 || t > 1 || Math.abs((c.x - ax) * bz - (c.z - az) * bx) / Math.sqrt(l2) > m || Math.abs(dx * bx + dz * bz) / L / Math.sqrt(l2) < .85) continue;
    best = Math.max(best, day / HOURS / 3600 / PACE * (c.ped ? .5 : SIDE)); // a pedestrian street has two chains, the count took both
  }
  return best;
}
// out: people outdoors now, mean: from 7 to 21 h on a weekday
export const countShape = (out, mean) => mean > 0 ? Math.min(MOST, out / mean) : 0;

// Hongdae, from the raw tables of the same survey (data.seoul.go.kr OA-21704 and OA-21707, KOGL type 1), weekday means from 7 to 21 h.
// Counted points: 14-5002 홍익로 20 (19,624, 2013), 14-2086 홍익로 29 across it (13,548, 2012), 14-081 by the station's exit 9 (15,172 in 2012,
// 16,248 in 2015), 14-083 양화로 122 (8,863 in 2012), 14-090 와우산로 105 (8,172, 2013). Nobody counted 어울마당로 (Red Road) itself: north of
// 홍익로 it is taken as busy as 홍익로, south of it two thirds of that, the club street half of that again (guess). People stroll and stop
// here, so they fill more of a street than their number passing by says. The pace with the stops is estimated: .9 m/s, and .7 on Red Road
// with its stage, stalls and benches.
// [people a day over the whole width, metres to either side, pace, then lat, lon along the street]
export const HONGDAE = {
  at: [37.5540, 126.9228], r: 600, // 500 m tiles whose middle lies this near follow the hours below as well
  rows: [
    [33000, 24, .7, [37.55652, 126.92640, 37.55625, 126.92500, 37.55543, 126.92360, 37.55438, 126.92250]], // Red Road R1 and R2 (guess)
    [22000, 11, .7, [37.55438, 126.92255, 37.55356, 126.92206, 37.55296, 126.92182, 37.55131, 126.92140]], // Red Road R3 to R5 (guess)
    [11000, 7, .8, [37.55264, 126.92404, 37.55236, 126.92284, 37.55214, 126.92284, 37.55128, 126.92245]], // 와우산로21길, the club street (guess)
    [33172, 14, .9, [37.55513, 126.92160, 37.55402, 126.92291, 37.55285, 126.92427]], // 홍익로
    [16248, 9, .9, [37.55717, 126.92417, 37.55621, 126.92302, 37.55524, 126.92180]], // 양화로, the side of exit 9
    [8863, 9, .9, [37.55725, 126.92384, 37.55635, 126.92286, 37.55541, 126.92155]], // 양화로, the other side
    [16344, 11, .9, [37.55314, 126.92503, 37.55326, 126.92598, 37.55365, 126.92835]], // 와우산로 by the university, one side counted
  ],
  // People in the street hour by hour, 1 = the weekday mean of the count. 7 to 21 h: the counts of six points in Hongdae. Nobody counted
  // the rest. Sunday follows Saturday, and midnight to 7 h the evening before, by the people staying in Seogyo-dong above its least hour
  // (Seoul's living population, OA-14991, May and July 2026). 21 to 24 h: as the people going through the station's gates against 20 h
  // (OA-12921, 2025). All raised by what the gates count more now than in autumn 2015 (OA-12914): weekdays 10, Friday 7, Saturday 22 %.
  week: [.14, .09, .07, .04, .03, .03, .05, .24, .44, .57, .59, .72, 1.14, 1.29, 1.09, 1.15, 1.21, 1.65, 2.03, 1.88, 1.40, 1.39, 1.26, .67],
  fri: [.23, .18, .14, .11, .07, .06, .08, .21, .44, .61, .63, .77, 1.23, 1.41, 1.35, 1.35, 1.54, 1.97, 2.24, 2.42, 1.77, 1.79, 1.73, 1.14],
  sat: [.53, .44, .36, .30, .23, .17, .12, .30, .37, .56, .71, 1.03, 1.50, 2.05, 2.09, 1.95, 2.44, 2.79, 3.32, 3.00, 2.64, 2.76, 2.51, 1.46],
  sun: [.73, .62, .52, .42, .34, .24, .15, .30, .37, .56, .58, .84, 1.28, 1.74, 1.75, 1.60, 1.94, 2.14, 2.45, 2.06, 1.70, 1.68, 1.37, .68],
};
// at hour h of day 0 (Sunday or a holiday) to 6
export function hongdaeHour(h, day) {
  const H = HONGDAE, of = d => d === 0 ? H.sun : d === 5 ? H.fri : d === 6 ? H.sat : H.week, x = h - .5, i = Math.floor(x), f = x - i;
  const v = i => i < 0 ? of((day + 6) % 7)[23] : i > 23 ? of((day + 1) % 7)[0] : of(day)[i];
  return v(i) * (1 - f) + v(i + 1) * f;
}
export const inHongdae = (x, z, toX, toZ, r = HONGDAE.r) => { const [la, lo] = HONGDAE.at, dx = x - toX(lo), dz = z - toZ(la); return dx * dx + dz * dz < r * r; };
// Marks the chains of the streets above (_hd: people per metre in a mean weekday hour). The map draws one street as several lines side by
// side, up to six on the plaza, so the lines that run next to each other share the people of the street, the wide ones more.
export function markHongdae(chains, toX, toZ) {
  for (const c of chains) c._hd = 0;
  const near = chains.filter(c => inHongdae(c.x, c.z, toX, toZ) && !(c.plaza || c.yd || c.trail));
  for (const [day, m, pace, g] of HONGDAE.rows) {
    const on = [];
    for (const c of near) {
      const p = c.p, dx = p.at(-2) - p[0], dz = p.at(-1) - p[1], L = Math.sqrt(dx * dx + dz * dz) || 1; let far = m, s = 0, t = 0;
      for (let k = 0; k + 3 < g.length; k += 2) {
        const ax = toX(g[k + 1]), az = toZ(g[k]), bx = toX(g[k + 3]) - ax, bz = toZ(g[k + 2]) - az, l = Math.sqrt(bx * bx + bz * bz), u = ((c.x - ax) * bx + (c.z - az) * bz) / l;
        const d = Math.abs((c.x - ax) * bz - (c.z - az) * bx) / l;
        if (u >= -m / 2 && u <= l + m / 2 && d < far && Math.abs(dx * bx + dz * bz) / L / l > .8) { far = d; t = s + u; }
        s += l;
      }
      if (far < m) on.push({ c, a: t - L / 2, b: t + L / 2, w: c.ped || 3 });
    }
    for (const q of on) {
      let w = 0; for (const o of on) w += o.w * Math.max(0, Math.min(q.b, o.b) - Math.max(q.a, o.a)) / (q.b - q.a);
      q.c._hd = Math.max(q.c._hd, day / HOURS / 3600 / pace * q.w / w);
    }
  }
}
