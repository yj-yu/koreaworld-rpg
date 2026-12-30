// Streets where somebody counted the people walking by. The crowd model works from who lives, works and visits a 500 m square and spreads
// them over its pavements, which leaves the best known streets far too empty: Gangnam-daero got a third of what passes there.
// Counted by the city of Seoul from 7 to 21 h at one point of the pavement: 2014 (as reported by Asia Economy, 4 Nov 2015) and 2009
// (E-Today, 15 Jul 2010). Newer counts of single pavements were not found, so today's numbers may differ. How far along the street a
// count holds is an estimate. The gates of the stations (OA-12914, October 2015 against October 2026) count as many people in Myeongdong now,
// and 15 % fewer in Gangnam, where the survey of 2015 had 87,159: still about the number below.
// [metres to either side, people a day, whose hours (HOURS), then lat, lon along the middle of the street]
export const COUNTS = [
  [16, 99635, 'myeongdong', [37.56364, 126.98227, 37.56366, 126.98347]], // Myeongdong-gil by the cinema (2014)
  [16, 60969, 'myeongdong', [37.56366, 126.98347, 37.56377, 126.98447, 37.56385, 126.98512, 37.56398, 126.98576]], // Myeongdong-gil by UNESCO House (2014)
  [10, 47929, 'myeongdong', [37.56377, 126.98447, 37.56336, 126.98460, 37.56234, 126.98481, 37.56199, 126.98485, 37.56125, 126.98498]], // Myeongdong 8-gil by M Plaza (2009)
  [28, 49172, 'myeongdong', [37.56563, 126.98260, 37.56499, 126.98247, 37.56425, 126.98223, 37.56389, 126.98210]], // Namdaemun-ro by the department store (2009)
  [36, 71842, 'gangnam', [37.49848, 127.02737, 37.50428, 127.02464]], // Gangnam-daero (2014; 113,606 at its north end in 2009)
  [28, 50197, 'jongno', [37.57021, 126.98330, 37.57023, 126.98763]], // Jongno 2-ga (2014)
  [10, 38941, 'insadong', [37.57166, 126.98703, 37.57224, 126.98674, 37.57276, 126.98642, 37.57317, 126.98608, 37.57338, 126.98582, 37.57399, 126.98491, 37.57436, 126.98440]], // Insadong-gil (2009)
  [28, 37059, 'yeongdeungpo', [37.51604, 126.90560, 37.51650, 126.90700, 37.51696, 126.90830, 37.51723, 126.90900]], // Yeongdeungpo Station (2009)
  [28, 48106, 'noryangjin', [37.51358, 126.94100, 37.51367, 126.94230, 37.51376, 126.94400]], // Noryangjin (2014)
];
// People in those streets hour by hour, 1 = the weekday mean of the count from 7 to 21 h. 7 to 21 h: the raw tables of the same survey
// (data.seoul.go.kr OA-21704 and OA-21707, KOGL type 1, 2009 to 2015), the mean of the busiest points on or beside each stretch. A weekday
// afternoon is no lull anywhere, which the model's own day curve makes of it. Nobody counted the rest: 21 to 24 h follows the station's gates
// against 20 h (OA-12921, 2025; Noryangjin by those of Yeongdeungpo), midnight to 5 h the evening before by the people staying in the
// district above its least hour (living population, OA-14991, May and July 2026), 5 to 7 h is a guess, Sunday is Saturday by that population.
export const HOURS = {
  myeongdong: {
    week: [.08, .03, .03, .03, .03, .03, .07, .17, .33, .35, .43, .70, 1.13, 1.23, 1.19, 1.21, 1.28, 1.36, 1.54, 1.51, 1.25, 1.00, .78, .35],
    fri: [.16, .10, .07, .06, .06, .03, .07, .16, .33, .35, .49, .76, 1.23, 1.31, 1.29, 1.39, 1.39, 1.56, 1.70, 1.79, 1.51, 1.23, 1.02, .51],
    sat: [.20, .12, .08, .06, .06, .03, .05, .09, .17, .31, .49, .76, 1.25, 1.54, 1.79, 2.06, 2.20, 2.26, 2.21, 2.06, 1.77, 1.36, 1.15, .53],
    sun: [.19, .10, .06, .03, .03, .03, .05, .07, .16, .33, .49, .72, 1.09, 1.26, 1.42, 1.61, 1.66, 1.60, 1.48, 1.33, 1.13, .85, .71, .30],
  },
  gangnam: {
    week: [.28, .22, .19, .17, .16, .07, .19, .48, .75, .69, .62, .67, .85, 1.03, .80, .83, .87, .93, 1.57, 1.96, 1.56, 1.59, 1.29, .56],
    fri: [.38, .29, .25, .23, .21, .07, .19, .47, .75, .62, .57, .66, .88, 1.12, 1.00, .98, .97, 1.15, 2.06, 2.41, 1.89, 1.93, 1.90, 1.11],
    sat: [.55, .39, .31, .24, .19, .04, .10, .25, .38, .41, .52, .70, 1.06, 1.19, 1.26, 1.44, 1.37, 1.62, 1.98, 2.12, 1.78, 1.91, 1.82, 1.01],
    sun: [.52, .33, .23, .12, .04, .03, .05, .06, .16, .17, .27, .39, .60, .70, .74, .84, .82, .96, 1.14, 1.20, .99, 1.00, .82, .38],
  },
  jongno: {
    week: [.11, .05, .03, .03, .03, .06, .15, .38, .64, .59, .66, .86, 1.16, 1.18, .92, .93, .95, 1.07, 1.65, 1.56, 1.21, 1.21, .87, .40],
    fri: [.25, .16, .12, .09, .09, .06, .15, .37, .71, .62, .64, .80, 1.16, 1.14, .99, .99, 1.07, 1.14, 1.86, 1.90, 1.57, 1.64, 1.37, .82],
    sat: [.45, .31, .21, .12, .09, .03, .05, .13, .22, .32, .40, .54, .86, 1.17, 1.18, 1.12, 1.20, 1.39, 1.68, 1.60, 1.37, 1.25, 1.03, .53],
    sun: [.32, .21, .14, .09, .05, .03, .05, .07, .12, .19, .26, .36, .57, .78, .76, .70, .73, .77, .86, .72, .54, .48, .36, .16],
  },
  insadong: {
    week: [.06, .03, .03, .03, .03, .03, .05, .10, .24, .27, .44, .88, 1.33, 1.22, 1.30, 1.31, 1.33, 1.56, 1.49, 1.21, .95, .87, .56, .23],
    fri: [.14, .09, .07, .05, .05, .03, .05, .10, .24, .30, .48, .88, 1.42, 1.53, 1.61, 1.60, 1.50, 1.67, 1.56, 1.40, 1.11, 1.08, .79, .42],
    sat: [.23, .16, .11, .06, .05, .03, .05, .05, .10, .20, .48, 1.02, 1.32, 1.77, 2.15, 2.57, 2.64, 2.69, 2.64, 2.33, 1.97, 1.67, 1.16, .52],
    sun: [.32, .21, .14, .08, .05, .03, .05, .03, .06, .12, .31, .67, .87, 1.17, 1.39, 1.62, 1.60, 1.49, 1.34, 1.05, .78, .61, .39, .15],
  },
  yeongdeungpo: {
    week: [.18, .12, .10, .08, .08, .09, .23, .58, 1.10, .75, .61, .71, .95, .94, .86, .82, .93, 1.19, 1.60, 1.55, 1.18, 1.07, .85, .44],
    fri: [.30, .22, .19, .16, .16, .09, .24, .61, 1.11, .77, .67, .75, .91, 1.02, .96, .94, 1.03, 1.25, 1.63, 1.74, 1.55, 1.45, 1.31, .85],
    sat: [.44, .27, .18, .13, .13, .05, .14, .35, .50, .63, .70, .84, 1.04, 1.12, 1.17, 1.36, 1.37, 1.65, 1.85, 1.61, 1.48, 1.45, 1.27, .84],
    sun: [.36, .21, .11, .04, .04, .03, .05, .12, .22, .38, .55, .70, .94, 1.03, 1.09, 1.26, 1.23, 1.45, 1.56, 1.28, 1.10, 1.06, .85, .50],
  },
  noryangjin: {
    week: [.18, .12, .09, .08, .08, .12, .32, .79, 1.23, .78, .66, .69, .88, 1.27, .85, .73, .84, 1.03, 1.54, 1.47, 1.17, 1.05, .84, .43],
    fri: [.30, .21, .18, .16, .16, .11, .30, .76, 1.25, .80, .64, .69, .95, 1.22, .89, .83, .86, 1.06, 1.63, 1.50, 1.18, 1.10, 1.00, .65],
    sat: [.33, .21, .13, .10, .10, .07, .19, .47, .69, .62, .58, .70, .95, 1.08, .88, .88, .93, 1.11, 1.41, 1.19, 1.01, .99, .86, .57],
    sun: [.25, .14, .08, .03, .03, .03, .07, .17, .31, .38, .45, .58, .85, .99, .82, .82, .84, .97, 1.19, .95, .75, .72, .58, .34],
  },
};
const PACE = 1.2, COUNTED = 14, SIDE = .75; // m/s; hours of a count; what the pavement across a carriageway has of the counted one (estimated)

