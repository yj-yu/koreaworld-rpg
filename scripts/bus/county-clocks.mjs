// Cross-checks from the 2026-07-16 TS route (15105964), stop (15106249)
// and timetable (15150451) files. Some national stop IDs in the compact
// registry point at a same-name neighbor. Never substitute such a stop.
// The listed boundaries are assertions, never a fallback timetable.
const checks = [
  ['고흥군', 'go332000165', '332000165', '507', '332000494', '332000069', 'sun', '07:30'],
  ['고흥군', 'go332000200', '332000200', '640', '332000182', '332000494', 'sun', '08:30'],
  ['고흥군', 'go332000215', '332000215', '508', '332000494', '332000069', 'sun', '18:20'],
  ['고흥군', 'go332000250', '332000250', '641', '332000182', '332000494', 'sun', '06:30'],
  ['고흥군', 'go332000283', '332000283', '400', '332000026', '332000238', 'sun', '08:00'],
  ['부여군', 'guess-29013286', '294000443', '800-3', '294001147', '294001151', 'weekend', '18:30'],
  ['부여군', '29013252', '294000417', '211-1', '294001147', '294000386', 'daily', '12:05'],
  ['부여군', 'guess-29013218', '294000202', '101-3', '294001147', '294001238', 'daily', '07:38'],
  ['부여군', '29013075', '294000130', '211', '294001147', '294000386', 'daily', '15:10', '17:38'],
  ['부여군', '29013042', '294000252', '124', '294001147', '294001294', 'daily', '16:13'],
  ['부여군', '29013008', '294000320', '101-1', '294001147', '294001238', 'daily', '15:55'],
  ['부여군', 'guess-29013007', '294000341', '101-2', '294001147', '294001238', 'daily', '14:00'],
  ['괴산군', 'K280000030', '280000030', '108-1', '280000471', '280000830', 'daily', '06:30'],
  ['괴산군', 'K280000057', '280000057', '103-2', '280000471', '280000480', 'daily', '06:10'],
];
const byRoute = new Map(checks.map(row => [row[1], row]));

export function verifiedClock(line, source, period) {
  const check = byRoute.get(line.id);
  if (!check || line.turn != null || line.no !== source.no) return false;
  const [city,,id,no,from,to,kind,first,last] = check;
  if (source.city !== city || source.id !== id || source.no !== no ||
      source.fromId !== 'TSB'+from || source.toId !== 'TSB'+to || period !== kind) return false;
  const span = period === 'daily' ? source.daily : source.sun;
  return span?.[0] === first && span[1] === (last ?? first) && span[2] === (last ? 2 : 1);
}

export function hasWeekend(line) {
  const check = byRoute.get(line.id);
  return check && check[6] !== 'daily' && line.no === check[3];
}

// Keep the estimated weekday on days the register leaves blank.
// The compact calendar cannot express per-day confidence, so keep
// the existing estimated flags even on a day with a published run.
export function weekendClock(line, source) {
  if (source.wd || source.daily || !source.sun || line.dailyId ||
      !line.est?.includes('runs') || !line.est.includes('hours')) return;
  const period = source.sat ? 'weekend' : 'sun';
  if (!verifiedClock(line, source, period)) return;
  if (source.sat && String(source.sat) !== String(source.sun)) return;
  const [time] = source.sun;
  if (line.sat || line.sun) {
    if (line.sun?.length !== 1 || line.sun[0] !== time ||
        (source.sat ? line.sat?.length !== 1 || line.sat[0] !== time : line.sat != null)) return;
  }
  return {...line, ...(source.sat ? {sat:[time]} : {}), sun:[time]};
}
