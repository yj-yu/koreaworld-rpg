// Siheung 2026-08-19, data.go.kr/3074141. The 11-A/B/C rows have the two
// last-bus fields reversed. Check the origin against the licensed route
// list before combining flags. Do not infer other lines from this family.
// https://www.gbis.go.kr/service/busInfo/metroBus.action?centerId=4139000000&cmd=searchMetroCenter
const directions = [
  ['224000036', '11-A', '생명공원', 'MTV파라곤센트럴', '평일', '05:30', '22:20', '06:25', '23:10'],
  ['224000037', '11-B', '생명공원', '시흥우체국.센트럴병원', '평일', '10:30', '16:10', '11:10', '16:50'],
  ['224000038', '11-C', '오이도역', '오이도차고지', '공휴일', '06:30', '22:00', '07:00', '21:30']
];

// Apply after estimating routes with missing input. Rebuilding an unrelated
// city must not change its sample of comparable lines or platform ordering.
export function siheungServices(routes, rows, daily, closed) {
  for (const [id, no, from, to, day, first, last, back, final] of directions) {
    const matches = routes.filter(r => r.id === id && r.no === no && r.from === from && r.to === to);
    const candidates = rows.filter(r => r['노선번호'] === no + '번' &&
      r['기점정류소'] === from && r['종점정류소'] === to && r['기준일자'] === '2026-08-19');
    if (matches.length !== 1 || candidates.length !== 1) throw Error('Check Siheung route ' + no);
    const line = matches[0], r = candidates[0];
    const times = kind => ['상행', '하행'].flatMap(side => ['첫차', '막차'].map(key =>
      r[side + '(' + kind + ' ' + key + ')'].replace(/^'/, '')));
    const intervals = kind => [r['배차간격(' + kind + ' 첨두)'], r['배차간격(' + kind + (kind === '평일' ? ' 비첨도)' : ' 비첨두)')]];
    if (times(day).join() !== [first, final, back, last].join()) throw Error('Check Siheung direction ' + no);
    const off = day === '평일' ? '공휴일' : '평일';
    if (!intervals(off).every(v => v === '0') || !times(off).every(v => v === (no === '11-B' ? '00:00' : ''))) {
      throw Error('Check Siheung operating days ' + no);
    }
    const gap = intervals(day);
    if (!gap.every(v => +v > 0)) throw Error('Check Siheung headways ' + no);
    const [open] = daily(first, last, ...gap);
    line.wd = day === '평일' ? open : closed;
    line.sat = line.sun = day === '평일' ? closed : open;
    line.est.delete('hours');
    line.est.delete('runs');
  }
}