// { n: people per metre of this chain in a mean hour, at: its hours }, null where nobody counted. Only pavements of streets and pedestrian streets that run along the stretch.
export function counted(c, toX, toZ) {
  if (c.plaza || c.yd || c.trail || !(c.ped || c.c <= 3)) return null;
  const p = c.p, dx = p.at(-2) - p[0], dz = p.at(-1) - p[1], L = Math.sqrt(dx * dx + dz * dz) || 1; let best = null;
  for (const [m, day, at, g] of COUNTS) for (let k = 0; k + 3 < g.length; k += 2) {
    const ax = toX(g[k + 1]), az = toZ(g[k]), bx = toX(g[k + 3]) - ax, bz = toZ(g[k + 2]) - az, l = Math.sqrt(bx * bx + bz * bz), u = ((c.x - ax) * bx + (c.z - az) * bz) / l;
    if (u < -m / 4 || u > l + m / 4 || Math.abs((c.x - ax) * bz - (c.z - az) * bx) / l > m || Math.abs(dx * bx + dz * bz) / L / l < .85) continue;
    const n = day / COUNTED / 3600 / PACE * (c.ped ? .5 : SIDE); if (!best || n > best.n) best = { n, at: HOURS[at] }; // a pedestrian street has two chains, the count took both
  }
  return best;
}
// Whether a place lies on one of those streets.
export const onCounted = (x, z, toX, toZ) => COUNTS.some(([m, , , g]) => {
  for (let k = 0; k + 3 < g.length; k += 2) {
    const ax = toX(g[k + 1]), az = toZ(g[k]), bx = toX(g[k + 3]) - ax, bz = toZ(g[k + 2]) - az, t = Math.max(0, Math.min(1, ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz)));
    if ((ax + bx * t - x) ** 2 + (az + bz * t - z) ** 2 < m * m) return true;
  }
  return false;
});
// A table's value at hour h of day 0 (Sunday or a holiday) to 6.
export function hourOf(H, h, day) {
  const of = d => d === 0 ? H.sun : d === 5 ? H.fri : d === 6 ? H.sat : H.week, x = h - .5, i = Math.floor(x), f = x - i;
  const v = i => i < 0 ? of((day + 6) % 7)[23] : i > 23 ? of((day + 1) % 7)[0] : of(day)[i];
  return v(i) * (1 - f) + v(i + 1) * f;
}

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
export const hongdaeHour = (h, day) => hourOf(HONGDAE, h, day);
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
      q.c._hd = Math.max(q.c._hd, day / COUNTED / 3600 / pace * q.w / w);
    }
  }
}
